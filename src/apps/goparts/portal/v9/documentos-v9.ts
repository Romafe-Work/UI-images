/* =========================================================
   PEÇA A PEÇA — 13 · Guias, 14 · Faturas e 16 · Devoluções V9 (3 dez. 2026)
   Ela: «coloca o screen de devoluções, faturas, guias de remessa com ui muito semelhante ao dos pedidos».
   Um só motor para os três documentos, com a cara dos Pedidos V9 (as mesmas classes o9-*):
   - indicadores numa linha, cada um é um filtro (o que conta é de cada documento);
   - pesquisa, filtros (datas, valor, armazém e um ou dois próprios do documento), filtros guardados e CSV;
   - quatro vistas: Lista, Blocos expansíveis, Cronologia e Artigos (agrupáveis);
   - o documento num painel largo à direita (a lista fica onde estava): Resumo, Artigos, Acompanhamento, Valores,
     Documentos (pedido → guia → fatura → devolução → nota de crédito, só as ligações que existem) e Apoio comercial;
   - repetir artigos sempre pela revisão dos Pedidos V9 (ReorderReview), devolver pela «Nova devolução» de quatro passos;
   - os acontecimentos que os dados têm e o Bot Peça a Peça com «A consultar: …».
   Regras: só datas e estados que estão nos dados (sem crédito estimado; uma fatura «em aberto» não passa a vencida
   por adivinhação). As versões anteriores (Guias v4, Faturas v3, Devoluções v2) ficam disponíveis.
   Comportamento: comportamento/documentos-v9.ts. CSS: pedidos-v9.css + documentos-v9.css.
   ========================================================= */
import { servicosDemo as S, type Artigo } from './servicos';
import { PartsAssistant, imgDe, esc, L, ICONES } from './componentes';
import { familiaDe, equipamentosDe } from './pesquisa-v9';
import { PEDIDOS } from '../pedidos-dados';
import { GUIAS, base, iva, total, type Guia } from '../guias-dados';
import { FATURAS, type Fatura } from '../faturas-dados';
import { estadoDev, NOME_ESTADO, type Devolucao } from '../devolucoes-dados';
import { todasDevolucoes, elegiveis, novaHtml } from '../devolucoes-v2';
import { azulejoPeca } from '../pecas-img';
import type { ItemRep } from './pedidos-v9';
import list from 'lucide-static/icons/list.svg?raw';
import layoutGrid from 'lucide-static/icons/layout-grid.svg?raw';
import calendar from 'lucide-static/icons/calendar-days.svg?raw';
import boxes from 'lucide-static/icons/boxes.svg?raw';
import truck from 'lucide-static/icons/truck.svg?raw';
import packageCheck from 'lucide-static/icons/package-check.svg?raw';
import alert from 'lucide-static/icons/triangle-alert.svg?raw';
import splitIcon from 'lucide-static/icons/split.svg?raw';
import fileText from 'lucide-static/icons/file-text.svg?raw';
import receipt from 'lucide-static/icons/receipt.svg?raw';
import undo from 'lucide-static/icons/undo-2.svg?raw';
import bell from 'lucide-static/icons/bell.svg?raw';
import download from 'lucide-static/icons/download.svg?raw';
import save from 'lucide-static/icons/save.svg?raw';
import x from 'lucide-static/icons/x.svg?raw';
import chevronDown from 'lucide-static/icons/chevron-down.svg?raw';
import headset from 'lucide-static/icons/headset.svg?raw';
import send from 'lucide-static/icons/send.svg?raw';
import pencil from 'lucide-static/icons/pencil.svg?raw';
import wallet from 'lucide-static/icons/wallet.svg?raw';
import clock from 'lucide-static/icons/clock.svg?raw';
import circleCheck from 'lucide-static/icons/circle-check.svg?raw';
import clipboard from 'lucide-static/icons/clipboard-list.svg?raw';
import plus from 'lucide-static/icons/plus.svg?raw';
import printer from 'lucide-static/icons/printer.svg?raw';

/* =========================================================
   O modelo comum
   ========================================================= */
export type TipoD = 'guias' | 'faturas' | 'devolucoes';
export type EtapaD = { nome: string; quando: string; nota?: string };
export type LinhaD = { i: number; desc: string; artigo?: Artigo; qtd: number; valor: number | null };
export type Ligacao = { tipo: 'pedido' | 'guia' | 'fatura' | 'devolucao' | 'credito'; num: string; sub: string };
export type DocV9 = {
  num: string; tipo: TipoD; data: string; armazem: string; estado: string; atencao: string;
  pedido?: string; matricula?: string; obs: string;
  valor: number | null; linhas: LinhaD[]; etapas: EtapaD[];
  factos: [string, string][]; valores?: [string, number, boolean?][];
  cadeia: Ligacao[][]; devolverGuia?: string; extra: Record<string, boolean>;
};
type Ind = { k: string; nome: string; ic: string; f: (d: DocV9) => boolean };
type Est = { nome: string; ic: string; tom: 'ok' | 'curso' | 'atencao' | 'neutro' };
export type CfgD = {
  tipo: TipoD; titulo: string; sub: string; um: string; varios: string; doc: string; procura: string;
  est: Record<string, Est>; ind: Ind[]; extra: [string, string][]; colValor: string; colEstado: string; colSeg: [string, (d: DocV9) => string];
};

const k = (d: string) => d.split('/').reverse().join('');
const ano = (num: string) => (/(\d{4})/.exec(num)?.[1] ?? '');
const nrmRef = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const naDesc = (d: string) => { const c = nrmRef(d); return [...S.catalogo.todos()].sort((a, b) => b.ref.length - a.ref.length).find((a) => c.includes(nrmRef(a.ref))); };
export const eur = (n: number) => { const [i, d] = Math.abs(n).toFixed(2).split('.'); return `${n < 0 ? '−' : ''}${i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')},${d} €`; };
const plural = (n: number, um: string, mais: string) => `${n} ${n === 1 ? um : mais}`;
const minus = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** o percurso do pedido de uma guia (com o ano), quando o pedido está nos dados */
function percursoDe(pedido: string): EtapaD[] {
  const p = PEDIDOS.find((x) => x.num === pedido); if (!p) return [];
  const y = ano(p.num); return p.percurso.map(([nome, q, nota]) => ({ nome, quando: q ? `${q.slice(0, 5)}/${y} ${q.slice(6)}`.trim() : '', nota }));
}
const devsDaGuia = (g: string) => todasDevolucoes().filter((d) => d.origem === g);
const ncDe = (d: Devolucao) => (d.credito ? GUIAS.find((x) => x.num === d.credito) : undefined);
/** pedido → guia → fatura → devoluções → notas de crédito, a partir de uma guia com fatura */
function cadeiaDaGuia(g: Guia): Ligacao[][] {
  if (g.tipo === 'credito') {
    const dv = todasDevolucoes().find((d) => d.credito === g.num), orig = dv ? GUIAS.find((x) => x.num === dv.origem) : undefined;
    return [[{ tipo: 'pedido', num: g.pedido, sub: 'Pedido' }, ...(orig ? [{ tipo: 'guia' as const, num: orig.num, sub: `Guia · ${orig.data}` }, { tipo: 'fatura' as const, num: orig.doc, sub: 'Fatura' }] : []),
      ...(dv ? [{ tipo: 'devolucao' as const, num: dv.num, sub: `Devolução · ${NOME_ESTADO[estadoDev(dv)]}` }] : []), { tipo: 'credito', num: g.doc, sub: `Nota de crédito · ${g.data}` }, { tipo: 'guia', num: g.num, sub: 'Guia da nota de crédito' }]];
  }
  const base0: Ligacao[] = [{ tipo: 'pedido', num: g.pedido, sub: 'Pedido' }, { tipo: 'guia', num: g.num, sub: `Guia · ${g.data}` }, { tipo: 'fatura', num: g.doc, sub: 'Fatura' }];
  const devs = devsDaGuia(g.num);
  if (!devs.length) return [base0];
  return devs.map((d) => { const nc = ncDe(d); return [...base0, { tipo: 'devolucao' as const, num: d.num, sub: `Devolução · ${NOME_ESTADO[estadoDev(d)]}` }, ...(nc ? [{ tipo: 'credito' as const, num: nc.doc, sub: `Nota de crédito · ${nc.data}` }] : [])]; });
}
const linhasGuia = (g: Guia): LinhaD[] => g.linhas.map(([q, d, v], i) => ({ i, desc: d, artigo: naDesc(d), qtd: Math.abs(q), valor: v }));
const valoresGuia = (g: Guia): [string, number, boolean?][] => [['Bruto', g.bruto], ['Desconto', -g.desconto], ...(g.embalagens ? [['Embalagens', g.embalagens] as [string, number]] : []), ...(g.portes ? [['Portes', g.portes] as [string, number]] : []), ['Base tributável', base(g), true], ['IVA 23 %', iva(g)], ['Total', total(g), true]];
const matriculaDe = (pedido: string) => PEDIDOS.find((p) => p.num === pedido)?.matricula;

/* ---------- guias ---------- */
function guiaV9(g: Guia): DocV9 {
  const perc = percursoDe(g.pedido), pend = PEDIDOS.find((p) => p.num === g.pedido)?.artigos.some(([q, s]) => q > s) ?? false;
  const entregue = perc.find((e) => /Entregue|Levantado/.test(e.nome))?.quando ?? '';
  const f = FATURAS.find((x) => x.num === g.doc), devs = devsDaGuia(g.num);
  const estado = g.tipo === 'credito' ? 'credito' : !perc.length ? 'sem' : entregue ? 'entregue' : pend ? 'parcial' : 'transito';
  const etapas: EtapaD[] = g.tipo === 'credito' ? (() => { const dv = todasDevolucoes().find((d) => d.credito === g.num); return [...(dv ? [{ nome: 'Devolução criada', quando: dv.criada, nota: dv.num }, { nome: 'Devolução enviada', quando: dv.enviada }] : []), { nome: 'Nota de crédito emitida', quando: g.data, nota: g.doc }]; })()
    : perc.length ? perc.map((e) => (/Expedido/.test(e.nome) ? { ...e, nome: `${e.nome} — guia emitida` } : e)) : [{ nome: 'Guia emitida', quando: g.data, nota: 'Sem o percurso do pedido nos dados' }];
  const atencao = f?.pagamento === 'vencida' ? `Fatura ${f.num} vencida desde ${f.vencimento}` : devs.some((d) => estadoDev(d) === 'rascunho') ? 'Devolução desta guia ainda por enviar' : estado === 'parcial' ? `Expedição parcial${g.obs !== '—' ? `: ${minus(g.obs.replace(/^Expedição parcial:\s*/i, ''))}` : ''}` : '';
  return { num: g.num, tipo: 'guias', data: g.data, armazem: g.armazem, estado, atencao, pedido: g.pedido, matricula: matriculaDe(g.pedido), obs: g.obs === '—' ? '' : g.obs,
    valor: total(g), linhas: linhasGuia(g), etapas,
    factos: [['Data', g.data], ['Tipo', g.tipo === 'credito' ? 'Guia de nota de crédito' : 'Guia com fatura'], ['Pedido', g.pedido], ['Armazém', g.armazem], ['Destino', `${g.morada[0]}, ${g.morada[1]}`], [g.tipo === 'credito' ? 'Nota de crédito' : 'Fatura', g.doc]],
    valores: valoresGuia(g), cadeia: cadeiaDaGuia(g), devolverGuia: g.tipo === 'fatura' && elegiveis(g.num).length ? g.num : undefined,
    extra: { comDev: devs.length > 0, credito: g.tipo === 'credito' } };
}
export const CFG_GUIAS: CfgD = {
  tipo: 'guias', titulo: 'Guias de remessa', sub: 'O que saiu do armazém, para onde foi e o que já chegou — com a fatura e as devoluções de cada guia.', um: 'guia', varios: 'guias', doc: 'Guia de remessa',
  procura: 'Guia, pedido, fatura, artigo, marca, matrícula ou armazém',
  est: { transito: { nome: 'Em trânsito', ic: truck, tom: 'curso' }, parcial: { nome: 'Entrega parcial', ic: splitIcon, tom: 'atencao' }, entregue: { nome: 'Entregue', ic: packageCheck, tom: 'ok' }, sem: { nome: 'Sem percurso registado', ic: clock, tom: 'neutro' }, credito: { nome: 'Nota de crédito', ic: undo, tom: 'neutro' } },
  ind: [
    { k: 'entregue', nome: 'Entregues', ic: packageCheck, f: (d) => d.estado === 'entregue' }, { k: 'parcial', nome: 'Entregas parciais', ic: splitIcon, f: (d) => d.estado === 'parcial' },
    { k: 'transito', nome: 'Em trânsito', ic: truck, f: (d) => d.estado === 'transito' }, { k: 'sem', nome: 'Sem percurso registado', ic: clock, f: (d) => d.estado === 'sem' },
    { k: 'credito', nome: 'Notas de crédito', ic: undo, f: (d) => d.estado === 'credito' }, { k: 'atencao', nome: 'Precisam de atenção', ic: alert, f: (d) => !!d.atencao },
  ],
  extra: [['comDev', 'Com devoluções'], ['credito', 'Só notas de crédito']], colValor: 'Total c/ IVA', colEstado: 'Entrega', colSeg: ['Fatura', (d) => d.factos[5][1]],
};

/* ---------- faturas ---------- */
function faturaV9(f: Fatura): DocV9 {
  const g = f.guia, nc = f.pagamento === 'creditada', devs = nc ? [] : devsDaGuia(g.num);
  const etapas: EtapaD[] = nc ? guiaV9(g).etapas : [{ nome: 'Emitida', quando: g.data, nota: `Com a guia ${g.num}` }, { nome: 'Vencimento', quando: f.pagamento === 'paga' || f.pagamento === 'vencida' ? f.vencimento : '', nota: f.pagamento === 'aberto' ? `Vence a ${f.vencimento}` : f.pagamento === 'vencida' ? 'Venceu sem pagamento registado' : undefined }, { nome: 'Paga', quando: f.pagaEm ?? '', nota: f.pagaEm ? undefined : 'Sem pagamento registado' }];
  if (f.pagamento === 'paga') etapas.sort((a, b) => k(a.quando).localeCompare(k(b.quando)));
  return { num: f.num, tipo: 'faturas', data: g.data, armazem: g.armazem, estado: f.pagamento, atencao: f.pagamento === 'vencida' ? `Vencida desde ${f.vencimento}, sem pagamento registado` : devs.some((d) => estadoDev(d) === 'rascunho') ? 'Devolução desta fatura ainda por enviar' : '',
    pedido: g.pedido, matricula: matriculaDe(g.pedido), obs: g.obs === '—' ? '' : g.obs, valor: total(g), linhas: linhasGuia(g), etapas,
    factos: [['Data', g.data], ['Tipo', nc ? 'Nota de crédito' : 'Fatura'], ['Vencimento', f.vencimento], ['Pagamento', { paga: `Paga a ${f.pagaEm}`, aberto: 'Em aberto', vencida: 'Vencida', creditada: 'Crédito emitido' }[f.pagamento]], ['Guia', g.num], ['Pedido', g.pedido]],
    valores: valoresGuia(g), cadeia: cadeiaDaGuia(g), devolverGuia: !nc && elegiveis(g.num).length ? g.num : undefined,
    extra: { porPagar: f.pagamento === 'aberto' || f.pagamento === 'vencida', comDev: devs.length > 0 } };
}
export const CFG_FATURAS: CfgD = {
  tipo: 'faturas', titulo: 'Faturas', sub: 'O que foi faturado, o que está pago e o que falta pagar — com a guia, o pedido e os créditos de cada fatura.', um: 'documento', varios: 'documentos', doc: 'Fatura',
  procura: 'Fatura, nota de crédito, guia, pedido, artigo ou marca',
  est: { aberto: { nome: 'Em aberto', ic: wallet, tom: 'curso' }, vencida: { nome: 'Vencida', ic: alert, tom: 'atencao' }, paga: { nome: 'Paga', ic: circleCheck, tom: 'ok' }, creditada: { nome: 'Nota de crédito', ic: undo, tom: 'neutro' } },
  ind: [
    { k: 'aberto', nome: 'Em aberto', ic: wallet, f: (d) => d.estado === 'aberto' }, { k: 'vencida', nome: 'Vencidas', ic: alert, f: (d) => d.estado === 'vencida' },
    { k: 'paga', nome: 'Pagas', ic: circleCheck, f: (d) => d.estado === 'paga' }, { k: 'creditada', nome: 'Notas de crédito', ic: undo, f: (d) => d.estado === 'creditada' },
    { k: 'comDev', nome: 'Com devoluções', ic: splitIcon, f: (d) => d.extra.comDev }, { k: 'atencao', nome: 'Precisam de atenção', ic: alert, f: (d) => !!d.atencao },
  ],
  extra: [['porPagar', 'Por pagar'], ['comDev', 'Com devoluções']], colValor: 'Total c/ IVA', colEstado: 'Pagamento', colSeg: ['Vencimento', (d) => d.factos[2][1]],
};

/* ---------- devoluções ---------- */
function devolucaoV9(d: Devolucao): DocV9 {
  const e = estadoDev(d), g = GUIAS.find((x) => x.num === d.origem), nc = ncDe(d);
  const precos = new Map((g?.linhas ?? []).map(([q, desc, v]) => [desc, q ? v / q : 0]));
  return { num: d.num, tipo: 'devolucoes', data: d.criada, armazem: g?.armazem ?? '—', estado: e, atencao: e === 'rascunho' ? 'Ainda não foi enviada à Romafe' : '', pedido: g?.pedido, matricula: g ? matriculaDe(g.pedido) : undefined, obs: d.obs,
    valor: nc ? -total(nc) : null,
    linhas: d.linhas.map(([q, desc], i) => ({ i, desc, artigo: naDesc(desc), qtd: q, valor: precos.has(desc) ? +(precos.get(desc)! * q).toFixed(2) : null })),
    etapas: [{ nome: 'Criada', quando: d.criada, nota: `por ${d.utilizador}` }, { nome: 'Enviada à Romafe', quando: d.enviada, nota: e === 'rascunho' ? 'Ainda não foi enviada' : undefined }, { nome: 'Nota de crédito emitida', quando: nc?.data ?? '', nota: nc ? `${nc.doc} — a Romafe creditou os artigos` : e === 'enviada' ? 'A aprovação e o crédito são da Romafe' : undefined }],
    factos: [['Criada', d.criada], ['Por', d.utilizador], ['Guia de origem', d.origem], ['Pedido', g?.pedido ?? '—'], ['Motivo', d.obs], ['Crédito', nc ? `${eur(-total(nc))} · ${nc.doc}` : 'Ainda sem nota de crédito']],
    valores: nc ? valoresGuia(nc).map(([t, v, b]) => [t, -v, b]) : undefined,
    cadeia: g ? [[{ tipo: 'pedido', num: g.pedido, sub: 'Pedido' }, { tipo: 'guia', num: g.num, sub: `Guia · ${g.data}` }, { tipo: 'fatura', num: g.doc, sub: 'Fatura' }, { tipo: 'devolucao', num: d.num, sub: `Devolução · ${NOME_ESTADO[e]}` }, ...(nc ? [{ tipo: 'credito' as const, num: nc.doc, sub: `Nota de crédito · ${nc.data}` }] : [])]] : [[{ tipo: 'devolucao', num: d.num, sub: 'Devolução' }]],
    extra: { comCredito: !!nc } };
}
export const CFG_DEVOLUCOES: CfgD = {
  tipo: 'devolucoes', titulo: 'Devoluções', sub: 'O que devolveu, em que ponto está cada processo e o que a Romafe já creditou.', um: 'devolução', varios: 'devoluções', doc: 'Devolução',
  procura: 'Devolução, guia, pedido, artigo, marca ou motivo',
  est: { rascunho: { nome: 'Por enviar', ic: pencil, tom: 'curso' }, enviada: { nome: 'Enviada', ic: send, tom: 'curso' }, creditada: { nome: 'Creditada', ic: receipt, tom: 'ok' } },
  ind: [
    { k: 'rascunho', nome: 'Por enviar', ic: pencil, f: (d) => d.estado === 'rascunho' }, { k: 'enviada', nome: 'À espera da Romafe', ic: send, f: (d) => d.estado === 'enviada' },
    { k: 'creditada', nome: 'Creditadas', ic: receipt, f: (d) => d.estado === 'creditada' }, { k: 'atencao', nome: 'Precisam de atenção', ic: alert, f: (d) => !!d.atencao },
  ],
  extra: [['comCredito', 'Com nota de crédito']], colValor: 'Crédito', colEstado: 'Estado', colSeg: ['Guia de origem', (d) => d.factos[2][1]],
};

export const CFG: Record<TipoD, CfgD> = { guias: CFG_GUIAS, faturas: CFG_FATURAS, devolucoes: CFG_DEVOLUCOES };
export function lista(t: TipoD): DocV9[] {
  const ds = t === 'guias' ? GUIAS.map(guiaV9) : t === 'faturas' ? FATURAS.map(faturaV9) : todasDevolucoes().map(devolucaoV9);
  return ds.sort((a, b) => k(b.data).localeCompare(k(a.data)) || b.num.localeCompare(a.num));
}
export const doc = (t: TipoD, num: string) => lista(t).find((d) => d.num === num);

/* ---------- pesquisa e filtros ---------- */
export type VistaD = 'lista' | 'blocos' | 'cronologia' | 'artigos';
export type AgruparD = 'documento' | 'referencia' | 'marca' | 'familia' | 'equipamento' | 'mes';
export type FiltrosD = { q: string; ind: string; de: string; ate: string; vmin: string; vmax: string; armazem: string; extra: string; vista: VistaD; agrupar: AgruparD };
export const FILTROS0 = (): FiltrosD => ({ q: '', ind: '', de: '', ate: '', vmin: '', vmax: '', armazem: '', extra: '', vista: 'lista', agrupar: 'documento' });
const iso = (d: string) => (d.includes('/') ? k(d) : d.replace(/-/g, ''));
const nrm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
export function filtrar(t: TipoD, f: FiltrosD): DocV9[] {
  const c = CFG[t], q = nrm(f.q), ind = c.ind.find((i) => i.k === f.ind);
  return lista(t).filter((d) => {
    if (ind && !ind.f(d)) return false;
    if (f.de && iso(d.data) < iso(f.de)) return false; if (f.ate && iso(d.data) > iso(f.ate)) return false;
    if (f.vmin && (d.valor === null || Math.abs(d.valor) < Number(f.vmin))) return false; if (f.vmax && (d.valor === null || Math.abs(d.valor) > Number(f.vmax))) return false;
    if (f.armazem && !d.armazem.startsWith(f.armazem)) return false;
    if (f.extra && f.extra.split(',').some((e) => e && !d.extra[e])) return false;
    if (!q) return true;
    return nrm([d.num, d.pedido ?? '', d.matricula ?? '', d.armazem, d.obs, ...d.linhas.map((l) => `${l.desc} ${l.artigo?.fabricante ?? ''} ${l.artigo?.ref ?? ''}`), ...d.cadeia.flat().map((x) => x.num)].join(' ')).includes(q);
  });
}
export const armazens = (t: TipoD) => [...new Set(lista(t).map((d) => d.armazem.replace(/\s*\(.*\)/, '')).filter((a) => a !== '—'))];

/* =========================================================
   Componentes (as classes dos Pedidos V9)
   ========================================================= */
export function DocsOverview(t: TipoD, f: FiltrosD): string {
  const c = CFG[t], ds = lista(t);
  return `<div class="o9-resumo d9-resumo" style="--n:${c.ind.length}" role="group" aria-label="Estado — cada um filtra a lista">${c.ind.map((i, n) => { const xs = ds.filter(i.f), soma = xs.reduce((s, d) => s + (d.valor ?? 0), 0);
    return `<button type="button" class="o9-ind${i.k === 'atencao' ? ' o9-ind--atencao' : ''}" style="--i:${n}" data-d9-ind="${i.k}" aria-pressed="${f.ind === i.k}"${xs.length ? '' : ' disabled'}>${L(i.ic)}<b>${xs.length}</b><span>${i.nome}${xs.length && t !== 'guias' && xs.some((d) => d.valor !== null) ? `<small class="d9-ind__v">${eur(soma)}</small>` : ''}</span></button>`; }).join('')}</div>`;
}
export const estadoSelo = (d: DocV9) => { const e = CFG[d.tipo].est[d.estado]; return `<span class="o9-est d9-est d9-est--${e.tom}">${L(e.ic)}${e.nome}</span>${d.atencao ? `<span class="o9-atn" title="${esc(d.atencao)}">${L(alert)}<span class="sr-only">${esc(d.atencao)}</span></span>` : ''}`; };
const valorTxt = (d: DocV9) => (d.valor === null ? '—' : eur(d.valor));
const unid = (d: DocV9) => d.linhas.reduce((s, l) => s + l.qtd, 0);
const docsCurto = (d: DocV9) => { const ns = [...new Set(d.cadeia.flat().filter((l) => l.num !== d.num && l.tipo !== 'pedido').map((l) => l.num))]; return ns.length ? `<span title="${esc(ns.join(', '))}">${esc(ns[0])}${ns.length > 1 ? ` <small>+${ns.length - 1}</small>` : ''}</span>` : '—'; };
export function DocList(t: TipoD, ds: DocV9[]): string {
  const c = CFG[t];
  return `<div class="g9-tabela-caixa o9-tab d9-tab"><table class="g9-tabela"><thead><tr><th scope="col">${esc(c.doc)}</th><th scope="col">Data</th><th scope="col">Pedido</th><th scope="col" class="g9-num">Artigos</th><th scope="col" class="g9-num">Un.</th><th scope="col">${esc(c.colEstado)}</th><th scope="col">${esc(c.colSeg[0])}</th><th scope="col" class="g9-num">${esc(c.colValor)}</th><th scope="col">Ligações</th></tr></thead><tbody>
    ${ds.map((d, i) => `<tr style="--i:${Math.min(i, 12)}" data-d9-linha="${esc(d.num)}"><td><button type="button" class="o9-num" data-d9-abrir="${esc(d.num)}">${esc(d.num)}</button></td><td>${esc(d.data)}</td><td>${esc(d.pedido ?? '—')}</td><td class="g9-num">${d.linhas.length}</td><td class="g9-num">${unid(d)}</td>
      <td>${estadoSelo(d)}</td><td>${esc(c.colSeg[1](d))}</td><td class="g9-num${d.valor !== null && d.valor < 0 ? ' d9-neg' : ''}">${valorTxt(d)}</td><td class="o9-docs-c">${docsCurto(d)}</td></tr>`).join('')}
  </tbody></table></div>`;
}
function linhasHtml(d: DocV9, comSel: boolean): string {
  return `<ul class="o9-linhas" role="list">${d.linhas.map((l) => `<li class="o9-l" style="--i:${l.i}" data-o9-l="${l.i}">
    ${comSel ? `<input type="checkbox" class="g9-check o9-l__sel" data-d9-sel="${l.i}" aria-label="Escolher ${esc(l.desc)}"${l.artigo ? '' : ' disabled title="Fora do catálogo online"'}>` : ''}
    ${l.artigo ? azulejoPeca(imgDe(l.artigo), 'g9-mini', l.artigo.ref) : azulejoPeca(l.desc, 'g9-mini')}
    <span class="o9-l__t"><b>${esc(l.artigo ? `${l.artigo.fabricante} ${l.artigo.ref}` : l.desc)}</b><small>${esc(l.artigo ? l.artigo.designacao.split(' · ')[0] : 'Fora do catálogo online')}</small></span>
    <span class="o9-l__q"><b class="d9-q">${l.qtd} un.</b><small>${l.valor === null ? 'sem valor nos dados' : `${eur(l.valor)} sem IVA`}</small></span>
  </li>`).join('')}</ul>`;
}
export function DocCard(d: DocV9, i: number, aberto: boolean): string {
  return `<article class="o9-card${d.atencao ? ' o9-card--atencao' : ''}" style="--i:${Math.min(i, 12)}" data-d9-linha="${esc(d.num)}">
    <header class="o9-card__cab"><button type="button" class="o9-card__exp" data-d9-expandir="${esc(d.num)}" aria-expanded="${aberto}" aria-controls="d9-c-${esc(d.num)}">${L(chevronDown, 'o9-card__seta')}<span class="o9-card__t"><b>${esc(d.num)}</b>${d.pedido ? `<small>${esc(d.pedido)}</small>` : ''}</span></button>
      <span class="o9-card__d">${esc(d.data)} · ${plural(d.linhas.length, 'artigo', 'artigos')} · ${valorTxt(d)}</span>${estadoSelo(d)}
      <span class="o9-card__d d9-card__seg">${esc(CFG[d.tipo].colSeg[0])}: ${esc(CFG[d.tipo].colSeg[1](d))}</span>
      <button type="button" class="btn btn--sm" data-d9-abrir="${esc(d.num)}">${L(fileText, 'btn__icone')}<span class="btn__rotulo">Detalhe</span></button></header>
    <div class="o9-card__corpo" id="d9-c-${esc(d.num)}"${aberto ? '' : ' hidden'}>
      <ol class="o9-mini-tempo">${d.etapas.map((e) => `<li class="${e.quando ? 'is-feita' : ''}"><i></i><span>${esc(e.nome)}</span><small>${esc(e.quando.slice(0, 5) || '—')}</small></li>`).join('')}</ol>
      ${linhasHtml(d, false)}
      ${d.atencao ? `<p class="o9-aviso">${L(alert)}${esc(d.atencao)}</p>` : ''}
    </div>
  </article>`;
}
export const DocCards = (ds: DocV9[], abertos: string[]) => `<div class="o9-cards">${ds.map((d, i) => DocCard(d, i, abertos.includes(d.num))).join('')}</div>`;
type Ev = { quando: string; dia: string; num: string; texto: string; ic: string };
export function eventos(ds: DocV9[]): Ev[] {
  const out: Ev[] = [];
  ds.forEach((d) => d.etapas.filter((e) => e.quando).forEach((e) => out.push({ quando: e.quando, dia: e.quando.slice(0, 10), num: d.num, texto: `${e.nome}${e.nota ? ` — ${e.nota}` : ''}`, ic: /Entregue|Levantado|Paga|creditou|crédito emitida/i.test(e.nome + (e.nota ?? '')) ? packageCheck : /Expedido|Enviada/i.test(e.nome) ? truck : /Vencimento/.test(e.nome) ? alert : /Criada|Recebido/.test(e.nome) ? clipboard : receipt })));
  const ord = (q: string) => `${k(q.slice(0, 10))}${q.slice(11)}`;
  return out.sort((a, b) => ord(b.quando).localeCompare(ord(a.quando)));
}
export function DocChronology(ds: DocV9[]): string {
  const ev = eventos(ds), dias = [...new Set(ev.map((e) => e.dia))];
  return `<ol class="o9-crono">${dias.map((d, i) => `<li class="o9-crono__dia" style="--i:${Math.min(i, 10)}"><p class="o9-crono__d">${esc(d)}</p><ul>${ev.filter((e) => e.dia === d).map((e) => `<li><span class="o9-crono__ic">${L(e.ic)}</span><time>${esc(e.quando.slice(11) || '—')}</time><button type="button" class="o9-num" data-d9-abrir="${esc(e.num)}">${esc(e.num)}</button><span>${esc(e.texto)}</span></li>`).join('')}</ul></li>`).join('')}</ol>`;
}
/** os artigos de todos os documentos filtrados, agrupados */
export function DocItems(t: TipoD, ds: DocV9[], ag: AgruparD): string {
  const it = ds.flatMap((d) => d.linhas.map((l) => ({ d, l })));
  if (!it.length) return `<div class="g9-vazio">${L(boxes)}<b>Sem artigos.</b><span>Estes documentos não têm linhas de artigos.</span></div>`;
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const chave = ({ d, l }: (typeof it)[number]) => ({ documento: d.num, referencia: l.artigo?.ref ?? l.desc, marca: l.artigo?.fabricante ?? (l.desc.split(' ').find((w) => /^[A-Z][a-zA-Z]+$/.test(w) && w.length > 2) ?? 'Outra'), familia: l.artigo ? familiaDe(l.artigo) : 'Fora do catálogo online', equipamento: l.artigo ? equipamentosDe(l.artigo.ref).map((e) => e.codigo).join(', ') || (d.matricula ? `Viatura ${d.matricula}` : 'Sem equipamento') : d.matricula ? `Viatura ${d.matricula}` : 'Sem equipamento', mes: `${MESES[Number(d.data.slice(3, 5)) - 1]} ${d.data.slice(6, 10)}` })[ag];
  const gs = new Map<string, typeof it>(); it.forEach((z) => gs.set(chave(z), [...(gs.get(chave(z)) ?? []), z]));
  const AG: [AgruparD, string][] = [['documento', CFG[t].doc.split(' ')[0]], ['referencia', 'Referência'], ['marca', 'Marca'], ['familia', 'Família'], ['equipamento', 'Equipamento'], ['mes', 'Mês']];
  return `<div class="o9-pend"><div class="g9-seg o9-pend__ag" role="group" aria-label="Agrupar por"><span class="g9-seg__r">Agrupar</span>${AG.map(([v, tt]) => `<button type="button" class="g9-seg__b" data-d9-agrupar="${v}" aria-pressed="${ag === v}">${tt}</button>`).join('')}</div>
    ${[...gs].map(([g, xs], gi) => `<section class="o9-pend__g" style="--i:${Math.min(gi, 10)}" aria-label="${esc(g)}"><h3 class="o9-pend__t">${esc(g)} <small>${xs.reduce((s, z) => s + z.l.qtd, 0)} un.${xs.some((z) => z.l.valor !== null) ? ` · ${eur(xs.reduce((s, z) => s + (z.l.valor ?? 0), 0))}` : ''}</small></h3>
      <ul role="list">${xs.map(({ d, l }) => `<li class="o9-pi d9-pi">
        ${l.artigo ? azulejoPeca(imgDe(l.artigo), 'g9-mini', l.artigo.ref) : azulejoPeca(l.desc, 'g9-mini')}
        <span class="o9-pi__t"><b>${esc(l.artigo ? `${l.artigo.fabricante} ${l.artigo.ref}` : l.desc)}</b><small><button type="button" class="o9-num" data-d9-abrir="${esc(d.num)}">${esc(d.num)}</button> · ${esc(d.data)} · ${l.qtd} un.</small></span>
        <span class="o9-pi__prev">${l.valor === null ? '—' : eur(l.valor)}<small>sem IVA</small></span>
        <span class="o9-pi__b">${l.artigo ? `<button type="button" class="btn btn--sm" data-d9-rep-ref="${esc(JSON.stringify({ num: d.num, i: l.i }))}">${L(ICONES.repeat, 'btn__icone')}<span class="btn__rotulo">Voltar a encomendar</span></button>` : ''}</span></li>`).join('')}</ul></section>`).join('')}</div>`;
}

/* ---------- no painel ---------- */
export function DocTimeline(d: DocV9): string {
  const ult = d.etapas.reduce((m, e, i) => (e.quando ? i : m), 0), fim = d.etapas.every((e) => e.quando);
  return `<ol class="o9-tempo" style="--n:${d.etapas.length};--feito:${ult}">${d.etapas.map((e, i) => `<li class="o9-tempo__e${e.quando ? ' is-feita' : ''}${i === ult && !fim ? ' is-atual' : ''}" style="--i:${i}">
    <span class="o9-tempo__ponto" aria-hidden="true"></span><div><b>${esc(e.nome)}</b><time>${esc(e.quando || 'Ainda não aconteceu')}</time>${e.nota ? `<span>${esc(e.nota)}</span>` : ''}</div></li>`).join('')}</ol>
    <p class="g9-sub">Só os passos e as datas registados; o que ainda não aconteceu fica sem data.</p>`;
}
const IC_DOC: Record<Ligacao['tipo'], string> = { pedido: clipboard, guia: fileText, fatura: receipt, devolucao: undo, credito: receipt };
export function DocFlow(d: DocV9): string {
  const no = (l: Ligacao) => `<button type="button" class="o9-dn o9-dn--${l.tipo}${l.num === d.num ? ' is-atual' : ''}" data-d9-doc="${l.tipo}:${esc(l.num)}"${l.num === d.num ? ' aria-current="true"' : ''}>${L(IC_DOC[l.tipo])}<span><b>${esc(l.num)}</b><small>${esc(l.sub)}</small></span></button>`;
  return `<div class="o9-flux"><ul class="o9-flux__ramos">${d.cadeia.map((c, i) => `<li style="--i:${i}"><div class="o9-flux__seq">${c.map(no).join('<span class="o9-flux__seta" aria-hidden="true"></span>')}</div></li>`).join('')}</ul>
    <p class="g9-sub">Só as ligações que existem nos dados; um pedido pode ter várias guias e uma guia várias devoluções.</p>
    <div class="o9-flux__ver" data-d9-docver aria-live="polite"></div></div>`;
}
export function DocValues(d: DocV9): string {
  if (!d.valores) return `<div class="g9-vazio">${L(receipt)}<b>Ainda sem valores.</b><span>${d.tipo === 'devolucoes' ? 'O valor só aparece quando a Romafe emitir a nota de crédito — não se estima.' : 'Este documento não tem valores nos dados.'}</span></div>`;
  return `<dl class="d9-val">${d.valores.map(([t, v, forte]) => `<div class="${forte ? 'is-forte' : ''}"><dt>${esc(t)}</dt><dd>${eur(v)}</dd></div>`).join('')}</dl>
    <p class="g9-sub">${d.tipo === 'devolucoes' ? 'Os valores são os da nota de crédito emitida pela Romafe.' : 'IVA à taxa normal (23 %) — nas peças auto não há outras taxas.'}</p>
    <button type="button" class="btn btn--sm" data-d9-imprimir>${L(printer, 'btn__icone')}<span class="btn__rotulo">Imprimir ou guardar em PDF</span></button>`;
}
export type AbaD = 'resumo' | 'artigos' | 'acompanhamento' | 'valores' | 'documentos' | 'apoio';
const ABAS: [AbaD, string][] = [['resumo', 'Resumo'], ['artigos', 'Artigos'], ['acompanhamento', 'Acompanhamento'], ['valores', 'Valores'], ['documentos', 'Documentos'], ['apoio', 'Apoio comercial']];
const irB = (ecra: string, chave: string, valor: string, t: string, ic = fileText) => `<button type="button" class="btn btn--sm" data-d9-ir="${ecra}" data-chave="${chave}" data-valor="${esc(valor)}">${L(ic, 'btn__icone')}<span class="btn__rotulo">${t}</span></button>`;
export function abaD(d: DocV9, a: AbaD): string {
  if (a === 'artigos') return `<div class="o9-art"><div class="o9-art__barra"><label class="p9-op"><input type="checkbox" data-d9-todos><span>Escolher todos</span></label><span class="o9-art__n" data-d9-sel-n>Nenhum escolhido</span>
      <button type="button" class="btn btn--sm" data-d9-rep-sel disabled>${L(ICONES.repeat, 'btn__icone')}<span class="btn__rotulo">Voltar a encomendar os escolhidos</span></button>${d.devolverGuia ? `<button type="button" class="btn btn--sm" data-d9-devolver="${esc(d.devolverGuia)}">${L(undo, 'btn__icone')}<span class="btn__rotulo">Devolver artigos</span></button>` : ''}</div>
      ${linhasHtml(d, true)}</div>`;
  if (a === 'acompanhamento') return DocTimeline(d);
  if (a === 'valores') return DocValues(d);
  if (a === 'documentos') return DocFlow(d);
  if (a === 'apoio') return `<form class="o9-apoio" data-d9-apoio-form><p>Sobre ${d.tipo === 'devolucoes' ? 'a devolução' : d.tipo === 'faturas' ? 'o documento' : 'a guia'} <b>${esc(d.num)}</b>${d.atencao ? ` — ${esc(minus(d.atencao))}` : ''}.</p><label for="d9-apoio-t">O que precisa</label><textarea id="d9-apoio-t" rows="4" placeholder="${d.tipo === 'faturas' ? 'Ex.: preciso de uma segunda via; o valor não bate com a guia.' : d.tipo === 'devolucoes' ? 'Ex.: quando recolhem os artigos? Preciso do crédito este mês.' : 'Ex.: a entrega chegou incompleta; falta uma caixa.'}"></textarea>
    <div class="o9-apoio__b"><button type="submit" class="btn btn--acao btn--sm">${L(headset, 'btn__icone')}<span class="btn__rotulo">Enviar à equipa comercial</span></button><button type="button" class="btn btn--sm" data-d9-bot="apoio">${L(ICONES.users, 'btn__icone')}<span class="btn__rotulo">Perguntar ao bot</span></button></div><p class="o9-apoio__ok" data-d9-apoio-ok role="status" hidden></p></form>`;
  /* resumo */
  const links = d.cadeia.flat().filter((l, i, all) => l.num !== d.num && all.findIndex((z) => z.num === l.num) === i);
  const abrirDe = (l: Ligacao) => l.tipo === 'pedido' ? irB('pedidos', 'goparts:abrir-pedido', l.num, `Pedido ${l.num}`, clipboard) : l.tipo === 'guia' ? irB('guias', 'goparts:abrir-guia', l.num, `Guia ${l.num}`) : l.tipo === 'devolucao' ? irB('devolucoes', 'goparts:abrir-devolucao', l.num, `Devolução ${l.num}`, undo) : irB('faturas', 'goparts:abrir-fatura', l.num, `${l.tipo === 'credito' ? 'Nota de crédito' : 'Fatura'} ${l.num}`, receipt);
  return `<div class="o9-res"><dl class="g9-factos o9-factos">${d.factos.map(([t, v]) => `<div><dt>${esc(t)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    <p class="d9-frase">${frase(d)}</p>
    ${d.atencao ? `<p class="o9-aviso">${L(alert)}${esc(d.atencao)}</p>` : ''}
    <div class="o9-res__b">${d.linhas.some((l) => l.artigo) ? `<button type="button" class="btn btn--acao btn--sm" data-d9-rep-doc="${esc(d.num)}">${L(ICONES.repeat, 'btn__icone')}<span class="btn__rotulo">Voltar a encomendar</span></button>` : ''}${d.devolverGuia ? `<button type="button" class="btn btn--sm" data-d9-devolver="${esc(d.devolverGuia)}">${L(undo, 'btn__icone')}<span class="btn__rotulo">Devolver artigos</span></button>` : ''}${d.matricula ? `<button type="button" class="btn btn--sm" data-d9-garagem="v-${esc(d.matricula)}">${L(ICONES.carFront, 'btn__icone')}<span class="btn__rotulo">Viatura ${esc(d.matricula)} na Garagem</span></button>` : ''}${d.estado === 'vencida' || d.estado === 'rascunho' ? `<button type="button" class="btn btn--sm" data-d9-aba="apoio">${L(headset, 'btn__icone')}<span class="btn__rotulo">Falar com a equipa comercial</span></button>` : ''}</div>
    ${links.length ? `<div class="d9-links"><p class="g9-sub">Documentos ligados</p><div class="d9-links__b">${links.map(abrirDe).join('')}</div></div>` : ''}
    ${DocTimeline(d)}</div>`;
}
/** o documento numa frase, só com o que os dados dizem */
function frase(d: DocV9): string {
  const n = unid(d), u = plural(n, 'unidade', 'unidades');
  if (d.tipo === 'guias') {
    const ent = d.etapas.find((e) => /Entregue|Levantado/.test(e.nome));
    return d.estado === 'credito' ? `Guia da nota de crédito ${esc(d.factos[5][1])}: ${u} devolvidas, ${eur(Math.abs(d.valor ?? 0))} creditados.`
      : `${u} de ${esc(d.armazem)} para ${esc(d.factos[4][1])}${ent?.quando ? `, entregues a ${esc(ent.quando)}` : d.estado === 'parcial' ? ' — entrega parcial, o resto ainda não saiu' : d.estado === 'sem' ? ' — sem o percurso do pedido nos dados' : ''}. Faturada na ${esc(d.factos[5][1])} (${valorTxt(d)} com IVA).`;
  }
  if (d.tipo === 'faturas') return d.estado === 'creditada' ? `Nota de crédito de ${eur(Math.abs(d.valor ?? 0))} pelos artigos devolvidos (guia ${esc(d.factos[4][1])}).`
    : `${valorTxt(d)} com IVA pela guia ${esc(d.factos[4][1])} (${u}). ${d.estado === 'paga' ? `Paga a ${esc(d.factos[3][1].replace('Paga a ', ''))}.` : d.estado === 'vencida' ? `<b>Venceu a ${esc(d.factos[2][1])}</b> e não há pagamento registado.` : `Vence a ${esc(d.factos[2][1])}.`}`;
  return d.estado === 'creditada' ? `Concluída: ${u} da guia ${esc(d.factos[2][1])}; a Romafe creditou <b>${valorTxt(d)}</b>.` : d.estado === 'enviada' ? `Enviada: ${u} da guia ${esc(d.factos[2][1])}. Falta a resposta da Romafe.` : `<b>Ainda não foi enviada</b>: ${u} da guia ${esc(d.factos[2][1])}, criada a ${esc(d.data)}.`;
}
export function DocDetail(d: DocV9, a: AbaD = 'resumo'): string {
  const c = CFG[d.tipo], tipoNome = d.tipo === 'faturas' && d.estado === 'creditada' ? 'Nota de crédito' : d.tipo === 'guias' && d.estado === 'credito' ? 'Guia de nota de crédito' : c.doc;
  return `<header class="o9-det__cab"><div><p class="g9-card__tipo">${L(d.tipo === 'devolucoes' ? undo : d.tipo === 'faturas' ? receipt : fileText)}${esc(tipoNome)}</p><h2 class="o9-det__t" id="d9-det-t">${esc(d.num)}</h2><p class="o9-det__s">${estadoSelo(d)}<span>${esc(d.data)} · ${plural(d.linhas.length, 'artigo', 'artigos')} · ${valorTxt(d)}</span></p></div>
      <button type="button" class="v9-bot__icone" data-d9-fechar aria-label="Fechar">${L(x)}</button></header>
    <div class="g9-abas o9-abas" role="tablist" aria-label="Detalhe">${ABAS.map(([k2, tt]) => `<button type="button" role="tab" class="g9-aba" id="d9-aba-${k2}" aria-selected="${k2 === a}" tabindex="${k2 === a ? 0 : -1}" data-d9-aba="${k2}">${tt}</button>`).join('')}<span class="g9-abas__marca" aria-hidden="true"></span></div>
    <div class="g9-painel" role="tabpanel" aria-labelledby="d9-aba-${a}" tabindex="0" data-d9-painel>${abaD(d, a)}</div>`;
}

/* ---------- repetir (a revisão dos Pedidos V9) ---------- */
export const itensDoDoc = (d: DocV9, idx?: number[]): ItemRep[] => d.linhas.filter((l) => !idx || idx.includes(l.i)).map((l) => ({ desc: l.desc, ref: l.artigo?.ref, qtd: l.qtd, precoAntes: l.valor !== null && l.qtd ? +(l.valor / l.qtd).toFixed(2) : null, origem: `De ${d.num} (${l.qtd} un.${l.valor !== null ? ` a ${eur(l.valor / l.qtd)}` : ''})` }));

/* ---------- acontecimentos ---------- */
export function DocNotifications(t: TipoD, lidas: string[]): string {
  const evs = eventos(lista(t)).filter((e) => !/Recebido|Separado|Em separação/.test(e.texto)).slice(0, 6).map((e) => ({ ...e, id: `${e.num}|${e.texto}|${e.quando}` }));
  const novas = evs.filter((e) => !lidas.includes(e.id)).length;
  return `<details class="o9-notif" data-d9-notif><summary>${L(bell)}Acontecimentos${novas ? `<b class="o9-notif__n">${novas}</b>` : ''}</summary>
    <ul role="list">${evs.map((e) => `<li class="${lidas.includes(e.id) ? 'is-lida' : ''}"><button type="button" data-d9-abrir="${esc(e.num)}" data-d9-ev="${esc(e.id)}"><time>${esc(e.quando)}</time><b>${esc(e.num)}</b><span>${esc(e.texto)}</span></button></li>`).join('')}</ul></details>`;
}

/* ---------- a página ---------- */
export function documentosV9Html(t: TipoD): string {
  const c = CFG[t], f = FILTROS0();
  return `<div class="portal portal--v3 portal--v22 portal--noite portal--ini3 portal--v9 portal--d9" data-d9-tipo="${t}">
  <main class="o9 d9" data-d9>
    <header class="o9-cabeca"><div><h1 class="gar__titulo">${esc(c.titulo)}</h1><p class="gar__sub">${esc(c.sub)}</p></div>
      <div class="o9-cabeca__b">${DocNotifications(t, [])}${t === 'devolucoes' ? `<button type="button" class="btn btn--acao btn--sm" data-dvn-abrir>${L(plus, 'btn__icone')}<span class="btn__rotulo">Nova devolução</span></button>` : `<button type="button" class="btn btn--sm" data-d9-ir="devolucoes" data-chave="" data-valor="">${L(undo, 'btn__icone')}<span class="btn__rotulo">Devoluções</span></button>`}</div></header>
    <div data-d9-resumo>${DocsOverview(t, f)}</div>
    <div class="o9-barra">
      <label class="g9-procura o9-procura">${L(ICONES.search)}<span class="sr-only">Pesquisar ${esc(c.varios)}</span><input type="search" data-d9-q autocomplete="off" placeholder="${esc(c.procura)}"></label>
      <details class="o9-filtros" data-d9-filtros-d><summary>${L(ICONES.ruler)}Filtros<b data-d9-filtros-n></b></summary>
        <form class="o9-filtros__f" data-d9-filtros onsubmit="return false">
          <label>De<input type="date" data-d9-f="de"></label><label>Até<input type="date" data-d9-f="ate"></label>
          <label>Valor mín. (€)<input inputmode="decimal" data-d9-f="vmin"></label><label>Valor máx. (€)<input inputmode="decimal" data-d9-f="vmax"></label>
          <label>Armazém<select data-d9-f="armazem"><option value="">Todos</option>${armazens(t).map((a) => `<option value="${esc(a)}">${esc(a)}</option>`).join('')}</select></label>
          ${c.extra.map(([kk, tt]) => `<label class="p9-op"><input type="checkbox" data-d9-x="${kk}"><span>${esc(tt)}</span></label>`).join('')}
          <div class="o9-filtros__b"><button type="button" class="btn btn--sm" data-d9-guardar-f>${L(save, 'btn__icone')}<span class="btn__rotulo">Guardar estes filtros</span></button><button type="button" class="btn btn--sm" data-d9-limpar>${L(x, 'btn__icone')}<span class="btn__rotulo">Limpar</span></button></div>
          <div class="o9-guardados" data-d9-guardados></div></form></details>
      <div class="g9-seg g9-seg--vista" role="group" aria-label="Vista"><button type="button" class="g9-seg__b" data-d9-vista="lista" aria-pressed="true">${L(list)}<span>Lista</span></button><button type="button" class="g9-seg__b" data-d9-vista="blocos" aria-pressed="false">${L(layoutGrid)}<span>Blocos</span></button><button type="button" class="g9-seg__b" data-d9-vista="cronologia" aria-pressed="false">${L(calendar)}<span>Cronologia</span></button><button type="button" class="g9-seg__b" data-d9-vista="artigos" aria-pressed="false">${L(boxes)}<span>Artigos</span></button></div>
      <button type="button" class="btn btn--sm" data-d9-exportar>${L(download, 'btn__icone')}<span class="btn__rotulo">Exportar CSV</span></button>
    </div>
    <p class="o9-n" data-d9-n aria-live="polite"></p>
    <div class="o9-corpo" data-d9-corpo></div>
    <aside class="o9-det" data-d9-det aria-labelledby="d9-det-t" hidden></aside>
    <dialog class="o9-rvj" data-d9-rvj aria-labelledby="o9-rv-t"></dialog>
    ${t === 'devolucoes' ? novaHtml() : ''}
    ${PartsAssistant()}
  </main>
  <p class="sr-only" role="status" aria-live="polite" data-mt-aviso></p>
</div>`;
}
