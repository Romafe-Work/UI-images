/* =========================================================
   PEÇA A PEÇA — 18 · Pesquisar peças V9 (2 dez. 2026)
   O briefing dela: «transformar a pesquisa de peças numa experiência de descoberta e compra de componentes
   industriais de elevado nível» — pesquisa técnica, catálogo, comparação, recomendações, compatibilidades,
   complementares, o bot e a Garagem; não uma página de pesquisa convencional nem uma interface de IA.
   A v2 fica disponível. A V9:
   - quatro modos (rápida, técnica, por equipamento, assistida) que guardam os critérios ao mudar;
   - o motor lê frases («Rolamento 25x52x15», «vedante para altas temperaturas», «alternativa a 6205-C3»,
     «componentes da linha 02», «rolamentos que já comprei»), tolera erros de escrita e a formatação das referências,
     e mostra como interpretou (filtros ativos, cada um removível);
   - filtros técnicos que mudam com a família, com intervalos, unidades (mm / pol.) e a contagem de cada opção;
   - grelha, lista e tabela técnica; detalhe rápido num painel (sem perder a lista); comparador com «só diferenças»;
   - recomendações por baixo dos resultados, separadas deles; complementares no detalhe, nenhum escolhido à partida;
   - Garagem: «só os meus equipamentos», associar um artigo a um equipamento, ver o equipamento;
   - identificação assistida (fotografia, etiqueta, medidas, equipa comercial) — sem fingir reconhecimento de imagem;
   - o Bot Peça a Peça de sempre, com o contexto da pesquisa.
   DADOS: o catálogo do protótipo e os artigos de dados-demo.ts (com selo «Demo»). Sem fotografias reais: os
   desenhos são os ilustrativos do portal. Comportamento: comportamento/pesquisa-v9.ts. CSS: css/pesquisa-v9.css.
   ========================================================= */
import { servicosDemo as S, norm as normS, type Artigo, type Recomendacao } from './servicos';
import { AssistantProductCard, ProductRecommendations, RecommendationReason, PartsAssistant, disponibilidade, preco, seloDemo, imgDe, valida, euros, esc, L, ICONES } from './componentes';
import { COMPRAS_EQUIP_DEMO, PESQUISAS_DEMO } from './dados-demo';
import { azulejoPeca } from '../pecas-img';
import zap from 'lucide-static/icons/zap.svg?raw';
import ruler from 'lucide-static/icons/ruler.svg?raw';
import factory from 'lucide-static/icons/factory.svg?raw';
import camera from 'lucide-static/icons/camera.svg?raw';
import layoutGrid from 'lucide-static/icons/layout-grid.svg?raw';
import list from 'lucide-static/icons/list.svg?raw';
import table from 'lucide-static/icons/table-2.svg?raw';
import x from 'lucide-static/icons/x.svg?raw';
import scale from 'lucide-static/icons/scale.svg?raw';
import link from 'lucide-static/icons/link.svg?raw';
import slidersH from 'lucide-static/icons/sliders-horizontal.svg?raw';
import searchX from 'lucide-static/icons/search-x.svg?raw';
import upload from 'lucide-static/icons/upload.svg?raw';
import tag from 'lucide-static/icons/tag.svg?raw';
import send from 'lucide-static/icons/send.svg?raw';

/* =========================================================
   O motor (preparado para o serviço de pesquisa: interpretar → procurar → facetas)
   ========================================================= */
export type Modo = 'rapida' | 'tecnica' | 'equipamento' | 'assistida';
export type Vista = 'grelha' | 'lista' | 'tabela';
export type Intervalo = [number | null, number | null];
export type Criterios = {
  q: string; modo: Modo; familia: string; d: Intervalo; D: Intervalo; B: Intervalo; unidade: 'mm' | 'pol';
  vedacao: string[]; folga: string[]; material: string[]; perfil: string[]; marcas: string[]; tmin: number | null;
  disp: '' | 'hoje' | 'stock'; equip: string; soEquip: boolean; soComprados: boolean; alternativaDe: string;
  ordem: 'relevancia' | 'preco' | 'disp'; vista: Vista;
};
export const VAZIO = (): Criterios => ({ q: '', modo: 'rapida', familia: '', d: [null, null], D: [null, null], B: [null, null], unidade: 'mm', vedacao: [], folga: [], material: [], perfil: [], marcas: [], tmin: null, disp: '', equip: '', soEquip: false, soComprados: false, alternativaDe: '', ordem: 'relevancia', vista: 'grelha' });
export interface ServicoPesquisa { interpretar(q: string): Interpretacao; procurar(c: Criterios): Achado[]; facetas(c: Criterios): Facetas }
export interface IdentificacaoImagem { disponivel: boolean; /** hoje: não há serviço; o pedido vai para a equipa comercial */ origem: string }

const FAMILIA: Record<string, string> = { 'Rolamento rígido de esferas': 'Rolamentos', 'Rolamento de roda': 'Rolamentos de roda', 'Vedante radial': 'Vedantes', 'Massa lubrificante': 'Lubrificantes', 'Ferramenta de montagem': 'Ferramentas de montagem', 'Kit de distribuição': 'Distribuição', 'Bomba de água': 'Bombas de água', 'Correia de acessórios': 'Correias', 'Tensor da correia': 'Tensores', 'Homocinética': 'Transmissão' };
export const familiaDe = (a: Artigo) => FAMILIA[a.categoria] ?? a.categoria;
export type Atributos = { d?: number; D?: number; B?: number; vedacao?: string; folga?: string; material?: string; perfil?: string; tmax?: number; nervuras?: number; comprimento?: number };
const num = (s?: string) => (s ? Number(s.replace(',', '.').replace(/[^\d.]/g, '')) || undefined : undefined);
export function atributos(a: Artigo): Atributos {
  const f = S.fichas[a.ref] ?? {};
  const o: Atributos = { d: num(f['Furo (d)'] ?? f['Veio']), D: num(f['Diâmetro exterior (D)'] ?? f['Alojamento']), B: num(f['Largura (B)'] ?? f['Largura']), vedacao: f['Vedação']?.split(' (')[0], folga: f['Folga'], material: f['Material'], perfil: f['Perfil']?.split(' (')[0], tmax: num(f['Temperatura máx.']) };
  const c = /(\d+) nervuras, (\d+) mm/.exec(a.designacao); if (c) { o.nervuras = Number(c[1]); o.comprimento = Number(c[2]); }
  return o;
}
export const TODOS = () => S.catalogo.todos();
const compacto = (s: string) => normS(s).replace(/ /g, '');
function lev(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const m = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)] as number[]);
  for (let j = 1; j <= b.length; j++) m[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return m[a.length][b.length];
}
const comprados = () => new Set([...S.historico.maisCompradas(50).map((x) => x.artigo.ref), ...COMPRAS_EQUIP_DEMO.map((c) => c[2])]);
/** as associações artigo → equipamento: as da Garagem (componentes) e as que o cliente faz aqui */
const CHAVE_ASSOC = 'goparts:p9:associacoes';
export const associacoesManuais = (): Record<string, string[]> => { try { return JSON.parse(localStorage.getItem(CHAVE_ASSOC) || '{}'); } catch { return {}; } };
export function associar(ref: string, equip: string): void { const a = associacoesManuais(); a[ref] = [...new Set([...(a[ref] ?? []), equip])]; try { localStorage.setItem(CHAVE_ASSOC, JSON.stringify(a)); } catch { /* fica na página */ } }
export function equipamentosDe(ref: string): { id: string; codigo: string; nome: string; manual: boolean }[] {
  const out = S.parque.lista().filter((e) => S.parque.componentes(e.id).some((c) => c.artigo.ref === ref)).map((e) => ({ id: e.id, codigo: e.codigo, nome: e.nome, manual: false }));
  (associacoesManuais()[ref] ?? []).forEach((id) => { const e = S.parque.equipamento(id); if (e && !out.some((o) => o.id === id)) out.push({ id, codigo: e.codigo, nome: e.nome, manual: true }); });
  return out;
}

export type Interpretacao = { crit: Partial<Criterios>; notas: string[]; correcao?: string; resto: string };
const PALAVRAS_FAMILIA: [RegExp, string][] = [[/rolamentos? de roda/, 'Rolamentos de roda'], [/rolament/, 'Rolamentos'], [/vedant|retentor/, 'Vedantes'], [/massa|lubrific/, 'Lubrificantes'], [/correi/, 'Correias'], [/ferrament|montagem de rolamentos/, 'Ferramentas de montagem'], [/kit de distrib|distribuic/, 'Distribuição'], [/bomba/, 'Bombas de água'], [/tensor/, 'Tensores'], [/homocinet/, 'Transmissão']];
const VAZIAS = new Set(['de', 'da', 'do', 'das', 'dos', 'a', 'o', 'as', 'os', 'para', 'com', 'que', 'e', 'em', 'um', 'uma', 'ja', 'resistente', 'resistentes', 'altas', 'alta', 'temperaturas', 'temperatura', 'comprei', 'anteriormente', 'equipamento', 'linha', 'alternativa', 'equivalente', 'mm']);
export function interpretar(q: string): Interpretacao {
  let t = normS(q.replace(/×|\*/g, 'x')); const crit: Partial<Criterios> = {}, notas: string[] = [];
  const dim = /(\d+(?:[.,]\d+)?)\s*x\s*(\d+(?:[.,]\d+)?)(?:\s*x\s*(\d+(?:[.,]\d+)?))?/.exec(q.toLowerCase().replace(/×|\*/g, 'x'));
  if (dim) { const [d, D, B] = [dim[1], dim[2], dim[3]].map((v) => (v ? Number(v.replace(',', '.')) : null)); crit.d = [d, d]; crit.D = [D, D]; if (B !== null) crit.B = [B, B]; t = t.replace(/\d+(?:\s\d+)?\s*x\s*\d+(?:\s\d+)?(?:\s*x\s*\d+(?:\s\d+)?)?/, ' '); notas.push(`Medidas ${dim[0].replace(/x/g, ' × ')} mm`); }
  for (const [re, f] of PALAVRAS_FAMILIA) if (re.test(t)) { crit.familia = f; t = t.replace(new RegExp(`\\b\\w*${re.source.replace(/\\b/g, '')}\\w*\\b`), ' '); break; }
  if (/altas? temperaturas?|alta temperatura|calor/.test(t)) { crit.tmin = 150; notas.push('Temperatura máx. ≥ 150 °C'); t = t.replace(/altas? temperaturas?|calor/, ' '); }
  const alt = /(?:alternativa|equivalente|substitut\w*)\s+(?:a|ao|para|da|do)?\s*(.+)$/.exec(t);
  if (alt) { const a = TODOS().find((x) => compacto(alt[1]).includes(compacto(x.ref))); if (a) { crit.alternativaDe = a.ref; notas.push(`Alternativas a ${a.fabricante} ${a.ref}`); t = ''; } }
  const e = S.parque.lista().find((x) => new RegExp(`\\b${normS(x.codigo)}\\b`).test(t) || (/linha\s*0?\d/.test(t) && normS(x.linha).includes((/linha\s*(0?\d+)/.exec(t) ?? ['', ''])[1].padStart(2, '0'))));
  if (e && /linha|equipament|\b[a-z]-?\d{2,3}\b/.test(t)) { crit.equip = /linha/.test(t) ? `linha:${e.linha}` : e.id; notas.push(/linha/.test(t) ? `Equipamentos da ${e.linha}` : `Equipamento ${e.codigo}`); t = t.replace(/(componentes|pecas|para o|equipamento|da|linha\s*\d+|[a-z]-?\d{2,3})/g, ' '); }
  if (/(ja )?comprei|compr\w* anteriormente|ja compramos/.test(t)) { crit.soComprados = true; notas.push('Já comprados pela sua empresa'); t = t.replace(/(ja )?comprei|anteriormente|que/g, ' '); }
  const marcas = S.catalogo.marcas(); const ms = marcas.filter((m) => new RegExp(`\\b${normS(m)}\\b`).test(t)); if (ms.length) { crit.marcas = ms; t = ms.reduce((s, m) => s.replace(normS(m), ' '), t); }
  /* tolerância: palavras soltas perto de uma marca, de uma família ou de uma referência */
  let correcao: string | undefined;
  const voc = [...marcas.map(normS), 'rolamento', 'vedante', 'massa', 'correia', 'retentor', 'lubrificante', ...TODOS().map((a) => compacto(a.ref))];
  const palavras = t.split(' ').filter((w) => w.length > 2 && !VAZIAS.has(w));
  const corr = palavras.map((w) => { if (voc.includes(w) || TODOS().some((a) => compacto(`${a.ref} ${a.designacao} ${a.categoria}`).includes(w))) return w; const c = voc.find((v) => lev(w, v) <= (w.length > 5 ? 2 : 1)); return c ?? w; });
  if (corr.some((w, i) => w !== palavras[i])) correcao = q.split(/\s+/).map((w) => { const i = palavras.indexOf(normS(w)); return i >= 0 && corr[i] !== palavras[i] ? corr[i] : w; }).join(' ');
  return { crit, notas, correcao, resto: palavras.join(' ') };
}
export type Achado = { a: Artigo; pont: number; at: Atributos; equips: ReturnType<typeof equipamentosDe>; comprado: boolean; porque?: Recomendacao };
const dentro = (v: number | undefined, [mi, ma]: Intervalo) => (mi === null && ma === null) || (v !== undefined && (mi === null || v >= mi - 1e-6) && (ma === null || v <= ma + 1e-6));
function textoBate(a: Artigo, resto: string): number {
  if (!resto) return 1;
  const ref = compacto(a.ref), campos = normS(`${a.fabricante} ${a.designacao} ${a.categoria} ${familiaDe(a)} ${S.aplicacoes.filter((x) => x.refs.includes(a.ref)).map((x) => x.nome).join(' ')}`), q = resto.replace(/ /g, '');
  if (ref === q) return 100; if (ref.startsWith(q) && q.length >= 3) return 70; if (q.length >= 3 && ref.includes(q)) return 50;
  const ws = resto.split(' ').filter(Boolean);
  const ok = ws.every((w) => campos.includes(w) || ref.includes(w) || campos.split(' ').some((c) => c.length > 3 && lev(w, c) <= (w.length > 5 ? 2 : 1)));
  return ok ? 20 + ws.length : 0;
}
/** só o texto e os modos: a base de que saem as facetas */
function base(c: Criterios, sem: keyof Criterios | '' = ''): Achado[] {
  const i = interpretar(c.q), compr = comprados();
  const resto = i.correcao ? interpretar(i.correcao).resto : i.resto;
  const alvo = c.alternativaDe || i.crit.alternativaDe || '';
  let xs = alvo ? [S.catalogo.artigo(alvo)!, ...S.compat.alternativas(alvo).map((r) => r.artigo)].filter(Boolean) : TODOS();
  const equip = c.equip || i.crit.equip || '';
  return xs.map((a) => ({ a, at: atributos(a), pont: alvo ? (a.ref === alvo ? 200 : 100) : textoBate(a, resto), equips: equipamentosDe(a.ref), comprado: compr.has(a.ref) }))
    .filter((r) => r.pont > 0)
    .filter((r) => sem === 'familia' || !(c.familia || i.crit.familia) || familiaDe(r.a) === (c.familia || i.crit.familia))
    .filter((r) => (sem === 'd' || dentro(r.at.d, c.d[0] !== null || c.d[1] !== null ? c.d : (i.crit.d ?? [null, null]))) && (sem === 'D' || dentro(r.at.D, c.D[0] !== null || c.D[1] !== null ? c.D : (i.crit.D ?? [null, null]))) && (sem === 'B' || dentro(r.at.B, c.B[0] !== null || c.B[1] !== null ? c.B : (i.crit.B ?? [null, null]))))
    .filter((r) => (c.tmin ?? i.crit.tmin ?? null) === null || (r.at.tmax ?? 0) >= (c.tmin ?? i.crit.tmin)!)
    .filter((r) => sem === 'vedacao' || !c.vedacao.length || c.vedacao.includes(r.at.vedacao ?? '—'))
    .filter((r) => sem === 'folga' || !c.folga.length || c.folga.includes(r.at.folga ?? '—'))
    .filter((r) => sem === 'material' || !c.material.length || c.material.includes(r.at.material ?? '—'))
    .filter((r) => sem === 'perfil' || !c.perfil.length || c.perfil.includes(r.at.perfil ?? '—'))
    .filter((r) => sem === 'marcas' || !(c.marcas.length ? c.marcas : i.crit.marcas ?? []).length || (c.marcas.length ? c.marcas : i.crit.marcas!).includes(r.a.fabricante))
    .filter((r) => sem === 'disp' || !c.disp || (c.disp === 'hoje' ? r.a.porto > 0 : r.a.porto + r.a.sacavem > 0))
    .filter((r) => !(c.soComprados || i.crit.soComprados) || r.comprado)
    .filter((r) => !(c.soEquip || equip) || (equip ? (equip.startsWith('linha:') ? r.equips.some((q) => S.parque.equipamento(q.id)?.linha === equip.slice(6)) : r.equips.some((q) => q.id === equip)) : r.equips.length > 0));
}
export function procurar(c: Criterios): Achado[] {
  const rs = base(c);
  const ordem = { relevancia: (a: Achado, b: Achado) => b.pont - a.pont || (b.a.porto + b.a.sacavem) - (a.a.porto + a.a.sacavem), preco: (a: Achado, b: Achado) => (a.a.preco ?? 1e9) - (b.a.preco ?? 1e9), disp: (a: Achado, b: Achado) => (b.a.porto ? 2 : b.a.sacavem ? 1 : 0) - (a.a.porto ? 2 : a.a.sacavem ? 1 : 0) || b.pont - a.pont };
  return rs.sort(ordem[c.ordem]);
}
export type Facetas = Record<string, [string, number][]>;
export function facetas(c: Criterios): Facetas {
  const conta = (k: keyof Criterios, f: (r: Achado) => string | undefined) => { const m = new Map<string, number>(); base(c, k).forEach((r) => { const v = f(r); if (v) m.set(v, (m.get(v) ?? 0) + 1); }); return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt')); };
  return { familia: conta('familia', (r) => familiaDe(r.a)), vedacao: conta('vedacao', (r) => r.at.vedacao), folga: conta('folga', (r) => r.at.folga), material: conta('material', (r) => r.at.material), perfil: conta('perfil', (r) => r.at.perfil), marcas: conta('marcas', (r) => r.a.fabricante), disp: conta('disp', (r) => (r.a.porto ? 'hoje' : r.a.porto + r.a.sacavem ? 'stock' : undefined)) };
}
export const servicoPesquisaDemo: ServicoPesquisa = { interpretar, procurar, facetas };
export const identificacaoDemo: IdentificacaoImagem = { disponivel: false, origem: 'Sem serviço de identificação por imagem nesta fase' };

/* =========================================================
   Componentes
   ========================================================= */
const MODOS: [Modo, string, string, string][] = [['rapida', 'Pesquisa rápida', zap, 'Referência ou designação'], ['tecnica', 'Pesquisa técnica', ruler, 'Medidas e características'], ['equipamento', 'Por equipamento', factory, 'Da sua Garagem'], ['assistida', 'Pesquisa assistida', camera, 'Fotografia, etiqueta ou o bot']];
export const SearchModeSelector = (m: Modo) => `<div class="p9-modos" role="tablist" aria-label="Modo de pesquisa">${MODOS.map(([k, t, ic, s]) => `<button type="button" role="tab" class="p9-modo" data-p9-modo="${k}" aria-selected="${k === m}" tabindex="${k === m ? 0 : -1}">${L(ic)}<span><b>${t}</b><small>${s}</small></span></button>`).join('')}<span class="p9-modos__marca" aria-hidden="true"></span></div>`;
const POL = 25.4;
export const emUnidade = (v: number | null, u: Criterios['unidade']) => (v === null ? '' : String(u === 'pol' ? Math.round((v / POL) * 1000) / 1000 : v).replace('.', ','));
const campoIntervalo = (k: 'd' | 'D' | 'B', rot: string, c: Criterios) => `<fieldset class="p9-int"><legend>${rot}</legend><label><span class="sr-only">${rot} mínimo</span><input inputmode="decimal" placeholder="mín." data-p9-int="${k}:0" value="${emUnidade(c[k][0], c.unidade)}"></label><span aria-hidden="true">–</span><label><span class="sr-only">${rot} máximo</span><input inputmode="decimal" placeholder="máx." data-p9-int="${k}:1" value="${emUnidade(c[k][1], c.unidade)}"></label></fieldset>`;
const grupoOpcoes = (k: string, rot: string, ops: [string, number][], sel: string[]) => ops.length ? `<fieldset class="p9-fac"><legend>${rot}</legend>${ops.map(([v, n]) => `<label class="p9-op"><input type="checkbox" data-p9-fac="${k}" value="${esc(v)}"${sel.includes(v) ? ' checked' : ''}><span>${esc(v)}</span><small>${n}</small></label>`).join('')}</fieldset>` : '';
export function DynamicTechnicalFilters(c: Criterios): string {
  const f = facetas(c), fam = c.familia || interpretar(c.q).crit.familia || '';
  const medidas = fam === 'Rolamentos' || fam === 'Vedantes';
  return `<form class="p9-filtros" data-p9-filtros aria-label="Filtros técnicos" onsubmit="return false">
    <fieldset class="p9-fac"><legend>Família</legend><label class="p9-op"><input type="radio" name="p9-fam" data-p9-familia value=""${fam ? '' : ' checked'}><span>Todas</span></label>${f.familia.map(([v, n]) => `<label class="p9-op"><input type="radio" name="p9-fam" data-p9-familia value="${esc(v)}"${fam === v ? ' checked' : ''}><span>${esc(v)}</span><small>${n}</small></label>`).join('')}</fieldset>
    ${medidas ? `<div class="p9-medidas"><div class="p9-medidas__cab"><p>${fam === 'Vedantes' ? 'Dimensões (veio × alojamento × largura)' : 'Dimensões'}</p><div class="g9-seg p9-unid" role="group" aria-label="Unidade"><button type="button" class="g9-seg__b" data-p9-unidade="mm" aria-pressed="${c.unidade === 'mm'}">mm</button><button type="button" class="g9-seg__b" data-p9-unidade="pol" aria-pressed="${c.unidade === 'pol'}">pol.</button></div></div>
      ${campoIntervalo('d', fam === 'Vedantes' ? 'Veio' : 'Diâmetro interior (d)', c)}${campoIntervalo('D', fam === 'Vedantes' ? 'Alojamento' : 'Diâmetro exterior (D)', c)}${campoIntervalo('B', 'Largura', c)}</div>` : ''}
    ${fam === 'Rolamentos' ? grupoOpcoes('vedacao', 'Tipo de vedação', f.vedacao, c.vedacao) + grupoOpcoes('folga', 'Folga interna', f.folga, c.folga) : ''}
    ${fam === 'Vedantes' ? grupoOpcoes('material', 'Material', f.material, c.material) + grupoOpcoes('perfil', 'Perfil', f.perfil, c.perfil) + `<fieldset class="p9-fac"><legend>Temperatura de funcionamento</legend><label class="p9-op"><input type="checkbox" data-p9-tmin value="150"${(c.tmin ?? 0) >= 150 ? ' checked' : ''}><span>Até 150 °C ou mais</span></label></fieldset>` : ''}
    ${grupoOpcoes('marcas', 'Marca', f.marcas, c.marcas)}
    <fieldset class="p9-fac"><legend>Disponibilidade</legend>${([['', 'Todas'], ['hoje', 'Sai hoje (Porto)'], ['stock', 'Em stock']] as [Criterios['disp'], string][]).map(([v, t]) => `<label class="p9-op"><input type="radio" name="p9-disp" data-p9-disp value="${v}"${c.disp === v ? ' checked' : ''}><span>${t}</span>${v ? `<small>${f.disp.filter(([k]) => v === 'hoje' ? k === 'hoje' : true).reduce((s, [, n]) => s + n, 0)}</small>` : ''}</label>`).join('')}</fieldset>
    <fieldset class="p9-fac"><legend>A sua empresa</legend><label class="p9-op"><input type="checkbox" data-p9-so-equip${c.soEquip ? ' checked' : ''}><span>Só dos meus equipamentos</span></label><label class="p9-op"><input type="checkbox" data-p9-so-comprados${c.soComprados ? ' checked' : ''}><span>Já comprados</span></label></fieldset>
  </form>`;
}
export function ActiveFilters(c: Criterios): string {
  const i = interpretar(c.q), ch: [string, string][] = [];
  const fam = c.familia || i.crit.familia; if (fam) ch.push([c.familia ? 'familia' : 'q-familia', `Família: ${fam}`]);
  (['d', 'D', 'B'] as const).forEach((k) => { const v = c[k][0] !== null || c[k][1] !== null ? c[k] : i.crit[k]; if (v && (v[0] !== null || v[1] !== null)) ch.push([c[k][0] !== null || c[k][1] !== null ? k : `q-${k}`, `${k === 'd' ? 'd' : k === 'D' ? 'D' : 'B'} ${v[0] === v[1] ? `${emUnidade(v[0], c.unidade)}` : `${emUnidade(v[0], c.unidade) || '…'}–${emUnidade(v[1], c.unidade) || '…'}`} ${c.unidade === 'mm' ? 'mm' : 'pol.'}`]); });
  (['vedacao', 'folga', 'material', 'perfil'] as const).forEach((k) => c[k].forEach((v) => ch.push([`${k}:${v}`, v])));
  (c.marcas.length ? c.marcas : i.crit.marcas ?? []).forEach((m) => ch.push([c.marcas.length ? `marcas:${m}` : 'q-marcas', `Marca: ${m}`]));
  if (c.tmin ?? i.crit.tmin) ch.push([c.tmin ? 'tmin' : 'q-tmin', 'Temperatura máx. ≥ 150 °C']);
  if (c.disp) ch.push(['disp', c.disp === 'hoje' ? 'Sai hoje' : 'Em stock']);
  if (c.soEquip) ch.push(['soEquip', 'Só dos meus equipamentos']);
  if (c.equip || i.crit.equip) { const k = c.equip || i.crit.equip!; ch.push([c.equip ? 'equip' : 'q-equip', k.startsWith('linha:') ? `Equipamentos da ${k.slice(6)}` : `Equipamento ${S.parque.equipamento(k)?.codigo ?? k}`]); }
  if (c.soComprados || i.crit.soComprados) ch.push([c.soComprados ? 'soComprados' : 'q-soComprados', 'Já comprados']);
  if (c.alternativaDe || i.crit.alternativaDe) ch.push([c.alternativaDe ? 'alternativaDe' : 'q-alternativaDe', `Alternativas a ${c.alternativaDe || i.crit.alternativaDe}`]);
  if (!ch.length) return '';
  return `<div class="p9-ativos" aria-label="Filtros ativos"><span class="p9-ativos__t">${L(slidersH)}${i.notas.length ? 'Interpretámos e filtrámos' : 'Filtros ativos'}</span>${ch.map(([k, t], n) => `<button type="button" class="p9-ativo${k.startsWith('q-') ? ' p9-ativo--lido' : ''}" style="--i:${n}" data-p9-tirar="${esc(k)}" aria-label="Tirar o filtro ${esc(t)}">${esc(t)}${L(x)}</button>`).join('')}<button type="button" class="p9-ativos__limpar" data-p9-limpar>Limpar tudo</button></div>`;
}
const atrsCurtos = (at: Atributos) => [at.d !== undefined && at.D !== undefined ? `${at.d} × ${at.D}${at.B ? ` × ${at.B}` : ''} mm` : '', at.vedacao, at.folga && at.folga !== 'Normal' ? `Folga ${at.folga}` : '', at.material, at.tmax ? `até ${at.tmax} °C` : '', at.nervuras ? `${at.nervuras} nervuras · ${at.comprimento} mm` : ''].filter(Boolean) as string[];
const prazo = (a: Artigo) => (a.porto ? 'Sai hoje' : a.sacavem ? 'Amanhã' : '3 a 5 dias');
const garagemTag = (r: Achado) => r.equips.length ? `<span class="p9-eq">${L(factory)}Associado a ${r.equips.map((e) => esc(e.codigo)).join(', ')}</span>` : '';
const compradoTag = (r: Achado) => r.comprado ? `<span class="p9-comprado">${L(ICONES.history)}Já comprado</span>` : '';
const qtd = (ref: string) => `<div class="v9-qtd p9-qtd" role="group" aria-label="Quantidade de ${esc(ref)}"><button type="button" data-v9-qtd="-1" aria-label="Menos uma">${L(ICONES.minus)}</button><output data-v9-qtd-v>1</output><button type="button" data-v9-qtd="1" aria-label="Mais uma">${L(ICONES.plus)}</button></div>`;
const acoes = (a: Artigo) => `<div class="p9-r__acoes">${qtd(a.ref)}<button type="button" class="btn btn--acao btn--sm" data-v9-adicionar="${esc(a.ref)}">${L(ICONES.cart, 'btn__icone')}<span class="btn__rotulo">Adicionar</span></button>
  <label class="p9-cmp-l"><input type="checkbox" data-p9-comparar="${esc(a.ref)}"><span>${L(scale)}Comparar</span></label>
  <button type="button" class="btn btn--sm p9-assoc-b" data-p9-associar="${esc(a.ref)}" aria-haspopup="true">${L(link, 'btn__icone')}<span class="btn__rotulo">Associar</span></button></div>`;
export function ProductResultsGrid(rs: Achado[], q: string, vista: 'grelha' | 'lista'): string {
  return `<ul class="p9-res p9-res--${vista}" role="list">${rs.map((r, i) => `<li class="p9-r" style="--i:${Math.min(i, 12)}" data-p9-r="${esc(r.a.ref)}" data-v9-linha="${esc(r.a.ref)}">
    <button type="button" class="p9-r__img" data-p9-ver="${esc(r.a.ref)}" aria-label="Ver ${esc(r.a.fabricante)} ${esc(r.a.ref)}">${azulejoPeca(imgDe(r.a), 'p9-r__az', r.a.ref)}</button>
    <div class="p9-r__corpo">
      <p class="p9-r__cat">${esc(r.a.fabricante)} · ${esc(familiaDe(r.a))}${r.a.origem === 'demo' ? ` ${seloDemo('Demo')}` : ''}</p>
      <button type="button" class="p9-r__ref" data-p9-ver="${esc(r.a.ref)}">${realcar(r.a.ref, q)}</button>
      <p class="p9-r__desc">${realcar(r.a.designacao, q)}</p>
      ${atrsCurtos(r.at).length ? `<p class="p9-r__atrs">${atrsCurtos(r.at).map((t) => `<span>${esc(t)}</span>`).join('')}</p>` : ''}
      <p class="p9-r__tags">${garagemTag(r)}${compradoTag(r)}</p>
    </div>
    <div class="p9-r__compra"><div class="p9-r__pd">${disponibilidade(r.a)}<span class="p9-r__prazo">${prazo(r.a)}</span></div>${preco(r.a)}</div>
    ${acoes(r.a)}
  </li>`).join('')}</ul>`;
}
export function ProductResultsTable(rs: Achado[], q: string): string {
  return `<div class="g9-tabela-caixa p9-tab"><table class="g9-tabela"><thead><tr><th scope="col"><span class="sr-only">Comparar</span></th><th scope="col">Referência</th><th scope="col">Marca</th><th scope="col">Família</th><th scope="col" class="g9-num">d</th><th scope="col" class="g9-num">D</th><th scope="col" class="g9-num">B</th><th scope="col">Vedação · material</th><th scope="col">Disponibilidade</th><th scope="col" class="g9-num">Preço</th><th scope="col"><span class="sr-only">Comprar</span></th></tr></thead><tbody>
    ${rs.map((r, i) => `<tr style="--i:${Math.min(i, 12)}" data-p9-r="${esc(r.a.ref)}" data-v9-linha="${esc(r.a.ref)}"><td><input type="checkbox" class="g9-check" data-p9-comparar="${esc(r.a.ref)}" aria-label="Comparar ${esc(r.a.ref)}"></td>
      <td><button type="button" class="p9-t__ref" data-p9-ver="${esc(r.a.ref)}">${realcar(r.a.ref, q)}</button>${r.equips.length ? `<small class="p9-t__eq">${L(factory)}${r.equips.map((e) => esc(e.codigo)).join(', ')}</small>` : ''}</td>
      <td>${esc(r.a.fabricante)}</td><td>${esc(familiaDe(r.a))}</td><td class="g9-num">${r.at.d ?? '—'}</td><td class="g9-num">${r.at.D ?? '—'}</td><td class="g9-num">${r.at.B ?? '—'}</td><td>${esc([r.at.vedacao, r.at.material].filter(Boolean).join(' · ') || '—')}</td>
      <td>${disponibilidade(r.a)}</td><td class="g9-num">${r.a.preco === null ? '—' : euros(r.a.preco)}</td>
      <td><button type="button" class="btn btn--acao btn--sm" data-v9-adicionar="${esc(r.a.ref)}" aria-label="Adicionar ${esc(r.a.ref)}">${L(ICONES.cart, 'btn__icone')}<span class="btn__rotulo">Adicionar</span></button></td></tr>`).join('')}
  </tbody></table></div>`;
}
function realcar(t: string, q: string): string {
  const ws = normS(q).split(' ').filter((w) => w.length > 1 && !VAZIAS.has(w)); if (!ws.length) return esc(t);
  const n = normS(t); if (n.length !== t.length) return esc(t);
  const marcas = new Array(t.length).fill(false);
  ws.forEach((w) => { let k = n.indexOf(w); while (k >= 0) { for (let j = k; j < k + w.length; j++) marcas[j] = true; k = n.indexOf(w, k + 1); } });
  let out = '', em = false; for (let i = 0; i < t.length; i++) { if (marcas[i] && !em) { out += '<mark>'; em = true; } if (!marcas[i] && em) { out += '</mark>'; em = false; } out += esc(t[i]); } return out + (em ? '</mark>' : '');
}
/** as recomendações: SEMPRE por baixo e separadas dos resultados */
export function recomendacoesDaPesquisa(rs: Achado[], c: Criterios): string {
  if (!rs.length) return '';
  const ja = new Set(rs.map((r) => r.a.ref)), top = rs.slice(0, 3);
  const unico = (xs: Recomendacao[]) => { const v = new Set<string>(); return xs.filter((r) => valida(r) && !ja.has(r.artigo.ref) && !v.has(r.artigo.ref) && v.add(r.artigo.ref)); };
  const semStock = rs.filter((r) => !r.a.porto && !r.a.sacavem);
  const secs = [
    { t: 'Alternativas disponíveis em stock', s: 'Para os resultados sem stock — equivalência dimensional', recs: unico(semStock.flatMap((r) => S.compat.alternativas(r.a.ref)).filter((r) => r.artigo.porto + r.artigo.sacavem > 0)) },
    { t: 'Complete a sua seleção', s: 'Compatibilidade técnica, com a medida que a confirma', recs: unico(top.flatMap((r) => S.compat.compativeis(r.a.ref))) },
    { t: 'Frequentemente comprados em conjunto', s: 'Relação comercial — não é uma compatibilidade', recs: unico(top.flatMap((r) => S.relacoes.compradosEmConjunto(r.a.ref))) },
    { t: 'Componentes para os seus equipamentos', s: 'Associados a equipamentos da sua Garagem', recs: c.soEquip ? [] : unico(S.parque.lista().flatMap((e) => S.parque.componentes(e.id).filter((x) => rs.some((r) => familiaDe(r.a) === familiaDe(x.artigo))).map((x) => ({ artigo: x.artigo, base: 'associado' as const, razao: `Associado a um equipamento da sua Garagem: ${e.nome} ${e.codigo}.` })))).slice(0, 3) },
  ].filter((x) => x.recs.length);
  if (!secs.length) return '';
  return `<section class="p9-recs" aria-labelledby="p9-recs-t"><h2 class="p9-recs__t" id="p9-recs-t">Também pode precisar</h2><p class="p9-recs__sub">Fora dos resultados da pesquisa. Cada sugestão diz porquê.</p>
    <div class="p9-recs__grelha">${secs.map((x, k) => `<div class="p9-recs__sec" style="--k:${k}">${ProductRecommendations(x.t, x.s, x.recs.slice(0, 3), { compacto: true })}</div>`).join('')}</div></section>`;
}
/** ProductQuickView: o painel lateral, com os complementares (nenhum escolhido) */
export function ProductQuickView(ref: string): string {
  const a = S.catalogo.artigo(ref); if (!a) return '';
  const at = atributos(a), f = S.fichas[a.ref] ?? {}, eqs = equipamentosDe(ref);
  const rel: [string, Recomendacao[]][] = [
    ['Vedantes e lubrificantes para esta montagem', S.compat.compativeis(ref)],
    ['Acessórios comprados em conjunto', S.relacoes.compradosEmConjunto(ref)],
    ['Alternativas de outras marcas', S.compat.alternativas(ref)],
    ['Complementos para esta aplicação', S.relacoes.complementos(ref)],
  ].map(([t, rs]) => [t, (rs as Recomendacao[]).filter(valida)] as [string, Recomendacao[]]).filter(([, rs]) => rs.length);
  const eqDimensional = (r: Recomendacao) => r.base === 'alternativa' && /medidas|d \d|×/.test(r.evidencia ?? '') ? 'Equivalência dimensional' : r.base === 'alternativa' ? 'Equivalência funcional (catálogo)' : '';
  return `<div class="p9-qv__cab"><button type="button" class="v9-bot__icone" data-p9-qv-fechar aria-label="Fechar o detalhe">${L(x)}</button></div>
    <div class="p9-qv__heroi"><span class="p9-qv__img">${azulejoPeca(imgDe(a), 'p9-qv__az', a.ref)}</span>
      <div><p class="p9-r__cat">${esc(a.fabricante)} · ${esc(familiaDe(a))}${a.origem === 'demo' ? ` ${seloDemo()}` : ''}</p><h2 class="p9-qv__t" id="p9-qv-t">${esc(a.ref)}</h2><p class="p9-qv__desc">${esc(a.designacao)}</p></div></div>
    <div class="p9-qv__compra">${preco(a)}<div>${disponibilidade(a)}<small>Porto ${a.porto} · Sacavém ${a.sacavem} · ${prazo(a)}</small></div>
      <div class="p9-qv__b" data-v9-linha="${esc(a.ref)}">${qtd(a.ref)}<button type="button" class="btn btn--acao btn--sm" data-v9-adicionar="${esc(a.ref)}">${L(ICONES.cart, 'btn__icone')}<span class="btn__rotulo">Adicionar</span></button></div></div>
    ${Object.keys(f).length ? `<details class="p9-qv__ficha" open><summary>Características técnicas</summary><dl>${Object.entries(f).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></details>` : `<p class="g9-sub">${atrsCurtos(at).join(' · ') || 'Sem características técnicas no catálogo de demonstração.'}</p>`}
    <div class="p9-qv__garagem"><p>${L(factory)}${eqs.length ? `Associado ${eqs.map((e) => `ao <b>${esc(e.nome)} ${esc(e.codigo)}</b>`).join(', ')}` : 'Ainda não associado a um equipamento da sua Garagem'}</p>
      <div class="p9-qv__gb">${eqs.length ? `<button type="button" class="btn btn--sm" data-p9-ver-equip="${esc(eqs[0].id)}">${L(factory, 'btn__icone')}<span class="btn__rotulo">Consultar o equipamento</span></button><button type="button" class="btn btn--sm" data-p9-equip-comp="${esc(eqs[0].id)}">${L(list, 'btn__icone')}<span class="btn__rotulo">Componentes relacionados</span></button>` : ''}<button type="button" class="btn btn--sm" data-p9-associar="${esc(ref)}">${L(link, 'btn__icone')}<span class="btn__rotulo">Associar à minha Garagem</span></button>${eqs.length ? `<button type="button" class="btn btn--sm" data-p9-compras="${esc(eqs[0].id)}">${L(ICONES.history, 'btn__icone')}<span class="btn__rotulo">Compras anteriores</span></button>` : ''}</div></div>
    ${rel.length ? `<section class="p9-qv__rel" data-p9-rel aria-labelledby="p9-rel-t"><h3 class="g9-sub-t" id="p9-rel-t">${L(ICONES.packagePlus)}Complete a sua seleção</h3><p class="g9-sub">Nada vem escolhido: marque o que quer juntar.</p>
      ${rel.map(([t, rs], k) => `<div class="p9-qv__g" style="--k:${k}"><p class="p9-qv__gt">${esc(t)}</p>${rs.map((r) => `<label class="p9-sel"><input type="checkbox" class="g9-check" data-p9-rel-ref="${esc(r.artigo.ref)}" data-preco="${r.artigo.preco ?? 0}">${azulejoPeca(imgDe(r.artigo), 'g9-mini', r.artigo.ref)}<span class="p9-sel__t"><b>${esc(r.artigo.fabricante)} ${esc(r.artigo.ref)}</b>${eqDimensional(r) ? `<em>${eqDimensional(r)}</em>` : ''}${RecommendationReason(r)}</span><span class="p9-sel__p">${preco(r.artigo)}${disponibilidade(r.artigo)}</span></label>`).join('')}</div>`).join('')}
      <div class="p9-qv__relb"><span data-p9-rel-total>Nenhum escolhido</span><button type="button" class="btn btn--acao btn--sm" data-p9-rel-add disabled>${L(ICONES.cart, 'btn__icone')}<span class="btn__rotulo">Adicionar os escolhidos</span></button></div></section>` : ''}`;
}
/** TechnicalComparator */
export function TechnicalComparator(refs: string[], soDif: boolean): string {
  const xs = refs.map((r) => S.catalogo.artigo(r)).filter((a): a is Artigo => !!a);
  const campos = [...new Set(xs.flatMap((a) => Object.keys(S.fichas[a.ref] ?? {})))];
  const linhas: [string, string[]][] = [['Fabricante', xs.map((a) => a.fabricante)], ['Família', xs.map(familiaDe)], ...campos.map((k) => [k, xs.map((a) => S.fichas[a.ref]?.[k] ?? '—')] as [string, string[]]), ['Disponibilidade', xs.map((a) => (a.porto ? `Porto: ${a.porto}` : a.sacavem ? `Sacavém: ${a.sacavem}` : 'Por encomenda'))], ['Prazo', xs.map(prazo)], ['Preço', xs.map((a) => (a.preco === null ? 'Sob consulta' : euros(a.preco)))]];
  const difere = (vs: string[]) => new Set(vs).size > 1;
  const vis = linhas.filter(([, vs]) => !soDif || difere(vs));
  return `<table class="p9-cmp"><thead><tr><th scope="col"><span class="sr-only">Característica</span></th>${xs.map((a, i) => `<th scope="col" style="--i:${i}"><span class="p9-cmp__img">${azulejoPeca(imgDe(a), 'p9-cmp__az', a.ref)}</span><b>${esc(a.ref)}</b><button type="button" class="p9-cmp__x" data-p9-cmp-tirar="${esc(a.ref)}" aria-label="Tirar ${esc(a.ref)} da comparação">${L(x)}</button></th>`).join('')}</tr></thead>
    <tbody>${vis.map(([k, vs]) => `<tr class="${difere(vs) ? 'is-dif' : ''}"><th scope="row">${esc(k)}${difere(vs) ? '<span class="p9-cmp__difm">difere</span>' : ''}</th>${vs.map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}
    ${!vis.length ? `<tr><td colspan="${xs.length + 1}" class="p9-cmp__iguais">Os artigos escolhidos não diferem em nenhuma característica registada.</td></tr>` : ''}
    <tr class="p9-cmp__acoes"><th scope="row"><span class="sr-only">Ação</span></th>${xs.map((a) => `<td><label class="p9-op"><input type="checkbox" data-p9-cmp-sel="${esc(a.ref)}"><span>Escolher</span></label><button type="button" class="btn btn--acao btn--sm" data-v9-adicionar="${esc(a.ref)}">${L(ICONES.cart, 'btn__icone')}<span class="btn__rotulo">Adicionar</span></button></td>`).join('')}</tr></tbody></table>`;
}
/** EquipmentSearch: escolher um equipamento da Garagem sem sair */
export function EquipmentSearch(c: Criterios): string {
  const es = S.parque.lista().filter((e) => !e.carro);
  return `<div class="p9-equip" role="radiogroup" aria-label="Equipamento">${es.map((e, i) => `<button type="button" role="radio" class="p9-equip__b" style="--i:${i}" aria-checked="${c.equip === e.id}" data-p9-equip="${esc(e.id)}"><span class="p9-equip__ic">${L(factory)}</span><span><b>${esc(e.nome)} ${esc(e.codigo)}</b><small>${esc(e.linha)} · ${S.parque.componentes(e.id).length} comp.</small></span></button>`).join('')}
    ${S.parque.lista().some((e) => e.carro) ? `<p class="g9-sub p9-equip__nota">${L(ICONES.carFront)}As viaturas pesquisam-se pela matrícula: <button type="button" class="mt__mais" data-p9-ir="pesquisa-v2">Pesquisa por matrícula</button></p>` : ''}</div>`;
}
/** ImageSearch: identificação assistida (sem reconhecimento de imagem simulado) */
export function ImageSearch(): string {
  return `<div class="p9-id" data-p9-id>
    <div class="p9-id__passos">
      <label class="p9-id__solta" data-p9-id-solta>${L(upload)}<b>Carregar ou fotografar a peça</b><span>Ou a etiqueta, com a referência à vista.</span><input type="file" accept="image/*" capture="environment" class="sr-only" data-p9-id-foto></label>
      <figure class="p9-id__previa" data-p9-id-previa hidden><img alt="Fotografia carregada" data-p9-id-img><figcaption data-p9-id-leitura></figcaption></figure>
      <form class="p9-id__ref" data-p9-id-ref><label for="p9-id-cod">${L(tag)}Referência lida na etiqueta</label><div><input id="p9-id-cod" autocomplete="off" placeholder="ex.: 6205-2RSH" data-p9-id-cod><button type="submit" class="btn btn--sm">${L(ICONES.search, 'btn__icone')}<span class="btn__rotulo">Procurar</span></button></div></form>
      <form class="p9-id__med" data-p9-id-med><p>${L(ruler)}Ou as medidas, em mm</p><div><label><span>d</span><input inputmode="decimal" data-p9-id-d></label><span>×</span><label><span>D</span><input inputmode="decimal" data-p9-id-D></label><span>×</span><label><span>B</span><input inputmode="decimal" data-p9-id-B></label><button type="submit" class="btn btn--sm">${L(ICONES.search, 'btn__icone')}<span class="btn__rotulo">Procurar</span></button></div></form>
    </div>
    <p class="p9-id__nota">${L(ICONES.info)}<span>A fotografia não é reconhecida automaticamente nesta fase. Se o navegador conseguir ler o texto da etiqueta, propomos a referência para confirmar; se não, serve para a equipa comercial identificar a peça.</span></p>
    <div class="p9-id__fim"><button type="button" class="btn btn--sm" data-p9-id-comercial>${L(send, 'btn__icone')}<span class="btn__rotulo">Pedir identificação à equipa comercial</span></button><button type="button" class="btn btn--sm" data-v9-ajuda>${L(ICONES.users, 'btn__icone')}<span class="btn__rotulo">Pedir ajuda ao Bot Peça a Peça</span></button></div>
    <p class="p9-id__ok" data-p9-id-ok role="status" hidden></p>
  </div>`;
}
/** SearchEmptyState */
export function SearchEmptyState(c: Criterios): string {
  const i = interpretar(c.q), sugs: string[] = [];
  if (i.correcao) sugs.push(`<button type="button" class="p9-saida" data-p9-q="${esc(i.correcao)}">${L(ICONES.search)}<span>Quis dizer <b>«${esc(i.correcao)}»</b>?</span></button>`);
  const restritivos: [string, string][] = [];
  const tenta = (k: keyof Criterios, rot: string, vazio: unknown) => { const n = procurar({ ...c, [k]: vazio } as Criterios).length; if (n) restritivos.push([String(k), `${rot}: ${n} ${n === 1 ? 'resultado' : 'resultados'}`]); };
  if (c.disp) tenta('disp', 'Sem o filtro de disponibilidade', ''); if (c.marcas.length) tenta('marcas', 'Sem a marca', []); if (c.soEquip) tenta('soEquip', 'Fora dos seus equipamentos', false); if (c.soComprados) tenta('soComprados', 'Também os que nunca comprou', false);
  if (c.B[0] !== null || i.crit.B) { const n = procurar({ ...c, q: c.q.replace(/x\s*\d+(?:[.,]\d+)?\s*$/i, '').replace(/(\d+\s*x\s*\d+)\s*x\s*\d+/i, '$1'), B: [null, null] }).length; if (n) restritivos.push(['B', `Sem a largura: ${n} ${n === 1 ? 'resultado' : 'resultados'}`]); }
  restritivos.forEach(([k, t]) => sugs.push(`<button type="button" class="p9-saida" data-p9-tirar="${esc(k)}">${L(slidersH)}<span>${esc(t)}</span></button>`));
  const pref = compacto(i.resto || c.q).slice(0, 4); const sem = pref.length >= 3 ? TODOS().filter((a) => compacto(a.ref).startsWith(pref)).slice(0, 4) : [];
  if (sem.length) sugs.push(`<div class="p9-saida p9-saida--lista"><span>${L(tag)}Referências semelhantes</span>${sem.map((a) => `<button type="button" class="p9-pilula" data-p9-q="${esc(a.ref)}">${esc(a.fabricante)} ${esc(a.ref)}</button>`).join('')}</div>`);
  const enc = TODOS().filter((a) => !a.porto && !a.sacavem && (i.crit.familia ? familiaDe(a) === i.crit.familia : true)).slice(0, 2);
  if (enc.length) sugs.push(`<div class="p9-saida p9-saida--lista"><span>${L(ICONES.packagePlus)}Por encomenda (3 a 5 dias)</span>${enc.map((a) => `<button type="button" class="p9-pilula" data-p9-ver="${esc(a.ref)}">${esc(a.fabricante)} ${esc(a.ref)}</button>`).join('')}</div>`);
  return `<div class="p9-vazio" role="status"><span class="p9-vazio__ic">${L(searchX)}</span><h2>Não encontrámos «${esc(c.q || 'esta combinação')}».</h2><p>Não encontrou a referência que procura? Podemos ajudá-lo a identificar uma alternativa.</p>
    <div class="p9-vazio__saidas">${sugs.join('')}</div>
    <div class="p9-vazio__b"><button type="button" class="btn btn--sm" data-p9-assistida>${L(ICONES.users, 'btn__icone')}<span class="btn__rotulo">Pedir ajuda ao Bot Peça a Peça</span></button><button type="button" class="btn btn--sm" data-p9-id-comercial>${L(send, 'btn__icone')}<span class="btn__rotulo">Pedir identificação à equipa comercial</span></button></div></div>`;
}

/* ---------- a página ---------- */
export type EstadoP9 = '' | 'carga' | 'vazio' | 'erro';
const esqueleto = () => `<div class="p9-esq" aria-hidden="true">${Array.from({ length: 6 }, (_, i) => `<div class="p9-esq__r" style="--i:${i}"><i></i><span><b></b><b></b><b></b></span><em></em></div>`).join('')}</div>`;
export function pesquisaV9Html(est: EstadoP9 = ''): string {
  const c = VAZIO(); if (est === 'vazio') c.q = 'rolamento 17x47x14';
  return `<div class="portal portal--v3 portal--v22 portal--noite portal--ini3 portal--v9 portal--p9">
  <main class="p9" data-p9${est ? ` data-estado="${est}"` : ''}>
    <header class="p9-cabeca"><div><h1 class="gar__titulo">Pesquisar peças</h1><p class="gar__sub">Pela referência, pelas medidas, pelo equipamento — ou com ajuda.</p></div></header>
    ${SearchModeSelector(c.modo)}
    <form class="p9-pesq v9-pesq" role="search" data-p9-form>
      <div class="v9-pesq__caixa p9-pesq__caixa">${L(ICONES.search, 'v9-pesq__lupa')}<label class="sr-only" for="p9-q">Pesquisar</label>
        <input id="p9-q" class="v9-pesq__campo" type="search" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="p9-sug" aria-autocomplete="list" data-p9-q-campo value="${esc(c.q)}" placeholder="Referência Romafe ou do fabricante, designação, marca, medidas (25x52x15)…">
        <kbd class="v9-pesq__kbd" aria-hidden="true">/</kbd><button type="submit" class="btn btn--acao v9-pesq__ir">${L(ICONES.arrowRight, 'btn__icone')}<span class="btn__rotulo">Pesquisar</span></button></div>
      <div class="v9-pesq__lista p9-sug" id="p9-sug" role="listbox" aria-label="Sugestões" data-p9-sug hidden></div>
    </form>
    <div class="p9-modo-extra" data-p9-extra></div>
    <div data-p9-ativos>${ActiveFilters(c)}</div>
    <div class="p9-corpo">
      <aside class="p9-lado" data-p9-lado aria-label="Filtros">${est === 'erro' ? '' : DynamicTechnicalFilters(c)}</aside>
      <section class="p9-resultados" aria-labelledby="p9-res-t">
        <div class="p9-res__barra"><h2 class="p9-res__t" id="p9-res-t" data-p9-n aria-live="polite">${est === 'carga' ? 'A procurar…' : ''}</h2>
          <label class="p9-ordem"><span>Ordenar</span><select data-p9-ordem><option value="relevancia">Relevância</option><option value="preco">Preço</option><option value="disp">Disponibilidade</option></select></label>
          <div class="g9-seg g9-seg--vista" role="group" aria-label="Vista"><button type="button" class="g9-seg__b" data-p9-vista="grelha" aria-pressed="true" title="Grelha">${L(layoutGrid)}<span>Grelha</span></button><button type="button" class="g9-seg__b" data-p9-vista="lista" aria-pressed="false" title="Lista">${L(list)}<span>Lista</span></button><button type="button" class="g9-seg__b" data-p9-vista="tabela" aria-pressed="false" title="Tabela técnica">${L(table)}<span>Tabela técnica</span></button></div></div>
        <div class="p9-res__corpo" data-p9-res${est === 'carga' ? ' aria-busy="true"' : ''}>${est === 'carga' ? esqueleto() : est === 'erro' ? `<div class="g9-vazio g9-vazio--erro" role="alert">${L(ICONES.info)}<b>A pesquisa não respondeu.</b><span>O serviço de pesquisa não está disponível agora. O catálogo e o bot continuam.</span><button type="button" class="btn btn--sm" data-p9-tentar>${L(ICONES.rotate, 'btn__icone')}<span class="btn__rotulo">Tentar de novo</span></button></div>` : ''}</div>
        <div data-p9-recs></div>
      </section>
    </div>
    <aside class="p9-qv" data-p9-qv aria-labelledby="p9-qv-t" hidden></aside>
    <div class="p9-cmpbarra" data-p9-cmpbarra hidden><ul class="p9-cmpbarra__l" data-p9-cmpbarra-l></ul><span class="p9-cmpbarra__n" data-p9-cmpbarra-n></span><button type="button" class="btn btn--sm" data-p9-cmp-limpar>Limpar</button><button type="button" class="btn btn--acao btn--sm" data-p9-cmp-abrir>${L(scale, 'btn__icone')}<span class="btn__rotulo">Comparar</span></button></div>
    <dialog class="p9-cmpjanela" data-p9-cmpjanela aria-labelledby="p9-cmp-t"><header><h2 id="p9-cmp-t">Comparar artigos</h2><label class="p9-op"><input type="checkbox" data-p9-so-dif><span>Mostrar apenas diferenças</span></label><button type="button" class="btn btn--acao btn--sm" data-p9-cmp-add-sel disabled>${L(ICONES.cart, 'btn__icone')}<span class="btn__rotulo">Adicionar os escolhidos</span></button><button type="button" class="v9-bot__icone" data-p9-cmp-fechar aria-label="Fechar a comparação">${L(x)}</button></header><div class="p9-cmpjanela__c" data-p9-cmp-c></div><p class="g9-sub">As diferenças estão assinaladas; não dizemos qual é melhor — depende da montagem.</p></dialog>
    <div class="p9-menu" data-p9-menu role="menu" hidden></div>
    ${PartsAssistant()}
  </main>
  <p class="sr-only" role="status" aria-live="polite" data-mt-aviso></p>
</div>`;
}
export { PESQUISAS_DEMO, AssistantProductCard };
