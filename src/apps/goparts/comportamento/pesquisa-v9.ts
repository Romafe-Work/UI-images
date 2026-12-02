/* =========================================================
   PEÇA A PEÇA — Pesquisar peças V9: o que mexe (2 dez. 2026). Ver portal/v9/pesquisa-v9.ts.
   - Os critérios vivem na sessão (voltar da Garagem ou da ficha encontra a pesquisa como estava).
   - Escrever: sugestões por produtos, marcas, famílias e pesquisas recentes (entrada escalonada, setas, Enter, Esc).
   - Os resultados reorganizam-se com FLIP quando um filtro muda (os que ficam deslizam para o sítio novo; os novos
     entram); trocar grelha/lista/tabela e mudar de modo são View Transitions.
   - Detalhe rápido num painel à direita (a lista fica onde estava); complementares escolhidos à mão.
   - Comparar: a barra de baixo aparece com o primeiro artigo (a miniatura voa do resultado para a barra); abrir o
     comparador faz as miniaturas passarem para a tabela; «só diferenças».
   - Associar um artigo a um equipamento; ver o equipamento na Garagem (com o contexto).
   - O bot recebe o contexto da pesquisa (termos, filtros, família, equipamento, escolhidos); «Aplicar estes filtros»
     vindo do bot só aplica depois do clique.
   - Identificação assistida: fotografia (o texto da etiqueta só se o navegador o ler; nada é «reconhecido»),
     referência, medidas, ou o pedido à equipa comercial (nesta demonstração não é enviado).
   ========================================================= */
import { mostrar } from '../../../comum/ecras';
import { definirContexto } from './v9';
import { servicosDemo as S, norm } from '../portal/v9/servicos';
import { VAZIO, procurar, interpretar, familiaDe, ActiveFilters, DynamicTechnicalFilters, ProductResultsGrid, ProductResultsTable, ProductQuickView, TechnicalComparator, EquipmentSearch, ImageSearch, SearchEmptyState, recomendacoesDaPesquisa, associar, emUnidade, PESQUISAS_DEMO, type Criterios, type Modo, type Vista, type Achado } from '../portal/v9/pesquisa-v9';
import { esc, euros, L, ICONES, imgDe } from '../portal/v9/componentes';
import { azulejoPeca } from '../portal/pecas-img';

const quieto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.animacoes === 'nao';
const vivo = () => document.querySelector<HTMLElement>('.ecra:not([hidden]) > .versao:not([hidden]) .portal--p9');
const ler = <T,>(k: string, d: T, s: Storage = sessionStorage): T => { try { const v = s.getItem(k); return v ? { ...(d as object), ...JSON.parse(v) } as T : d; } catch { return d; } };
const lerA = <T,>(k: string, d: T[], s: Storage = sessionStorage): T[] => { try { const v = s.getItem(k); return v ? JSON.parse(v) as T[] : d; } catch { return d; } };
const gravar = (k: string, v: unknown, s: Storage = sessionStorage) => { try { s.setItem(k, JSON.stringify(v)); } catch { /* fica na página */ } };
const K = { c: 'goparts:p9:criterios', cmp: 'goparts:p9:comparar', recentes: 'goparts:p9:recentes' };
const crit = (): Criterios => ler<Criterios>(K.c, VAZIO());
const cmp = () => lerA<string>(K.cmp, []);
let ultimos: Achado[] = [];
let semAbrir = false;
function vt(fazer: () => void): Promise<void> {
  const d = document as Document & { startViewTransition?: (f: () => void) => { finished: Promise<void> } };
  if (quieto() || !d.startViewTransition) { fazer(); return Promise.resolve(); }
  return d.startViewTransition(fazer).finished.catch(() => undefined);
}
const nomeVT = (el: Element | null | undefined, n: string) => { if (el) (el as HTMLElement).style.viewTransitionName = n; };

/* ---------- desenhar ---------- */
function desenhar(p: HTMLElement, c: Criterios, como: 'flip' | 'vt' | 'nada' = 'flip'): void {
  gravar(K.c, c);
  const res = p.querySelector<HTMLElement>('[data-p9-res]')!;
  const antes = new Map<string, DOMRect>(); if (como === 'flip' && !quieto()) res.querySelectorAll<HTMLElement>('[data-p9-r]').forEach((el) => antes.set(el.dataset.p9R!, el.getBoundingClientRect()));
  const rs = procurar(c); ultimos = rs;
  const i = interpretar(c.q);
  const fazer = () => {
    p.querySelector<HTMLElement>('[data-p9-ativos]')!.innerHTML = ActiveFilters(c);
    const lado = p.querySelector<HTMLElement>('[data-p9-lado]')!; const foco = (document.activeElement as HTMLElement | null)?.closest('[data-p9-lado]') ? (document.activeElement as HTMLElement).getAttribute('data-p9-int') : null;
    lado.innerHTML = DynamicTechnicalFilters(c); if (foco) lado.querySelector<HTMLElement>(`[data-p9-int="${foco}"]`)?.focus();
    p.querySelector<HTMLElement>('[data-p9-n]')!.innerHTML = rs.length ? `${rs.length} ${rs.length === 1 ? 'resultado' : 'resultados'}${c.q ? ` para «${esc(c.q)}»` : ''}${i.correcao ? ` <small class="p9-corr">Incluímos «${esc(i.correcao)}»</small>` : ''}` : 'Sem resultados';
    res.dataset.vista = c.vista;
    res.innerHTML = !rs.length ? SearchEmptyState(c) : c.vista === 'tabela' ? ProductResultsTable(rs, i.correcao ?? c.q) : ProductResultsGrid(rs, i.correcao ?? c.q, c.vista);
    p.querySelector<HTMLElement>('[data-p9-recs]')!.innerHTML = recomendacoesDaPesquisa(rs, c);
    pintarBarra(p, c); marcarComparar(p);
  };
  if (como === 'vt') void vt(fazer); else fazer();
  /* FLIP: os que ficam deslizam do sítio antigo; os novos entram pela animação do CSS */
  if (como === 'flip' && antes.size) res.querySelectorAll<HTMLElement>('[data-p9-r]').forEach((el) => {
    const a = antes.get(el.dataset.p9R!); if (!a) return; const b = el.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
    el.style.animation = 'none'; if (dx || dy) el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.22, 1, .36, 1)' });
  });
  /* o contexto do bot: a pesquisa */
  const fam = c.familia || i.crit.familia, n = [fam, ...i.notas].filter(Boolean);
  definirContexto({ id: 'pesquisa', tipo: 'pesquisa', rotulo: `Pesquisa${c.q ? ` «${c.q}»` : ''}${n.length ? ` · ${n.join(' · ')}` : ''}${c.equip ? ` · ${S.parque.equipamento(c.equip)?.codigo ?? ''}` : ''}${cmp().length ? ` · ${cmp().length} a comparar` : ''}`, pesquisa: { q: c.q, refs: cmp(), resultados: rs.slice(0, 8).map((r) => r.a.ref), sugestao: i.correcao } });
}
function pintarBarra(p: HTMLElement, c: Criterios): void {
  p.querySelectorAll<HTMLElement>('[data-p9-vista]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.p9Vista === c.vista)));
  const o = p.querySelector<HTMLSelectElement>('[data-p9-ordem]'); if (o) o.value = c.ordem;
  const campo = p.querySelector<HTMLInputElement>('[data-p9-q-campo]')!; if (document.activeElement !== campo) campo.value = c.q;
  p.querySelectorAll<HTMLElement>('[data-p9-modo]').forEach((b) => { const s = b.dataset.p9Modo === c.modo; b.setAttribute('aria-selected', String(s)); b.tabIndex = s ? 0 : -1; });
  const sel = p.querySelector<HTMLElement>('[data-p9-modo][aria-selected="true"]'), m = p.querySelector<HTMLElement>('.p9-modos__marca');
  if (sel && m) { m.style.setProperty('--x', `${sel.offsetLeft}px`); m.style.setProperty('--w', `${sel.offsetWidth}px`); }
}
function pintarExtra(p: HTMLElement, c: Criterios): void {
  const ex = p.querySelector<HTMLElement>('[data-p9-extra]')!;
  ex.dataset.modo = c.modo;
  ex.innerHTML = c.modo === 'equipamento' ? EquipmentSearch(c)
    : c.modo === 'assistida' ? ImageSearch()
    : c.modo === 'tecnica' ? `<div class="p9-tec"><div class="p9-tec__fam" role="group" aria-label="Família">${['Rolamentos', 'Vedantes', 'Lubrificantes', 'Correias'].map((f) => `<button type="button" class="g9-chip" data-p9-fam-rapida="${f}" aria-pressed="${(c.familia || interpretar(c.q).crit.familia) === f}">${f}</button>`).join('')}</div>
        <form class="p9-tec__med" data-p9-tec-med><span>Medidas em ${c.unidade === 'mm' ? 'mm' : 'polegadas'}</span>${(['d', 'D', 'B'] as const).map((k) => `<label><span>${k}</span><input inputmode="decimal" data-p9-tec="${k}" value="${emUnidade(c[k][0] !== null && c[k][0] === c[k][1] ? c[k][0] : null, c.unidade)}"></label>`).join('<b>×</b>')}<button type="submit" class="btn btn--sm">${L(ICONES.search, 'btn__icone')}<span class="btn__rotulo">Aplicar</span></button></form></div>` : '';
}

/* ---------- sugestões ---------- */
type Op = { g: string; html: string; fazer: (p: HTMLElement) => void };
let sugs: Op[] = [], ativa = -1;
function sugestoes(p: HTMLElement): void {
  const campo = p.querySelector<HTMLInputElement>('[data-p9-q-campo]')!, q = campo.value.trim(), caixa = p.querySelector<HTMLElement>('[data-p9-sug]')!;
  sugs = [];
  if (!q) [...new Set([...lerA<string>(K.recentes, [], localStorage), ...PESQUISAS_DEMO])].slice(0, 6).forEach((t) => sugs.push({ g: 'Pesquisas recentes', html: `${L(ICONES.history)}<span class="v9-op__t"><b>${esc(t)}</b></span>`, fazer: (pp) => aplicarQ(pp, t) }));
  else {
    const c = { ...VAZIO(), q };
    procurar(c).slice(0, 5).forEach((r) => sugs.push({ g: 'Produtos', html: `${azulejoPeca(imgDe(r.a), 'v9-op__img', r.a.ref)}<span class="v9-op__t"><b>${esc(r.a.fabricante)} ${marca(r.a.ref, q)}</b><small>${marca(r.a.designacao, q)}</small></span><span class="v9-op__fim"><span class="v9-disp v9-disp--${r.a.porto ? 'ok' : r.a.sacavem ? 'pouco' : 'sem'}"><i></i>${r.a.porto ? 'Hoje' : r.a.sacavem ? 'Amanhã' : 'Encomenda'}</span></span>`, fazer: (pp) => { fecharSug(pp); abrirQV(pp, r.a.ref); } }));
    S.catalogo.marcas().filter((m) => norm(m).startsWith(norm(q).split(' ')[0])).slice(0, 2).forEach((m) => sugs.push({ g: 'Marcas', html: `${L(ICONES.search)}<span class="v9-op__t"><b>${marca(m, q)}</b><small>Todas as referências ${esc(m)}</small></span>`, fazer: (pp) => { fecharSug(pp); desenhar(pp, { ...crit(), marcas: [m] }); } }));
    [...new Set(S.catalogo.todos().map(familiaDe))].filter((f) => norm(f).includes(norm(q).split(' ')[0]) && norm(q).length >= 3).slice(0, 2).forEach((f) => sugs.push({ g: 'Famílias', html: `${L(ICONES.packagePlus)}<span class="v9-op__t"><b>${marca(f, q)}</b><small>Filtrar pela família</small></span>`, fazer: (pp) => { fecharSug(pp); desenhar(pp, { ...crit(), familia: f }); } }));
    const i = interpretar(q); if (i.notas.length || i.correcao) sugs.push({ g: 'A pesquisa vai ler', html: `${L(ICONES.ruler)}<span class="v9-op__t"><b>${esc(i.correcao ?? q)}</b><small>${esc(i.notas.join(' · ') || 'Com a correção da escrita')}</small></span><kbd>Enter</kbd>`, fazer: (pp) => aplicarQ(pp, q) });
  }
  let g = ''; ativa = -1;
  caixa.innerHTML = sugs.map((o, k) => { const cab = o.g !== g ? `<p class="v9-op__grupo" role="presentation">${esc(o.g)}</p>` : ''; g = o.g; return `${cab}<div class="v9-op" role="option" id="p9-op-${k}" aria-selected="false" data-p9-op="${k}" style="--i:${k}">${o.html}</div>`; }).join('');
  const abrir = caixa.hidden; caixa.hidden = !sugs.length; campo.setAttribute('aria-expanded', String(!caixa.hidden));
  if (abrir && !caixa.hidden && !quieto()) { caixa.classList.remove('is-a-abrir'); void caixa.offsetWidth; caixa.classList.add('is-a-abrir'); }
}
function marca(t: string, q: string): string { const n = norm(t), w = norm(q).split(' ')[0]; const k = w ? n.indexOf(w) : -1; return k < 0 || n.length !== t.length ? esc(t) : `${esc(t.slice(0, k))}<mark>${esc(t.slice(k, k + w.length))}</mark>${esc(t.slice(k + w.length))}`; }
function fecharSug(p: HTMLElement): void { const c = p.querySelector<HTMLElement>('[data-p9-sug]'); if (c) c.hidden = true; p.querySelector('[data-p9-q-campo]')?.setAttribute('aria-expanded', 'false'); }
function aplicarQ(p: HTMLElement, q: string): void {
  fecharSug(p); const r = lerA<string>(K.recentes, [], localStorage).filter((x) => x !== q); if (q) gravar(K.recentes, [q, ...r].slice(0, 5), localStorage);
  const c = crit(); desenhar(p, { ...c, q, alternativaDe: '' });
}
/** tirar um filtro; os lidos na frase (q-…) saem da própria frase */
function tirar(c: Criterios, k: string): Criterios {
  const n = { ...c };
  if (k.startsWith('q-')) {
    const t = k.slice(2), i = interpretar(c.q);
    if (t === 'd' || t === 'D' || t === 'B') n.q = t === 'B' ? c.q.replace(/(\d+(?:[.,]\d+)?\s*[x×*]\s*\d+(?:[.,]\d+)?)\s*[x×*]\s*\d+(?:[.,]\d+)?/i, '$1') : c.q.replace(/\d+(?:[.,]\d+)?\s*[x×*]\s*\d+(?:[.,]\d+)?(?:\s*[x×*]\s*\d+(?:[.,]\d+)?)?/i, '');
    if (t === 'familia') n.q = c.q.replace(/rolamentos?|vedantes?|retentor(es)?|massas?|lubrificantes?|correias?|ferramentas?|tensor(es)?|bombas?/i, '');
    if (t === 'tmin') n.q = c.q.replace(/(resistentes? a )?altas? temperaturas?|calor/i, '');
    if (t === 'marcas') n.q = (i.crit.marcas ?? []).reduce((s, m) => s.replace(new RegExp(m, 'i'), ''), c.q);
    if (t === 'equip') n.q = c.q.replace(/(para o |do |da )?(equipamento|componentes)?\s*(da )?(linha\s*\d+|[a-z]-?\d{2,3})/i, '');
    if (t === 'soComprados') n.q = c.q.replace(/(que )?(já |ja )?comprei( anteriormente)?/i, '');
    if (t === 'alternativaDe') n.q = i.crit.alternativaDe ?? '';
    n.q = n.q.replace(/\s+/g, ' ').trim(); return n;
  }
  const [a, v] = k.split(':');
  if (v !== undefined && Array.isArray((n as Record<string, unknown>)[a])) { (n as Record<string, unknown>)[a] = ((n as unknown as Record<string, string[]>)[a]).filter((x) => x !== v); return n; }
  if (a === 'd' || a === 'D' || a === 'B') n[a] = [null, null]; else if (a === 'familia') n.familia = ''; else if (a === 'disp') n.disp = ''; else if (a === 'soEquip') n.soEquip = false; else if (a === 'soComprados') n.soComprados = false; else if (a === 'equip') n.equip = ''; else if (a === 'tmin') n.tmin = null; else if (a === 'alternativaDe') n.alternativaDe = ''; else if (a === 'marcas') n.marcas = [];
  return n;
}

/* ---------- detalhe rápido ---------- */
async function abrirQV(p: HTMLElement, ref: string): Promise<void> {
  const qv = p.querySelector<HTMLElement>('[data-p9-qv]')!, de = p.querySelector(`[data-p9-r="${CSS.escape(ref)}"] .p9-r__img, [data-p9-r="${CSS.escape(ref)}"] .p9-t__ref`);
  nomeVT(de, 'p9-peca');
  await vt(() => { nomeVT(de, ''); qv.innerHTML = ProductQuickView(ref); qv.hidden = false; qv.classList.add('is-aberto'); nomeVT(qv.querySelector('.p9-qv__img'), 'p9-peca'); });
  nomeVT(qv.querySelector('.p9-qv__img'), '');
  p.querySelectorAll('[data-p9-r]').forEach((r) => r.classList.toggle('is-visto', (r as HTMLElement).dataset.p9R === ref));
  qv.querySelector<HTMLElement>('[data-p9-qv-fechar]')?.focus({ preventScroll: true });
  const c = crit(); definirContexto({ id: 'pesquisa', tipo: 'pesquisa', rotulo: `Pesquisa${c.q ? ` «${c.q}»` : ''} · a ver ${ref}`, pesquisa: { q: c.q, refs: cmp().length ? cmp() : [ref], resultados: ultimos.slice(0, 8).map((r) => r.a.ref) } });
}
function fecharQV(p: HTMLElement): void {
  const qv = p.querySelector<HTMLElement>('[data-p9-qv]')!; if (qv.hidden) return;
  const ref = qv.querySelector('.p9-qv__t')?.textContent ?? '';
  qv.classList.remove('is-aberto'); window.setTimeout(() => { if (!qv.classList.contains('is-aberto')) { qv.hidden = true; qv.innerHTML = ''; } }, quieto() ? 0 : 240);
  p.querySelector<HTMLElement>(`[data-p9-r="${CSS.escape(ref)}"] [data-p9-ver]`)?.focus({ preventScroll: true });
}
function contasRel(qv: HTMLElement): void {
  const cs = [...qv.querySelectorAll<HTMLInputElement>('[data-p9-rel-ref]:checked')], t = cs.reduce((s, c) => s + Number(c.dataset.preco), 0);
  qv.querySelector('[data-p9-rel-total]')!.textContent = cs.length ? `${cs.length} ${cs.length === 1 ? 'escolhido' : 'escolhidos'} · ${euros(t)}` : 'Nenhum escolhido';
  const b = qv.querySelector<HTMLButtonElement>('[data-p9-rel-add]'); if (b) b.disabled = !cs.length;
}

/* ---------- comparar ---------- */
function marcarComparar(p: HTMLElement): void {
  const xs = cmp();
  p.querySelectorAll<HTMLInputElement>('[data-p9-comparar]').forEach((c) => { c.checked = xs.includes(c.dataset.p9Comparar!); c.closest('[data-p9-r]')?.classList.toggle('is-a-comparar', c.checked); });
  const barra = p.querySelector<HTMLElement>('[data-p9-cmpbarra]')!;
  barra.querySelector('[data-p9-cmpbarra-l]')!.innerHTML = xs.map((r) => { const a = S.catalogo.artigo(r); return a ? `<li data-p9-cmp-mini="${esc(r)}">${azulejoPeca(imgDe(a), 'p9-cmpbarra__az', r)}<span>${esc(r)}</span></li>` : ''; }).join('');
  barra.querySelector('[data-p9-cmpbarra-n]')!.textContent = xs.length < 2 ? 'Escolha mais um para comparar' : `${xs.length} artigos`;
  barra.querySelector<HTMLButtonElement>('[data-p9-cmp-abrir]')!.disabled = xs.length < 2;
  if (xs.length && barra.hidden) { barra.hidden = false; if (!quieto()) { barra.classList.remove('is-a-entrar'); void barra.offsetWidth; barra.classList.add('is-a-entrar'); } }
  if (!xs.length) barra.hidden = true;
}
function voar(de: Element | null, para: Element | null): void {
  if (!de || !para || quieto()) return;
  const a = de.getBoundingClientRect(), b = para.getBoundingClientRect(), cl = de.cloneNode(true) as HTMLElement;
  Object.assign(cl.style, { position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`, zIndex: '2147483000', pointerEvents: 'none', margin: '0' });
  document.body.append(cl);
  cl.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${b.width / a.width})`, opacity: .6 }], { duration: 520, easing: 'cubic-bezier(.22, 1, .36, 1)' }).finished.then(() => cl.remove(), () => cl.remove());
}
async function abrirComparador(p: HTMLElement): Promise<void> {
  const d = p.querySelector<HTMLDialogElement>('[data-p9-cmpjanela]')!, xs = cmp();
  const minis = xs.map((r) => p.querySelector(`[data-p9-cmp-mini="${CSS.escape(r)}"] .pc-img`));
  minis.forEach((m, i) => nomeVT(m, `p9c-${i}`));
  await vt(() => {
    minis.forEach((m) => nomeVT(m, ''));
    d.querySelector('[data-p9-cmp-c]')!.innerHTML = TechnicalComparator(xs, d.querySelector<HTMLInputElement>('[data-p9-so-dif]')!.checked);
    d.showModal(); d.querySelectorAll('.p9-cmp__img .pc-img').forEach((m, i) => nomeVT(m, `p9c-${i}`));
  });
  d.querySelectorAll('.p9-cmp__img .pc-img').forEach((m) => nomeVT(m, ''));
}
const contasCmp = (d: HTMLElement) => { const n = d.querySelectorAll('[data-p9-cmp-sel]:checked').length, b = d.querySelector<HTMLButtonElement>('[data-p9-cmp-add-sel]')!; b.disabled = !n; b.querySelector('.btn__rotulo')!.textContent = n ? `Adicionar ${n} ${n === 1 ? 'escolhido' : 'escolhidos'}` : 'Adicionar os escolhidos'; };

/* ---------- associar a um equipamento ---------- */
function menuAssociar(p: HTMLElement, b: HTMLElement): void {
  const m = p.querySelector<HTMLElement>('[data-p9-menu]')!, ref = b.dataset.p9Associar!, r = b.getBoundingClientRect();
  m.innerHTML = `<p class="p9-menu__t">Associar ${esc(ref)} a</p>${S.parque.lista().map((e) => `<button type="button" role="menuitem" data-p9-assoc-a="${esc(e.id)}" data-ref="${esc(ref)}">${L(e.carro ? ICONES.carFront : ICONES.wrench)}<span><b>${esc(e.nome)} ${esc(e.carro ? '' : e.codigo)}</b><small>${esc(e.carro ? e.codigo : e.linha)}</small></span></button>`).join('')}`;
  m.hidden = false; const h = m.offsetHeight, cima = r.bottom + 6 + h > window.innerHeight - 8;
  Object.assign(m.style, { left: `${Math.max(8, Math.min(r.left, window.innerWidth - 300))}px`, top: `${cima ? Math.max(8, r.top - 6 - h) : r.bottom + 6}px` });
  /* um antepassado com transform muda a referência do position: fixed — compensa-se o desvio medido */
  const q = m.getBoundingClientRect(), dx = q.left - parseFloat(m.style.left), dy = q.top - parseFloat(m.style.top);
  if (dx || dy) Object.assign(m.style, { left: `${parseFloat(m.style.left) - dx}px`, top: `${parseFloat(m.style.top) - dy}px` });
  m.querySelector<HTMLElement>('button')?.focus();
}
const fecharMenu = (p: HTMLElement) => { const m = p.querySelector<HTMLElement>('[data-p9-menu]'); if (m) m.hidden = true; };
function aviso(p: HTMLElement, t: string): void { const s = p.querySelector('[data-mt-aviso]'); if (s) s.textContent = t; }

/* ---------- armar e eventos ---------- */
function armar(): void {
  const p = vivo(); if (!p || p.dataset.p9Pronto) return; p.dataset.p9Pronto = '1';
  const est = p.querySelector<HTMLElement>('main')!.dataset.estado;
  const c = est === 'vazio' ? { ...VAZIO(), q: 'rolamento 17x47x14' } : crit();
  pintarExtra(p, c);
  if (est === 'carga' || est === 'erro') { pintarBarra(p, c); return; }
  desenhar(p, c, 'nada');
}
export function iniciar(): void {
  let pedido = 0;
  new MutationObserver(() => { if (!pedido) pedido = requestAnimationFrame(() => { pedido = 0; armar(); }); }).observe(document.body, { childList: true, subtree: true });
  ['romafe:versao', 'romafe:ecra'].forEach((e) => document.addEventListener(e, () => requestAnimationFrame(armar)));
  requestAnimationFrame(armar);
  /* voltar ao ecrã (vindo do Catálogo, da Garagem…): relê os critérios da sessão */
  document.addEventListener('romafe:mostrado', () => requestAnimationFrame(() => { const p = vivo(); if (!p?.dataset.p9Pronto || p.querySelector<HTMLElement>('main')!.dataset.estado) return; const c = crit(); pintarExtra(p, c); desenhar(p, c, 'nada'); }));

  document.addEventListener('input', (ev) => { const t = ev.target as HTMLElement, p = t.closest<HTMLElement>('.portal--p9'); if (!p || !t.matches('[data-p9-q-campo]')) return; if (semAbrir) { semAbrir = false; return; } sugestoes(p); });
  document.addEventListener('focusin', (ev) => { const t = ev.target as HTMLElement, p = t.closest<HTMLElement>('.portal--p9'); if (p && t.matches('[data-p9-q-campo]')) sugestoes(p); });
  document.addEventListener('focusout', (ev) => { const t = ev.target as HTMLElement, p = t.closest<HTMLElement>('.portal--p9'); if (!p || !t.closest('[data-p9-form]')) return; window.setTimeout(() => { if (!p.querySelector('[data-p9-form]')!.contains(document.activeElement)) fecharSug(p); }, 120); });
  document.addEventListener('submit', (ev) => {
    const f = ev.target as HTMLElement, p = f.closest<HTMLElement>('.portal--p9'); if (!p) return;
    if (f.matches('[data-p9-form]')) { ev.preventDefault(); if (ativa >= 0 && sugs[ativa]) { sugs[ativa].fazer(p); return; } aplicarQ(p, p.querySelector<HTMLInputElement>('[data-p9-q-campo]')!.value.trim()); return; }
    if (f.matches('[data-p9-tec-med]')) { ev.preventDefault(); const c = crit(), v = (k: string) => { const x = Number(f.querySelector<HTMLInputElement>(`[data-p9-tec="${k}"]`)!.value.replace(',', '.')); return x ? (c.unidade === 'pol' ? x * 25.4 : x) : null; }; const n = { ...c }; (['d', 'D', 'B'] as const).forEach((k) => { const x = v(k); n[k] = [x, x]; }); desenhar(p, n); return; }
    if (f.matches('[data-p9-id-ref]')) { ev.preventDefault(); aplicarQ(p, f.querySelector<HTMLInputElement>('[data-p9-id-cod]')!.value.trim()); return; }
    if (f.matches('[data-p9-id-med]')) { ev.preventDefault(); const g = (k: string) => f.querySelector<HTMLInputElement>(`[data-p9-id-${k}]`)!.value.trim(); aplicarQ(p, [g('d'), g('D'), g('B')].filter(Boolean).join('x')); p.querySelector('[data-p9-res]')?.scrollIntoView({ behavior: quieto() ? 'auto' : 'smooth', block: 'start' }); }
  });
  document.addEventListener('change', (ev) => {
    const t = ev.target as HTMLInputElement, p = t.closest<HTMLElement>('.portal--p9'); if (!p) return;
    const c = crit();
    if (t.matches('[data-p9-familia]')) { desenhar(p, { ...c, familia: t.value, vedacao: [], folga: [], material: [], perfil: [] }); pintarExtra(p, crit()); return; }
    if (t.matches('[data-p9-fac]')) { const k = t.dataset.p9Fac as 'vedacao' | 'folga' | 'material' | 'perfil' | 'marcas'; const set = new Set(c[k]); if (t.checked) set.add(t.value); else set.delete(t.value); desenhar(p, { ...c, [k]: [...set] }); return; }
    if (t.matches('[data-p9-int]')) { const [k, i] = t.dataset.p9Int!.split(':') as ['d' | 'D' | 'B', string]; const x = t.value.trim() ? Number(t.value.replace(',', '.')) : null; const v = x === null || Number.isNaN(x) ? null : c.unidade === 'pol' ? x * 25.4 : x; const iv = [...c[k]] as Criterios['d']; iv[Number(i)] = v; desenhar(p, { ...c, [k]: iv }); return; }
    if (t.matches('[data-p9-disp]')) { desenhar(p, { ...c, disp: t.value as Criterios['disp'] }); return; }
    if (t.matches('[data-p9-tmin]')) { desenhar(p, { ...c, tmin: t.checked ? 150 : null }); return; }
    if (t.matches('[data-p9-so-equip]')) { desenhar(p, { ...c, soEquip: t.checked }); return; }
    if (t.matches('[data-p9-so-comprados]')) { desenhar(p, { ...c, soComprados: t.checked }); return; }
    if (t.matches('[data-p9-ordem]')) { desenhar(p, { ...c, ordem: (t as unknown as HTMLSelectElement).value as Criterios['ordem'] }); return; }
    if (t.matches('[data-p9-comparar]')) {
      let xs = cmp(); const r = t.dataset.p9Comparar!;
      if (t.checked) { if (xs.length >= 4) { t.checked = false; aviso(p, 'Compare até quatro artigos.'); return; } xs = [...xs, r]; } else xs = xs.filter((x) => x !== r);
      gravar(K.cmp, xs); marcarComparar(p);
      if (t.checked) voar(t.closest('[data-p9-r]')?.querySelector('.pc-img') ?? null, p.querySelector(`[data-p9-cmp-mini="${CSS.escape(r)}"]`));
      const cc = crit(); definirContexto({ id: 'pesquisa', tipo: 'pesquisa', rotulo: `Pesquisa${cc.q ? ` «${cc.q}»` : ''}${xs.length ? ` · ${xs.length} a comparar` : ''}`, pesquisa: { q: cc.q, refs: xs, resultados: ultimos.slice(0, 8).map((x) => x.a.ref) } });
      return;
    }
    if (t.matches('[data-p9-so-dif]')) { const d = p.querySelector<HTMLElement>('[data-p9-cmpjanela]')!; d.querySelector('[data-p9-cmp-c]')!.innerHTML = TechnicalComparator(cmp(), t.checked); contasCmp(d); return; }
    if (t.matches('[data-p9-cmp-sel]')) { contasCmp(p.querySelector<HTMLElement>('[data-p9-cmpjanela]')!); return; }
    if (t.matches('[data-p9-rel-ref]')) { contasRel(t.closest<HTMLElement>('[data-p9-qv]')!); return; }
    if (t.matches('[data-p9-id-foto]')) {
      const f = t.files?.[0]; if (!f) return; const pv = p.querySelector<HTMLElement>('[data-p9-id-previa]')!, img = pv.querySelector<HTMLImageElement>('img')!, cap = pv.querySelector('figcaption')!;
      img.src = URL.createObjectURL(f); pv.hidden = false;
      type TD = { detect(i: ImageBitmapSource): Promise<{ rawValue: string }[]> };
      const Det = (window as unknown as { TextDetector?: new () => TD }).TextDetector;
      if (!Det) { cap.textContent = 'Este navegador não lê texto em fotografias. Escreva a referência que vê na etiqueta, ou envie a fotografia à equipa comercial.'; p.querySelector<HTMLInputElement>('[data-p9-id-cod]')?.focus(); return; }
      cap.textContent = 'A ler o texto da etiqueta…';
      void img.decode().then(() => new Det().detect(img)).then((ls) => { const cand = ls.map((l) => l.rawValue).find((l) => S.catalogo.todos().some((a) => norm(l).replace(/ /g, '').includes(norm(a.ref).replace(/ /g, '')))) ?? ls[0]?.rawValue ?? ''; const i = p.querySelector<HTMLInputElement>('[data-p9-id-cod]')!; i.value = cand; cap.textContent = cand ? `Lido na etiqueta: «${cand}». Confirme antes de procurar.` : 'Não se leu texto. Escreva a referência ou envie à equipa comercial.'; i.focus(); }).catch(() => { cap.textContent = 'Não foi possível ler a fotografia. Escreva a referência ou envie à equipa comercial.'; });
    }
  });
  document.addEventListener('keydown', (ev) => {
    const p = vivo(); if (!p) return; const t = ev.target as HTMLElement;
    if (t.matches('[data-p9-q-campo]')) {
      const caixa = p.querySelector<HTMLElement>('[data-p9-sug]')!;
      if ((ev.key === 'ArrowDown' || ev.key === 'ArrowUp') && sugs.length) { ev.preventDefault(); if (caixa.hidden) sugestoes(p); ativa = (ativa + (ev.key === 'ArrowDown' ? 1 : -1) + sugs.length) % sugs.length; caixa.querySelectorAll('[data-p9-op]').forEach((o, k) => o.setAttribute('aria-selected', String(k === ativa))); t.setAttribute('aria-activedescendant', `p9-op-${ativa}`); const el = caixa.querySelector<HTMLElement>(`#p9-op-${ativa}`); if (el) { if (el.offsetTop < caixa.scrollTop) caixa.scrollTop = el.offsetTop - 6; else if (el.offsetTop + el.offsetHeight > caixa.scrollTop + caixa.clientHeight) caixa.scrollTop = el.offsetTop + el.offsetHeight - caixa.clientHeight + 6; } return; }
      if (ev.key === 'Escape') { ev.stopPropagation(); if (!caixa.hidden) { ev.preventDefault(); fecharSug(p); } else semAbrir = true; return; }
    }
    if (t.matches('[data-p9-modo]') && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft')) { ev.preventDefault(); ev.stopPropagation(); const bs = [...p.querySelectorAll<HTMLElement>('[data-p9-modo]')], i = bs.indexOf(t), j = (i + (ev.key === 'ArrowRight' ? 1 : -1) + bs.length) % bs.length; bs[j].click(); bs[j].focus(); return; }
    if (ev.key === 'Escape') { const m = p.querySelector<HTMLElement>('[data-p9-menu]'); if (m && !m.hidden) { fecharMenu(p); return; } if (!p.querySelector<HTMLElement>('[data-p9-qv]')!.hidden && !p.querySelector('.v9-bot__painel.is-aberto')) { fecharQV(p); } }
  }, true);
  document.addEventListener('click', (ev) => {
    const t = ev.target as HTMLElement, p = t.closest<HTMLElement>('.portal--p9'); if (!p) return;
    let b: HTMLElement | null; const c = crit();
    if (!t.closest('[data-p9-menu], [data-p9-associar]')) fecharMenu(p);
    if ((b = t.closest('[data-p9-op]'))) { sugs[Number(b.dataset.p9Op)]?.fazer(p); return; }
    if ((b = t.closest('[data-p9-modo]'))) { const m = b.dataset.p9Modo as Modo; if (m === c.modo) return; gravar(K.c, { ...c, modo: m }); void vt(() => { pintarExtra(p, { ...c, modo: m }); pintarBarra(p, { ...c, modo: m }); }); return; }
    if ((b = t.closest('[data-p9-vista]'))) { desenhar(p, { ...c, vista: b.dataset.p9Vista as Vista }, 'vt'); return; }
    if ((b = t.closest('[data-p9-unidade]'))) { desenhar(p, { ...c, unidade: b.dataset.p9Unidade as Criterios['unidade'] }, 'nada'); pintarExtra(p, crit()); return; }
    if ((b = t.closest('[data-p9-tirar]'))) { desenhar(p, tirar(c, b.dataset.p9Tirar!)); pintarExtra(p, crit()); return; }
    if (t.closest('[data-p9-limpar]')) { desenhar(p, { ...VAZIO(), modo: c.modo, vista: c.vista }); pintarExtra(p, crit()); return; }
    if ((b = t.closest('[data-p9-q]'))) { aplicarQ(p, b.dataset.p9Q!); return; }
    if ((b = t.closest('[data-p9-fam-rapida]'))) { const f = b.dataset.p9FamRapida!; desenhar(p, { ...c, familia: c.familia === f ? '' : f }); pintarExtra(p, crit()); return; }
    if ((b = t.closest('[data-p9-equip]'))) { const e = b.dataset.p9Equip!; const n = { ...c, equip: c.equip === e ? '' : e }; desenhar(p, n); pintarExtra(p, n); return; }
    if ((b = t.closest('[data-p9-ver]'))) { void abrirQV(p, b.dataset.p9Ver!); return; }
    if (t.closest('[data-p9-qv-fechar]')) { fecharQV(p); return; }
    if ((b = t.closest<HTMLButtonElement>('[data-p9-rel-add]'))) {
      const qv = b.closest<HTMLElement>('[data-p9-qv]')!, refs = [...qv.querySelectorAll<HTMLInputElement>('[data-p9-rel-ref]:checked')].map((x) => x.dataset.p9RelRef!);
      const r = b.querySelector('.btn__rotulo')!; (b as HTMLButtonElement).disabled = true; r.textContent = 'A adicionar…';
      void import('./carrinho').then((cr) => Promise.all(refs.map((x) => cr.adicionar(x, 1)))).then((oks) => { const n = oks.filter(Boolean).length; r.textContent = `${n} no carrinho`; b!.classList.add('is-feito'); aviso(p, `${n} artigos no carrinho.`); window.setTimeout(() => { b!.classList.remove('is-feito'); r.textContent = 'Adicionar os escolhidos'; contasRel(qv); }, 2200); });
      return;
    }
    if (t.closest('[data-p9-cmp-limpar]')) { gravar(K.cmp, []); marcarComparar(p); return; }
    if (t.closest('[data-p9-cmp-abrir]')) { void abrirComparador(p); return; }
    if (t.closest('[data-p9-cmp-fechar]')) { p.querySelector<HTMLDialogElement>('[data-p9-cmpjanela]')!.close(); return; }
    if ((b = t.closest('[data-p9-cmp-tirar]'))) { const xs = cmp().filter((x) => x !== b!.dataset.p9CmpTirar); gravar(K.cmp, xs); marcarComparar(p); const d = p.querySelector<HTMLDialogElement>('[data-p9-cmpjanela]')!; if (xs.length < 2) d.close(); else d.querySelector('[data-p9-cmp-c]')!.innerHTML = TechnicalComparator(xs, d.querySelector<HTMLInputElement>('[data-p9-so-dif]')!.checked); return; }
    if ((b = t.closest<HTMLButtonElement>('[data-p9-cmp-add-sel]'))) { const d = b.closest<HTMLElement>('dialog')!, refs = [...d.querySelectorAll<HTMLInputElement>('[data-p9-cmp-sel]:checked')].map((x) => x.dataset.p9CmpSel!); void import('./carrinho').then((cr) => Promise.all(refs.map((x) => cr.adicionar(x, 1)))).then((oks) => { const n = oks.filter(Boolean).length; b!.querySelector('.btn__rotulo')!.textContent = `${n} no carrinho`; b!.classList.add('is-feito'); window.setTimeout(() => { b!.classList.remove('is-feito'); contasCmp(d); }, 2000); }); return; }
    if ((b = t.closest('[data-p9-associar]'))) { menuAssociar(p, b); return; }
    if ((b = t.closest('[data-p9-assoc-a]'))) { const ref = b.dataset.ref!, e = S.parque.equipamento(b.dataset.p9AssocA!)!; associar(ref, e.id); fecharMenu(p); aviso(p, `${ref} associado ao ${e.nome} ${e.codigo}.`); desenhar(p, crit(), 'nada'); const qv = p.querySelector<HTMLElement>('[data-p9-qv]')!; if (!qv.hidden) qv.innerHTML = ProductQuickView(ref); return; }
    if ((b = t.closest('[data-p9-ver-equip]'))) { gravar('goparts:g9:aberto', { id: b.dataset.p9VerEquip, aba: 'geral' }); mostrar('garagem'); return; }
    if ((b = t.closest('[data-p9-equip-comp]'))) { fecharQV(p); const n = { ...c, modo: 'equipamento' as Modo, equip: b.dataset.p9EquipComp!, q: '', familia: '' }; desenhar(p, n, 'vt'); pintarExtra(p, n); return; }
    if ((b = t.closest('[data-p9-compras]'))) { definirContexto({ id: b.dataset.p9Compras!, tipo: 'equipamento', rotulo: `${S.parque.equipamento(b.dataset.p9Compras!)?.nome} ${S.parque.equipamento(b.dataset.p9Compras!)?.codigo}` }); const fab = p.querySelector<HTMLElement>('[data-v9-bot-fab]')!; if (fab.getAttribute('aria-expanded') !== 'true') fab.click(); window.setTimeout(() => p.querySelector<HTMLElement>('[data-v9-bot-acao="eq-compras"]')?.click(), 60); return; }
    if ((b = t.closest('[data-p9-aplicar]'))) { const q = b.dataset.p9Aplicar!; aplicarQ(p, q); b.closest('li')?.insertAdjacentHTML('beforeend', '<small class="v9-msg__nota">Aplicado à pesquisa.</small>'); return; }
    if (t.closest('[data-p9-assistida]')) { gravar(K.c, { ...c, modo: 'assistida' }); pintarExtra(p, { ...c, modo: 'assistida' }); pintarBarra(p, { ...c, modo: 'assistida' }); const fab = p.querySelector<HTMLElement>('[data-v9-bot-fab]')!; if (fab.getAttribute('aria-expanded') !== 'true') fab.click(); window.setTimeout(() => p.querySelector<HTMLElement>('[data-v9-bot-acao="p-encontrar"]')?.click(), 60); return; }
    if (t.closest('[data-p9-id-comercial]')) { const ok = p.querySelector<HTMLElement>('[data-p9-id-ok]'); const txt = `Pedido de identificação preparado${c.q ? ` com «${c.q}»` : ''}${p.querySelector<HTMLElement>('[data-p9-id-previa]:not([hidden])') ? ' e a fotografia' : ''}. Nesta demonstração não é enviado: em produção segue para a equipa comercial, que responde por telefone ou email.`; if (ok) { ok.hidden = false; ok.textContent = txt; } aviso(p, txt); if (!ok) { gravar(K.c, { ...c, modo: 'assistida' }); pintarExtra(p, { ...c, modo: 'assistida' }); pintarBarra(p, { ...c, modo: 'assistida' }); const o2 = p.querySelector<HTMLElement>('[data-p9-id-ok]'); if (o2) { o2.hidden = false; o2.textContent = txt; } } return; }
    if (t.closest('[data-p9-ir="pesquisa-v2"]')) { mostrar('pesquisa'); return; }
    if (t.closest('[data-p9-tentar]')) { delete p.querySelector<HTMLElement>('main')!.dataset.estado; desenhar(p, crit()); return; }
    if (!t.closest('[data-p9-form]')) fecharSug(p);
  });
}
