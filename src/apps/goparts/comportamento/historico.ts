/* =========================================================
   PEÇA A PEÇA — comportamento do histórico de documentos (26 nov. 2026)
   Pedidos v6, Guias v4, Faturas v3 e Devoluções v2 (portal/historico.ts). Os mesmos filtros servem as duas
   vistas (a cronologia e a tabela): pesquisa, período, as listas de cada ecrã; as etiquetas dos filtros ativos
   tiram-se uma a uma; a contagem e os meses acompanham. A vista escolhida fica guardada por ecrã. Os meses
   recolhem-se. A tabela ordena-se pelas colunas com botão. Um registo abre o painel de detalhe (um <dialog>
   modal: prende o foco, Esc fecha, o foco volta a quem o abriu). As ligações do painel abrem o outro ecrã já
   nesse documento (as chaves de sessionStorage de sempre: goparts:abrir-pedido, -guia, -fatura).
   ========================================================= */
import { mostrar } from '../../../comum/ecras';
import * as carrinho from './carrinho';

const quieto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $$ = <T extends Element = HTMLElement>(r: ParentNode, s: string) => Array.from(r.querySelectorAll<T>(s));
const ler = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const gravar = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* sem armazenamento */ } };

function portalDe(el: Element): HTMLElement | null { return el.closest<HTMLElement>('.portal--hx'); }
const plural = (main: HTMLElement, n: number) => { const p = main.closest('.portal--hx')!; return `${n} ${n === 1 ? p.getAttribute('data-hx-um') ?? '' : p.getAttribute('data-hx-varios') ?? ''}`.trim(); };

/* ---------- filtrar ---------- */
function filtrar(main: HTMLElement): void {
  const f = main.querySelector<HTMLFormElement>('[data-hx-filtros]')!;
  const q = f.querySelector<HTMLInputElement>('[data-hx-procura]')!.value.trim().toLowerCase();
  const de = f.querySelector<HTMLInputElement>('[data-hx-de]')!.value, ate = f.querySelector<HTMLInputElement>('[data-hx-ate]')!.value;
  const sels = $$<HTMLSelectElement>(f, 'select[data-hx-filtro]').filter((s) => s.value);
  const palavras = q.split(/\s+/).filter(Boolean);
  const passa = (el: HTMLElement) => palavras.every((w) => (el.dataset.procura ?? '').includes(w))
    && (!de || (el.dataset.data ?? '') >= de) && (!ate || (el.dataset.data ?? '') <= ate)
    && sels.every((s) => (el.getAttribute(`data-f-${s.dataset.hxFiltro}`) ?? '').split(' ').includes(s.value));
  let n = 0;
  $$(main, '.hx__item').forEach((li) => { const v = passa(li); li.hidden = !v; if (v) n++; });
  $$(main, '.hx__linha').forEach((tr) => { tr.hidden = !passa(tr); });
  /* os meses e os anos sem nada desaparecem; a contagem do mês acompanha */
  $$(main, '.hx__mes').forEach((m) => { const k = $$(m, '.hx__item:not([hidden])').length; m.hidden = !k; const c = m.querySelector('[data-hx-mes-n]'); if (c) c.textContent = c.textContent!.replace(/^\d+/, String(k)); });
  $$(main, '.hx__ano').forEach((a) => { let s = a.nextElementSibling, algum = false; while (s && !s.classList.contains('hx__ano')) { if (!(s as HTMLElement).hidden) algum = true; s = s.nextElementSibling; } (a as HTMLElement).hidden = !algum; });
  const total = $$(main, '.hx__item').length;
  main.querySelector('[data-hx-conta]')!.innerHTML = n === total ? plural(main, total) : `<b>${n}</b> de ${plural(main, total)}`;
  const vazio = main.querySelector<HTMLElement>('[data-hx-vazio]')!; vazio.hidden = n > 0;
  main.querySelector<HTMLElement>('[data-hx-crono]')!.classList.toggle('is-vazio', !n);
  main.querySelector<HTMLElement>('[data-hx-tabela]')!.classList.toggle('is-vazio', !n);
  chips(main, q, de, ate, sels);
  /* (2 dez.) uma frase sem resultados: oferece transformá-la em filtros, se houver o que perceber nela */
  const ib = main.querySelector<HTMLElement>('[data-hx-interpretar]'); if (ib) ib.hidden = !(n === 0 && q.includes(' ') && perceber(main, q, false));
  const dica = main.querySelector<HTMLElement>('.hx__perg-dica'); if (dica) dica.hidden = !(q.includes(' ') && perceber(main, q, false));
}

/* ---------- (2 dez.) a pesquisa percebe frases ----------
   «entregues em Lisboa em abril», «faturas vencidas», «por enviar 2024»: as palavras que dizem o nome de uma
   opção dos filtros deste ecrã (com plural), um mês (com ou sem ano) ou um ano passam a filtros; o resto fica na
   pesquisa. Hoje são regras; com o ia-service, a frase vai ao serviço e volta como os mesmos filtros. */
const sem = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const MESES_N = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const VAZIAS = new Set(['de', 'do', 'da', 'dos', 'das', 'em', 'no', 'na', 'nos', 'nas', 'a', 'o', 'as', 'os', 'e', 'que', 'com', 'por', 'para', 'ver', 'mostrar', 'mostra', 'quero', 'todas', 'todos', 'so', 'só', 'me', 'meus', 'minhas', 'estao', 'estão', 'esta', 'está', 'foram', 'guia', 'guias', 'pedido', 'pedidos', 'fatura', 'faturas', 'documento', 'documentos', 'devolucao', 'devolucoes']);
/** «entregue» também apanha «entregues»; «devolução», «devoluções»; «vencida», «vencidas» */
const padrao = (rotulo: string) => new RegExp(`(^|\\s)${sem(rotulo).replace(/[^a-z0-9 ]/g, ' ').trim().split(/\s+/).map((w) => (w.endsWith('cao') ? `${w.slice(0, -3)}(cao|coes)` : `${w}(s|es)?`)).join('\\s+')}(?=\\s|$)`);
type Percebido = { sel: [HTMLSelectElement, string][]; de?: string; ate?: string; resto: string };
function perceber(main: HTMLElement, frase: string, aplicar = true): Percebido | null {
  let t = ` ${sem(frase).replace(/[^a-z0-9/ ]/g, ' ').replace(/\s+/g, ' ')} `;
  const r: Percebido = { sel: [], resto: '' };
  /* as opções, das mais compridas para as mais curtas («em entrega» antes de «entrega») */
  const ops = $$<HTMLSelectElement>(main, 'select[data-hx-filtro]').flatMap((s) => Array.from(s.options).filter((o) => o.value).map((o) => ({ s, v: o.value, t: o.textContent ?? '' })));
  const alts = ops.flatMap((o) => [o.t, o.t.replace(/^(guia|levantamento) (de|no) /i, '')].filter((x, i, a) => x.length > 2 && a.indexOf(x) === i).map((x) => ({ ...o, x })));
  alts.sort((a, b) => b.x.length - a.x.length).forEach((o) => {
    if (r.sel.some(([s]) => s === o.s)) return;
    const re = padrao(o.x); if (re.test(t)) { r.sel.push([o.s, o.v]); t = t.replace(re, ' '); }
  });
  /* mês (e ano), ou só o ano */
  const datas = $$(main, '.hx__item').map((el) => el.dataset.data ?? '');
  const m = t.match(new RegExp(`(^|\\s)(${MESES_N.join('|')})(\\s+(de\\s+)?(\\d{4}))?(?=\\s|$)`));
  if (m) {
    const mm = String(MESES_N.indexOf(m[2]) + 1).padStart(2, '0');
    const aa = m[5] ?? datas.filter((d) => d.slice(5, 7) === mm).map((d) => d.slice(0, 4)).sort().pop() ?? String(new Date().getFullYear());
    const fimMes = new Date(Number(aa), Number(mm), 0).getDate();
    r.de = `${aa}-${mm}-01`; r.ate = `${aa}-${mm}-${fimMes}`; t = t.replace(m[0], ' ');
  } else {
    const a = t.match(/(^|\s)(20\d\d)(?=\s|$)/);
    if (a && datas.some((d) => d.startsWith(a[2]))) { r.de = `${a[2]}-01-01`; r.ate = `${a[2]}-12-31`; t = t.replace(a[0], ' '); }
  }
  if (!r.sel.length && !r.de) return null;
  r.resto = t.split(' ').filter((w) => w && !VAZIAS.has(w)).join(' ');
  if (aplicar) {
    const f = main.querySelector<HTMLFormElement>('[data-hx-filtros]')!;
    r.sel.forEach(([s, v]) => { s.value = v; });
    if (r.de) { f.querySelector<HTMLInputElement>('[data-hx-de]')!.value = r.de; f.querySelector<HTMLInputElement>('[data-hx-ate]')!.value = r.ate!; }
    f.querySelector<HTMLInputElement>('[data-hx-procura]')!.value = r.resto;
    filtrar(main);
    const conta = main.querySelector('[data-hx-conta]')?.textContent ?? '';
    const a = portalDe(main)?.querySelector<HTMLElement>('[data-hx-aviso]'); if (a) a.textContent = `Filtros aplicados a partir da frase. ${conta}.`;
  }
  return r;
}
function chips(main: HTMLElement, q: string, de: string, ate: string, sels: HTMLSelectElement[]): void {
  const c: [string, string][] = [];
  if (q) c.push(['procura', `«${q}»`]);
  const pt = (d: string) => d.split('-').reverse().join('/');
  if (de || ate) c.push(['periodo', de && ate ? `${pt(de)} – ${pt(ate)}` : de ? `desde ${pt(de)}` : `até ${pt(ate)}`]);
  sels.forEach((s) => c.push([`f:${s.dataset.hxFiltro}`, `${s.getAttribute('aria-label')}: ${s.selectedOptions[0].textContent}`]));
  main.querySelector('[data-hx-chips]')!.innerHTML = c.map(([k, t]) => `<li><span>${t}</span><button type="button" data-hx-tirar="${k}" aria-label="Tirar o filtro ${t.replace(/"/g, '')}"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button></li>`).join('');
  $$(main, '.hx__ativos [data-hx-limpar]').forEach((b) => { b.hidden = !c.length; });
}
function tirar(main: HTMLElement, k: string): void {
  const f = main.querySelector<HTMLFormElement>('[data-hx-filtros]')!;
  if (k === 'procura') f.querySelector<HTMLInputElement>('[data-hx-procura]')!.value = '';
  else if (k === 'periodo') { f.querySelector<HTMLInputElement>('[data-hx-de]')!.value = ''; f.querySelector<HTMLInputElement>('[data-hx-ate]')!.value = ''; }
  else { const s = f.querySelector<HTMLSelectElement>(`select[data-hx-filtro="${k.slice(2)}"]`); if (s) s.value = ''; }
  filtrar(main);
}
function limpar(main: HTMLElement): void {
  const f = main.querySelector<HTMLFormElement>('[data-hx-filtros]')!; f.reset(); filtrar(main);
  f.querySelector<HTMLInputElement>('[data-hx-procura]')!.focus();
}

/* ---------- vistas ---------- */
function vista(main: HTMLElement, v: string, guardar = true): void {
  $$(main, '[data-hx-vista]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.hxVista === v)));
  main.querySelector<HTMLElement>('[data-hx-crono]')!.hidden = v !== 'crono';
  main.querySelector<HTMLElement>('[data-hx-tabela]')!.hidden = v !== 'tabela';
  if (guardar) gravar(`goparts:hx:${main.dataset.hx}:vista`, v);
}

/* ---------- ordenar a tabela ---------- */
function ordenar(main: HTMLElement, b: HTMLElement): void {
  const th = b.closest('th')!, i = b.dataset.hxOrdenar!, antes = th.getAttribute('aria-sort');
  const dir = antes === 'descending' ? 'ascending' : 'descending';
  $$(main, '.hx__tabela th[aria-sort]').forEach((x) => x.setAttribute('aria-sort', 'none'));
  th.setAttribute('aria-sort', dir);
  const tbody = main.querySelector('.hx__tabela tbody')!, ls = $$(tbody, 'tr');
  const val = (tr: HTMLElement) => tr.getAttribute(`data-o${i}`) ?? '';
  ls.sort((a, c) => { const x = val(a), y = val(c), nx = Number(x), ny = Number(y); const r = !Number.isNaN(nx) && !Number.isNaN(ny) && x !== '' && y !== '' ? nx - ny : x.localeCompare(y, 'pt'); return dir === 'ascending' ? r : -r; });
  ls.forEach((tr) => tbody.append(tr));
  const a = portalDe(main)?.querySelector<HTMLElement>('[data-hx-aviso]'); if (a) a.textContent = `Ordenado por ${b.textContent?.trim()}, ${dir === 'ascending' ? 'crescente' : 'decrescente'}.`;
}

/* ---------- o painel de detalhe ---------- */
let origem: HTMLElement | null = null;
function abrir(portal: HTMLElement, id: string, de?: HTMLElement | null): void {
  const t = portal.querySelector<HTMLTemplateElement>(`template[data-hx-detalhe="${CSS.escape(id)}"]`); if (!t) return;
  const g = portal.querySelector<HTMLDialogElement>('[data-hx-gaveta]')!;
  g.querySelector('.hx__gaveta-t')!.textContent = id;
  const corpo = g.querySelector<HTMLElement>('[data-hx-corpo]')!; corpo.replaceChildren(t.content.cloneNode(true)); corpo.scrollTop = 0;
  $$(portal, '.hx__item.is-aberto, .hx__linha.is-aberto').forEach((x) => x.classList.remove('is-aberto'));
  $$(portal, `[data-hx-reg="${CSS.escape(id)}"]`).forEach((x) => x.classList.add('is-aberto'));
  origem = de ?? (document.activeElement as HTMLElement | null);
  if (!g.open) g.showModal();
  g.querySelector<HTMLElement>('[data-hx-fechar]')!.focus();
  portal.dispatchEvent(new CustomEvent('hx:aberto', { detail: id, bubbles: true }));
}
function fechar(g: HTMLDialogElement): void {
  const fim = () => { g.close(); g.classList.remove('is-a-sair'); if (origem?.isConnected) origem.focus({ preventScroll: true }); };
  if (quieto()) { fim(); return; }
  g.classList.add('is-a-sair'); window.setTimeout(fim, 160);
}

/* ---------- imprimir ou guardar em PDF ----------
   O documento abre numa janela limpa (só o conteúdo, sem botões nem ligações) e a impressão do navegador permite
   «Guardar como PDF». Não há PDF do servidor neste protótipo: não se finge uma descarga. */
function imprimir(g: HTMLDialogElement, id: string): void {
  const c = g.querySelector<HTMLElement>('[data-hx-corpo]')!.cloneNode(true) as HTMLElement;
  c.querySelectorAll('.hx__acoes, button svg').forEach((x) => x.remove());
  c.querySelectorAll('button').forEach((b) => { const s = document.createElement('span'); s.innerHTML = b.innerHTML; b.replaceWith(s); });
  const w = window.open('', '_blank', 'width=820,height=1000');
  const a = g.closest('.portal')?.querySelector<HTMLElement>('[data-hx-aviso]');
  if (!w) { if (a) a.textContent = 'O navegador bloqueou a janela de impressão: permita janelas deste site e tente outra vez.'; return; }
  w.document.write(`<!doctype html><html lang="pt-PT"><head><meta charset="utf-8"><title>${id}</title><style>
    body{font:14px/1.45 system-ui,sans-serif;color:#111;margin:32px}h1{font:700 22px ui-monospace,monospace;margin:0 0 4px}.romafe{color:#0063aa;font-weight:800;letter-spacing:.04em}
    h3{font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:#555;margin:20px 0 8px;border-bottom:1px solid #ccc;padding-bottom:4px}
    dl{display:grid;grid-template-columns:1fr 1fr;gap:6px 16px;margin:0}dt{font-size:11px;color:#666}dd{margin:0}table{width:100%;border-collapse:collapse}
    th,td{padding:5px 6px;border-bottom:1px solid #ddd;text-align:left}.hx__num{text-align:right}svg{display:none}span{display:inline}.hx__docs>span{display:block;padding:2px 0}
    .hx__somas div{display:flex;justify-content:space-between}.is-total{font-weight:700}</style></head><body><p class="romafe">ROMAFE · Peça A Peça</p><h1>${id}</h1>${c.innerHTML}</body></html>`);
  w.document.close(); w.focus(); w.print();
}

/* ---------- (2 dez.) encomendar outra vez ----------
   Os artigos do documento que existem no catálogo online vão para o carrinho, com as mesmas quantidades. */
function encomendar(b: HTMLElement): void {
  const ls = JSON.parse(b.dataset.hxEncomendar!) as { ref: string; qtd: number }[];
  const r = b.querySelector('.btn__rotulo')!, antes = r.innerHTML; (b as HTMLButtonElement).disabled = true; r.textContent = 'A pôr no carrinho…';
  void Promise.all(ls.map((l) => carrinho.adicionar(l.ref, l.qtd))).then((oks) => {
    const n = oks.filter(Boolean).length, u = ls.filter((_, i) => oks[i]).reduce((s, l) => s + l.qtd, 0);
    r.innerHTML = n ? `No carrinho: ${u} ${u === 1 ? 'unidade' : 'unidades'}` : antes; (b as HTMLButtonElement).disabled = !!n;
    const a = b.closest('.portal')?.querySelector<HTMLElement>('[data-hx-aviso]'); if (a) a.textContent = n ? `${n} ${n === 1 ? 'artigo posto' : 'artigos postos'} no carrinho.` : 'O carrinho não mudou: sem ligação.';
  });
}

/* ---------- ligar ---------- */
const CHEGADA: Record<string, string> = { pedidos: 'goparts:abrir-pedido', guias: 'goparts:abrir-guia', faturas: 'goparts:abrir-fatura', devolucoes: 'goparts:abrir-devolucao' };
function armar(): void {
  $$(document, '.ecra:not([hidden]) > .versao:not([hidden]) .portal--hx main[data-hx]').forEach((main) => {
    if (main.dataset.hxPronto) return; main.dataset.hxPronto = '1';
    const v = ler(`goparts:hx:${main.dataset.hx}:vista`); if (v === 'tabela' || v === 'crono') vista(main, v, false);
    filtrar(main);
    /* veio de outro ecrã para um documento: abre-o */
    const k = CHEGADA[main.dataset.hx!]; let id: string | null = null;
    try { id = sessionStorage.getItem(k); if (id) sessionStorage.removeItem(k); } catch { /* nada */ }
    if (id) window.setTimeout(() => { const p = portalDe(main)!; abrir(p, id!); p.querySelector(`.hx__item[data-hx-reg="${CSS.escape(id!)}"]`)?.scrollIntoView({ block: 'center' }); }, 80);
  });
}

export function iniciar(): void {
  document.addEventListener('input', (ev) => { const t = ev.target as HTMLElement; if (!t.closest?.('[data-hx-filtros]')) return; filtrar(t.closest<HTMLElement>('main[data-hx]')!); });
  document.addEventListener('change', (ev) => { const t = ev.target as HTMLElement; if (!t.closest?.('[data-hx-filtros]')) return; filtrar(t.closest<HTMLElement>('main[data-hx]')!); });
  document.addEventListener('click', (ev) => {
    const t = ev.target as HTMLElement, portal = portalDe(t); if (!portal) return;
    const main = portal.querySelector<HTMLElement>('main[data-hx]')!;
    let b: HTMLElement | null;
    const g = t.closest<HTMLDialogElement>('dialog[data-hx-gaveta]');
    if (g) {
      if (t === g || t.closest('[data-hx-fechar]')) { fechar(g); return; }
      if ((b = t.closest('[data-hx-imprimir]'))) { imprimir(g, b.dataset.hxImprimir!); return; }
      if ((b = t.closest('[data-hx-encomendar]'))) { encomendar(b); return; }
      if ((b = t.closest('[data-hx-devolver]'))) { try { sessionStorage.setItem('goparts:devolver-guia', b.dataset.hxDevolver!); } catch { /* abre só o ecrã */ } g.close(); mostrar('devolucoes'); return; }
      if ((b = t.closest('[data-hx-perguntar]'))) { const q = b.dataset.hxPerguntar!; g.close(); window.dispatchEvent(new CustomEvent('assistente:perguntar', { detail: q })); return; }
      if ((b = t.closest('[data-hx-ir]'))) { try { sessionStorage.setItem(b.dataset.hxChave!, b.dataset.hxValor!); } catch { /* abre só o ecrã */ } g.close(); mostrar(b.dataset.hxIr!); return; }
      return;
    }
    if ((b = t.closest('[data-hx-abrir]'))) { abrir(portal, b.dataset.hxAbrir!, b); return; }
    if ((b = t.closest('[data-hx-vista]'))) { vista(main, b.dataset.hxVista!); return; }
    if ((b = t.closest('[data-hx-ordenar]'))) { ordenar(main, b); return; }
    if ((b = t.closest('[data-hx-tirar]'))) { tirar(main, b.dataset.hxTirar!); main.querySelector<HTMLElement>('[data-hx-procura]')?.focus(); return; }
    if (t.closest('[data-hx-limpar]')) { limpar(main); return; }
    if (t.closest('[data-hx-interpretar]')) { perceber(main, main.querySelector<HTMLInputElement>('[data-hx-procura]')!.value); main.querySelector<HTMLElement>('[data-hx-procura]')?.focus(); return; }
    if ((b = t.closest('.hx__mes-botao'))) {
      const aberto = b.getAttribute('aria-expanded') === 'true', lista = document.getElementById(b.getAttribute('aria-controls')!)!;
      b.setAttribute('aria-expanded', String(!aberto)); lista.hidden = aberto; b.closest('.hx__mes')!.classList.toggle('is-fechado', aberto); return;
    }
  });
  /* Enter na pesquisa: percebe a frase */
  document.addEventListener('keydown', (ev) => {
    const t = ev.target as HTMLElement; if (ev.key !== 'Enter' || !t.matches?.('[data-hx-procura]')) return;
    ev.preventDefault(); perceber(t.closest<HTMLElement>('main[data-hx]')!, (t as HTMLInputElement).value);
  });
  document.addEventListener('cancel', (ev) => { const g = ev.target as HTMLElement; if (g.matches?.('dialog[data-hx-gaveta]')) { ev.preventDefault(); fechar(g as HTMLDialogElement); } }, true);
  ['romafe:ecra', 'romafe:versao'].forEach((e) => document.addEventListener(e, () => requestAnimationFrame(armar)));
  window.addEventListener('hashchange', () => requestAnimationFrame(armar));
  requestAnimationFrame(armar); window.setTimeout(armar, 300);
  /* no protótipo só se constrói o ecrã visível (comum/pagina.ts): arma quando aparece */
  let pedido = 0; new MutationObserver(() => { if (!pedido) pedido = requestAnimationFrame(() => { pedido = 0; armar(); }); }).observe(document.body, { childList: true, subtree: true });
}
