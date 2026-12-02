/* =========================================================
   PEÇA A PEÇA — Início V9 · os serviços (2 dez. 2026)
   As INTERFACES que a V9 usa para os dados. Hoje há só uma implementação, `servicosDemo`, montada a partir do
   catálogo de exemplo do protótipo e de dados-demo.ts. NÃO há backend ligado: nenhuma chamada sai do navegador.
   Para integrar, cria-se outra implementação destas interfaces (histórico de compras, catálogo, relações entre
   produtos, compatibilidade técnica, stock, preços por cliente, equipamentos, conversação do bot) e passa-se aos
   componentes — que não sabem de onde vêm os dados.
   ========================================================= */
import { REFERENCIAS, GRUPOS, equivalentes, type Referencia } from '../catalogo-dados';
import { PEDIDOS } from '../pedidos-dados';
import { GARAGEM, nomeCarro } from '../inicio-espaco';
import { recomendacoes } from '../recomendar';
import { ARTIGOS_DEMO, RELACOES_DEMO, APLICACOES_DEMO, NOVIDADES_DEMO, FICHAS_DEMO, ORIGEM_DEMO } from './dados-demo';

/* ---------- os tipos que os componentes conhecem ---------- */
export interface Artigo {
  ref: string; fabricante: string; designacao: string; categoria: string;
  /** null quando o preço não está autorizado para esta conta */
  preco: number | null; porto: number; sacavem: number;
  /** de onde vem o artigo: o catálogo do portal ou a demonstração */
  origem: 'catalogo' | 'demo';
}
/** A base de uma recomendação. «tecnica» só existe com evidência (ver Recomendacao). */
export type Base = 'conjunto' | 'compras' | 'historico' | 'tecnica' | 'alternativa' | 'aplicacao';
export type Recomendacao = { artigo: Artigo; base: Base; razao: string; evidencia?: string; pct?: number };

export interface HistoricoCompras { maisCompradas(n: number): { artigo: Artigo; vezes: number; qtd: number; ultima: string }[]; ultimaEncomenda(): { num: string; linhas: { artigo: Artigo; qtd: number }[] } | null; temHistorico(): boolean }
export interface CatalogoArtigos { artigo(ref: string): Artigo | undefined; procurar(texto: string, n?: number): Artigo[]; categorias(): { nome: string; n: number }[]; marcas(): string[] }
export interface RelacoesProdutos { compradosEmConjunto(ref: string): Recomendacao[]; complementos(ref: string): Recomendacao[]; comBaseNasCompras(n: number): Recomendacao[] }
export interface CompatibilidadeTecnica { compativeis(ref: string): Recomendacao[]; alternativas(ref: string): Recomendacao[]; /** peças com compatibilidade confirmada para um equipamento; [] quando não há dados */ paraEquipamento(id: string): Recomendacao[] }
export interface Stock { disponibilidade(ref: string): { porto: number; sacavem: number; texto: string } }
export interface PrecosCliente { autorizado(): boolean; preco(ref: string): number | null }
export interface Equipamentos { lista(): { id: string; nome: string; detalhe: string; matricula?: string }[] }
export interface ServicoConversa { /** em produção, o serviço do bot; aqui, regras sobre os dados de cima */ ligado: false | true; origem: string }
export interface Servicos { historico: HistoricoCompras; catalogo: CatalogoArtigos; relacoes: RelacoesProdutos; compat: CompatibilidadeTecnica; stock: Stock; precos: PrecosCliente; equipamentos: Equipamentos; conversa: ServicoConversa; aplicacoes: typeof APLICACOES_DEMO; novidades: typeof NOVIDADES_DEMO; fichas: typeof FICHAS_DEMO; origemDemo: string }

/* ---------- a implementação de demonstração ---------- */
const TODAS: Referencia[] = [...REFERENCIAS, ...ARTIGOS_DEMO];
const DEMO = new Set(ARTIGOS_DEMO.map((r) => r[2]));
const liquido = (r: Referencia) => Math.round(r[4] * (1 - r[5] / 100) * 100) / 100;
export const saidaTexto = (porto: number, sacavem: number) => (porto ? 'Porto · hoje' : sacavem ? 'Sacavém · amanhã' : 'Por encomenda · 3 a 5 dias');
export const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const compacto = (s: string) => norm(s).replace(/ /g, '');

const PRECOS_AUTORIZADOS = true; /* conta de exemplo com preços visíveis */
export const artigoDe = (r: Referencia): Artigo => ({ ref: r[2], fabricante: r[1], designacao: r[3], categoria: r[0], preco: PRECOS_AUTORIZADOS ? liquido(r) : null, porto: r[6], sacavem: r[7], origem: DEMO.has(r[2]) ? 'demo' : 'catalogo' });
const porRef = (ref: string) => TODAS.find((r) => r[2] === ref);
/** a referência do catálogo dentro de uma descrição de pedido («Rolamento de roda SKF VKBA 6556» → VKBA 6556) */
const naDescricao = (d: string) => [...TODAS].sort((a, b) => b[2].length - a[2].length).find((r) => compacto(d).includes(compacto(r[2])));

const catalogo: CatalogoArtigos = {
  artigo: (ref) => { const r = porRef(ref); return r ? artigoDe(r) : undefined; },
  procurar(texto, n = 6) {
    const q = norm(texto); if (!q) return [];
    const palavras = q.split(' '), qc = q.replace(/ /g, '');
    const pont = (r: Referencia) => {
      const ref = compacto(r[2]); let s = 0;
      if (ref === qc) s += 100; else if (ref.startsWith(qc)) s += 60; else if (qc.length >= 3 && ref.includes(qc)) s += 40;
      const campos = norm(`${r[0]} ${r[1]} ${r[3]} ${APLICACOES_DEMO.filter((a) => a.refs.includes(r[2])).map((a) => a.nome).join(' ')}`);
      if (palavras.every((p) => campos.includes(p) || ref.includes(p))) s += 20 + palavras.length;
      return s;
    };
    return TODAS.map((r) => [r, pont(r)] as const).filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]).slice(0, n).map(([r]) => artigoDe(r));
  },
  categorias: () => [...GRUPOS, ...new Set(ARTIGOS_DEMO.map((r) => r[0]))].map((nome) => ({ nome, n: TODAS.filter((r) => r[0] === nome).length })),
  marcas: () => [...new Set(TODAS.map((r) => r[1]))].sort(),
};

const historico: HistoricoCompras = {
  maisCompradas(n) {
    const m = new Map<string, { artigo: Artigo; vezes: number; qtd: number; ultima: string }>();
    PEDIDOS.forEach((p) => p.artigos.forEach(([q, , d]) => { const r = naDescricao(d); if (!r) return; const x = m.get(r[2]) ?? { artigo: artigoDe(r), vezes: 0, qtd: 0, ultima: p.num }; x.vezes++; x.qtd += q; m.set(r[2], x); }));
    return [...m.values()].sort((a, b) => b.vezes - a.vezes || b.qtd - a.qtd).slice(0, n);
  },
  ultimaEncomenda() {
    for (const p of PEDIDOS) { const linhas = p.artigos.map(([q, , d]) => ({ r: naDescricao(d), q })).filter((x) => x.r).map((x) => ({ artigo: artigoDe(x.r!), qtd: x.q })); if (linhas.length) return { num: p.num, linhas }; }
    return null;
  },
  temHistorico: () => PEDIDOS.length > 0,
};

const relacoes: RelacoesProdutos = {
  compradosEmConjunto(ref) {
    const demo = RELACOES_DEMO.filter((x) => x.de === ref && x.tipo === 'conjunto').map((x) => ({ artigo: catalogo.artigo(x.para)!, base: 'conjunto' as Base, razao: x.razao }));
    return [...demo, ...recomendacoes(ref).filter((q) => q.fonte === 'outros').map((q) => ({ artigo: artigoDe(q.r), base: 'conjunto' as Base, razao: `Habitualmente adquirido em conjunto: vai em ${q.pct} % das encomendas com a ${ref}.`, pct: q.pct }))];
  },
  complementos: (ref) => recomendacoes(ref).filter((q) => q.fonte === 'trabalho' && q.r[2] !== ref).map((q) => ({ artigo: artigoDe(q.r), base: 'aplicacao' as Base, razao: q.porque })),
  comBaseNasCompras(n) {
    const ja = historico.maisCompradas(20).map((x) => x.artigo.ref), vistos = new Set(ja);
    const out: Recomendacao[] = [];
    ja.forEach((ref) => recomendacoes(ref, ja).forEach((q) => { if (vistos.has(q.r[2])) return; vistos.add(q.r[2]); out.push({ artigo: artigoDe(q.r), base: q.fonte === 'trabalho' ? 'aplicacao' : 'compras', razao: q.fonte === 'trabalho' ? `${q.porque.split(':')[0]}. Compra habitualmente a ${ref}.` : `Vai em ${q.pct} % das encomendas com a ${ref}, que a sua empresa compra.` }); }));
    return out.slice(0, n);
  },
};

const compat: CompatibilidadeTecnica = {
  /* só as relações técnicas COM evidência */
  compativeis: (ref) => RELACOES_DEMO.filter((x) => x.de === ref && x.tipo === 'tecnica' && x.evidencia).map((x) => ({ artigo: catalogo.artigo(x.para)!, base: 'tecnica' as Base, razao: x.razao, evidencia: x.evidencia })),
  alternativas(ref) {
    const r = REFERENCIAS.find((x) => x[2] === ref); if (!r) return [];
    return equivalentes(r).map((e) => ({ artigo: artigoDe(e), base: 'alternativa' as Base, razao: 'Alternativa com dimensões equivalentes: o mesmo grupo de montagem e a mesma posição no catálogo.', evidencia: `Equivalência do catálogo: ${r[1]} ${r[2]} ↔ ${e[1]} ${e[2]}` }));
  },
  /* o catálogo de exemplo não liga peças a veículos: sem dados, sem lista */
  paraEquipamento: () => [],
};

export const servicosDemo: Servicos = {
  historico, catalogo, relacoes, compat,
  stock: { disponibilidade: (ref) => { const r = porRef(ref); const p = r?.[6] ?? 0, s = r?.[7] ?? 0; return { porto: p, sacavem: s, texto: saidaTexto(p, s) }; } },
  precos: { autorizado: () => PRECOS_AUTORIZADOS, preco: (ref) => { const r = porRef(ref); return r && PRECOS_AUTORIZADOS ? liquido(r) : null; } },
  equipamentos: { lista: () => GARAGEM.map((c) => ({ id: c.id, nome: nomeCarro(c), detalhe: `${c.marca} ${c.modelo}`, matricula: c.matricula })) },
  conversa: { ligado: false, origem: 'Regras sobre os dados do portal (sem serviço de conversação ligado)' },
  aplicacoes: APLICACOES_DEMO, novidades: NOVIDADES_DEMO, fichas: FICHAS_DEMO, origemDemo: ORIGEM_DEMO,
};
