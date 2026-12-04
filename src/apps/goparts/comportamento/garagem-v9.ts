/* =========================================================
   PEÇA A PEÇA — Garagem V9: o que mexe (2 dez. 2026). Ver portal/v9/garagem-v9.ts.
   - A barra: filtrar, agrupar, só favoritos e as três vistas; trocar de vista é uma transição (View Transitions,
     quando o navegador as tem). As escolhas ficam na sessão.
   - O detalhe abre no sítio: a «fotografia» do cartão passa para o painel (view-transition-name), e volta ao fechar
     (botão, Esc). As abas: setas esquerda/direita; o painel muda com um esvanecer curto.
   - Escolher um componente (na lista, no mapa, nas zonas ou nos filtros das recomendações) acende-o em todo o lado
     e passa ao bot como contexto («A consultar: …»).
   - Lista de peças: escolhas (à mão ou pelos atalhos), quantidades, total e disponibilidade; «Adicionar ao carrinho»
     de uma vez; guardar a lista (no navegador) e voltar a escolhê-la; apagar pede confirmação.
   - Mapa: os fios desenham-se a partir dos nós (SVG), recolher/abrir um grupo, escolher um nó mostra o artigo.
   - Histórico: repetir uma compra, abrir o pedido, associar uma compra sem equipamento.
   Com «reduzir movimento» ou «Desligar animações», sem transições: tudo no sítio.
   ========================================================= */
import * as carrinho from './carrinho';
import { mostrar } from '../../../comum/ecras';
import { definirContexto, rotuloDe } from './v9';
import { servicosDemo as S, marcarFavorito } from '../portal/v9/servicos';
import { EquipmentExplorer, EquipmentDetail, abaHtml, comparacao, infoNo, listasHtml, refsDoPreset, type Filtros, type Aba, type Agrupar, type Vista, type ListaG9, type TipoNo } from '../portal/v9/garagem-v9';
import { euros } from '../portal/v9/componentes';

const quieto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.animacoes === 'nao';
const vivo = () => document.querySelector<HTMLElement>('.ecra:not([hidden]) > .versao:not([hidden]) .portal--g9');
const lerS = <T,>(k: string, d: T, s: Storage = sessionStorage): T => { try { const v = s.getItem(k); return v ? JSON.parse(v) as T : d; } catch { return d; } };
const gravar = (k: string, v: unknown, s: Storage = sessionStorage) => { try { s.setItem(k, JSON.stringify(v)); } catch { /* fica na página */ } };
const K = { filtros: 'goparts:g9:filtros', aberto: 'goparts:g9:aberto', listas: 'goparts:g9:listas' };
type Aberto = { id: string; aba: Aba; sel?: string } | null;

/* (3 dez.) sem a barra de organizar: a garagem é só a das viaturas, sempre na grelha (ignora vistas guardadas) */
const filtros = (): Filtros => ({ agrupar: 'instalacao', vista: 'grelha', favoritos: false, texto: '' });
function transicao(fazer: () => void): Promise<void> {
  const d = document as Document & { startViewTransition?: (f: () => void) => { finished: Promise<void> } };
  if (quieto() || !d.startViewTransition) { fazer(); return Promise.resolve(); }
  return d.startViewTransition(fazer).finished.catch(() => undefined);
}

/* ---------- a vista geral ---------- */
function pintarBarra(p: HTMLElement, f: Filtros): void {
  p.querySelectorAll<HTMLElement>('[data-g9-agrupar]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.g9Agrupar === f.agrupar)));
  p.querySelectorAll<HTMLElement>('[data-g9-vista]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.g9Vista === f.vista)));
  p.querySelector('[data-g9-favoritos]')?.setAttribute('aria-pressed', String(f.favoritos));
  const ag = p.querySelector<HTMLElement>('.g9-seg:not(.g9-seg--vista)'); if (ag) ag.hidden = f.vista === 'hierarquia';
  const i = p.querySelector<HTMLInputElement>('[data-g9-filtro]'); if (i && i.value !== f.texto) i.value = f.texto;
  /* a frota (os lugares da v3) só na grelha por instalação, sem filtros: nas outras vistas as viaturas vão com o resto */
  const fr = p.querySelector<HTMLElement>('[data-g9-frota]'); if (fr) fr.hidden = !(f.vista === 'grelha' && f.agrupar === 'instalacao' && !f.favoritos && !f.texto);
}
function desenhar(p: HTMLElement, f: Filtros, anima = true): void {
  gravar(K.filtros, f);
  const ex = p.querySelector<HTMLElement>('[data-g9-explorador]')!;
  const fazer = () => { ex.innerHTML = EquipmentExplorer(f); ex.dataset.vista = f.vista; pintarBarra(p, f); };
  if (anima) void transicao(fazer); else fazer();
}

/* ---------- o detalhe ---------- */
const nomeVT = (el: Element | null, n: string) => { if (el) (el as HTMLElement).style.viewTransitionName = n; };
async function abrir(p: HTMLElement, id: string, aba: Aba = 'geral', sel?: string, de?: HTMLElement): Promise<void> {
  const e = S.parque.equipamento(id); if (!e) return;
  gravar(K.aberto, { id, aba, sel });
  definirContexto({ id, rotulo: rotuloDe(id), ref: sel });
  const geral = p.querySelector<HTMLElement>('[data-g9-geral]')!, det = p.querySelector<HTMLElement>('[data-g9-detalhe]')!;
  const origem = de?.closest('[data-g9-equip]')?.querySelector('[data-g9-foto]') ?? p.querySelector(`[data-g9-explorador] [data-g9-foto="${CSS.escape(id)}"]`);
  nomeVT(origem, 'g9-foto');
  await transicao(() => {
    nomeVT(origem, '');
    det.innerHTML = EquipmentDetail(e, aba, sel); det.hidden = false; geral.hidden = true;
    nomeVT(det.querySelector('.g9-det__media'), 'g9-foto');
    marcarAba(det);
  });
  nomeVT(det.querySelector('.g9-det__media'), '');
  window.scrollTo({ top: 0 }); p.closest('.ecra')?.scrollTo?.({ top: 0 });
  det.querySelector<HTMLElement>('.g9-det__t')?.setAttribute('tabindex', '-1'); det.querySelector<HTMLElement>('.g9-det__t')?.focus({ preventScroll: true });
  depoisDeAba(p);
}
async function fechar(p: HTMLElement): Promise<void> {
  const det = p.querySelector<HTMLElement>('[data-g9-detalhe]')!, geral = p.querySelector<HTMLElement>('[data-g9-geral]')!;
  if (det.hidden) return;
  const id = det.querySelector<HTMLElement>('[data-g9-det]')?.dataset.g9Det ?? '';
  gravar(K.aberto, null);
  nomeVT(det.querySelector('.g9-det__media'), 'g9-foto');
  await transicao(() => {
    nomeVT(det.querySelector('.g9-det__media'), '');
    det.hidden = true; det.innerHTML = ''; geral.hidden = false;
    desenhar(p, filtros(), false);
    nomeVT(p.querySelector(`[data-g9-explorador] [data-g9-foto="${CSS.escape(id)}"]`), 'g9-foto');
  });
  const alvo = p.querySelector<HTMLElement>(`[data-g9-explorador] [data-g9-foto="${CSS.escape(id)}"]`);
  nomeVT(alvo, '');
  const b = p.querySelector<HTMLElement>(`[data-g9-explorador] [data-g9-abrir="${CSS.escape(id)}"]`); b?.scrollIntoView({ block: 'center' }); b?.focus({ preventScroll: true });
}
const aberto = () => lerS<Aberto>(K.aberto, null);
function marcarAba(det: HTMLElement): void {
  const sel = det.querySelector<HTMLElement>('.g9-aba[aria-selected="true"]'), m = det.querySelector<HTMLElement>('.g9-abas__marca');
  if (sel && m) { m.style.setProperty('--x', `${sel.offsetLeft}px`); m.style.setProperty('--w', `${sel.offsetWidth}px`); }
}
function mudarAba(p: HTMLElement, aba: Aba, foco = false): void {
  const a = aberto(); if (!a) return; const e = S.parque.equipamento(a.id)!;
  gravar(K.aberto, { ...a, aba });
  const det = p.querySelector<HTMLElement>('[data-g9-detalhe]')!, painel = det.querySelector<HTMLElement>('[data-g9-painel]')!;
  det.querySelectorAll<HTMLElement>('[data-g9-aba]').forEach((b) => { const s = b.dataset.g9Aba === aba; b.setAttribute('aria-selected', String(s)); b.tabIndex = s ? 0 : -1; if (s && foco) b.focus(); });
  painel.setAttribute('aria-labelledby', `g9-aba-${aba}`);
  marcarAba(det);
  painel.classList.remove('is-a-entrar'); void painel.offsetWidth;
  painel.innerHTML = abaHtml(e, aba, a.sel); if (!quieto()) painel.classList.add('is-a-entrar');
  depoisDeAba(p);
}
function escolherComp(p: HTMLElement, ref: string): void {
  const a = aberto(); if (!a) return;
  const sel = ref && a.sel !== ref ? ref : undefined;
  gravar(K.aberto, { ...a, sel });
  definirContexto({ id: a.id, rotulo: rotuloDe(a.id), ref: sel });
  const det = p.querySelector<HTMLElement>('[data-g9-detalhe]')!;
  /* nas recomendações e na visão geral, o conteúdo muda com o componente; na lista e no mapa, só se acende */
  if (a.aba === 'recomendacoes' || a.aba === 'geral') { const painel = det.querySelector<HTMLElement>('[data-g9-painel]')!; painel.innerHTML = abaHtml(S.parque.equipamento(a.id)!, a.aba, sel); depoisDeAba(p); return; }
  det.querySelectorAll<HTMLElement>('[data-g9-linha]').forEach((l) => l.classList.toggle('is-sel', l.dataset.g9Linha === sel));
  det.querySelectorAll<HTMLElement>('.g9-no[data-g9-tipo="associado"]').forEach((n) => n.classList.toggle('is-sel', n.dataset.g9Ref === sel));
  if (a.aba === 'mapa') acenderMapa(det, sel);
}

/* ---------- a lista de peças e a encomenda rápida ---------- */
function contas(pl: HTMLElement): void {
  const ls = [...pl.querySelectorAll<HTMLElement>('[data-g9-linha]')], sel = ls.filter((l) => l.querySelector<HTMLInputElement>('[data-g9-sel]')!.checked);
  let total = 0, un = 0, sem = 0, amanha = 0;
  ls.forEach((l) => { const q = Number(l.querySelector('[data-v9-qtd-v]')!.textContent), pr = Number(l.dataset.preco); l.querySelector('[data-g9-total-l]')!.textContent = pr ? euros(pr * q) : '—'; });
  sel.forEach((l) => { const q = Number(l.querySelector('[data-v9-qtd-v]')!.textContent), pr = Number(l.dataset.preco); total += pr * q; un += q; const d = S.stock.disponibilidade(l.dataset.g9Linha!); if (!d.porto && !d.sacavem) sem++; else if (!d.porto) amanha++; l.classList.add('is-escolhida'); });
  ls.filter((l) => !sel.includes(l)).forEach((l) => l.classList.remove('is-escolhida'));
  pl.querySelector('[data-g9-qo-n]')!.textContent = sel.length ? `${sel.length} ${sel.length === 1 ? 'componente' : 'componentes'} · ${un} un.` : 'Nenhum componente escolhido';
  const t = pl.querySelector<HTMLElement>('[data-g9-qo-total]')!; t.textContent = euros(total);
  pl.querySelector('[data-g9-qo-disp]')!.textContent = !sel.length ? '' : sem ? `${sem} por encomenda (3 a 5 dias)` : amanha ? `${amanha} de Sacavém, amanhã` : 'Tudo sai hoje do Porto';
  pl.querySelectorAll<HTMLButtonElement>('[data-g9-encomendar], [data-g9-guardar]').forEach((b) => { b.disabled = !sel.length; });
  const add = pl.querySelector<HTMLElement>('[data-g9-encomendar] .btn__rotulo'); if (add && !add.closest('.is-feito')) add.textContent = sel.length ? `Adicionar ${un} ${un === 1 ? 'unidade' : 'unidades'} ao carrinho` : 'Adicionar ao carrinho';
}
const linhasEscolhidas = (pl: HTMLElement) => [...pl.querySelectorAll<HTMLElement>('[data-g9-linha]')].filter((l) => l.querySelector<HTMLInputElement>('[data-g9-sel]')!.checked).map((l) => ({ ref: l.dataset.g9Linha!, qtd: Number(l.querySelector('[data-v9-qtd-v]')!.textContent) }));
const listas = () => lerS<ListaG9[]>(K.listas, [], localStorage);
function pintarListas(pl: HTMLElement): void { const id = pl.dataset.g9Pl!; pl.querySelector<HTMLElement>('[data-g9-listas]')!.innerHTML = listasHtml(listas().filter((l) => l.equip === id)); }
async function adicionarVarios(b: HTMLButtonElement, ls: { ref: string; qtd: number }[]): Promise<void> {
  const r = b.querySelector('.btn__rotulo')!, antes = r.textContent; b.disabled = true; r.textContent = 'A adicionar…';
  const n = (await Promise.all(ls.map((l) => carrinho.adicionar(l.ref, l.qtd)))).filter(Boolean).length;
  r.textContent = n ? `${n} ${n === 1 ? 'artigo' : 'artigos'} no carrinho` : 'Não foi possível adicionar'; b.classList.toggle('is-feito', !!n);
  const s = b.closest('.portal')?.querySelector('[data-mt-aviso]'); if (s) s.textContent = r.textContent;
  window.setTimeout(() => { b.classList.remove('is-feito'); r.textContent = antes; b.disabled = false; const pl = b.closest<HTMLElement>('[data-g9-pl]'); if (pl) contas(pl); }, 2400);
}

/* ---------- o mapa ---------- */
const fiosRO = new WeakMap<HTMLElement, ResizeObserver>();
export function desenharFios(tela: HTMLElement, anima: boolean): void {
  /* posições pelos offsets (não mudam com os transform das entradas dos nós): nó → célula → tela */
  const svg = tela.querySelector<SVGSVGElement>('[data-g9-fios]')!, W = tela.scrollWidth, H = tela.scrollHeight;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', String(W)); svg.setAttribute('height', String(H));
  const caixa = (n: HTMLElement) => { let x = 0, y = 0, e: HTMLElement | null = n; while (e && e !== tela) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent as HTMLElement | null; } return { x, y, w: n.offsetWidth, h: n.offsetHeight }; };
  const caminhos: string[] = [];
  tela.querySelectorAll<HTMLElement>('.g9-no[data-g9-pai]').forEach((n, i) => {
    if (n.closest('.is-recolhido')) return;
    const pai = tela.querySelector<HTMLElement>(`[data-g9-no="${CSS.escape(n.dataset.g9Pai!)}"]`); if (!pai) return;
    const a = caixa(pai), b = caixa(n);
    const x1 = a.x + a.w, y1 = a.y + a.h / 2, x2 = b.x, y2 = b.y + b.h / 2, mx = (x1 + x2) / 2;
    const tipo = n.dataset.g9Tipo ?? 'grupo';
    caminhos.push(`<path class="g9-fio g9-fio--${tipo}${anima ? ' is-a-desenhar' : ''}" style="--i:${i}" pathLength="1" data-de="${pai.dataset.g9No}" data-para="${n.dataset.g9No}" d="M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}"/>`);
  });
  svg.innerHTML = caminhos.join('');
}
function acenderMapa(det: HTMLElement, ref?: string): void {
  const tela = det.querySelector<HTMLElement>('[data-g9-tela]'); if (!tela) return;
  const alvo = ref ? `c:${ref}` : '';
  tela.classList.toggle('tem-sel', !!ref);
  tela.querySelectorAll<HTMLElement>('.g9-no').forEach((n) => n.classList.toggle('is-ligado', !!ref && (n.dataset.g9No === alvo || n.dataset.g9Pai === alvo || n.dataset.g9No === 'eq' || `c:${ref}` === n.dataset.g9No || tela.querySelector(`[data-g9-no="${CSS.escape(alvo)}"]`)?.getAttribute('data-g9-pai') === n.dataset.g9No)));
  tela.querySelectorAll<SVGPathElement>('.g9-fio').forEach((f) => f.classList.toggle('is-ligado', !!ref && (f.dataset.para === alvo || f.dataset.de === alvo || f.dataset.para === tela.querySelector(`[data-g9-no="${CSS.escape(alvo)}"]`)?.getAttribute('data-g9-pai'))));
}
function prepararMapa(det: HTMLElement): void {
  const tela = det.querySelector<HTMLElement>('[data-g9-tela]'); if (!tela) return;
  requestAnimationFrame(() => { desenharFios(tela, !quieto()); acenderMapa(det, aberto()?.sel); });
  const ro = new ResizeObserver(() => desenharFios(tela, false)); ro.observe(tela); fiosRO.set(tela, ro);
}
function depoisDeAba(p: HTMLElement): void {
  const det = p.querySelector<HTMLElement>('[data-g9-detalhe]')!;
  det.querySelectorAll<HTMLElement>('[data-g9-pl]').forEach((pl) => { const a = aberto(); if (a?.sel) { const c = pl.querySelector<HTMLInputElement>(`[data-g9-sel="${CSS.escape(a.sel)}"]`); if (c) c.checked = true; } contas(pl); pintarListas(pl); });
  prepararMapa(det);
}

/* ---------- armar e os eventos ---------- */
function armar(): void {
  const p = vivo(); if (!p || p.dataset.g9Pronto) return; p.dataset.g9Pronto = '1';
  const main = p.querySelector<HTMLElement>('main')!; if (main.dataset.estado) { pintarBarra(p, filtros()); return; }
  const f = filtros(); desenhar(p, f, false);
  const a = aberto(); if (a && S.parque.equipamento(a.id)) void abrir(p, a.id, a.aba, a.sel);
}
const comFeito = (b: HTMLElement, texto: string) => { const r = b.querySelector('.btn__rotulo'); if (!r) return; const antes = r.textContent; r.textContent = texto; b.classList.add('is-feito'); window.setTimeout(() => { r.textContent = antes; b.classList.remove('is-feito'); }, 1800); };

export function iniciar(): void {
  let pedido = 0;
  new MutationObserver(() => { if (!pedido) pedido = requestAnimationFrame(() => { pedido = 0; armar(); }); }).observe(document.body, { childList: true, subtree: true });
  ['romafe:versao', 'romafe:ecra'].forEach((e) => document.addEventListener(e, () => requestAnimationFrame(armar)));
  requestAnimationFrame(armar);
  /* mudar o equipamento na barra do bot abre-o aqui */
  /* voltar ao ecrã: se outro ecrã pediu um equipamento (goparts:g9:aberto), abre-o */
  document.addEventListener('romafe:mostrado', () => requestAnimationFrame(() => { const p = vivo(); if (!p?.dataset.g9Pronto || p.querySelector<HTMLElement>('main')!.dataset.estado) return; const a = aberto(), atual = p.querySelector<HTMLElement>('[data-g9-det]')?.dataset.g9Det; if (a && a.id !== atual && S.parque.equipamento(a.id)) void abrir(p, a.id, a.aba, a.sel); else if (!a) desenhar(p, filtros(), false); }));
  window.addEventListener('assistente:contexto', (ev) => { const p = vivo(); if (p) void abrir(p, (ev as CustomEvent<string>).detail); });

  let tFiltro = 0;
  document.addEventListener('input', (ev) => {
    const t = ev.target as HTMLElement, p = t.closest<HTMLElement>('.portal--g9'); if (!p) return;
    if (t.matches('[data-g9-filtro]')) { window.clearTimeout(tFiltro); tFiltro = window.setTimeout(() => desenhar(p, { ...filtros(), texto: (t as HTMLInputElement).value }, false), 120); }
  });
  document.addEventListener('change', (ev) => {
    const t = ev.target as HTMLElement, pl = t.closest<HTMLElement>('[data-g9-pl]'); if (pl && t.matches('[data-g9-sel]')) contas(pl);
  });
  document.addEventListener('keydown', (ev) => {
    const p = vivo(); if (!p) return; const t = ev.target as HTMLElement;
    if (t.matches('[data-g9-aba]') && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft' || ev.key === 'Home' || ev.key === 'End')) {
      ev.preventDefault(); ev.stopPropagation();
      const abas = [...p.querySelectorAll<HTMLElement>('[data-g9-aba]')], i = abas.indexOf(t);
      const j = ev.key === 'Home' ? 0 : ev.key === 'End' ? abas.length - 1 : (i + (ev.key === 'ArrowRight' ? 1 : -1) + abas.length) % abas.length;
      mudarAba(p, abas[j].dataset.g9Aba as Aba, true); return;
    }
  });
  /* Esc volta à garagem (em captura, para saber se o bot estava aberto antes de ele se minimizar com a mesma tecla) */
  document.addEventListener('keydown', (ev) => {
    const p = vivo(); if (!p || ev.key !== 'Escape') return; const t = ev.target as HTMLElement;
    if (p.querySelector<HTMLElement>('[data-g9-detalhe]')!.hidden || p.querySelector('.v9-bot__painel.is-aberto') || t.closest('dialog, input, textarea, select, [data-v9-nudge]:not([hidden])') || document.querySelector('dialog[open]')) return;
    void fechar(p);
  }, true);
  document.addEventListener('click', (ev) => {
    const t = ev.target as HTMLElement, p = t.closest<HTMLElement>('.portal--g9'); if (!p) return;
    let b: HTMLElement | null;
    if ((b = t.closest('[data-g9-agrupar]'))) { desenhar(p, { ...filtros(), agrupar: b.dataset.g9Agrupar as Agrupar }); return; }
    if ((b = t.closest('[data-g9-vista]'))) { desenhar(p, { ...filtros(), vista: b.dataset.g9Vista as Vista }); return; }
    if (t.closest('[data-g9-favoritos]')) { desenhar(p, { ...filtros(), favoritos: !filtros().favoritos }); return; }
    if (t.closest('[data-g9-limpar]')) { desenhar(p, { ...filtros(), favoritos: false, texto: '' }); return; }
    if ((b = t.closest('[data-g9-fav]'))) {
      const id = b.dataset.g9Fav!, sim = b.getAttribute('aria-pressed') !== 'true'; marcarFavorito(id, sim);
      p.querySelectorAll<HTMLElement>(`[data-g9-fav="${CSS.escape(id)}"]`).forEach((x) => { x.setAttribute('aria-pressed', String(sim)); x.setAttribute('aria-label', sim ? 'Tirar dos favoritos' : 'Marcar como favorito'); x.classList.remove('is-a-marcar'); void x.offsetWidth; if (sim && !quieto()) x.classList.add('is-a-marcar'); });
      if (filtros().favoritos && !sim) desenhar(p, filtros()); return;
    }
    if ((b = t.closest('[data-g9-ramo]'))) { const li = b.closest<HTMLElement>('[role="treeitem"]')!; li.setAttribute('aria-expanded', String(li.getAttribute('aria-expanded') !== 'true')); return; }
    /* (3 dez.) o cartão da viatura (os lugares da v3) abre a ficha V9; os botões e campos do cartão ficam com o seu */
    if ((b = t.closest('[data-g9-frota] li[data-matricula]')) && !t.closest('button, a, input, select, textarea, [contenteditable="true"], [role="menu"]')) {
      const id = `v-${b.dataset.matricula}`; if (S.parque.equipamento(id)) { void abrir(p, id, 'geral', undefined, b); return; }
    }
    if ((b = t.closest('[data-g9-abrir]'))) { if ((b as HTMLButtonElement).disabled) return; void abrir(p, b.dataset.g9Abrir!, (b.dataset.g9Aba as Aba) ?? 'geral', undefined, b); return; }
    if (t.closest('[data-g9-voltar]')) { void fechar(p); return; }
    if ((b = t.closest('[data-g9-aba]'))) { mudarAba(p, b.dataset.g9Aba as Aba); return; }
    if ((b = t.closest('[data-g9-aba-ir]'))) { mudarAba(p, b.dataset.g9AbaIr as Aba); p.querySelector<HTMLElement>('.g9-abas')?.scrollIntoView({ block: 'nearest', behavior: quieto() ? 'auto' : 'smooth' }); return; }
    if ((b = t.closest('[data-g9-comp]'))) { escolherComp(p, b.dataset.g9Comp!); return; }
    if ((b = t.closest('[data-g9-preset]'))) {
      const a = aberto(), pl = b.closest<HTMLElement>('[data-g9-pl]'); if (!a || !pl) return;
      const refs = refsDoPreset(S.parque.equipamento(a.id)!, b.dataset.g9Preset!);
      pl.querySelectorAll<HTMLInputElement>('[data-g9-sel]').forEach((c) => { c.checked = refs.includes(c.dataset.g9Sel!); });
      pl.querySelectorAll('[data-g9-preset]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); contas(pl); return;
    }
    if ((b = t.closest<HTMLButtonElement>('[data-g9-encomendar]'))) { const pl = b.closest<HTMLElement>('[data-g9-pl]')!; void adicionarVarios(b as HTMLButtonElement, linhasEscolhidas(pl)); return; }
    if ((b = t.closest<HTMLButtonElement>('[data-g9-guardar]'))) {
      const pl = b.closest<HTMLElement>('[data-g9-pl]')!, e = S.parque.equipamento(pl.dataset.g9Pl!)!, ls = listas();
      const n = ls.filter((l) => l.equip === e.id).length + 1;
      ls.unshift({ id: `l${Date.now().toString(36)}`, equip: e.id, nome: `${e.codigo} · lista ${n}`, criada: new Date().toLocaleDateString('pt-PT'), linhas: linhasEscolhidas(pl) });
      gravar(K.listas, ls, localStorage); pintarListas(pl); comFeito(b, 'Lista guardada'); return;
    }
    if ((b = t.closest('[data-g9-lista-abrir]'))) {
      const pl = b.closest<HTMLElement>('[data-g9-pl]')!, l = listas().find((x) => x.id === b!.dataset.g9ListaAbrir); if (!l) return;
      pl.querySelectorAll<HTMLElement>('[data-g9-linha]').forEach((ln) => { const x = l.linhas.find((y) => y.ref === ln.dataset.g9Linha); ln.querySelector<HTMLInputElement>('[data-g9-sel]')!.checked = !!x; if (x) ln.querySelector('[data-v9-qtd-v]')!.textContent = String(x.qtd); });
      contas(pl); pl.querySelector<HTMLElement>('[data-g9-qo]')?.scrollIntoView({ block: 'nearest', behavior: quieto() ? 'auto' : 'smooth' }); return;
    }
    if ((b = t.closest('[data-g9-lista-apagar]'))) {
      const pl = b.closest<HTMLElement>('[data-g9-pl]')!, id = b.dataset.g9ListaApagar!, l = listas().find((x) => x.id === id);
      void import('./confirmar').then(({ confirmar }) => confirmar({ titulo: 'Apagar esta lista?', texto: `A lista «${l?.nome ?? ''}» deixa de estar guardada. As peças não saem do carrinho.`, sim: 'Apagar a lista' })).then((sim) => { if (!sim) return; gravar(K.listas, listas().filter((x) => x.id !== id), localStorage); pintarListas(pl); });
      return;
    }
    /* as quantidades da lista (o botão é o de v9.ts; aqui só se refazem as contas) */
    if ((b = t.closest('[data-v9-qtd]')) && b.closest('[data-g9-pl]')) { requestAnimationFrame(() => contas(b!.closest<HTMLElement>('[data-g9-pl]')!)); return; }
    if ((b = t.closest<HTMLButtonElement>('[data-g9-repetir]'))) { void adicionarVarios(b as HTMLButtonElement, JSON.parse(b.dataset.g9Repetir!)); return; }
    if ((b = t.closest('[data-g9-doc]'))) { try { sessionStorage.setItem(b.dataset.chave!, b.dataset.valor!); } catch { /* abre só o ecrã */ } mostrar(b.dataset.g9Doc!); return; }
    if ((b = t.closest('[data-g9-ir]'))) { mostrar(b.dataset.g9Ir!); return; }
    if ((b = t.closest('[data-g9-associar]'))) { const a = aberto(); if (!a) return; S.parque.associar(b.dataset.g9Associar!, a.id); mudarAba(p, 'historico'); return; }
    if ((b = t.closest('[data-g9-comparar]'))) { const sec = b.closest('.g9-recs__sec')!, c = sec.querySelector<HTMLElement>('[data-g9-comparacao]')!; const abrirC = !c.innerHTML; c.innerHTML = abrirC ? comparacao(b.dataset.g9Comparar!) : ''; b.setAttribute('aria-expanded', String(abrirC)); return; }
    if ((b = t.closest('[data-g9-recolher]'))) {
      const g = b.dataset.g9Recolher!, tela = b.closest<HTMLElement>('[data-g9-tela]')!, sim = b.getAttribute('aria-expanded') === 'true';
      b.setAttribute('aria-expanded', String(!sim));
      tela.querySelectorAll<HTMLElement>(`[data-g9-de="g:${CSS.escape(g)}"]`).forEach((c) => c.classList.toggle('is-recolhido', sim));
      desenharFios(tela, false); return;
    }
    if ((b = t.closest('.g9-no[data-g9-ref]'))) {
      const a = aberto(); if (!a) return; const e = S.parque.equipamento(a.id)!, det = p.querySelector<HTMLElement>('[data-g9-detalhe]')!;
      det.querySelector<HTMLElement>('[data-g9-info]')!.innerHTML = infoNo(b.dataset.g9Ref!, b.dataset.g9Tipo as TipoNo, b.dataset.g9Razao ?? '', b.dataset.g9Ev ?? '', e);
      det.querySelectorAll('.g9-no').forEach((n) => n.classList.toggle('is-escolhido', n === b));
      if (b.dataset.g9Tipo === 'associado') escolherComp(p, b.dataset.g9Ref!); else acenderMapa(det, b.dataset.g9No!.split(':')[1]);
      return;
    }
    if ((b = t.closest('[data-g9-bot]'))) {
      const a = aberto(); if (a) definirContexto({ id: a.id, rotulo: rotuloDe(a.id), ref: b.dataset.g9BotRef ?? a.sel });
      const fab = p.querySelector<HTMLElement>('[data-v9-bot-fab]')!; if (fab.getAttribute('aria-expanded') !== 'true') fab.click();
      const acao = b.dataset.g9Bot!; window.setTimeout(() => p.querySelector<HTMLElement>(`[data-v9-bot-acao="${CSS.escape(acao)}"]`)?.click(), 60); return;
    }
    if (t.closest('[data-g9-tentar]')) { const ex = p.querySelector<HTMLElement>('[data-g9-explorador]')!; ex.setAttribute('aria-busy', 'true'); window.setTimeout(() => { delete p.querySelector<HTMLElement>('main')!.dataset.estado; ex.removeAttribute('aria-busy'); desenhar(p, filtros()); }, 600); }
  });
}
