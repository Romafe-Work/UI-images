/* =========================================================
   PEÇA A PEÇA — 11 · Catálogo V9 (2 dez. 2026)
   O briefing dela: «a pesquisa serve para encontrar; o catálogo serve para explorar, descobrir e compreender».
   A v3 (o catálogo de automóvel: marcas → modelos → veículos → grupos → referências) fica disponível. A V9:
   - uma entrada editorial (CategoryShowcase): a área com mais compras da empresa em destaque, as outras em blocos
     de tamanhos diferentes, as marcas, as soluções, as novidades e o que a empresa compra; «Para a sua empresa» /
     «Catálogo completo» troca a ordem e tira a parte pessoal, nunca esconde o resto;
   - quatro maneiras de explorar: por família (CategoryHierarchy: área → família → série → produtos, com contagens e
     breadcrumbs), por marca (BrandExplorer/BrandShowcase), por aplicação (ApplicationExplorer/IndustrialSolution) e o
     mapa (CatalogRelationshipMap: hierarquia a cheio, relações técnicas e comerciais distinguidas);
   - a página da família (FamilyDetail): descrição, séries, marcas, aplicações, produtos e recomendações, sem banner;
   - ligações: «Pesquisar nesta família» abre a Pesquisar peças V9 já filtrada; «Comparar esta gama» leva a gama para
     o comparador; os equipamentos da Garagem; o Bot Peça a Peça com o contexto da navegação.
   Só famílias, marcas e aplicações que os dados têm. A organização em áreas, os textos e as soluções são de
   DEMONSTRAÇÃO (dados-demo.ts). Sem logótipos oficiais nem fotografias: TechnicalHotspot só desenha com um diagrama.
   Comportamento: comportamento/catalogo-v9.ts. CSS: css/catalogo-v9.css.
   ========================================================= */
import { servicosDemo as S, type Artigo, type Recomendacao } from './servicos';
import { AssistantProductCard, ProductRecommendations, ProductBundle, PartsAssistant, seloDemo, imgDe, valida, esc, L, ICONES } from './componentes';
import { AREAS_DEMO, DESCRICAO_FAMILIA, SOLUCOES_DEMO, NOVIDADES_DEMO, type AreaDemo, type SolucaoDemo } from './dados-demo';
import { familiaDe, atributos } from './pesquisa-v9';
import { azulejoPeca } from '../pecas-img';
import { rolamentoSvg } from '../../../../comum/rolamento-svg';
import layers from 'lucide-static/icons/layers.svg?raw';
import tag from 'lucide-static/icons/tag.svg?raw';
import wrench from 'lucide-static/icons/wrench.svg?raw';
import gitFork from 'lucide-static/icons/git-fork.svg?raw';
import chevronRight from 'lucide-static/icons/chevron-right.svg?raw';
import factory from 'lucide-static/icons/factory.svg?raw';
import bookOpen from 'lucide-static/icons/book-open.svg?raw';
import sparkles from 'lucide-static/icons/badge-check.svg?raw';
import scale from 'lucide-static/icons/scale.svg?raw';
import building from 'lucide-static/icons/building-2.svg?raw';

/* =========================================================
   A estrutura (preparada para a hierarquia do catálogo)
   ========================================================= */
export interface HierarquiaCatalogo { areas(): AreaDemo[]; familias(area?: string): string[]; series(familia: string): string[]; artigos(f: { familia?: string; serie?: string; marca?: string; area?: string }): Artigo[] }
export interface DocumentacaoTecnica { de(familia: string): { titulo: string; url: string }[] }
export const serieDe = (a: Artigo): string => {
  const f = familiaDe(a);
  if (f === 'Rolamentos') { const m = /^(6\d)/.exec(a.ref); return m ? `Série ${m[1]}` : ''; }
  if (f === 'Vedantes') return atributos(a).perfil ? `Perfil ${atributos(a).perfil}` : '';
  if (f === 'Correias') { const m = /(\d)PK/.exec(a.ref); return m ? `Poli-V ${m[1]}PK` : ''; }
  return '';
};
const todos = () => S.catalogo.todos();
export const hierarquia: HierarquiaCatalogo = {
  areas: () => AREAS_DEMO.filter((a) => a.familias.some((f) => todos().some((x) => familiaDe(x) === f))),
  familias: (area) => (area ? AREAS_DEMO.find((a) => a.id === area)?.familias ?? [] : AREAS_DEMO.flatMap((a) => a.familias)).filter((f) => todos().some((x) => familiaDe(x) === f)),
  series: (f) => [...new Set(todos().filter((a) => familiaDe(a) === f).map(serieDe).filter(Boolean))].sort(),
  artigos: ({ familia, serie, marca, area }) => todos().filter((a) => (!familia || familiaDe(a) === familia) && (!serie || serieDe(a) === serie) && (!marca || a.fabricante === marca) && (!area || (AREAS_DEMO.find((x) => x.id === area)?.familias ?? []).includes(familiaDe(a)))),
};
export const documentacao: DocumentacaoTecnica = { de: () => [] };
export const areaDe = (familia: string) => AREAS_DEMO.find((a) => a.familias.includes(familia));
/** as famílias relacionadas: técnica (compatibilidade com evidência), comercial (compradas em conjunto) e aplicação (regras de montagem) */
export type Rel = { familia: string; tipo: 'tecnica' | 'comercial' | 'aplicacao'; n: number; razao: string };
export function familiasRelacionadas(f: string): Rel[] {
  const m = new Map<string, Rel>();
  hierarquia.artigos({ familia: f }).forEach((a) => {
    const add = (rs: Recomendacao[], tipo: Rel['tipo'], razao: string) => rs.filter(valida).forEach((r) => { const g = familiaDe(r.artigo); if (g === f) return; const k = `${g}|${tipo}`; const x = m.get(k) ?? { familia: g, tipo, n: 0, razao }; x.n++; m.set(k, x); });
    add(S.compat.compativeis(a.ref), 'tecnica', 'Complemento técnico (com a medida ou a característica que o confirma)');
    add(S.relacoes.complementos(a.ref), 'aplicacao', 'Complemento habitual nesta aplicação');
    add(S.relacoes.compradosEmConjunto(a.ref), 'comercial', 'Frequentemente adquirido com produtos desta família');
  });
  return [...m.values()].sort((a, b) => ({ tecnica: 0, aplicacao: 1, comercial: 2 })[a.tipo] - ({ tecnica: 0, aplicacao: 1, comercial: 2 })[b.tipo] || b.n - a.n);
}
/** o que a empresa compra, por família (para a personalização) */
export function comprasPorFamilia(): Map<string, number> {
  const m = new Map<string, number>(); S.historico.maisCompradas(50).forEach((x) => { const f = familiaDe(x.artigo); m.set(f, (m.get(f) ?? 0) + x.vezes); });
  S.parque.lista().forEach((e) => S.parque.compras(e.id).forEach((c) => { if (c.artigo) { const f = familiaDe(c.artigo); m.set(f, (m.get(f) ?? 0) + 1); } }));
  return m;
}
const ilustracao = (f: string) => { const a = hierarquia.artigos({ familia: f })[0]; return a ? azulejoPeca(imgDe(a), 'c9-ilu', a.ref) : `<span class="c9-semimg">${L(layers)}<small>Sem imagem</small></span>`; };
const n = (x: number, um: string, mais: string) => `${x} ${x === 1 ? um : mais}`;
const irF = (familia: string, extra = '') => `data-c9-ir="${esc(JSON.stringify({ modo: 'familia', familia }))}"${extra}`;

/* =========================================================
   Componentes
   ========================================================= */
export type Modo = 'entrada' | 'familia' | 'marca' | 'aplicacao' | 'mapa';
export type EstadoC9 = { modo: Modo; area?: string; familia?: string; serie?: string; marca?: string; aplicacao?: string; pessoal: boolean };
const MODOS: [Modo, string, string][] = [['familia', 'Por família', layers], ['marca', 'Por marca', tag], ['aplicacao', 'Por aplicação', wrench], ['mapa', 'Explorar catálogo', gitFork]];
export const CatalogExplorer = (e: EstadoC9) => `<div class="c9-modos" role="tablist" aria-label="Explorar o catálogo">${MODOS.map(([k, t, ic]) => `<button type="button" role="tab" class="c9-modo" data-c9-modo="${k}" aria-selected="${e.modo === k}" tabindex="${e.modo === k || (e.modo === 'entrada' && k === 'familia') ? 0 : -1}">${L(ic)}${t}</button>`).join('')}</div>`;
export function CatalogBreadcrumbs(e: EstadoC9): string {
  const passos: [string, string][] = [['Catálogo', JSON.stringify({ modo: 'entrada' })]];
  if (e.modo === 'familia' || e.modo === 'entrada') {
    const area = e.area ?? (e.familia ? areaDe(e.familia)?.id : undefined);
    if (area) passos.push([AREAS_DEMO.find((a) => a.id === area)!.nome, JSON.stringify({ modo: 'familia', area })]);
    if (e.familia) passos.push([e.familia, JSON.stringify({ modo: 'familia', familia: e.familia })]);
    if (e.serie) passos.push([e.serie, JSON.stringify({ modo: 'familia', familia: e.familia, serie: e.serie })]);
  }
  if (e.modo === 'marca') { passos.push(['Marcas', JSON.stringify({ modo: 'marca' })]); if (e.marca) passos.push([e.marca, JSON.stringify({ modo: 'marca', marca: e.marca })]); if (e.marca && e.familia) passos.push([e.familia, JSON.stringify({ modo: 'marca', marca: e.marca, familia: e.familia })]); }
  if (e.modo === 'aplicacao') { passos.push(['Soluções por aplicação', JSON.stringify({ modo: 'aplicacao' })]); if (e.aplicacao) passos.push([SOLUCOES_DEMO.find((s) => s.id === e.aplicacao)?.nome ?? e.aplicacao, JSON.stringify({ modo: 'aplicacao', aplicacao: e.aplicacao })]); }
  if (e.modo === 'mapa') passos.push(['Explorar catálogo', JSON.stringify({ modo: 'mapa' })]);
  return `<nav class="c9-migalhas" aria-label="Onde está"><ol>${passos.map(([t, j], i) => `<li>${i === passos.length - 1 ? `<span aria-current="page">${esc(t)}</span>` : `<button type="button" data-c9-ir="${esc(j)}">${esc(t)}</button>`}</li>`).join('')}</ol></nav>`;
}

/* ---------- a entrada: CategoryShowcase + PersonalizedCatalog ---------- */
export function CategoryShowcase(pessoal: boolean): string {
  const compras = comprasPorFamilia();
  const peso = (a: AreaDemo) => a.familias.reduce((s, f) => s + (compras.get(f) ?? 0), 0);
  const areas = [...hierarquia.areas()].sort((a, b) => (pessoal ? peso(b) - peso(a) : 0) || a.nome.localeCompare(b.nome, 'pt'));
  const bloco = (a: AreaDemo, i: number) => {
    const fs = hierarquia.familias(a.id), total = hierarquia.artigos({ area: a.id }).length, pc = peso(a);
    return `<article class="c9-bloco c9-bloco--${i === 0 ? 'grande' : i < 3 ? 'medio' : 'pequeno'}" style="--i:${i}" data-c9-area="${esc(a.id)}">
      <button type="button" class="c9-bloco__abrir" data-c9-ir="${esc(JSON.stringify({ modo: 'familia', area: a.id }))}" aria-label="Abrir ${esc(a.nome)}">
        <span class="c9-bloco__img" aria-hidden="true">${ilustracao(fs[0])}</span>
        <span class="c9-bloco__txt"><span class="c9-bloco__n">${n(total, 'artigo', 'artigos')} · ${n(fs.length, 'família', 'famílias')}</span><b class="c9-bloco__t">${esc(a.nome)}</b>${i === 0 ? `<span class="c9-bloco__d">${esc(a.descricao)}</span>` : ''}${pessoal && pc ? `<span class="c9-bloco__eu">${L(ICONES.history)}A sua empresa compra aqui</span>` : ''}</span>
      </button>
      <ul class="c9-bloco__fams" role="list">${fs.map((f) => `<li><button type="button" class="c9-sub" ${irF(f)}>${esc(f)}<small>${hierarquia.artigos({ familia: f }).length}</small></button></li>`).join('')}</ul>
    </article>`;
  };
  const marcas = S.catalogo.marcas().map((m) => [m, hierarquia.artigos({ marca: m }).length] as const).sort((a, b) => b[1] - a[1]);
  const usadas = new Set(S.historico.maisCompradas(50).map((x) => x.artigo.fabricante));
  const habituais = S.historico.maisCompradas(4).map((x) => x.artigo);
  return `<div class="c9-entrada">
    <section class="c9-mosaico" aria-label="Áreas do catálogo">${areas.map(bloco).join('')}</section>
    <div class="c9-faixas">
      <section class="c9-faixa c9-faixa--marcas" aria-labelledby="c9-m-t"><header><h2 class="c9-h" id="c9-m-t">Marcas</h2><button type="button" class="mt__mais" data-c9-modo="marca">Todas as marcas${L(ICONES.arrowRight)}</button></header>
        <ul class="c9-marcas" role="list">${marcas.map(([m, x], i) => `<li style="--i:${i}"><button type="button" class="c9-marca" data-c9-ir="${esc(JSON.stringify({ modo: 'marca', marca: m }))}"><b>${esc(m)}</b><small>${n(x, 'artigo', 'artigos')} · ${n(new Set(hierarquia.artigos({ marca: m }).map(familiaDe)).size, 'família', 'famílias')}</small>${pessoal && usadas.has(m) ? `<span class="c9-marca__eu">Usada pela sua empresa</span>` : ''}</button></li>`).join('')}</ul></section>
      <section class="c9-faixa" aria-labelledby="c9-s-t"><header><h2 class="c9-h" id="c9-s-t">Soluções por aplicação</h2><button type="button" class="mt__mais" data-c9-modo="aplicacao">Ver todas${L(ICONES.arrowRight)}</button></header>
        <ul class="c9-sols" role="list">${SOLUCOES_DEMO.map((s, i) => `<li style="--i:${i}"><button type="button" class="c9-sol-b" data-c9-ir="${esc(JSON.stringify({ modo: 'aplicacao', aplicacao: s.id }))}">${L(wrench)}<span><b>${esc(s.nome)}</b><small>${s.familias.map(esc).join(' · ')}</small></span>${L(chevronRight, 'mt__seta')}</button></li>`).join('')}</ul></section>
      <section class="c9-faixa" aria-labelledby="c9-n-t"><header><h2 class="c9-h" id="c9-n-t">Novidades ${seloDemo('Demo')}</h2></header>
        <ul class="c9-novs" role="list">${NOVIDADES_DEMO.map((x, i) => `<li style="--i:${i}"><button type="button" class="c9-nov" data-c9-ir="${esc(JSON.stringify({ modo: 'marca', marca: x.marca }))}"><span class="c9-nov__m">${esc(x.marca)}</span><b>${esc(x.titulo)}</b><small>${esc(x.texto)}</small></button></li>`).join('')}</ul></section>
    </div>
    ${pessoal && habituais.length ? `<section class="c9-pessoal" aria-labelledby="c9-p-t"><header><h2 class="c9-h" id="c9-p-t">${L(building)}Habitualmente adquiridos pela sua empresa</h2><p class="g9-sub">Já adquiridos anteriormente: das encomendas da conta.</p></header><div class="c9-cartoes">${habituais.map((a, i) => AssistantProductCard(a, { compacto: true, i, razao: { artigo: a, base: 'historico', razao: 'Já adquirido anteriormente pela sua empresa.' } })).join('')}</div></section>` : ''}
  </div>`;
}

/* ---------- CategoryHierarchy + FamilyDetail ---------- */
export function CategoryHierarchy(e: EstadoC9): string {
  const area = e.area ?? (e.familia ? areaDe(e.familia)?.id : undefined);
  return `<nav class="c9-arvore" aria-label="Famílias do catálogo"><ul role="tree">${hierarquia.areas().map((a) => { const aberta = a.id === area; return `<li role="treeitem" aria-expanded="${aberta}" class="c9-arvore__a">
    <button type="button" class="c9-arvore__t${aberta && !e.familia ? ' is-atual' : ''}" data-c9-ir="${esc(JSON.stringify({ modo: 'familia', area: a.id }))}">${L(chevronRight, 'c9-arvore__seta')}<b>${esc(a.nome)}</b><small>${hierarquia.artigos({ area: a.id }).length}</small></button>
    <ul role="group">${hierarquia.familias(a.id).map((f) => { const ss = hierarquia.series(f), fa = f === e.familia; return `<li role="treeitem"${ss.length ? ` aria-expanded="${fa}"` : ''}><button type="button" class="c9-arvore__f${fa && !e.serie ? ' is-atual' : ''}" ${irF(f)}>${esc(f)}<small>${hierarquia.artigos({ familia: f }).length}</small></button>
      ${ss.length ? `<ul role="group">${ss.map((s) => `<li role="treeitem"><button type="button" class="c9-arvore__s${fa && e.serie === s ? ' is-atual' : ''}" data-c9-ir="${esc(JSON.stringify({ modo: 'familia', familia: f, serie: s }))}">${esc(s)}<small>${hierarquia.artigos({ familia: f, serie: s }).length}</small></button></li>`).join('')}</ul>` : ''}</li>`; }).join('')}</ul></li>`; }).join('')}</ul></nav>`;
}
export function RelatedCategories(f: string): string {
  const rs = familiasRelacionadas(f); if (!rs.length) return '';
  const rot = { tecnica: 'Técnica', aplicacao: 'Aplicação', comercial: 'Comercial' };
  return `<section class="c9-rel" aria-labelledby="c9-rel-t"><h3 class="g9-sub-t" id="c9-rel-t">${L(gitFork)}Famílias complementares</h3>
    <ul class="c9-rel__l" role="list">${rs.map((r, i) => `<li style="--i:${i}"><button type="button" class="c9-rel__b c9-rel__b--${r.tipo}" ${irF(r.familia)}><span class="c9-rel__tipo">${rot[r.tipo]}</span><b>${esc(r.familia)}</b><small>${esc(r.razao)}</small>${L(ICONES.arrowRight, 'mt__seta')}</button></li>`).join('')}</ul></section>`;
}
function areaHtml(a: AreaDemo): string {
  return `<section class="c9-det" data-c9-det="area:${esc(a.id)}"><header class="c9-det__cab"><span class="c9-det__img" aria-hidden="true">${ilustracao(a.familias[0])}</span><div><p class="c9-det__sobre">${L(layers)}Área ${seloDemo('Organização de exemplo')}</p><h2 class="c9-det__t">${esc(a.nome)}</h2><p class="c9-det__d">${esc(a.descricao)}</p></div></header>
    <ul class="c9-fams" role="list">${hierarquia.familias(a.id).map((f, i) => { const xs = hierarquia.artigos({ familia: f }); return `<li style="--i:${i}"><button type="button" class="c9-fam" ${irF(f)}><span class="c9-fam__img" aria-hidden="true">${ilustracao(f)}</span><span class="c9-fam__t"><b>${esc(f)}</b><small>${n(xs.length, 'artigo', 'artigos')} · ${[...new Set(xs.map((x) => x.fabricante))].join(', ')}</small><span>${esc(DESCRICAO_FAMILIA[f] ?? '')}</span></span>${L(chevronRight, 'mt__seta')}</button></li>`; }).join('')}</ul></section>`;
}
export function FamilyDetail(e: EstadoC9): string {
  const f = e.familia!, xs = hierarquia.artigos({ familia: f, serie: e.serie, marca: e.modo === 'marca' ? e.marca : undefined }), ss = hierarquia.series(f);
  const marcas = [...new Set(hierarquia.artigos({ familia: f }).map((a) => a.fabricante))];
  const apl = [...S.aplicacoes.filter((x) => x.refs.some((r) => hierarquia.artigos({ familia: f }).some((a) => a.ref === r))).map((x) => x.nome), ...SOLUCOES_DEMO.filter((s) => s.familias.includes(f)).map((s) => s.nome)];
  const docs = documentacao.de(f);
  const ja = new Set(xs.map((a) => a.ref));
  const v = new Set<string>(); const unico = (rs: Recomendacao[]) => rs.filter((r) => valida(r) && !v.has(r.artigo.ref) && v.add(r.artigo.ref));
  const recs = [
    ['Complete a sua montagem', 'Compatibilidade técnica, com a medida que a confirma', unico(xs.flatMap((a) => S.compat.compativeis(a.ref)).filter((r) => !ja.has(r.artigo.ref)))],
    ['Frequentemente comprados em conjunto', 'Relação comercial — não é uma compatibilidade', unico(xs.flatMap((a) => S.relacoes.compradosEmConjunto(a.ref)).filter((r) => !ja.has(r.artigo.ref)))],
    ['Alternativas dentro desta gama', 'Equivalências com as mesmas medidas na ficha ou no catálogo', unico(xs.flatMap((a) => S.compat.alternativas(a.ref)).filter((r) => ja.has(r.artigo.ref)).slice(0, 3))],
    ['Produtos para os seus equipamentos', 'Associados a um equipamento da sua Garagem', unico(S.parque.lista().flatMap((q) => S.parque.componentes(q.id).filter((c) => familiaDe(c.artigo) === f).map((c) => ({ artigo: c.artigo, base: 'associado' as const, razao: `Associado a um equipamento da sua Garagem: ${q.nome} ${q.codigo}.` }))))],
    ['Habitualmente adquiridos pela sua empresa', 'Das encomendas da conta', S.historico.maisCompradas(30).filter((x) => familiaDe(x.artigo) === f).map((x) => ({ artigo: x.artigo, base: 'historico' as const, razao: `Já adquirido anteriormente pela sua empresa: ${n(x.vezes, 'encomenda', 'encomendas')}.` }))],
  ].filter(([, , rs]) => (rs as Recomendacao[]).length) as [string, string, Recomendacao[]][];
  return `<section class="c9-det" data-c9-det="familia:${esc(f)}" aria-labelledby="c9-f-t">
    <header class="c9-det__cab c9-det__cab--fam"><span class="c9-det__img" aria-hidden="true" data-c9-vt="${esc(f)}">${ilustracao(f)}</span>
      <div><p class="c9-det__sobre">${L(layers)}${esc(areaDe(f)?.nome ?? 'Família')}</p><h2 class="c9-det__t" id="c9-f-t">${esc(f)}${e.serie ? ` <span>${esc(e.serie)}</span>` : ''}${e.modo === 'marca' && e.marca ? ` <span>${esc(e.marca)}</span>` : ''}</h2><p class="c9-det__d">${esc(DESCRICAO_FAMILIA[f] ?? '')}</p>
        <dl class="c9-factos"><div><dt>Artigos</dt><dd>${xs.length}</dd></div><div><dt>Marcas</dt><dd>${marcas.map((m) => `<button type="button" class="c9-link" data-c9-ir="${esc(JSON.stringify({ modo: 'marca', marca: m, familia: f }))}">${esc(m)}</button>`).join(', ')}</dd></div>${apl.length ? `<div><dt>Aplicações</dt><dd>${apl.map(esc).join(' · ')}</dd></div>` : ''}<div><dt>Documentação</dt><dd>${docs.length ? docs.map((d) => `<a href="${esc(d.url)}">${esc(d.titulo)}</a>`).join(', ') : 'Sem documentos associados'}</dd></div></dl>
        <div class="c9-det__b"><button type="button" class="btn btn--acao btn--sm" data-c9-pesquisar="${esc(JSON.stringify({ familia: f, marcas: e.modo === 'marca' && e.marca ? [e.marca] : [] }))}">${L(ICONES.search, 'btn__icone')}<span class="btn__rotulo">Pesquisar nesta família</span></button>${xs.length > 1 ? `<button type="button" class="btn btn--sm" data-c9-comparar="${esc(JSON.stringify(xs.slice(0, 4).map((a) => a.ref)))}">${L(scale, 'btn__icone')}<span class="btn__rotulo">Comparar esta gama</span></button>` : ''}<button type="button" class="btn btn--sm" data-c9-pesquisar="${esc(JSON.stringify({ familia: f, soEquip: true }))}">${L(factory, 'btn__icone')}<span class="btn__rotulo">Dos meus equipamentos</span></button><button type="button" class="btn btn--sm" data-c9-bot="c-escolher">${L(ICONES.users, 'btn__icone')}<span class="btn__rotulo">Ajuda a escolher</span></button></div></div></header>
    ${ss.length ? `<div class="g9-chips c9-series" role="group" aria-label="Séries"><button type="button" class="g9-chip" ${irF(f)} aria-pressed="${!e.serie}">Todas</button>${ss.map((s) => `<button type="button" class="g9-chip" data-c9-ir="${esc(JSON.stringify({ modo: 'familia', familia: f, serie: s }))}" aria-pressed="${e.serie === s}">${esc(s)} <small>${hierarquia.artigos({ familia: f, serie: s }).length}</small></button>`).join('')}</div>` : ''}
    ${xs.length ? `<div class="c9-cartoes c9-produtos">${xs.map((a, i) => AssistantProductCard(a, { compacto: true, i })).join('')}</div>` : `<div class="g9-vazio">${L(layers)}<b>Sem produtos nesta seleção.</b><span>Esta combinação ainda não tem artigos no catálogo. Veja a família completa ou peça ajuda.</span><button type="button" class="btn btn--sm" ${irF(f)}>${L(layers, 'btn__icone')}<span class="btn__rotulo">Ver toda a família</span></button></div>`}
    ${RelatedCategories(f)}
    ${recs.length ? `<section class="c9-recs" aria-label="Descubra também"><h3 class="c9-h">Descubra também</h3><div class="c9-recs__g">${recs.map(([t, s, rs], k) => `<div class="c9-recs__s" style="--k:${k}">${ProductRecommendations(t, s, rs.slice(0, 3), { compacto: true })}</div>`).join('')}</div></section>` : ''}
  </section>`;
}
export function vistaFamilia(e: EstadoC9): string {
  const corpo = e.familia ? FamilyDetail(e) : areaHtml(AREAS_DEMO.find((a) => a.id === (e.area ?? hierarquia.areas()[0].id))!);
  return `<div class="c9-familia">${CategoryHierarchy(e)}<div class="c9-familia__corpo" data-c9-corpo>${corpo}</div></div>`;
}

/* ---------- marcas ---------- */
export function BrandExplorer(e: EstadoC9): string {
  const ms = S.catalogo.marcas(), usadas = new Set(S.historico.maisCompradas(50).map((x) => x.artigo.fabricante));
  return `<div class="c9-marcas-v"><ul class="c9-marcas c9-marcas--lado" role="list" aria-label="Marcas">${ms.map((m, i) => `<li style="--i:${i}"><button type="button" class="c9-marca${e.marca === m ? ' is-atual' : ''}" data-c9-ir="${esc(JSON.stringify({ modo: 'marca', marca: m }))}" aria-current="${e.marca === m}"><b>${esc(m)}</b><small>${n(hierarquia.artigos({ marca: m }).length, 'artigo', 'artigos')}</small>${usadas.has(m) && e.pessoal ? '<span class="c9-marca__eu">Usada pela sua empresa</span>' : ''}</button></li>`).join('')}</ul>
    <div class="c9-familia__corpo" data-c9-corpo>${e.marca ? (e.familia ? FamilyDetail(e) : BrandShowcase(e.marca)) : `<div class="g9-vazio">${L(tag)}<b>Escolha uma marca.</b><span>Cada marca mostra as famílias que a Romafe comercializa dela, as gamas, as novidades e o que a sua empresa já comprou.</span></div>`}</div></div>`;
}
export function BrandShowcase(m: string): string {
  const xs = hierarquia.artigos({ marca: m }), fs = [...new Set(xs.map(familiaDe))], gamas = [...new Set(xs.map(serieDe).filter(Boolean))];
  const comprados = S.historico.maisCompradas(50).filter((x) => x.artigo.fabricante === m);
  const novs = NOVIDADES_DEMO.filter((x) => x.marca === m);
  return `<section class="c9-det" data-c9-det="marca:${esc(m)}" aria-labelledby="c9-b-t"><header class="c9-det__cab c9-det__cab--marca"><span class="c9-wordmark" aria-hidden="true">${esc(m)}</span><div><p class="c9-det__sobre">${L(tag)}Marca</p><h2 class="c9-det__t" id="c9-b-t">${esc(m)}</h2><p class="c9-det__d">${n(xs.length, 'artigo', 'artigos')} no catálogo, em ${n(fs.length, 'família', 'famílias')}.${gamas.length ? ` Gamas: ${gamas.map(esc).join(', ')}.` : ''} <small class="c9-nota">Logótipo oficial por integrar.</small></p>
      <div class="c9-det__b"><button type="button" class="btn btn--acao btn--sm" data-c9-pesquisar="${esc(JSON.stringify({ marcas: [m] }))}">${L(ICONES.search, 'btn__icone')}<span class="btn__rotulo">Pesquisar em ${esc(m)}</span></button><button type="button" class="btn btn--sm" data-c9-bot="c-alternativas">${L(ICONES.users, 'btn__icone')}<span class="btn__rotulo">Alternativas noutras marcas</span></button></div></div></header>
    <h3 class="c9-h">Famílias comercializadas</h3>
    <ul class="c9-fams" role="list">${fs.map((f, i) => `<li style="--i:${i}"><button type="button" class="c9-fam" data-c9-ir="${esc(JSON.stringify({ modo: 'marca', marca: m, familia: f }))}"><span class="c9-fam__img" aria-hidden="true">${ilustracao(f)}</span><span class="c9-fam__t"><b>${esc(f)}</b><small>${n(xs.filter((a) => familiaDe(a) === f).length, 'artigo', 'artigos')} ${esc(m)}</small></span>${L(chevronRight, 'mt__seta')}</button></li>`).join('')}</ul>
    ${novs.length ? `<h3 class="c9-h">Novidades ${seloDemo('Demo')}</h3><ul class="c9-novs" role="list">${novs.map((x) => `<li><div class="c9-nov"><span class="c9-nov__m">${esc(x.marca)}</span><b>${esc(x.titulo)}</b><small>${esc(x.texto)}</small></div></li>`).join('')}</ul>` : ''}
    ${comprados.length ? ProductRecommendations('Já adquiridos pela sua empresa', `Produtos ${esc(m)} das encomendas da conta`, comprados.map((x) => ({ artigo: x.artigo, base: 'historico' as const, razao: `Já adquirido anteriormente pela sua empresa: ${n(x.vezes, 'encomenda', 'encomendas')}.` })), { compacto: true, icone: ICONES.history }) : ''}
    <h3 class="c9-h">Documentação técnica</h3><p class="g9-sub">${L(bookOpen)} Sem documentos associados nesta fase.</p>
  </section>`;
}

/* ---------- aplicações: ApplicationExplorer + IndustrialSolution + TechnicalHotspot ---------- */
export type Diagrama = { src: string; pontos: { ref: string; x: number; y: number }[] };
/** só com um diagrama técnico real (nenhum nesta fase): sem ele, não há pontos — nunca se inventam posições */
export const TechnicalHotspot = (d: Diagrama | undefined) => (!d ? '' : `<figure class="c9-diagrama"><img src="${esc(d.src)}" alt="Diagrama técnico">${d.pontos.map((p, i) => `<button type="button" class="g9-ponto" style="left:${p.x}%;top:${p.y}%" data-c9-ponto="${esc(p.ref)}" aria-label="${esc(p.ref)}"><span>${i + 1}</span></button>`).join('')}</figure>`);
export function IndustrialSolution(s: SolucaoDemo): string {
  const arts = s.refs.map((r) => S.catalogo.artigo(r)).filter((a): a is Artigo => !!a);
  const equips = S.parque.lista().filter((e) => S.parque.componentes(e.id).some((c) => s.refs.includes(c.artigo.ref)));
  return `<section class="c9-det c9-sol" data-c9-det="aplicacao:${esc(s.id)}" aria-labelledby="c9-s-t2"><header class="c9-det__cab"><span class="c9-det__img c9-det__img--tec" aria-hidden="true">${rolamentoSvg('c9s', 'carregar', 'c9-tec', .7)}</span><div><p class="c9-det__sobre">${L(wrench)}Solução por aplicação ${seloDemo('Demo')}</p><h2 class="c9-det__t" id="c9-s-t2">${esc(s.nome)}</h2><p class="c9-det__d">${esc(s.explicacao)}</p>
      <dl class="c9-factos"><div><dt>Famílias</dt><dd>${s.familias.map((f) => `<button type="button" class="c9-link" ${irF(f)}>${esc(f)}</button>`).join(', ')}</dd></div>${equips.length ? `<div><dt>Nos seus equipamentos</dt><dd>${equips.map((e) => esc(e.codigo)).join(', ')}</dd></div>` : ''}</dl>
      <div class="c9-det__b"><button type="button" class="btn btn--sm" data-c9-pesquisar="${esc(JSON.stringify({ q: '', familia: s.familias[0] }))}">${L(ICONES.search, 'btn__icone')}<span class="btn__rotulo">Ver no catálogo</span></button><button type="button" class="btn btn--sm" data-c9-bot="c-complementos">${L(ICONES.users, 'btn__icone')}<span class="btn__rotulo">Que componentes complementam?</span></button></div></div></header>
    ${TechnicalHotspot(undefined)}
    <h3 class="c9-h">Produtos representativos</h3><div class="c9-cartoes c9-produtos">${arts.map((a, i) => AssistantProductCard(a, { compacto: true, i })).join('')}</div>
    ${s.conjunto ? `<div class="c9-sol__conj">${ProductBundle(S, s.conjunto, { demo: true, id: `c9-${s.id}` })}</div>` : ''}
  </section>`;
}
export function ApplicationExplorer(e: EstadoC9): string {
  return `<div class="c9-marcas-v"><ul class="c9-apls" role="list" aria-label="Aplicações">${SOLUCOES_DEMO.map((s, i) => `<li style="--i:${i}"><button type="button" class="c9-apl${e.aplicacao === s.id ? ' is-atual' : ''}" aria-current="${e.aplicacao === s.id}" data-c9-ir="${esc(JSON.stringify({ modo: 'aplicacao', aplicacao: s.id }))}">${L(wrench)}<span><b>${esc(s.nome)}</b><small>${s.familias.length} famílias · ${s.refs.length} produtos</small></span></button></li>`).join('')}
    ${S.aplicacoes.map((a) => `<li><p class="c9-apl c9-apl--eq">${L(factory)}<span><b>${esc(a.nome)}</b><small>${a.refs.map(esc).join(' · ')}</small></span></p></li>`).join('')}</ul>
    <div class="c9-familia__corpo" data-c9-corpo>${IndustrialSolution(SOLUCOES_DEMO.find((s) => s.id === e.aplicacao) ?? SOLUCOES_DEMO[0])}</div></div>`;
}

/* ---------- CatalogRelationshipMap ---------- */
export function CatalogRelationshipMap(e: EstadoC9): string {
  const area = e.area ?? (e.familia ? areaDe(e.familia)?.id : hierarquia.areas()[0].id)!;
  const fs = hierarquia.familias(area), f = e.familia && fs.includes(e.familia) ? e.familia : undefined;
  const rel = f ? familiasRelacionadas(f) : [];
  const repr = f ? hierarquia.artigos({ familia: f }).slice(0, 3) : [];
  return `<div class="g9-mapa c9-mapa" data-g9-mapa>
    <ul class="g9-legenda" aria-label="Legenda"><li><i class="g9-legenda__l"></i>Hierarquia</li><li><i class="g9-legenda__l g9-legenda__l--complementar"></i>Relação técnica</li><li><i class="g9-legenda__l g9-legenda__l--alternativa"></i>Aplicação (montagem)</li><li><i class="g9-legenda__l g9-legenda__l--conjunto"></i>Relação comercial</li></ul>
    <div class="g9-mapa__corpo">
      <div class="g9-m c9-m" data-g9-tela>
        <svg class="g9-m__fios" data-g9-fios aria-hidden="true"></svg>
        <div class="g9-m__cel g9-m__cel--eq" style="grid-row:1 / span 6"><button type="button" class="g9-no g9-no--eq" data-g9-no="raiz" data-c9-ir="${esc(JSON.stringify({ modo: 'entrada' }))}">${L(layers)}<span><b>Catálogo</b><small>${n(hierarquia.areas().length, 'área', 'áreas')}</small></span></button></div>
        <div class="g9-m__cel g9-m__cel--grupo" style="grid-row:1 / span 6">${hierarquia.areas().map((a, i) => `<button type="button" class="g9-no g9-no--grupo${a.id === area ? ' is-sel' : ''}" style="--i:${i}" data-g9-no="a:${esc(a.id)}" data-g9-pai="raiz" data-g9-tipo="grupo" data-c9-ir="${esc(JSON.stringify({ modo: 'mapa', area: a.id }))}" aria-pressed="${a.id === area}"><span><b>${esc(a.nome)}</b><small>${n(hierarquia.familias(a.id).length, 'família', 'famílias')}</small></span></button>`).join('')}</div>
        <div class="g9-m__cel g9-m__cel--comp" style="grid-row:1 / span 6">${fs.map((x, i) => `<button type="button" class="g9-no g9-no--associado${x === f ? ' is-sel' : ''}" style="--i:${i}" data-g9-no="f:${esc(x)}" data-g9-pai="a:${esc(area)}" data-g9-tipo="associado" data-c9-ir="${esc(JSON.stringify({ modo: 'mapa', area, familia: x }))}" aria-pressed="${x === f}">${ilustracao(x).replace('c9-ilu', 'g9-mini c9-ilu')}<span><b>${esc(x)}</b><small>${n(hierarquia.artigos({ familia: x }).length, 'artigo', 'artigos')}</small></span></button>`).join('')}</div>
        <div class="g9-m__cel g9-m__cel--rel" style="grid-row:1 / span 6">${f ? (rel.length ? rel.map((r, i) => `<button type="button" class="g9-no g9-no--${r.tipo === 'tecnica' ? 'complementar' : r.tipo === 'aplicacao' ? 'alternativa' : 'conjunto'}" style="--i:${i}" data-g9-no="r:${esc(r.familia)}:${r.tipo}" data-g9-pai="f:${esc(f)}" data-g9-tipo="${r.tipo === 'tecnica' ? 'complementar' : r.tipo === 'aplicacao' ? 'alternativa' : 'conjunto'}" ${irF(r.familia)}><span><b>${esc(r.familia)}</b><small>${r.tipo === 'tecnica' ? 'Relação técnica' : r.tipo === 'aplicacao' ? 'Mesma montagem' : 'Comprada em conjunto'}</small></span></button>`).join('') : '<span class="g9-m__nada">Sem relações com dados</span>') : '<span class="g9-m__nada">Escolha uma família</span>'}</div>
      </div>
      <aside class="g9-mapa__info c9-mapa__info" aria-live="polite">${f ? `<p class="c9-det__sobre">${L(layers)}${esc(areaDe(f)?.nome ?? '')}</p><h3 class="g9-sub-t">${esc(f)}</h3><p class="g9-sub">${esc(DESCRICAO_FAMILIA[f] ?? '')}</p><p class="c9-h c9-h--p">Produtos representativos</p>${repr.map((a, i) => AssistantProductCard(a, { compacto: true, i })).join('')}<button type="button" class="btn btn--acao btn--sm" ${irF(f)}>${L(layers, 'btn__icone')}<span class="btn__rotulo">Abrir a família</span></button>` : `<p class="g9-mapa__dica">${L(ICONES.info)}Escolha uma área e depois uma família: o ramo acende, aparecem as famílias complementares e os produtos representativos.</p>`}</aside>
    </div></div>`;
}

/* ---------- a página ---------- */
export type EstadoPaginaC9 = '' | 'carga' | 'erro' | 'vazia';
export function corpoC9(e: EstadoC9): string {
  if (e.modo === 'familia') return vistaFamilia(e);
  if (e.modo === 'marca') return BrandExplorer(e);
  if (e.modo === 'aplicacao') return ApplicationExplorer(e);
  if (e.modo === 'mapa') return CatalogRelationshipMap(e);
  return CategoryShowcase(e.pessoal);
}
const esqueleto = () => `<div class="c9-esq" aria-hidden="true">${['grande', 'medio', 'medio', 'pequeno'].map((t, i) => `<div class="c9-esq__b c9-esq__b--${t}" style="--i:${i}"><i></i><b></b><span></span></div>`).join('')}</div>`;
export function catalogoV9Html(est: EstadoPaginaC9 = ''): string {
  const e: EstadoC9 = est === 'vazia' ? { modo: 'marca', marca: 'NSK', familia: 'Lubrificantes', pessoal: true } : { modo: 'entrada', pessoal: true };
  return `<div class="portal portal--v3 portal--v22 portal--noite portal--ini3 portal--v9 portal--c9">
  <main class="c9" data-c9${est ? ` data-estado="${est}"` : ''}>
    <div class="c9-fundo" aria-hidden="true">${rolamentoSvg('c9f', 'carregar', 'c9-fundo__svg', .6)}</div>
    <header class="c9-cabeca"><div><h1 class="gar__titulo">Catálogo</h1><p class="gar__sub">O portefólio da Romafe: famílias, marcas e soluções — para explorar e perceber o que vai com quê.</p></div>
      <div class="g9-seg c9-pessoal-t" role="group" aria-label="Mostrar"><button type="button" class="g9-seg__b" data-c9-pessoal="1" aria-pressed="${e.pessoal}">${L(building)}Para a sua empresa</button><button type="button" class="g9-seg__b" data-c9-pessoal="0" aria-pressed="${!e.pessoal}">${L(sparkles)}Catálogo completo</button></div></header>
    ${CatalogExplorer(e)}
    <div data-c9-migalhas>${CatalogBreadcrumbs(e)}</div>
    <div class="c9-corpo" data-c9-vista aria-live="polite"${est === 'carga' ? ' aria-busy="true"' : ''}>${est === 'carga' ? esqueleto() : est === 'erro' ? `<div class="g9-vazio g9-vazio--erro" role="alert">${L(ICONES.info)}<b>O catálogo não carregou.</b><span>As famílias e os produtos não chegaram agora. A pesquisa e o bot continuam.</span><button type="button" class="btn btn--sm" data-c9-tentar>${L(ICONES.rotate, 'btn__icone')}<span class="btn__rotulo">Tentar de novo</span></button></div>` : corpoC9(e)}</div>
    ${PartsAssistant()}
  </main>
  <p class="sr-only" role="status" aria-live="polite" data-mt-aviso></p>
</div>`;
}
