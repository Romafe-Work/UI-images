/* =========================================================
   PEÇA A PEÇA — Catálogo V9: o que mexe (2 dez. 2026). Ver portal/v9/catalogo-v9.ts.
   - O sítio onde se está (modo, área, família, série, marca, aplicação, «para a sua empresa») vive na sessão:
     voltar da Pesquisa ou da Garagem encontra o catálogo como estava.
   - Mudar de modo, de família ou de marca é uma View Transition curta (a imagem da família passa do bloco para a
     página da família); com «reduzir movimento», troca no sítio.
   - O mapa usa os fios da Garagem V9 (desenharFios) e acende o ramo escolhido.
   - «Pesquisar nesta família» e «Comparar esta gama» abrem a Pesquisar peças V9 com os critérios já postos.
   - O bot recebe o contexto da navegação; as respostas dele podem levar a uma família (data-c9-ir) ou à pesquisa.
   ========================================================= */
import { mostrar } from '../../../comum/ecras';
import { definirContexto } from './v9';
import { desenharFios } from './garagem-v9';
import { corpoC9, CatalogBreadcrumbs, CatalogExplorer, hierarquia, type EstadoC9, type Modo } from '../portal/v9/catalogo-v9';
import { VAZIO } from '../portal/v9/pesquisa-v9';

const quieto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.animacoes === 'nao';
const vivo = () => document.querySelector<HTMLElement>('.ecra:not([hidden]) > .versao:not([hidden]) .portal--c9');
const K = 'goparts:c9:estado';
const ler = (): EstadoC9 => { try { return { modo: 'entrada', pessoal: true, ...JSON.parse(sessionStorage.getItem(K) || '{}') }; } catch { return { modo: 'entrada', pessoal: true }; } };
const gravar = (e: EstadoC9) => { try { sessionStorage.setItem(K, JSON.stringify(e)); } catch { /* fica na página */ } };
function vt(fazer: () => void): Promise<void> {
  const d = document as Document & { startViewTransition?: (f: () => void) => { finished: Promise<void> } };
  if (quieto() || !d.startViewTransition) { fazer(); return Promise.resolve(); }
  return d.startViewTransition(fazer).finished.catch(() => undefined);
}

function contexto(e: EstadoC9): void {
  const refs = e.aplicacao && e.modo === 'aplicacao' ? [] : hierarquia.artigos({ familia: e.familia, serie: e.serie, marca: e.marca, area: e.familia ? undefined : e.area }).slice(0, 8).map((a) => a.ref);
  const rot = [e.modo === 'aplicacao' ? 'Solução' : e.modo === 'marca' ? 'Marca' : 'Catálogo', e.familia, e.serie, e.marca, e.aplicacao].filter(Boolean).join(' · ');
  definirContexto({ id: 'catalogo', tipo: 'catalogo', rotulo: rot, catalogo: { familia: e.familia, serie: e.serie, marca: e.marca, aplicacao: e.aplicacao, refs } });
}
async function ir(p: HTMLElement, alvo: Partial<EstadoC9>, de?: HTMLElement): Promise<void> {
  const antes = ler();
  const e: EstadoC9 = { modo: (alvo.modo ?? antes.modo) as Modo, pessoal: antes.pessoal, area: alvo.area, familia: alvo.familia, serie: alvo.serie, marca: alvo.marca, aplicacao: alvo.aplicacao };
  if (e.modo === 'marca' && !alvo.marca && alvo.modo === undefined) e.marca = antes.marca;
  gravar(e);
  const img = de?.closest('.c9-bloco, .c9-fam, li')?.querySelector<HTMLElement>('.pc-img, .c9-semimg');
  if (img) img.style.viewTransitionName = 'c9-ilu';
  await vt(() => {
    if (img) img.style.viewTransitionName = '';
    pintar(p, e);
    const d = p.querySelector<HTMLElement>('[data-c9-vt] .pc-img'); if (d && img) d.style.viewTransitionName = 'c9-ilu';
  });
  p.querySelectorAll<HTMLElement>('[data-c9-vt] .pc-img').forEach((x) => { x.style.viewTransitionName = ''; });
  const topo = p.querySelector<HTMLElement>('.c9-modos'); if (topo && topo.getBoundingClientRect().top < 0) topo.scrollIntoView({ block: 'start', behavior: quieto() ? 'auto' : 'smooth' });
  p.querySelector<HTMLElement>('.c9-det__t, .c9-h')?.setAttribute('tabindex', '-1');
}
function pintar(p: HTMLElement, e: EstadoC9): void {
  const corpo = p.querySelector<HTMLElement>('[data-c9-vista]')!;
  corpo.innerHTML = corpoC9(e); corpo.dataset.modo = e.modo;
  p.querySelector<HTMLElement>('.c9-modos')!.outerHTML = CatalogExplorer(e);
  p.querySelector<HTMLElement>('[data-c9-migalhas]')!.innerHTML = CatalogBreadcrumbs(e);
  p.querySelectorAll<HTMLElement>('[data-c9-pessoal]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.c9Pessoal === '1') === e.pessoal)));
  const tela = corpo.querySelector<HTMLElement>('[data-g9-tela]');
  if (tela) {
    requestAnimationFrame(() => {
      desenharFios(tela, !quieto());
      const sel = [...tela.querySelectorAll<HTMLElement>('.g9-no.is-sel')].map((n) => n.dataset.g9No);
      tela.classList.toggle('tem-sel', !!e.familia);
      tela.querySelectorAll<HTMLElement>('.g9-no').forEach((n) => n.classList.toggle('is-ligado', n.dataset.g9No === 'raiz' || sel.includes(n.dataset.g9No) || sel.includes(n.dataset.g9Pai)));
      tela.querySelectorAll<SVGPathElement>('.g9-fio').forEach((f) => f.classList.toggle('is-ligado', sel.includes(f.dataset.para) || sel.includes(f.dataset.de)));
    });
    new ResizeObserver(() => desenharFios(tela, false)).observe(tela);
  }
  contexto(e);
}
function pesquisar(o: Record<string, unknown>, cmp?: string[]): void {
  const c = { ...VAZIO(), ...o, modo: 'rapida' };
  try { sessionStorage.setItem('goparts:p9:criterios', JSON.stringify(c)); if (cmp) sessionStorage.setItem('goparts:p9:comparar', JSON.stringify(cmp)); } catch { /* abre só o ecrã */ }
  mostrar('pesquisa');
}

function armar(): void {
  const p = vivo(); if (!p || p.dataset.c9Pronto) return; p.dataset.c9Pronto = '1';
  if (p.querySelector<HTMLElement>('main')!.dataset.estado) return;
  pintar(p, ler());
}
export function iniciar(): void {
  let pedido = 0;
  new MutationObserver(() => { if (!pedido) pedido = requestAnimationFrame(() => { pedido = 0; armar(); }); }).observe(document.body, { childList: true, subtree: true });
  ['romafe:versao', 'romafe:ecra'].forEach((ev) => document.addEventListener(ev, () => requestAnimationFrame(armar)));
  requestAnimationFrame(armar);
  document.addEventListener('keydown', (ev) => {
    const t = ev.target as HTMLElement, p = t.closest<HTMLElement>('.portal--c9'); if (!p || !t.matches('[data-c9-modo]') || (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft')) return;
    ev.preventDefault(); ev.stopPropagation();
    const bs = [...p.querySelectorAll<HTMLElement>('.c9-modos [data-c9-modo]')], j = (bs.indexOf(t) + (ev.key === 'ArrowRight' ? 1 : -1) + bs.length) % bs.length;
    void ir(p, { modo: bs[j].dataset.c9Modo as Modo }).then(() => p.querySelector<HTMLElement>(`.c9-modos [data-c9-modo="${bs[j].dataset.c9Modo}"]`)?.focus());
  }, true);
  document.addEventListener('click', (ev) => {
    const t = ev.target as HTMLElement, p = t.closest<HTMLElement>('.portal--c9'); if (!p) return;
    let b: HTMLElement | null;
    if ((b = t.closest('[data-c9-ir]'))) { void ir(p, JSON.parse(b.dataset.c9Ir!), b); return; }
    if ((b = t.closest('[data-c9-modo]'))) { const m = b.dataset.c9Modo as Modo, e = ler(); void ir(p, { modo: m, familia: m === 'familia' || m === 'mapa' ? e.familia : undefined, area: e.area, marca: m === 'marca' ? e.marca : undefined, aplicacao: m === 'aplicacao' ? e.aplicacao : undefined }); return; }
    if ((b = t.closest('[data-c9-pessoal]'))) { const e = { ...ler(), pessoal: b.dataset.c9Pessoal === '1' }; gravar(e); void vt(() => pintar(p, e)); return; }
    if ((b = t.closest('[data-c9-pesquisar]'))) { pesquisar(JSON.parse(b.dataset.c9Pesquisar!)); return; }
    if ((b = t.closest('[data-c9-comparar]'))) { pesquisar({ familia: ler().familia ?? '' }, JSON.parse(b.dataset.c9Comparar!)); return; }
    if ((b = t.closest('[data-c9-bot]'))) { const fab = p.querySelector<HTMLElement>('[data-v9-bot-fab]')!; contexto(ler()); if (fab.getAttribute('aria-expanded') !== 'true') fab.click(); const a = b.dataset.c9Bot!; window.setTimeout(() => p.querySelector<HTMLElement>(`[data-v9-bot-acao="${CSS.escape(a)}"]`)?.click(), 60); return; }
    if (t.closest('[data-c9-tentar]')) { delete p.querySelector<HTMLElement>('main')!.dataset.estado; pintar(p, ler()); }
  });
}
