/* =========================================================
   PEÇA A PEÇA — Guias, Faturas e Devoluções V9: o que mexe (3 dez. 2026). Ver portal/v9/documentos-v9.ts.
   O mesmo que os Pedidos V9 (comportamento/pedidos-v9.ts), para os três documentos:
   - pesquisa, indicadores-filtro, filtros (guardáveis no navegador) e a vista vivem na sessão, um por documento;
     exportar descarrega um CSV do que está filtrado;
   - o documento abre num painel à direita, por cima (a lista não se mexe); fechar (botão, Esc) devolve o foco;
   - voltar a encomendar abre a revisão dos Pedidos V9 (só «Adicionar ao carrinho» põe alguma coisa no carrinho);
   - «Devolver artigos» abre a Nova devolução de quatro passos já na guia (devolucao-nova.ts);
   - chegar de outro ecrã com goparts:abrir-guia / abrir-fatura / abrir-devolucao abre esse documento.
   ========================================================= */
import * as carrinho from './carrinho';
import { mostrar } from '../../../comum/ecras';
import { definirContexto } from './v9';
import { CFG, doc, filtrar, FILTROS0, DocsOverview, DocList, DocCards, DocChronology, DocItems, DocDetail, abaD, itensDoDoc, DocNotifications, type TipoD, type FiltrosD, type AbaD, type DocV9 } from '../portal/v9/documentos-v9';
import { documentoResumo, ReorderReview, type ItemRep } from '../portal/v9/pedidos-v9';
import { esc, euros, L, ICONES } from '../portal/v9/componentes';

const quieto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.animacoes === 'nao';
const vivo = () => document.querySelector<HTMLElement>('.ecra:not([hidden]) > .versao:not([hidden]) .portal--d9');
const tipo = (p: HTMLElement) => p.dataset.d9Tipo as TipoD;
const lerJ = <T,>(c: string, d: T, s: Storage = sessionStorage): T => { try { const v = s.getItem(c); return v ? JSON.parse(v) as T : d; } catch { return d; } };
const gravar = (c: string, v: unknown, s: Storage = sessionStorage) => { try { s.setItem(c, JSON.stringify(v)); } catch { /* fica na página */ } };
const K = (t: TipoD) => ({ f: `goparts:d9:${t}:filtros`, abertos: `goparts:d9:${t}:abertos`, det: `goparts:d9:${t}:detalhe`, guardados: `goparts:d9:${t}:guardados`, lidas: `goparts:d9:${t}:lidas` });
const CHEGADA: Record<TipoD, string> = { guias: 'goparts:abrir-guia', faturas: 'goparts:abrir-fatura', devolucoes: 'goparts:abrir-devolucao' };
const filtros = (t: TipoD): FiltrosD => ({ ...FILTROS0(), ...lerJ<Partial<FiltrosD>>(K(t).f, {}) });
const aviso = (p: HTMLElement, s: string) => { const a = p.querySelector('[data-mt-aviso]'); if (a) a.textContent = s; };

/* ---------- a lista ---------- */
function desenhar(p: HTMLElement, f: FiltrosD): void {
  const t = tipo(p), c = CFG[t]; gravar(K(t).f, f);
  const ds = filtrar(t, f), corpo = p.querySelector<HTMLElement>('[data-d9-corpo]')!;
  p.querySelector<HTMLElement>('[data-d9-resumo]')!.innerHTML = DocsOverview(t, f);
  corpo.dataset.vista = f.vista;
  corpo.innerHTML = !ds.length ? `<div class="g9-vazio">${L(ICONES.search)}<b>Nenhum documento com estes critérios.</b><span>Tire um filtro ou procure por outro número, artigo ou pedido.</span><button type="button" class="btn btn--sm" data-d9-limpar>${L(ICONES.rotate, 'btn__icone')}<span class="btn__rotulo">Limpar os filtros</span></button></div>`
    : f.vista === 'blocos' ? DocCards(ds, lerJ<string[]>(K(t).abertos, [])) : f.vista === 'cronologia' ? DocChronology(ds) : f.vista === 'artigos' ? DocItems(t, ds, f.agrupar) : DocList(t, ds);
  const n = ['de', 'ate', 'vmin', 'vmax', 'armazem'].filter((x) => (f as Record<string, unknown>)[x]).length + f.extra.split(',').filter(Boolean).length;
  const ind = c.ind.find((i) => i.k === f.ind);
  p.querySelector<HTMLElement>('[data-d9-n]')!.textContent = `${ds.length} ${ds.length === 1 ? c.um : c.varios}${ind ? ` · ${ind.nome.toLowerCase()}` : ''}${f.q ? ` · «${f.q}»` : ''}`;
  const fn = p.querySelector<HTMLElement>('[data-d9-filtros-n]'); if (fn) fn.textContent = n ? String(n) : '';
  p.querySelectorAll<HTMLElement>('[data-d9-vista]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.d9Vista === f.vista)));
  const q = p.querySelector<HTMLInputElement>('[data-d9-q]')!; if (document.activeElement !== q) q.value = f.q;
  p.querySelectorAll<HTMLInputElement>('[data-d9-f]').forEach((i) => { if (document.activeElement !== i) i.value = String((f as Record<string, unknown>)[i.dataset.d9F!] ?? ''); });
  p.querySelectorAll<HTMLInputElement>('[data-d9-x]').forEach((i) => { i.checked = f.extra.split(',').includes(i.dataset.d9X!); });
  const det = lerJ<{ num: string } | null>(K(t).det, null); if (det) p.querySelectorAll('[data-d9-linha]').forEach((r) => r.classList.toggle('is-visto', (r as HTMLElement).dataset.d9Linha === det.num));
  pintarGuardados(p);
}
function pintarGuardados(p: HTMLElement): void {
  const t = tipo(p), gs = lerJ<{ nome: string; f: FiltrosD }[]>(K(t).guardados, [], localStorage), c = p.querySelector<HTMLElement>('[data-d9-guardados]'); if (!c) return;
  c.innerHTML = gs.length ? `<p class="g9-sub">Filtros guardados</p>${gs.map((g, i) => `<span class="o9-gd"><button type="button" class="g9-chip" data-d9-aplicar-g="${i}">${esc(g.nome)}</button><button type="button" class="o9-gd__x" data-d9-apagar-g="${i}" aria-label="Apagar o filtro ${esc(g.nome)}">${L(ICONES.x)}</button></span>`).join('')}` : '';
}
function exportar(p: HTMLElement): void {
  const t = tipo(p), c = CFG[t], ds = filtrar(t, filtros(t));
  const linhas = [[c.doc, 'Data', 'Pedido', c.colEstado, c.colSeg[0], 'Artigos', 'Unidades', c.colValor, 'Ligações'],
    ...ds.map((d) => [d.num, d.data, d.pedido ?? '', c.est[d.estado].nome, c.colSeg[1](d), String(d.linhas.length), String(d.linhas.reduce((s, l) => s + l.qtd, 0)), d.valor === null ? '' : d.valor.toFixed(2).replace('.', ','), [...new Set(d.cadeia.flat().map((l) => l.num))].filter((n) => n !== d.num).join(' ')])];
  const csv = '﻿' + linhas.map((l) => l.map((x) => `"${x.replace(/"/g, '""')}"`).join(';')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = `${t}-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); URL.revokeObjectURL(a.href);
  aviso(p, `${ds.length} ${c.varios} exportados para CSV.`);
}

/* ---------- o painel ---------- */
const det = (t: TipoD) => lerJ<{ num: string; aba: AbaD } | null>(K(t).det, null);
const docAberto = (p: HTMLElement): DocV9 | undefined => { const a = det(tipo(p)); return a ? doc(tipo(p), a.num) : undefined; };
function abrir(p: HTMLElement, num: string, aba: AbaD = 'resumo'): void {
  const t = tipo(p), d = doc(t, num); if (!d) return;
  gravar(K(t).det, { num, aba });
  const el = p.querySelector<HTMLElement>('[data-d9-det]')!;
  el.innerHTML = DocDetail(d, aba); el.hidden = false; requestAnimationFrame(() => el.classList.add('is-aberto'));
  marcarAba(el); p.querySelectorAll('[data-d9-linha]').forEach((r) => r.classList.toggle('is-visto', (r as HTMLElement).dataset.d9Linha === num));
  el.querySelector<HTMLElement>('[data-d9-fechar]')?.focus({ preventScroll: true });
  definirContexto({ id: num, rotulo: `${CFG[t].doc} ${num} · ${CFG[t].est[d.estado].nome}` });
}
function fechar(p: HTMLElement): void {
  const t = tipo(p), el = p.querySelector<HTMLElement>('[data-d9-det]')!; if (el.hidden) return;
  const num = det(t)?.num ?? ''; gravar(K(t).det, null);
  el.classList.remove('is-aberto'); window.setTimeout(() => { if (!el.classList.contains('is-aberto')) { el.hidden = true; el.innerHTML = ''; } }, quieto() ? 0 : 260);
  p.querySelector<HTMLElement>(`[data-d9-linha="${CSS.escape(num)}"] [data-d9-abrir], [data-d9-linha="${CSS.escape(num)}"] [data-d9-expandir]`)?.focus({ preventScroll: true });
}
function marcarAba(el: HTMLElement): void { const s = el.querySelector<HTMLElement>('.g9-aba[aria-selected="true"]'), m = el.querySelector<HTMLElement>('.g9-abas__marca'); if (s && m) { m.style.setProperty('--x', `${s.offsetLeft}px`); m.style.setProperty('--w', `${s.offsetWidth}px`); } }
function mudarAba(p: HTMLElement, aba: AbaD, foco = false): void {
  const t = tipo(p), a = det(t); if (!a) return; const d = doc(t, a.num)!, el = p.querySelector<HTMLElement>('[data-d9-det]')!;
  gravar(K(t).det, { ...a, aba });
  el.querySelectorAll<HTMLElement>('[role="tab"][data-d9-aba]').forEach((b) => { const s = b.dataset.d9Aba === aba; b.setAttribute('aria-selected', String(s)); b.tabIndex = s ? 0 : -1; if (s && foco) b.focus(); });
  const pn = el.querySelector<HTMLElement>('[data-d9-painel]')!; pn.setAttribute('aria-labelledby', `d9-aba-${aba}`);
  pn.classList.remove('is-a-entrar'); void pn.offsetWidth; pn.innerHTML = abaD(d, aba); if (!quieto()) pn.classList.add('is-a-entrar'); marcarAba(el);
}
function contasSel(el: HTMLElement): void {
  const cs = [...el.querySelectorAll<HTMLInputElement>('[data-d9-sel]')], n = cs.filter((c) => c.checked).length;
  const tx = el.querySelector('[data-d9-sel-n]'); if (tx) tx.textContent = n ? `${n} ${n === 1 ? 'escolhido' : 'escolhidos'}` : 'Nenhum escolhido';
  el.querySelectorAll<HTMLButtonElement>('[data-d9-rep-sel]').forEach((b) => { b.disabled = !n; });
  cs.forEach((c) => c.closest('.o9-l')?.classList.toggle('is-escolhida', c.checked));
}

/* ---------- a revisão (a dos Pedidos V9) ---------- */
function rever(p: HTMLElement, its: ItemRep[], titulo: string): void {
  const dlg = p.querySelector<HTMLDialogElement>('[data-d9-rvj]')!;
  dlg.innerHTML = ReorderReview(its.map((z) => ({ ...z })), titulo); if (!dlg.open) dlg.showModal(); contasRev(dlg);
}
function contasRev(dlg: HTMLElement): void {
  const ls = [...dlg.querySelectorAll<HTMLElement>('[data-o9-rv]')].filter((l) => l.dataset.ref);
  const total = ls.reduce((s, l) => s + Number(l.dataset.preco) * Number(l.querySelector('output')!.textContent), 0), fora = dlg.querySelectorAll('.o9-rv__l.is-fora').length;
  dlg.querySelector('[data-o9-rv-n]')!.textContent = `${ls.length} ${ls.length === 1 ? 'artigo' : 'artigos'} para o carrinho${fora ? ` · ${fora} fora do catálogo online` : ''}`;
  dlg.querySelector('[data-o9-rv-total]')!.textContent = euros(total);
  dlg.querySelector<HTMLButtonElement>('[data-o9-rv-add]')!.disabled = !ls.length;
}

/* ---------- armar e eventos ---------- */
function armar(): void {
  const p = vivo(); if (!p || p.dataset.d9Pronto) return; p.dataset.d9Pronto = '1';
  const t = tipo(p); desenhar(p, filtros(t));
  const n = p.querySelector('[data-d9-notif]'); if (n) n.outerHTML = DocNotifications(t, lerJ<string[]>(K(t).lidas, [], localStorage));
  let chegou: string | null = null; try { chegou = sessionStorage.getItem(CHEGADA[t]); if (chegou) sessionStorage.removeItem(CHEGADA[t]); } catch { /* nada */ }
  const a = chegou ? { num: chegou, aba: 'resumo' as AbaD } : det(t); if (a && doc(t, a.num)) abrir(p, a.num, a.aba);
}
export function iniciar(): void {
  let pedido = 0;
  new MutationObserver(() => { if (!pedido) pedido = requestAnimationFrame(() => { pedido = 0; armar(); }); }).observe(document.body, { childList: true, subtree: true });
  ['romafe:versao', 'romafe:ecra'].forEach((e) => document.addEventListener(e, () => requestAnimationFrame(() => {
    armar();
    /* voltou a um ecrã já armado com um documento pedido por outro ecrã */
    const p = vivo(); if (!p) return; const t = tipo(p); let c: string | null = null; try { c = sessionStorage.getItem(CHEGADA[t]); if (c) sessionStorage.removeItem(CHEGADA[t]); } catch { /* nada */ }
    if (c && doc(t, c)) abrir(p, c);
  })));
  requestAnimationFrame(armar);
  let tq = 0;
  document.addEventListener('input', (ev) => { const el = ev.target as HTMLInputElement, p = el.closest<HTMLElement>('.portal--d9'); if (!p || !el.matches('[data-d9-q]')) return; window.clearTimeout(tq); tq = window.setTimeout(() => desenhar(p, { ...filtros(tipo(p)), q: el.value.trim() }), 140); });
  document.addEventListener('change', (ev) => {
    const el = ev.target as HTMLInputElement, p = el.closest<HTMLElement>('.portal--d9'); if (!p) return; const f = filtros(tipo(p));
    if (el.matches('[data-d9-f]')) { desenhar(p, { ...f, [el.dataset.d9F!]: el.value }); return; }
    if (el.matches('[data-d9-x]')) { const xs = new Set(f.extra.split(',').filter(Boolean)); if (el.checked) xs.add(el.dataset.d9X!); else xs.delete(el.dataset.d9X!); desenhar(p, { ...f, extra: [...xs].join(',') }); return; }
    const d = el.closest<HTMLElement>('[data-d9-det]');
    if (d && el.matches('[data-d9-sel]')) { contasSel(d); return; }
    if (d && el.matches('[data-d9-todos]')) { d.querySelectorAll<HTMLInputElement>('[data-d9-sel]:not(:disabled)').forEach((c) => { c.checked = el.checked; }); contasSel(d); }
  });
  document.addEventListener('submit', (ev) => {
    const fm = ev.target as HTMLElement; if (!fm.matches?.('[data-d9-apoio-form]')) return; ev.preventDefault();
    const ok = fm.querySelector<HTMLElement>('[data-d9-apoio-ok]')!; ok.hidden = false; ok.textContent = 'Pedido à equipa comercial preparado, com o documento em anexo. Nesta demonstração não é enviado: em produção segue para o comercial da sua conta.';
  });
  document.addEventListener('keydown', (ev) => {
    const p = vivo(); if (!p) return; const el = ev.target as HTMLElement;
    if (el.matches('.o9-abas [data-d9-aba]') && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft')) { ev.preventDefault(); ev.stopPropagation(); const bs = [...p.querySelectorAll<HTMLElement>('.o9-abas [data-d9-aba]')], j = (bs.indexOf(el) + (ev.key === 'ArrowRight' ? 1 : -1) + bs.length) % bs.length; mudarAba(p, bs[j].dataset.d9Aba as AbaD, true); return; }
    if (ev.key !== 'Escape' || p.querySelector('.v9-bot__painel.is-aberto') || document.querySelector('dialog[open]')) return;
    fechar(p);
  }, true);
  document.addEventListener('click', (ev) => {
    const el = ev.target as HTMLElement, p = el.closest<HTMLElement>('.portal--d9'); if (!p) return;
    const t = tipo(p), f = filtros(t); let b: HTMLElement | null;
    if ((b = el.closest('[data-d9-ind]'))) { const i = b.dataset.d9Ind!; desenhar(p, { ...f, ind: f.ind === i ? '' : i }); return; }
    if ((b = el.closest('[data-d9-vista]'))) { desenhar(p, { ...f, vista: b.dataset.d9Vista as FiltrosD['vista'] }); return; }
    if ((b = el.closest('[data-d9-agrupar]'))) { desenhar(p, { ...f, agrupar: b.dataset.d9Agrupar as FiltrosD['agrupar'] }); return; }
    if (el.closest('[data-d9-limpar]')) { desenhar(p, { ...FILTROS0(), vista: f.vista, agrupar: f.agrupar }); return; }
    if (el.closest('[data-d9-guardar-f]')) {
      const c = CFG[t], gs = lerJ<{ nome: string; f: FiltrosD }[]>(K(t).guardados, [], localStorage);
      const nome = [c.ind.find((i) => i.k === f.ind)?.nome, ...f.extra.split(',').filter(Boolean).map((x) => c.extra.find(([kk]) => kk === x)?.[1]), f.armazem, f.q && `«${f.q}»`, (f.de || f.ate) && `${f.de || '…'}→${f.ate || '…'}`].filter(Boolean).join(' · ') || `Todas as ${c.varios}`;
      gravar(K(t).guardados, [{ nome, f }, ...gs.filter((g) => g.nome !== nome)].slice(0, 6), localStorage); pintarGuardados(p); aviso(p, `Filtro «${nome}» guardado.`); return;
    }
    if ((b = el.closest('[data-d9-aplicar-g]'))) { const g = lerJ<{ nome: string; f: FiltrosD }[]>(K(t).guardados, [], localStorage)[Number(b.dataset.d9AplicarG)]; if (g) desenhar(p, { ...g.f, vista: f.vista }); return; }
    if ((b = el.closest('[data-d9-apagar-g]'))) { const gs = lerJ<{ nome: string; f: FiltrosD }[]>(K(t).guardados, [], localStorage); gs.splice(Number(b.dataset.d9ApagarG), 1); gravar(K(t).guardados, gs, localStorage); pintarGuardados(p); return; }
    if (el.closest('[data-d9-exportar]')) { exportar(p); return; }
    if ((b = el.closest('[data-d9-expandir]'))) { const num = b.dataset.d9Expandir!, ab = lerJ<string[]>(K(t).abertos, []), sim = b.getAttribute('aria-expanded') !== 'true'; gravar(K(t).abertos, sim ? [...ab, num] : ab.filter((z) => z !== num)); b.setAttribute('aria-expanded', String(sim)); const c = p.querySelector<HTMLElement>(`#d9-c-${CSS.escape(num)}`)!; c.hidden = !sim; if (sim && !quieto()) { c.classList.remove('is-a-entrar'); void c.offsetWidth; c.classList.add('is-a-entrar'); } return; }
    if ((b = el.closest('[data-d9-abrir]'))) { if (b.dataset.d9Ev) { const l = lerJ<string[]>(K(t).lidas, [], localStorage); gravar(K(t).lidas, [...new Set([...l, b.dataset.d9Ev])], localStorage); b.closest('li')?.classList.add('is-lida'); b.closest('details')?.removeAttribute('open'); } abrir(p, b.dataset.d9Abrir!); return; }
    if (el.closest('[data-d9-fechar]')) { fechar(p); return; }
    if ((b = el.closest('[data-d9-aba]'))) { mudarAba(p, b.dataset.d9Aba as AbaD); return; }
    /* voltar a encomendar: sempre pela revisão */
    if ((b = el.closest('[data-d9-rep-doc]'))) { const d = doc(t, b.dataset.d9RepDoc!)!; rever(p, itensDoDoc(d), `Voltar a encomendar de ${d.num}`); return; }
    if (el.closest('[data-d9-rep-sel]')) { const d = docAberto(p)!, idx = [...p.querySelectorAll<HTMLInputElement>('[data-d9-det] [data-d9-sel]:checked')].map((c) => Number(c.dataset.d9Sel)); rever(p, itensDoDoc(d, idx), `Voltar a encomendar ${idx.length} ${idx.length === 1 ? 'artigo' : 'artigos'} de ${d.num}`); return; }
    if ((b = el.closest('[data-d9-rep-ref]'))) { const r = JSON.parse(b.dataset.d9RepRef!) as { num: string; i: number }, d = doc(t, r.num)!; rever(p, itensDoDoc(d, [r.i]), 'Voltar a encomendar este artigo'); return; }
    if ((b = el.closest('[data-o9-rv-q]'))) { const o = b.parentElement!.querySelector('output')!; o.textContent = String(Math.max(1, Math.min(999, Number(o.textContent) + Number(b.dataset.o9RvQ)))); contasRev(b.closest('dialog')!); return; }
    if ((b = el.closest('[data-o9-rv-tirar]'))) { const dlg = b.closest<HTMLElement>('dialog')!; b.closest('.o9-rv__l')!.remove(); contasRev(dlg); return; }
    if (el.closest('[data-o9-rv-fechar]')) { p.querySelector<HTMLDialogElement>('[data-d9-rvj]')!.close(); return; }
    if ((b = el.closest<HTMLButtonElement>('[data-o9-rv-add]'))) {
      const dlg = b.closest<HTMLDialogElement>('dialog')!, ls = [...dlg.querySelectorAll<HTMLElement>('[data-o9-rv]')].filter((l) => l.dataset.ref).map((l) => ({ ref: l.dataset.ref!, qtd: Number(l.querySelector('output')!.textContent) }));
      const r = b.querySelector('.btn__rotulo')!; (b as HTMLButtonElement).disabled = true; r.textContent = 'A adicionar…';
      void Promise.all(ls.map((l) => carrinho.adicionar(l.ref, l.qtd))).then((oks) => { const n = oks.filter(Boolean).length; r.textContent = `${n} ${n === 1 ? 'artigo' : 'artigos'} no carrinho`; aviso(p, r.textContent); window.setTimeout(() => dlg.close(), 1100); });
      return;
    }
    /* devolver: a Nova devolução já na guia */
    if ((b = el.closest('[data-d9-devolver]'))) {
      try { sessionStorage.setItem('goparts:devolver-guia', b.dataset.d9Devolver!); } catch { /* abre só o ecrã */ }
      if (t === 'devolucoes') { document.dispatchEvent(new CustomEvent('romafe:versao')); return; }
      mostrar('devolucoes'); return;
    }
    if ((b = el.closest('[data-d9-garagem]'))) { gravar('goparts:g9:aberto', { id: b.dataset.d9Garagem, aba: 'historico' }); mostrar('garagem'); return; }
    if (el.closest('[data-d9-imprimir]')) { window.print(); return; }
    /* documentos: o resumo no sítio; abrir no ecrã do documento */
    if ((b = el.closest('[data-d9-doc]'))) {
      const [tp, num] = b.dataset.d9Doc!.split(/:(.+)/), v = b.closest('.o9-flux')?.querySelector<HTMLElement>('[data-d9-docver]');
      const eu = (tp === 'guia' && t === 'guias') || ((tp === 'fatura' || tp === 'credito') && t === 'faturas') || (tp === 'devolucao' && t === 'devolucoes');
      if (eu && doc(t, num)) { abrir(p, num, 'documentos'); return; }
      if (v) { v.innerHTML = documentoResumo(tp === 'credito' ? 'fatura' : tp, num).replace(/data-o9-ir=/g, 'data-d9-ir='); b.closest('.o9-flux')?.querySelectorAll('.o9-dn').forEach((n) => n.classList.toggle('is-sel', n === b)); }
      return;
    }
    if ((b = el.closest('[data-d9-ir]'))) {
      const ecra = b.dataset.d9Ir!, chave = b.dataset.chave, valor = b.dataset.valor!;
      if (ecra === t && valor) { abrir(p, valor); return; }
      if (chave) try { sessionStorage.setItem(chave, valor); } catch { /* abre o ecrã */ }
      mostrar(ecra); return;
    }
    if ((b = el.closest('[data-d9-bot]'))) { const fab = p.querySelector<HTMLElement>('[data-v9-bot-fab]'); if (fab && fab.getAttribute('aria-expanded') !== 'true') fab.click(); window.setTimeout(() => p.querySelector<HTMLElement>(`[data-v9-bot-acao="${b!.dataset.d9Bot}"]`)?.click(), 60); }
  });
}
