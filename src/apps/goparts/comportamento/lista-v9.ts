/* =========================================================
   PEÇA A PEÇA — Minha lista V9: o que mexe (4 dez. 2026). Ver portal/v9/lista-v9.ts.
   Os mesmos gestos dos Pedidos V9 (comportamento/pedidos-v9.ts), com data-l9-* para não se cruzarem:
   - pesquisa, indicadores-filtro e a vista vivem na sessão; trocar de vista é uma View Transition; exportar
     descarrega um CSV do que está filtrado;
   - a lista abre num painel à direita, por cima: fechar (botão, Esc) devolve o foco à linha; setas nas abas;
   - «Editar a lista» e «Nova lista» levam ao editor (a v2 da Minha lista) com essa lista aberta;
   - «Pôr as peças no carrinho» junta as peças com preço e stock; «Duplicar» e «Enviar orçamento» só avisam
     (nesta demonstração nada é guardado nem enviado).
   ========================================================= */
import * as carrinho from './carrinho';
import { mostrar, mostrarVersao } from '../../../comum/ecras';
import { contas, ESTADO_NOME } from '../portal/lista';
import { filtrarL, FILTROS_L0, ListsOverview, ListList, ListCards, ListDetail, abaL, listaV9, atencaoDe, maoLiq, type FiltrosL, type AbaL } from '../portal/v9/lista-v9';
import { L, ICONES, euros } from '../portal/v9/componentes';

const quieto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.animacoes === 'nao';
const vivo = () => document.querySelector<HTMLElement>('.ecra:not([hidden]) > .versao:not([hidden]) .portal--l9');
const lerJ = <T,>(k: string, d: T): T => { try { const v = sessionStorage.getItem(k); return v ? JSON.parse(v) as T : d; } catch { return d; } };
const gravar = (k: string, v: unknown) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* fica na página */ } };
const K = { f: 'goparts:l9:filtros', abertos: 'goparts:l9:abertos', det: 'goparts:l9:detalhe' };
const filtros = (): FiltrosL => ({ ...FILTROS_L0(), ...lerJ<Partial<FiltrosL>>(K.f, {}) });
function vt(fazer: () => void): void {
  const d = document as Document & { startViewTransition?: (f: () => void) => { finished: Promise<void> } };
  if (quieto() || !d.startViewTransition) { fazer(); return; }
  void d.startViewTransition(fazer).finished.catch(() => undefined);
}
const aviso = (p: HTMLElement, t: string) => { const s = p.querySelector('[data-mt-aviso]'); if (s) s.textContent = t; };
/** o aviso visível no painel (o9-ok) e o mesmo texto para os leitores de ecrã */
function msg(p: HTMLElement, t: string): void { const m = p.querySelector<HTMLElement>('[data-l9-msg]'); if (m) m.innerHTML = `<p class="o9-ok">${L(ICONES.check)}${t}</p>`; aviso(p, t.replace(/<[^>]+>/g, '')); }

/* ---------- a lista ---------- */
function desenhar(p: HTMLElement, f: FiltrosL, como: 'vt' | 'nada' = 'nada'): void {
  gravar(K.f, f);
  const ls = filtrarL(f), corpo = p.querySelector<HTMLElement>('[data-l9-corpo]')!;
  const fazer = () => {
    p.querySelector<HTMLElement>('[data-l9-resumo]')!.innerHTML = ListsOverview(f);
    corpo.dataset.vista = f.vista;
    corpo.innerHTML = !ls.length ? `<div class="g9-vazio">${L(ICONES.search)}<b>Nenhuma lista com estes critérios.</b><span>Tire o filtro ou procure por outro nome, n.º, veículo ou referência.</span><button type="button" class="btn btn--sm" data-l9-limpar>${L(ICONES.rotate, 'btn__icone')}<span class="btn__rotulo">Limpar a pesquisa</span></button></div>`
      : f.vista === 'blocos' ? ListCards(ls, lerJ<string[]>(K.abertos, [])) : ListList(ls);
    const est = f.estado === 'atencao' ? 'a precisar de atenção' : f.estado ? ({ rascunho: 'em rascunho', guardada: 'guardadas', enviada: 'enviadas' } as const)[f.estado] : '';
    p.querySelector<HTMLElement>('[data-l9-n]')!.textContent = `${ls.length} ${ls.length === 1 ? 'lista' : 'listas'}${est ? ` · ${est}` : ''}${f.q ? ` · «${f.q}»` : ''}`;
    p.querySelectorAll<HTMLElement>('[data-l9-vista]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.l9Vista === f.vista)));
    const q = p.querySelector<HTMLInputElement>('[data-l9-q]')!; if (document.activeElement !== q) q.value = f.q;
    const a = det(); if (a) p.querySelectorAll('[data-l9-linha]').forEach((r) => r.classList.toggle('is-visto', (r as HTMLElement).dataset.l9Linha === a.id));
  };
  if (como === 'vt') vt(fazer); else fazer();
}
function exportar(p: HTMLElement): void {
  const ls = filtrarL(filtros()), n2 = (n: number) => n.toFixed(2).replace('.', ',');
  const linhas = [['Lista', 'Nome', 'Veículo', 'Estado', 'Criada', 'Atualizada', 'Peças', 'Sem preço', 'Mão-de-obra', 'Base', 'IVA', 'Total com IVA', 'Atenção'],
    ...ls.map((l) => { const c = contas(l); return [l.id, l.nome, l.carro ?? '', ESTADO_NOME[l.estado], l.criada, l.atualizada, String(l.pecas.length), String(c.semPreco.length), n2(maoLiq(l)), n2(c.base), n2(c.iva), n2(c.total), atencaoDe(l)]; })];
  const csv = '﻿' + linhas.map((l) => l.map((c) => `"${c.replace(/"/g, '""')}"`).join(';')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = `listas-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); URL.revokeObjectURL(a.href);
  aviso(p, `${ls.length} ${ls.length === 1 ? 'lista exportada' : 'listas exportadas'} para CSV.`);
}

/* ---------- o detalhe ---------- */
type Det = { id: string; aba: AbaL } | null;
const det = () => lerJ<Det>(K.det, null);
function abrir(p: HTMLElement, id: string, aba: AbaL = 'resumo'): void {
  const l = listaV9(id); if (!l) return;
  gravar(K.det, { id, aba });
  const d = p.querySelector<HTMLElement>('[data-l9-det]')!;
  d.innerHTML = ListDetail(l, aba); d.hidden = false; requestAnimationFrame(() => { d.classList.add('is-aberto'); marcarAba(d); });
  p.querySelectorAll('[data-l9-linha]').forEach((r) => r.classList.toggle('is-visto', (r as HTMLElement).dataset.l9Linha === id));
  d.querySelector<HTMLElement>('[data-l9-fechar]')?.focus({ preventScroll: true });
}
function fechar(p: HTMLElement): void {
  const d = p.querySelector<HTMLElement>('[data-l9-det]'); if (!d || d.hidden) return;
  const id = det()?.id ?? ''; gravar(K.det, null);
  d.classList.remove('is-aberto'); window.setTimeout(() => { if (!d.classList.contains('is-aberto')) { d.hidden = true; d.innerHTML = ''; } }, quieto() ? 0 : 260);
  p.querySelectorAll('.is-visto').forEach((r) => r.classList.remove('is-visto'));
  p.querySelector<HTMLElement>(`[data-l9-linha="${CSS.escape(id)}"] [data-l9-abrir], [data-l9-linha="${CSS.escape(id)}"] [data-l9-expandir]`)?.focus({ preventScroll: true });
}
function marcarAba(d: HTMLElement): void { const s = d.querySelector<HTMLElement>('.g9-aba[aria-selected="true"]'), m = d.querySelector<HTMLElement>('.g9-abas__marca'); if (s && m) { m.style.setProperty('--x', `${s.offsetLeft}px`); m.style.setProperty('--w', `${s.offsetWidth}px`); } }
function mudarAba(p: HTMLElement, aba: AbaL, foco = false): void {
  const a = det(); if (!a) return; const l = listaV9(a.id)!, d = p.querySelector<HTMLElement>('[data-l9-det]')!;
  gravar(K.det, { ...a, aba });
  d.querySelectorAll<HTMLElement>('[role="tab"][data-l9-aba]').forEach((b) => { const s = b.dataset.l9Aba === aba; b.setAttribute('aria-selected', String(s)); b.tabIndex = s ? 0 : -1; if (s && foco) b.focus(); });
  const pn = d.querySelector<HTMLElement>('[data-l9-painel]')!; pn.setAttribute('aria-labelledby', `l9-aba-${aba}`);
  pn.classList.remove('is-a-entrar'); void pn.offsetWidth; pn.innerHTML = abaL(l, aba); if (!quieto()) pn.classList.add('is-a-entrar'); marcarAba(d);
}
/** o editor (a v2 deste ecrã) abre a lista pedida (comportamento/lista.ts lê goparts:lista-abrir / goparts:lista-vista) */
function irEditor(chave: 'goparts:lista-abrir' | 'goparts:lista-vista', valor: string): void {
  try { sessionStorage.setItem(chave, valor); } catch { /* abre o editor como estiver */ }
  /* já se está no ecrã da lista: só troca a versão (um só romafe:versao; dois fariam o editor voltar a «Minhas listas») */
  if (document.querySelector('.ecra:not([hidden])')?.getAttribute('data-ecra') !== 'lista') mostrar('lista');
  mostrarVersao('v2');
}

/* ---------- armar e eventos ---------- */
function armar(): void {
  const p = vivo(); if (!p || p.dataset.l9Pronto) return; p.dataset.l9Pronto = '1';
  desenhar(p, filtros());
  const a = det(); if (a && listaV9(a.id)) abrir(p, a.id, a.aba);
}
export function iniciar(): void {
  let pedido = 0;
  new MutationObserver(() => { if (!pedido) pedido = requestAnimationFrame(() => { pedido = 0; armar(); }); }).observe(document.body, { childList: true, subtree: true });
  ['romafe:versao', 'romafe:ecra'].forEach((e) => document.addEventListener(e, () => requestAnimationFrame(armar)));
  requestAnimationFrame(armar);
  let tq = 0;
  document.addEventListener('input', (ev) => { const t = ev.target as HTMLInputElement, p = t.closest<HTMLElement>('.portal--l9'); if (!p || !t.matches('[data-l9-q]')) return; window.clearTimeout(tq); tq = window.setTimeout(() => desenhar(p, { ...filtros(), q: t.value.trim() }), 140); });
  document.addEventListener('keydown', (ev) => {
    const p = vivo(); if (!p) return; const t = ev.target as HTMLElement;
    if (t.matches('.o9-abas [data-l9-aba]') && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft')) { ev.preventDefault(); ev.stopPropagation(); const bs = [...p.querySelectorAll<HTMLElement>('.o9-abas [data-l9-aba]')], j = (bs.indexOf(t) + (ev.key === 'ArrowRight' ? 1 : -1) + bs.length) % bs.length; mudarAba(p, bs[j].dataset.l9Aba as AbaL, true); return; }
    if (ev.key !== 'Escape') return;
    if (p.querySelector('.v9-bot__painel.is-aberto') || document.querySelector('dialog[open]')) return;
    fechar(p);
  }, true);
  document.addEventListener('click', (ev) => {
    const t = ev.target as HTMLElement, p = t.closest<HTMLElement>('.portal--l9'); if (!p) return;
    let b: HTMLElement | null; const f = filtros();
    if ((b = t.closest('[data-l9-estado]'))) { const e = b.dataset.l9Estado as FiltrosL['estado']; desenhar(p, { ...f, estado: f.estado === e ? '' : e }); return; }
    if ((b = t.closest('[data-l9-vista]'))) { desenhar(p, { ...f, vista: b.dataset.l9Vista as FiltrosL['vista'] }, 'vt'); return; }
    if (t.closest('[data-l9-limpar]')) { desenhar(p, { ...FILTROS_L0(), vista: f.vista }); return; }
    if (t.closest('[data-l9-exportar]')) { exportar(p); return; }
    if ((b = t.closest('[data-l9-expandir]'))) { const id = b.dataset.l9Expandir!, ab = lerJ<string[]>(K.abertos, []), sim = b.getAttribute('aria-expanded') !== 'true'; gravar(K.abertos, sim ? [...ab, id] : ab.filter((x) => x !== id)); b.setAttribute('aria-expanded', String(sim)); const c = p.querySelector<HTMLElement>(`#l9-c-${CSS.escape(id)}`)!; c.hidden = !sim; if (sim && !quieto()) { c.classList.remove('is-a-entrar'); void c.offsetWidth; c.classList.add('is-a-entrar'); } return; }
    if ((b = t.closest('[data-l9-abrir]'))) { abrir(p, b.dataset.l9Abrir!); return; }
    if (t.closest('[data-l9-fechar]')) { fechar(p); return; }
    if ((b = t.closest('[data-l9-aba]')) && b.getAttribute('role') === 'tab') { mudarAba(p, b.dataset.l9Aba as AbaL); return; }
    if (t.closest('[data-l9-nova]')) { irEditor('goparts:lista-vista', 'nova'); return; }
    if ((b = t.closest('[data-l9-editar]'))) { irEditor('goparts:lista-abrir', b.dataset.l9Editar!); return; }
    if ((b = t.closest<HTMLButtonElement>('[data-l9-carrinho]'))) {
      const l = listaV9(b.dataset.l9Carrinho!)!, ps = l.pecas.filter((x) => x.pvp !== null && (x.porto ?? 0) + (x.sacavem ?? 0) > 0), fora = l.pecas.length - ps.length;
      (b as HTMLButtonElement).disabled = true;
      void Promise.all(ps.map((x) => carrinho.adicionar(x.ref, x.qtd))).then((oks) => { const n = oks.filter(Boolean).length; msg(p, `${n} ${n === 1 ? 'peça posta' : 'peças postas'} no carrinho${fora ? ` · ${fora} ${fora === 1 ? 'ficou' : 'ficaram'} de fora (sem preço ou sem stock)` : ''}. A mão-de-obra não vai para o carrinho.`); });
      return;
    }
    if ((b = t.closest('[data-l9-duplicar]'))) { const l = listaV9(b.dataset.l9Duplicar!)!; msg(p, `Cópia preparada: «${l.nome} (cópia)», em rascunho, com ${l.pecas.length + l.mao.length + l.custos.length} artigos. Nesta demonstração não é guardada.`); return; }
    if ((b = t.closest('[data-l9-enviar]'))) { const l = listaV9(b.dataset.l9Enviar!)!, c = contas(l); msg(p, `Orçamento de ${l.nome} preparado para enviar (${c.semPreco.length ? 'total parcial' : 'total'} de ${euros(c.total)} com IVA). Nesta demonstração não é enviado.`); return; }
  });
}
