/* =========================================================
   PEÇA A PEÇA — Pedidos V9: o que mexe (2 dez. 2026). Ver portal/v9/pedidos-v9.ts.
   - Pesquisa, indicadores-filtro, filtros (guardáveis no navegador) e a vista vivem na sessão; trocar de vista é uma
     View Transition; exportar descarrega um CSV do que está filtrado.
   - O detalhe abre num painel à direita, por cima: a lista não se mexe; fechar (botão, Esc) devolve o foco à linha.
   - Repetir abre sempre a revisão (diálogo): preço de então e de agora, disponibilidade, fora do catálogo, quantidades,
     tirar; só «Adicionar ao carrinho» põe alguma coisa no carrinho.
   - Associar a equipamento (um ou vários artigos): o menu dos equipamentos da Garagem (pesquisa-v9.ts: associar).
   - Solicitar substituição: confirmação, e o pedido à equipa comercial fica preparado — nada muda no pedido.
   - Os acontecimentos marcam-se como vistos ao abrir.
   ========================================================= */
import * as carrinho from './carrinho';
import { mostrar } from '../../../comum/ecras';
import { definirContexto } from './v9';
import { servicoPedidos, filtrar, FILTROS0, OrdersOverview, OrderList, OrderCards, OrderChronology, PendingItems, OrderDetail, abaO, documentoResumo, ReorderReview, itensDoPedido, itensHabituais, OrderNotifications, previsaoTexto, EST, type FiltrosO, type AbaO, type ItemRep } from '../portal/v9/pedidos-v9';
import { associar } from '../portal/v9/pesquisa-v9';
import { comparacao } from '../portal/v9/garagem-v9';
import { servicosDemo as S } from '../portal/v9/servicos';
import { AssistantProductCard, esc, euros, L, ICONES } from '../portal/v9/componentes';

const quieto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.animacoes === 'nao';
const vivo = () => document.querySelector<HTMLElement>('.ecra:not([hidden]) > .versao:not([hidden]) .portal--o9');
const lerJ = <T,>(k: string, d: T, s: Storage = sessionStorage): T => { try { const v = s.getItem(k); return v ? JSON.parse(v) as T : d; } catch { return d; } };
const gravar = (k: string, v: unknown, s: Storage = sessionStorage) => { try { s.setItem(k, JSON.stringify(v)); } catch { /* fica na página */ } };
const K = { f: 'goparts:o9:filtros', abertos: 'goparts:o9:abertos', det: 'goparts:o9:detalhe', guardados: 'goparts:o9:guardados', lidas: 'goparts:o9:lidas' };
const filtros = (): FiltrosO => ({ ...FILTROS0(), ...lerJ<Partial<FiltrosO>>(K.f, {}) });
function vt(fazer: () => void): Promise<void> {
  const d = document as Document & { startViewTransition?: (f: () => void) => { finished: Promise<void> } };
  if (quieto() || !d.startViewTransition) { fazer(); return Promise.resolve(); }
  return d.startViewTransition(fazer).finished.catch(() => undefined);
}
const aviso = (p: HTMLElement, t: string) => { const s = p.querySelector('[data-mt-aviso]'); if (s) s.textContent = t; };

/* ---------- a lista ---------- */
function desenhar(p: HTMLElement, f: FiltrosO, como: 'vt' | 'nada' = 'nada'): void {
  gravar(K.f, f);
  const ps = filtrar(f), corpo = p.querySelector<HTMLElement>('[data-o9-corpo]')!;
  const fazer = () => {
    p.querySelector<HTMLElement>('[data-o9-resumo]')!.innerHTML = OrdersOverview(f);
    corpo.dataset.vista = f.vista;
    corpo.innerHTML = !ps.length ? `<div class="g9-vazio">${L(ICONES.search)}<b>Nenhum pedido com estes critérios.</b><span>Tire um filtro ou procure por outro número, artigo ou guia.</span><button type="button" class="btn btn--sm" data-o9-limpar>${L(ICONES.rotate, 'btn__icone')}<span class="btn__rotulo">Limpar os filtros</span></button></div>`
      : f.vista === 'blocos' ? OrderCards(ps, lerJ<string[]>(K.abertos, [])) : f.vista === 'cronologia' ? OrderChronology(ps) : f.vista === 'pendentes' ? PendingItems(ps, f.agrupar) : OrderList(ps);
    const n = Object.entries(f).filter(([k, v]) => !['vista', 'agrupar', 'q', 'estado'].includes(k) && v).length;
    p.querySelector<HTMLElement>('[data-o9-n]')!.textContent = `${ps.length} ${ps.length === 1 ? 'pedido' : 'pedidos'}${f.estado ? ` · ${f.estado === 'atencao' ? 'a precisar de atenção' : EST[f.estado].nome.toLowerCase()}` : ''}${f.q ? ` · «${f.q}»` : ''}`;
    const fn = p.querySelector<HTMLElement>('[data-o9-filtros-n]'); if (fn) fn.textContent = n ? String(n) : '';
    p.querySelectorAll<HTMLElement>('[data-o9-vista]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.o9Vista === f.vista)));
    const q = p.querySelector<HTMLInputElement>('[data-o9-q]')!; if (document.activeElement !== q) q.value = f.q;
    p.querySelectorAll<HTMLInputElement>('[data-o9-f]').forEach((i) => { const v = (f as Record<string, unknown>)[i.dataset.o9F!]; if (i.type === 'checkbox') i.checked = !!v; else if (document.activeElement !== i) i.value = String(v ?? ''); });
    pintarGuardados(p);
  };
  if (como === 'vt') void vt(fazer); else fazer();
}
function pintarGuardados(p: HTMLElement): void {
  const gs = lerJ<{ nome: string; f: FiltrosO }[]>(K.guardados, [], localStorage), c = p.querySelector<HTMLElement>('[data-o9-guardados]'); if (!c) return;
  c.innerHTML = gs.length ? `<p class="g9-sub">Filtros guardados</p>${gs.map((g, i) => `<span class="o9-gd"><button type="button" class="g9-chip" data-o9-aplicar-g="${i}">${esc(g.nome)}</button><button type="button" class="o9-gd__x" data-o9-apagar-g="${i}" aria-label="Apagar o filtro ${esc(g.nome)}">${L(ICONES.x)}</button></span>`).join('')}` : '';
}
function exportar(p: HTMLElement): void {
  const ps = filtrar(filtros()), linhas = [['Pedido', 'Ref. interna', 'Data', 'Estado', 'Artigos', 'Pedidas', 'Expedidas', 'Pendentes', 'Valor', 'Entrega', 'Guias', 'Faturas'],
    ...ps.map((o) => [o.num, o.refCliente, o.data, EST[o.estado].nome, String(o.linhas.length), String(o.linhas.reduce((s, l) => s + l.pedida, 0)), String(o.linhas.reduce((s, l) => s + l.expedida, 0)), String(o.linhas.reduce((s, l) => s + l.pendente, 0)), o.valor.toFixed(2).replace('.', ','), previsaoTexto(o), o.expedicoes.map((e) => e.guia).join(' '), o.faturas.join(' ')])];
  const csv = '﻿' + linhas.map((l) => l.map((c) => `"${c.replace(/"/g, '""')}"`).join(';')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = `pedidos-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); URL.revokeObjectURL(a.href);
  aviso(p, `${ps.length} pedidos exportados para CSV.`);
}

/* ---------- o detalhe ---------- */
type Det = { num: string; aba: AbaO; porEquip?: boolean } | null;
const det = () => lerJ<Det>(K.det, null);
async function abrir(p: HTMLElement, num: string, aba: AbaO = 'resumo'): Promise<void> {
  const o = servicoPedidos.pedido(num); if (!o) return;
  gravar(K.det, { num, aba });
  const d = p.querySelector<HTMLElement>('[data-o9-det]')!;
  d.innerHTML = OrderDetail(o, aba); d.hidden = false; requestAnimationFrame(() => d.classList.add('is-aberto'));
  marcarAba(d); p.querySelectorAll('[data-o9-linha]').forEach((r) => r.classList.toggle('is-visto', (r as HTMLElement).dataset.o9Linha === num));
  d.querySelector<HTMLElement>('[data-o9-fechar]')?.focus({ preventScroll: true });
  definirContexto({ id: num, tipo: 'pedido', rotulo: `Pedido ${num} · ${EST[o.estado].nome}` });
}
function fechar(p: HTMLElement): void {
  const d = p.querySelector<HTMLElement>('[data-o9-det]')!; if (d.hidden) return;
  const num = det()?.num; gravar(K.det, null);
  d.classList.remove('is-aberto'); window.setTimeout(() => { if (!d.classList.contains('is-aberto')) { d.hidden = true; d.innerHTML = ''; } }, quieto() ? 0 : 260);
  p.querySelector<HTMLElement>(`[data-o9-linha="${CSS.escape(num ?? '')}"] [data-o9-abrir], [data-o9-linha="${CSS.escape(num ?? '')}"] [data-o9-expandir]`)?.focus({ preventScroll: true });
}
function marcarAba(d: HTMLElement): void { const s = d.querySelector<HTMLElement>('.g9-aba[aria-selected="true"]'), m = d.querySelector<HTMLElement>('.g9-abas__marca'); if (s && m) { m.style.setProperty('--x', `${s.offsetLeft}px`); m.style.setProperty('--w', `${s.offsetWidth}px`); } }
function mudarAba(p: HTMLElement, aba: AbaO, foco = false, porEquip?: boolean): void {
  const a = det(); if (!a) return; const o = servicoPedidos.pedido(a.num)!, d = p.querySelector<HTMLElement>('[data-o9-det]')!;
  const pe = porEquip ?? (aba === a.aba ? a.porEquip : false); gravar(K.det, { ...a, aba, porEquip: pe });
  d.querySelectorAll<HTMLElement>('[data-o9-aba]').forEach((b) => { const s = b.dataset.o9Aba === aba && b.getAttribute('role') === 'tab'; if (b.getAttribute('role') !== 'tab') return; b.setAttribute('aria-selected', String(s)); b.tabIndex = s ? 0 : -1; if (s && foco) b.focus(); });
  const pn = d.querySelector<HTMLElement>('[data-o9-painel]')!; pn.setAttribute('aria-labelledby', `o9-aba-${aba}`);
  pn.classList.remove('is-a-entrar'); void pn.offsetWidth; pn.innerHTML = abaO(o, aba, pe); if (!quieto()) pn.classList.add('is-a-entrar'); marcarAba(d);
}
function contasSel(d: HTMLElement): void {
  const cs = [...d.querySelectorAll<HTMLInputElement>('[data-o9-sel]')], n = cs.filter((c) => c.checked).length;
  const t = d.querySelector('[data-o9-sel-n]'); if (t) t.textContent = n ? `${n} ${n === 1 ? 'escolhido' : 'escolhidos'}` : 'Nenhum escolhido';
  d.querySelectorAll<HTMLButtonElement>('[data-o9-rep-sel], [data-o9-assoc-sel]').forEach((b) => { b.disabled = !n; });
  cs.forEach((c) => c.closest('.o9-l')?.classList.toggle('is-escolhida', c.checked));
}

/* ---------- a revisão de repetir ---------- */
let rev: ItemRep[] = [];
async function rever(p: HTMLElement, its: ItemRep[], titulo: string): Promise<void> {
  rev = its.map((x) => ({ ...x })); const dlg = p.querySelector<HTMLDialogElement>('[data-o9-rvj]')!;
  const sel = p.querySelectorAll<HTMLElement>('.o9-l.is-escolhida .pc-img'); sel.forEach((m, i) => { if (i < 6) m.style.viewTransitionName = `o9r-${i}`; });
  await vt(() => { sel.forEach((m) => { m.style.viewTransitionName = ''; }); dlg.innerHTML = ReorderReview(rev, titulo); if (!dlg.open) dlg.showModal(); dlg.querySelectorAll<HTMLElement>('.o9-rv__l .pc-img').forEach((m, i) => { if (i < 6) m.style.viewTransitionName = `o9r-${i}`; }); });
  dlg.querySelectorAll<HTMLElement>('.pc-img').forEach((m) => { m.style.viewTransitionName = ''; });
  contasRev(dlg);
}
function contasRev(dlg: HTMLElement): void {
  const ls = [...dlg.querySelectorAll<HTMLElement>('[data-o9-rv]')].filter((l) => l.dataset.ref);
  const total = ls.reduce((s, l) => s + Number(l.dataset.preco) * Number(l.querySelector('output')!.textContent), 0), fora = dlg.querySelectorAll('.o9-rv__l.is-fora').length;
  dlg.querySelector('[data-o9-rv-n]')!.textContent = `${ls.length} ${ls.length === 1 ? 'artigo' : 'artigos'} para o carrinho${fora ? ` · ${fora} fora do catálogo online` : ''}`;
  dlg.querySelector('[data-o9-rv-total]')!.textContent = euros(total);
  const b = dlg.querySelector<HTMLButtonElement>('[data-o9-rv-add]')!; b.disabled = !ls.length;
}

/* ---------- associar a equipamentos ---------- */
function menu(p: HTMLElement, b: HTMLElement, refs: string[]): void {
  const m = p.querySelector<HTMLElement>('[data-p9-menu]')!, r = b.getBoundingClientRect();
  m.innerHTML = `<p class="p9-menu__t">Associar ${refs.length > 1 ? `${refs.length} artigos` : esc(refs[0])} a</p>${S.parque.lista().map((e) => `<button type="button" role="menuitem" data-o9-assoc-a="${esc(e.id)}" data-refs="${esc(JSON.stringify(refs))}">${L(e.carro ? ICONES.carFront : ICONES.wrench)}<span><b>${esc(e.nome)} ${esc(e.carro ? '' : e.codigo)}</b><small>${esc(e.carro ? e.codigo : e.linha)}</small></span></button>`).join('')}`;
  m.hidden = false; const h = m.offsetHeight, cima = r.bottom + 6 + h > window.innerHeight - 8;
  Object.assign(m.style, { left: `${Math.max(8, Math.min(r.left, window.innerWidth - 300))}px`, top: `${cima ? Math.max(8, r.top - 6 - h) : r.bottom + 6}px` });
  const q = m.getBoundingClientRect(), dx = q.left - parseFloat(m.style.left), dy = q.top - parseFloat(m.style.top); if (dx || dy) Object.assign(m.style, { left: `${parseFloat(m.style.left) - dx}px`, top: `${parseFloat(m.style.top) - dy}px` });
  m.querySelector<HTMLElement>('button')?.focus();
}

/* ---------- armar e eventos ---------- */
function armar(): void {
  const p = vivo(); if (!p || p.dataset.o9Pronto) return; p.dataset.o9Pronto = '1';
  if (p.querySelector<HTMLElement>('main')!.dataset.estado) return;
  desenhar(p, filtros());
  const n = p.querySelector('[data-o9-notif]'); if (n) n.outerHTML = OrderNotifications(lerJ<string[]>(K.lidas, [], localStorage));
  let pedir: string | null = null; try { pedir = sessionStorage.getItem('goparts:abrir-pedido'); sessionStorage.removeItem('goparts:abrir-pedido'); } catch { /* nada */ }
  const a = pedir ? { num: pedir, aba: 'resumo' as AbaO } : det(); if (a && servicoPedidos.pedido(a.num)) void abrir(p, a.num, a.aba);
}
export function iniciar(): void {
  let pedido = 0;
  new MutationObserver(() => { if (!pedido) pedido = requestAnimationFrame(() => { pedido = 0; armar(); }); }).observe(document.body, { childList: true, subtree: true });
  ['romafe:versao', 'romafe:ecra'].forEach((e) => document.addEventListener(e, () => requestAnimationFrame(armar)));
  requestAnimationFrame(armar);
  let tq = 0;
  document.addEventListener('input', (ev) => { const t = ev.target as HTMLInputElement, p = t.closest<HTMLElement>('.portal--o9'); if (!p) return; if (t.matches('[data-o9-q]')) { window.clearTimeout(tq); tq = window.setTimeout(() => desenhar(p, { ...filtros(), q: t.value.trim() }), 140); } });
  document.addEventListener('change', (ev) => {
    const t = ev.target as HTMLInputElement, p = t.closest<HTMLElement>('.portal--o9'); if (!p) return;
    if (t.matches('[data-o9-f]')) { desenhar(p, { ...filtros(), [t.dataset.o9F!]: t.type === 'checkbox' ? t.checked : t.value }); return; }
    const d = t.closest<HTMLElement>('[data-o9-det]');
    if (d && t.matches('[data-o9-sel]')) { contasSel(d); return; }
    if (d && t.matches('[data-o9-todos]')) { d.querySelectorAll<HTMLInputElement>('[data-o9-sel]').forEach((c) => { c.checked = t.checked; }); contasSel(d); return; }
    if (d && t.matches('[data-o9-por-equip]')) { mudarAba(p, 'artigos', false, t.checked); return; }
  });
  document.addEventListener('submit', (ev) => {
    const f = ev.target as HTMLElement, p = f.closest<HTMLElement>('.portal--o9'); if (!p || !f.matches('[data-o9-apoio-form]')) return; ev.preventDefault();
    const ok = f.querySelector<HTMLElement>('[data-o9-apoio-ok]')!; ok.hidden = false; ok.textContent = 'Pedido à equipa comercial preparado, com o pedido em anexo. Nesta demonstração não é enviado: em produção segue para o comercial da sua conta.';
  });
  document.addEventListener('keydown', (ev) => {
    const p = vivo(); if (!p) return; const t = ev.target as HTMLElement;
    if (t.matches('.o9-abas [data-o9-aba]') && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft')) { ev.preventDefault(); ev.stopPropagation(); const bs = [...p.querySelectorAll<HTMLElement>('.o9-abas [data-o9-aba]')], j = (bs.indexOf(t) + (ev.key === 'ArrowRight' ? 1 : -1) + bs.length) % bs.length; mudarAba(p, bs[j].dataset.o9Aba as AbaO, true); return; }
    if (ev.key !== 'Escape') return;
    const m = p.querySelector<HTMLElement>('[data-p9-menu]'); if (m && !m.hidden) { m.hidden = true; return; }
    if (p.querySelector('.v9-bot__painel.is-aberto') || document.querySelector('dialog[open]')) return;
    fechar(p);
  }, true);
  document.addEventListener('click', (ev) => {
    const t = ev.target as HTMLElement, p = t.closest<HTMLElement>('.portal--o9'); if (!p) return;
    let b: HTMLElement | null; const f = filtros();
    if (!t.closest('[data-p9-menu], [data-o9-associar], [data-o9-assoc-sel]')) { const m = p.querySelector<HTMLElement>('[data-p9-menu]'); if (m) m.hidden = true; }
    if ((b = t.closest('[data-o9-estado]'))) { const e = b.dataset.o9Estado as FiltrosO['estado']; desenhar(p, { ...f, estado: f.estado === e ? '' : e }); return; }
    if ((b = t.closest('[data-o9-vista]'))) { desenhar(p, { ...f, vista: b.dataset.o9Vista as FiltrosO['vista'] }, 'vt'); return; }
    if ((b = t.closest('[data-o9-agrupar]'))) { desenhar(p, { ...f, agrupar: b.dataset.o9Agrupar as FiltrosO['agrupar'] }, 'vt'); return; }
    if (t.closest('[data-o9-limpar]')) { desenhar(p, { ...FILTROS0(), vista: f.vista }); return; }
    if (t.closest('[data-o9-guardar-f]')) { const gs = lerJ<{ nome: string; f: FiltrosO }[]>(K.guardados, [], localStorage); const nome = [f.estado && (f.estado === 'atencao' ? 'Atenção' : EST[f.estado].nome), f.soPend && 'Pendentes', f.soParcial && 'Parciais', f.equip && S.parque.equipamento(f.equip)?.codigo, f.q && `«${f.q}»`, (f.de || f.ate) && `${f.de || '…'}→${f.ate || '…'}`].filter(Boolean).join(' · ') || 'Todos os pedidos'; gravar(K.guardados, [{ nome, f }, ...gs.filter((g) => g.nome !== nome)].slice(0, 6), localStorage); pintarGuardados(p); aviso(p, `Filtro «${nome}» guardado.`); return; }
    if ((b = t.closest('[data-o9-aplicar-g]'))) { const g = lerJ<{ nome: string; f: FiltrosO }[]>(K.guardados, [], localStorage)[Number(b.dataset.o9AplicarG)]; if (g) desenhar(p, { ...g.f, vista: f.vista }); return; }
    if ((b = t.closest('[data-o9-apagar-g]'))) { const i = Number(b.dataset.o9ApagarG); void import('./confirmar').then(({ confirmar }) => confirmar({ titulo: 'Apagar este filtro guardado?', texto: 'Deixa de aparecer nos filtros guardados. Os pedidos não mudam.', sim: 'Apagar o filtro' })).then((sim) => { if (!sim) return; const gs = lerJ<{ nome: string; f: FiltrosO }[]>(K.guardados, [], localStorage); gs.splice(i, 1); gravar(K.guardados, gs, localStorage); pintarGuardados(p); }); return; }
    if (t.closest('[data-o9-exportar]')) { exportar(p); return; }
    if ((b = t.closest('[data-o9-expandir]'))) { const num = b.dataset.o9Expandir!, ab = lerJ<string[]>(K.abertos, []), sim = b.getAttribute('aria-expanded') !== 'true'; gravar(K.abertos, sim ? [...ab, num] : ab.filter((x) => x !== num)); b.setAttribute('aria-expanded', String(sim)); const c = p.querySelector<HTMLElement>(`#o9-c-${CSS.escape(num)}`)!; c.hidden = !sim; if (sim && !quieto()) { c.classList.remove('is-a-entrar'); void c.offsetWidth; c.classList.add('is-a-entrar'); } return; }
    if ((b = t.closest('[data-o9-abrir]'))) { if (b.dataset.o9Ev) { const l = lerJ<string[]>(K.lidas, [], localStorage); gravar(K.lidas, [...new Set([...l, b.dataset.o9Ev])], localStorage); b.closest('li')?.classList.add('is-lida'); } void abrir(p, b.dataset.o9Abrir!); return; }
    if (t.closest('[data-o9-fechar]')) { fechar(p); return; }
    if ((b = t.closest('[data-o9-aba]')) && !b.closest('[data-v9-bot]')) { mudarAba(p, b.dataset.o9Aba as AbaO); return; }
    if ((b = t.closest('[data-o9-aba-bot]'))) { mudarAba(p, b.dataset.o9AbaBot as AbaO); return; }
    if ((b = t.closest('[data-o9-l-exp]'))) { const li = b.closest('.o9-l')!, h = li.querySelector<HTMLElement>('.o9-l__hist')!, sim = h.hidden; h.hidden = !sim; b.setAttribute('aria-expanded', String(sim)); return; }
    /* repetir: sempre pela revisão */
    if ((b = t.closest('[data-o9-rep-pedido]'))) { const o = servicoPedidos.pedido(b.dataset.o9RepPedido!)!; void rever(p, itensDoPedido(o), `Repetir o pedido ${o.num}`); return; }
    if ((b = t.closest('[data-o9-rep-linha]'))) { const o = servicoPedidos.pedido(det()!.num)!; void rever(p, itensDoPedido(o, [Number(b.dataset.o9RepLinha)]), 'Repetir este artigo'); return; }
    if (t.closest('[data-o9-rep-sel]')) { const o = servicoPedidos.pedido(det()!.num)!, idx = [...p.querySelectorAll<HTMLInputElement>('[data-o9-det] [data-o9-sel]:checked')].map((c) => Number(c.dataset.o9Sel)); void rever(p, itensDoPedido(o, idx), `Repetir ${idx.length} ${idx.length === 1 ? 'artigo' : 'artigos'} de ${o.num}`); return; }
    if (t.closest('[data-o9-habituais]')) { void rever(p, itensHabituais(), 'Repetir as compras habituais'); return; }
    if ((b = t.closest('[data-o9-rv-q]'))) { const o = b.parentElement!.querySelector('output')!; o.textContent = String(Math.max(1, Math.min(999, Number(o.textContent) + Number(b.dataset.o9RvQ)))); contasRev(b.closest('dialog')!); return; }
    if ((b = t.closest('[data-o9-rv-tirar]'))) { const li = b.closest<HTMLElement>('.o9-rv__l')!, dlg = b.closest<HTMLElement>('dialog')!; if (quieto()) li.remove(); else li.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateX(16px)' }], { duration: 180 }).finished.then(() => { li.remove(); contasRev(dlg); }); contasRev(dlg); return; }
    if (t.closest('[data-o9-rv-fechar]')) { p.querySelector<HTMLDialogElement>('[data-o9-rvj]')!.close(); return; }
    if ((b = t.closest<HTMLButtonElement>('[data-o9-rv-add]'))) {
      const dlg = b.closest<HTMLElement>('dialog')!, ls = [...dlg.querySelectorAll<HTMLElement>('[data-o9-rv]')].filter((l) => l.dataset.ref).map((l) => ({ ref: l.dataset.ref!, qtd: Number(l.querySelector('output')!.textContent) }));
      const r = b.querySelector('.btn__rotulo')!; (b as HTMLButtonElement).disabled = true; r.textContent = 'A adicionar…';
      void Promise.all(ls.map((l) => carrinho.adicionar(l.ref, l.qtd))).then((oks) => { const n = oks.filter(Boolean).length; r.textContent = `${n} ${n === 1 ? 'artigo' : 'artigos'} no carrinho`; b!.classList.add('is-feito'); aviso(p, r.textContent); window.setTimeout(() => { (dlg as HTMLDialogElement).close(); }, 1100); });
      return;
    }
    /* Garagem */
    if ((b = t.closest('[data-o9-associar]'))) { menu(p, b, [b.dataset.o9Associar!]); return; }
    if ((b = t.closest('[data-o9-assoc-sel]'))) { const o = servicoPedidos.pedido(det()!.num)!, refs = [...p.querySelectorAll<HTMLInputElement>('[data-o9-det] [data-o9-sel]:checked')].map((c) => o.linhas[Number(c.dataset.o9Sel)].artigo?.ref).filter((r): r is string => !!r); if (!refs.length) { aviso(p, 'Os artigos escolhidos não estão no catálogo online: não se associam.'); return; } menu(p, b, refs); return; }
    if ((b = t.closest('[data-o9-assoc-a]'))) { const refs = JSON.parse(b.dataset.refs!) as string[], e = S.parque.equipamento(b.dataset.o9AssocA!)!; refs.forEach((r) => associar(r, e.id)); p.querySelector<HTMLElement>('[data-p9-menu]')!.hidden = true; aviso(p, `${refs.length} ${refs.length === 1 ? 'artigo associado' : 'artigos associados'} ao ${e.nome} ${e.codigo}.`); const a = det(); if (a) mudarAba(p, a.aba); return; }
    if ((b = t.closest('[data-o9-garagem]'))) { gravar('goparts:g9:aberto', { id: b.dataset.o9Garagem, aba: 'historico' }); mostrar('garagem'); return; }
    /* documentos: o resumo no sítio; abrir no ecrã do documento */
    if ((b = t.closest('[data-o9-doc]'))) { const [tipo, num] = b.dataset.o9Doc!.split(/:(.+)/); const v = b.closest('[data-o9-det]')?.querySelector<HTMLElement>('[data-o9-docver]'); if (v) { v.innerHTML = documentoResumo(tipo, num); b.closest('.o9-flux')?.querySelectorAll('.o9-dn').forEach((n) => n.classList.toggle('is-sel', n === b)); } else { mudarAba(p, 'documentos'); } return; }
    if ((b = t.closest('[data-o9-ir]'))) { if (b.dataset.chave) try { sessionStorage.setItem(b.dataset.chave, b.dataset.valor!); } catch { /* abre o ecrã */ } mostrar(b.dataset.o9Ir!); return; }
    /* artigos pendentes */
    const extra = (bb: HTMLElement) => bb.closest('.o9-pi')!.querySelector<HTMLElement>('[data-o9-extra]')!;
    if ((b = t.closest('[data-o9-disp]'))) { const a = S.catalogo.artigo(b.dataset.o9Disp!)!, d = S.stock.disponibilidade(a.ref), x = extra(b); x.hidden = false; x.innerHTML = `<p>${L(ICONES.info)}Hoje: ${d.porto} no Porto e ${d.sacavem} em Sacavém — ${esc(d.texto.toLowerCase())}. ${d.porto + d.sacavem ? 'O stock de agora não está reservado para o seu pedido: a equipa comercial confirma.' : ''}</p>`; return; }
    if ((b = t.closest('[data-o9-alt]'))) { const alts = S.compat.alternativas(b.dataset.o9Alt!).filter((r) => r.artigo.porto + r.artigo.sacavem > 0), x = extra(b); x.hidden = false; x.innerHTML = alts.map((r, i) => AssistantProductCard(r.artigo, { razao: r, compacto: true, i })).join('') + '<p class="g9-sub">Consultar não muda o pedido.</p>'; return; }
    if ((b = t.closest('[data-o9-comparar]'))) { const x = extra(b); x.hidden = false; x.innerHTML = comparacao(b.dataset.o9Comparar!); return; }
    if ((b = t.closest('[data-o9-substituir]'))) { const s = JSON.parse(b.dataset.o9Substituir!) as { num: string; ref: string; alt: string; qtd: number }, x = extra(b); void import('./confirmar').then(({ confirmar }) => confirmar({ titulo: `Pedir para trocar ${s.ref} por ${s.alt}?`, texto: `Fica preparado o pedido à equipa comercial para substituir ${s.qtd} × ${s.ref} no ${s.num}. O pedido só muda se a Romafe aceitar e o senhor confirmar.`, sim: 'Preparar o pedido' })).then((sim) => { if (!sim) return; x.hidden = false; x.innerHTML = `<p class="o9-ok">${L(ICONES.check)}Pedido de substituição preparado (${s.qtd} × ${esc(s.ref)} → ${esc(s.alt)}). O ${esc(s.num)} não foi alterado. Nesta demonstração não é enviado.</p>`; }); return; }
    if ((b = t.closest('[data-o9-comercial]'))) { void abrir(p, b.dataset.o9Comercial!, 'apoio'); return; }
    if ((b = t.closest('[data-g9-bot-o]'))) { const fab = p.querySelector<HTMLElement>('[data-v9-bot-fab]')!; if (fab.getAttribute('aria-expanded') !== 'true') fab.click(); window.setTimeout(() => p.querySelector<HTMLElement>(`[data-v9-bot-acao="${b!.dataset.g9BotO}"]`)?.click(), 60); return; }
    if (t.closest('[data-o9-tentar]')) { delete p.querySelector<HTMLElement>('main')!.dataset.estado; p.querySelector<HTMLElement>('.o9-barra')!.hidden = false; desenhar(p, filtros()); }
  });
}
