/* =========================================================
   PEÇA A PEÇA — Informação técnica V9: o que mexe (4 dez. 2026). Ver portal/v9/tecnica-v9.ts.
   Como os Pedidos V9 (comportamento/pedidos-v9.ts):
   - o veículo, a pesquisa, o grupo, o sistema e a vista vivem na sessão; trocar de vista é uma View Transition;
   - escolher o veículo: um cartão da Garagem ou um resultado da pesquisa; «Mudar» abre e fecha a escolha;
   - o documento abre num painel à direita, por cima: a lista não se mexe; fechar (botão, Esc) devolve o foco à linha;
   - «Abrir no WorkshopData» só avisa (nesta demonstração não sai do protótipo); «Peças para…» abre a Pesquisar peças.
   ========================================================= */
import { mostrar } from '../../../comum/ecras';
import { definirContexto } from './v9';
import { T9_0, VehicleCards, VehicleResults, VehicleBar, GroupOverview, corpoT9, contagemT9, DocDetail, veiculoDe, docsDe, type EstadoT9 } from '../portal/v9/tecnica-v9';

const quieto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.animacoes === 'nao';
const vivo = () => document.querySelector<HTMLElement>('.ecra:not([hidden]) > .versao:not([hidden]) [data-t9]');
const K = { e: 'goparts:t9:estado', det: 'goparts:t9:detalhe' };
const lerJ = <T,>(k: string, d: T): T => { try { const v = sessionStorage.getItem(k); return v ? JSON.parse(v) as T : d; } catch { return d; } };
const gravar = (k: string, v: unknown) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* fica na página */ } };
const estado = (): EstadoT9 => { const e = { ...T9_0(), ...lerJ<Partial<EstadoT9>>(K.e, {}) }; return veiculoDe(e.chave) ? e : { ...e, chave: T9_0().chave }; };
function vt(fazer: () => void): void {
  const d = document as Document & { startViewTransition?: (f: () => void) => unknown };
  if (quieto() || !d.startViewTransition) fazer(); else d.startViewTransition(fazer);
}
const aviso = (m: HTMLElement, t: string) => { const s = m.closest('.portal')?.querySelector('[data-mt-aviso]'); if (s) s.textContent = t; };
const $ = <T extends HTMLElement = HTMLElement>(m: HTMLElement, s: string) => m.querySelector<T>(s)!;

/* ---------- desenhar ---------- */
function desenhar(m: HTMLElement, e: EstadoT9, como: 'vt' | 'nada' = 'nada'): void {
  gravar(K.e, e);
  const v = veiculoDe(e.chave), docs = v ? docsDe(v) : [];
  const fazer = () => {
    const esc = $(m, '[data-t9-escolha]'); esc.hidden = !!v && !e.escolher;
    $(m, '[data-t9-frota]').innerHTML = VehicleCards(e);
    $(m, '[data-t9-vres]').innerHTML = VehicleResults(e);
    const vq = $<HTMLInputElement>(m, '[data-t9-vq]'); if (document.activeElement !== vq) vq.value = e.vq;
    $(m, '[data-t9-faixa]').innerHTML = VehicleBar(v, e);
    const r = $(m, '[data-t9-resumo]'); r.hidden = !docs.length; r.innerHTML = GroupOverview(docs, e);
    $(m, '[data-t9-barra]').hidden = !docs.length;
    const q = $<HTMLInputElement>(m, '[data-t9-q]'); if (document.activeElement !== q) q.value = e.q;
    const s = $<HTMLSelectElement>(m, '[data-t9-sistema]'); s.value = e.sistema;
    [...s.options].forEach((o) => { if (o.value) o.disabled = !docs.some((d) => d.sistema === o.value); });
    m.querySelectorAll<HTMLElement>('[data-t9-vista]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.t9Vista === e.vista)));
    $(m, '[data-t9-n]').textContent = contagemT9(v, e);
    const c = $(m, '[data-t9-corpo]'); c.dataset.vista = e.vista; c.innerHTML = corpoT9(v, e);
    const aberto = lerJ<string | null>(K.det, null); if (aberto) marcar(m, aberto);
  };
  if (como === 'vt') vt(fazer); else fazer();
}
function marcar(m: HTMLElement, id: string | null): void {
  m.querySelectorAll<HTMLElement>('[data-t9-linha]').forEach((r) => r.classList.toggle('is-visto', r.dataset.t9Linha === id));
}

/* ---------- o painel ---------- */
function abrir(m: HTMLElement, id: string): void {
  const e = estado(), v = veiculoDe(e.chave), d = v && docsDe(v).find((x) => x.id === id); if (!v || !d) return;
  gravar(K.det, id);
  const p = $(m, '[data-t9-det]');
  p.innerHTML = DocDetail(v, d); p.hidden = false; requestAnimationFrame(() => p.classList.add('is-aberto'));
  marcar(m, id);
  p.querySelector<HTMLElement>('[data-t9-fechar]')?.focus({ preventScroll: true });
  definirContexto({ id: `t9-${v.chave}-${id}`, rotulo: `Informação técnica · ${d.titulo} · ${v.marca} ${v.versao}` });
}
function fechar(m: HTMLElement): void {
  const p = $(m, '[data-t9-det]'); if (p.hidden) return;
  const id = lerJ<string | null>(K.det, null); gravar(K.det, null);
  p.classList.remove('is-aberto'); window.setTimeout(() => { if (!p.classList.contains('is-aberto')) { p.hidden = true; p.innerHTML = ''; } }, quieto() ? 0 : 260);
  marcar(m, null);
  if (id) m.querySelector<HTMLElement>(`[data-t9-abrir="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
}

function armar(): void {
  const m = vivo(); if (!m || m.dataset.t9Pronto) return; m.dataset.t9Pronto = '1';
  desenhar(m, estado());
  const id = lerJ<string | null>(K.det, null); if (id) abrir(m, id);
}

export function iniciar(): void {
  let pedido = 0;
  new MutationObserver(() => { if (!pedido) pedido = requestAnimationFrame(() => { pedido = 0; armar(); }); }).observe(document.body, { childList: true, subtree: true });
  ['romafe:versao', 'romafe:ecra'].forEach((ev) => document.addEventListener(ev, () => requestAnimationFrame(armar)));
  requestAnimationFrame(armar);
  let tq = 0;
  document.addEventListener('input', (ev) => {
    const t = ev.target as HTMLInputElement, m = t.closest<HTMLElement>('[data-t9]'); if (!m) return;
    if (t.matches('[data-t9-q]')) { window.clearTimeout(tq); tq = window.setTimeout(() => desenhar(m, { ...estado(), q: t.value.trim() }), 140); return; }
    if (t.matches('[data-t9-vq]')) { window.clearTimeout(tq); tq = window.setTimeout(() => { const e = { ...estado(), vq: t.value }; gravar(K.e, e); $(m, '[data-t9-vres]').innerHTML = VehicleResults(e); }, 140); }
  });
  document.addEventListener('change', (ev) => {
    const t = ev.target as HTMLSelectElement, m = t.closest<HTMLElement>('[data-t9]'); if (!m) return;
    if (t.matches('[data-t9-sistema]')) desenhar(m, { ...estado(), sistema: t.value as EstadoT9['sistema'] });
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape') return; const m = vivo(); if (!m) return;
    if (m.querySelector('.v9-bot__painel.is-aberto') || document.querySelector('dialog[open]')) return;
    const p = $(m, '[data-t9-det]'); if (!p.hidden) { fechar(m); return; }
    const e = estado(); if (e.escolher && veiculoDe(e.chave)) { desenhar(m, { ...e, escolher: false }); m.querySelector<HTMLElement>('[data-t9-mudar]')?.focus(); }
  }, true);
  document.addEventListener('click', (ev) => {
    const t = ev.target as HTMLElement, m = t.closest<HTMLElement>('[data-t9]'); if (!m) return;
    let b: HTMLElement | null; const e = estado();
    if ((b = t.closest('[data-t9-veiculo]'))) {
      fechar(m); desenhar(m, { ...e, chave: b.dataset.t9Veiculo!, escolher: false, grupo: '', sistema: '', q: '' }, 'vt');
      const v = veiculoDe(b.dataset.t9Veiculo!); if (v) aviso(m, `Veículo escolhido: ${v.marca} ${v.modelo} ${v.versao}.`);
      return;
    }
    if (t.closest('[data-t9-mudar]')) { const sim = !e.escolher || !veiculoDe(e.chave); desenhar(m, { ...e, escolher: sim }); if (sim) m.querySelector<HTMLElement>('[data-t9-vq]')?.focus(); return; }
    if ((b = t.closest('[data-t9-grupo]'))) { const g = b.dataset.t9Grupo as EstadoT9['grupo']; desenhar(m, { ...e, grupo: e.grupo === g ? '' : g }); return; }
    if ((b = t.closest('[data-t9-vista]'))) { desenhar(m, { ...e, vista: b.dataset.t9Vista as EstadoT9['vista'] }, 'vt'); return; }
    if (t.closest('[data-t9-limpar]')) { desenhar(m, { ...e, grupo: '', sistema: '', q: '' }); return; }
    if ((b = t.closest('[data-t9-abrir]'))) { abrir(m, b.dataset.t9Abrir!); return; }
    if (t.closest('[data-t9-fechar]')) { fechar(m); return; }
    if (t.closest('[data-t9-wd]')) { aviso(m, 'Nesta demonstração o WorkshopData não abre: em produção abre o documento na conta WorkshopData da oficina, num separador novo.'); return; }
    if ((b = t.closest('[data-t9-ir]'))) { fechar(m); mostrar(b.dataset.t9Ir!); return; }
  });
}
