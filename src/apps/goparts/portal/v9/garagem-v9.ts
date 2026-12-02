/* =========================================================
   PEÇA A PEÇA — 09 · A minha garagem V9 (2 dez. 2026)
   O briefing dela: «transformar a Garagem num espaço interativo de gestão dos equipamentos industriais do cliente,
   aproximando o catálogo da realidade operacional de cada empresa» — sem ser software de manutenção nem IA.
   A v3 (os lugares de estacionamento) fica disponível; a V9:
   - o parque inteiro: as viaturas da conta (as da v3, com tudo o que lá se faz: adicionar pela matrícula, mudar o
     nome, tirar, estrela) e os equipamentos industriais (DADOS DE DEMONSTRAÇÃO, dados-demo.ts);
   - agrupar por instalação, unidade, linha, tipo ou marca; só favoritos; filtrar; três vistas (grelha, lista,
     hierarquia), com transição entre elas;
   - o detalhe abre no sítio (a «fotografia» passa do cartão para o painel): visão geral, componentes (lista de
     peças e encomenda rápida), mapa de relações, histórico (linha do tempo, associar compras), recomendações e
     documentação;
   - o Bot Peça a Peça é o mesmo do Início V9, agora com o contexto do equipamento (e do componente) escolhido.
   Regras que estão no código: sem fotografias nem diagramas inventados (os equipamentos de demonstração não têm
   fotografia, e por isso não há pontos interativos: ComponentHotspot só desenha com um diagrama real); uma
   compatibilidade técnica só com evidência; o que foi comprado em conjunto nunca aparece como compatível; nada
   entra no carrinho sem o cliente carregar.
   Comportamento: comportamento/garagem-v9.ts. CSS: css/garagem-v9.css (+ os tokens de css/v9.css).
   ========================================================= */
import { servicosDemo as S, type Equipamento, type Componente, type Recomendacao, type Compra } from './servicos';
import { AssistantProductCard, ProductRecommendations, RecommendationReason, PartsAssistant, disponibilidade, preco, seloDemo, imgDe, valida, euros, esc, L, ICONES } from './componentes';
import { azulejoPeca } from '../pecas-img';
import { imagemModelo } from '../carros';
import { carrocariaDe, dadosIniciais } from '../inicio-espaco';
import { garagemV3Html } from '../garagem-v2';
import zap from 'lucide-static/icons/zap.svg?raw';
import droplets from 'lucide-static/icons/droplets.svg?raw';
import cog from 'lucide-static/icons/cog.svg?raw';
import moveH from 'lucide-static/icons/move-horizontal.svg?raw';
import wind from 'lucide-static/icons/wind.svg?raw';
import factory from 'lucide-static/icons/factory.svg?raw';
import star from 'lucide-static/icons/star.svg?raw';
import layoutGrid from 'lucide-static/icons/layout-grid.svg?raw';
import list from 'lucide-static/icons/list.svg?raw';
import network from 'lucide-static/icons/network.svg?raw';
import arrowLeft from 'lucide-static/icons/arrow-left.svg?raw';
import chevronRight from 'lucide-static/icons/chevron-right.svg?raw';
import save from 'lucide-static/icons/save.svg?raw';
import trash from 'lucide-static/icons/trash-2.svg?raw';
import link from 'lucide-static/icons/link.svg?raw';
import fileText from 'lucide-static/icons/file-text.svg?raw';
import bookOpen from 'lucide-static/icons/book-open.svg?raw';
import mapIcon from 'lucide-static/icons/git-fork.svg?raw';
import searchIcon from 'lucide-static/icons/search.svg?raw';
import triangleAlert from 'lucide-static/icons/triangle-alert.svg?raw';
import rotateCcw from 'lucide-static/icons/rotate-ccw.svg?raw';

export type EstadoG9 = '' | 'carga' | 'vazia' | 'erro';
export type Agrupar = 'instalacao' | 'unidade' | 'linha' | 'tipo' | 'marca';
export type Vista = 'grelha' | 'lista' | 'hierarquia';
export type Aba = 'geral' | 'componentes' | 'mapa' | 'historico' | 'recomendacoes' | 'documentacao';
export type Filtros = { agrupar: Agrupar; vista: Vista; favoritos: boolean; texto: string };
export const AGRUPAR: [Agrupar, string][] = [['instalacao', 'Instalação'], ['unidade', 'Unidade'], ['linha', 'Linha'], ['tipo', 'Tipo'], ['marca', 'Marca']];
const ABAS: [Aba, string, string][] = [['geral', 'Visão geral', factory], ['componentes', 'Componentes', list], ['mapa', 'Mapa', mapIcon], ['historico', 'Histórico', ICONES.history], ['recomendacoes', 'Recomendações', ICONES.users], ['documentacao', 'Documentação', bookOpen]];
const ICONE_TIPO: Record<string, string> = { 'Motor elétrico': zap, Bomba: droplets, Redutor: cog, Transportador: moveH, Compressor: wind, Viatura: ICONES.carFront };
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const plural = (n: number, um: string, mais: string) => `${n} ${n === 1 ? um : mais}`;

/* ---------- a «fotografia»: a viatura em traço (o desenho do modelo), ou, sem fotografia, o ícone do tipo ---------- */
export function fotoDe(e: Equipamento): string {
  if (e.carro) return `<span class="g9-foto g9-foto--carro">${imagemModelo(e.carro.modelo, carrocariaDe(e.carro))}</span>`;
  return `<span class="g9-foto g9-foto--sem">${L(ICONE_TIPO[e.tipo] ?? factory)}<small>Sem fotografia</small></span>`;
}
export const ultimaCompra = (id: string) => S.parque.compras(id)[0]?.data ?? '';

/* ---------- EquipmentCard ---------- */
export function EquipmentCard(e: Equipamento, i: number): string {
  const n = S.parque.componentes(e.id).length, ult = ultimaCompra(e.id);
  return `<li class="g9-card${e.carro ? ' g9-card--carro' : ''}" style="--i:${i}" data-g9-equip="${esc(e.id)}">
    <button type="button" class="g9-card__abrir" data-g9-abrir="${esc(e.id)}" aria-label="Abrir ${esc(e.nome)} ${esc(e.codigo)}">
      <span class="g9-card__chao" aria-hidden="true"><span class="g9-card__posto">${esc(e.carro ? e.codigo : e.posto)}</span></span>
      <span class="g9-card__media" data-g9-foto="${esc(e.id)}">${fotoDe(e)}</span>
      <span class="g9-card__txt">
        <span class="g9-card__tipo">${L(ICONE_TIPO[e.tipo] ?? factory)}${esc(e.tipo)}${e.origem === 'demo' ? ` ${seloDemo('Demo')}` : ''}</span>
        <b class="g9-card__nome">${esc(e.nome)} <span>${esc(e.carro ? '' : e.codigo)}</span></b>
        <span class="g9-card__mm">${esc(e.marca)} · ${esc(e.modelo)}</span>
        <span class="g9-card__loc">${esc(e.carro ? e.unidade : `${e.linha} · ${e.posto}`)}</span>
        <span class="g9-card__dados"><span><b>${n}</b> ${n === 1 ? 'componente' : 'componentes'}</span><span>${ult ? `Última compra <b>${esc(ult)}</b>` : 'Sem compras associadas'}</span></span>
      </span>
    </button>
    <div class="g9-card__accoes">
      <button type="button" class="g9-fav" data-g9-fav="${esc(e.id)}" aria-pressed="${e.favorito}" aria-label="${e.favorito ? 'Tirar dos favoritos' : 'Marcar como favorito'}">${L(star)}</button>
      ${e.matricula ? `<button type="button" class="btn btn--sm" data-pecas-matricula="${esc(e.matricula)}">${L(ICONES.search, 'btn__icone')}<span class="btn__rotulo">Peças compatíveis</span></button>`
        : `<button type="button" class="btn btn--sm" data-g9-abrir="${esc(e.id)}" data-g9-aba="componentes"${n ? '' : ' disabled'}>${L(list, 'btn__icone')}<span class="btn__rotulo">Peças</span></button>`}
    </div>
  </li>`;
}

/* ---------- EquipmentExplorer: os grupos e as três vistas ---------- */
const chaveDe = (e: Equipamento, a: Agrupar) => ({ instalacao: e.instalacao, unidade: `${e.instalacao} · ${e.unidade}`, linha: e.linha, tipo: e.tipo, marca: e.marca })[a];
export function filtrar(f: Filtros): Equipamento[] {
  const q = norm(f.texto.trim());
  return S.parque.lista().filter((e) => (!f.favoritos || e.favorito) && (!q || norm(`${e.nome} ${e.codigo} ${e.tipo} ${e.marca} ${e.modelo} ${e.instalacao} ${e.unidade} ${e.linha} ${e.posto}`).includes(q)));
}
function grupos(es: Equipamento[], a: Agrupar): [string, Equipamento[]][] {
  const m = new Map<string, Equipamento[]>(); es.forEach((e) => { const k = chaveDe(e, a); m.set(k, [...(m.get(k) ?? []), e]); });
  return [...m].sort((x, y) => (x[0] === 'Frota da oficina' ? 1 : 0) - (y[0] === 'Frota da oficina' ? 1 : 0) || x[0].localeCompare(y[0], 'pt'));
}
export function EquipmentHierarchy(es: Equipamento[]): string {
  const por = <T,>(xs: T[], k: (x: T) => string) => { const m = new Map<string, T[]>(); xs.forEach((x) => m.set(k(x), [...(m.get(k(x)) ?? []), x])); return [...m]; };
  return `<ul class="g9-arvore" role="tree" aria-label="Instalações, unidades e linhas">${por(es, (e) => e.instalacao).map(([inst, xs]) => `<li role="treeitem" aria-expanded="true" class="g9-arvore__no g9-arvore__no--inst">
    <button type="button" class="g9-arvore__t" data-g9-ramo>${L(chevronRight, 'g9-arvore__seta')}${L(factory)}<b>${esc(inst)}</b><small>${plural(xs.length, 'equipamento', 'equipamentos')}</small></button>
    <ul role="group">${por(xs, (e) => e.unidade).map(([un, ys]) => `<li role="treeitem" aria-expanded="true" class="g9-arvore__no">
      <button type="button" class="g9-arvore__t" data-g9-ramo>${L(chevronRight, 'g9-arvore__seta')}<b>${esc(un)}</b><small>${ys.length}</small></button>
      <ul role="group">${por(ys, (e) => e.linha).map(([ln, zs]) => `<li role="treeitem" aria-expanded="true" class="g9-arvore__no">
        <button type="button" class="g9-arvore__t" data-g9-ramo>${L(chevronRight, 'g9-arvore__seta')}<b>${esc(ln)}</b><small>${zs.length}</small></button>
        <ul role="group">${zs.map((e, i) => `<li role="treeitem" class="g9-arvore__folha" style="--i:${i}"><button type="button" class="g9-arvore__eq" data-g9-abrir="${esc(e.id)}"><span class="g9-arvore__ic">${L(ICONE_TIPO[e.tipo] ?? factory)}</span><b>${esc(e.nome)}</b><span class="g9-arvore__cod">${esc(e.codigo)}</span><small>${esc(e.posto || e.modelo)} · ${plural(S.parque.componentes(e.id).length, 'componente', 'componentes')}</small>${L(chevronRight, 'mt__seta')}</button></li>`).join('')}</ul></li>`).join('')}</ul></li>`).join('')}</ul></li>`).join('')}</ul>`;
}
function lista(es: Equipamento[], a: Agrupar): string {
  return `<div class="g9-tabela-caixa"><table class="g9-tabela"><thead><tr><th scope="col"><span class="sr-only">Favorito</span></th><th scope="col">Equipamento</th><th scope="col">Tipo</th><th scope="col">Marca e modelo</th><th scope="col">Localização</th><th scope="col" class="g9-num">Comp.</th><th scope="col">Última compra</th><th scope="col"><span class="sr-only">Abrir</span></th></tr></thead>
    ${grupos(es, a).map(([g, xs]) => `<tbody><tr class="g9-tabela__grupo"><th colspan="8" scope="colgroup">${esc(g)} <small>${xs.length}</small></th></tr>${xs.map((e, i) => `<tr style="--i:${i}" data-g9-equip="${esc(e.id)}">
      <td><button type="button" class="g9-fav" data-g9-fav="${esc(e.id)}" aria-pressed="${e.favorito}" aria-label="${e.favorito ? 'Tirar dos favoritos' : 'Marcar como favorito'}">${L(star)}</button></td>
      <td><button type="button" class="g9-tabela__nome" data-g9-abrir="${esc(e.id)}"><b>${esc(e.nome)}</b><span>${esc(e.codigo)}</span></button></td>
      <td>${esc(e.tipo)}${e.origem === 'demo' ? ` ${seloDemo('Demo')}` : ''}</td><td>${esc(e.marca)} · ${esc(e.modelo)}</td><td>${esc(e.carro ? e.unidade : `${e.linha} · ${e.posto}`)}</td>
      <td class="g9-num">${S.parque.componentes(e.id).length}</td><td>${esc(ultimaCompra(e.id) || '—')}</td>
      <td><button type="button" class="btn btn--sm" data-g9-abrir="${esc(e.id)}">${L(chevronRight, 'btn__icone')}<span class="btn__rotulo">Abrir</span></button></td></tr>`).join('')}</tbody>`).join('')}</table></div>`;
}
export function EquipmentExplorer(f: Filtros): string {
  const es = filtrar(f);
  if (!es.length) return `<div class="g9-vazio">${L(searchIcon)}<b>${f.favoritos ? 'Nenhum favorito' : 'Nenhum equipamento'}${f.texto ? ` com «${esc(f.texto)}»` : ''}.</b><span>${f.favoritos ? 'Marque a estrela de um equipamento para o ver aqui.' : 'Experimente outro termo.'}</span><button type="button" class="btn btn--sm" data-g9-limpar>${L(rotateCcw, 'btn__icone')}<span class="btn__rotulo">Ver todos</span></button></div>`;
  if (f.vista === 'hierarquia') return EquipmentHierarchy(es);
  if (f.vista === 'lista') return lista(es, f.agrupar);
  /* na grelha agrupada por instalação, a frota é a garagem da v3 (lugares), mais abaixo; aqui só a indústria */
  const semFrota = f.agrupar === 'instalacao' && !f.favoritos && !f.texto ? es.filter((e) => !e.carro) : es;
  return grupos(semFrota, f.agrupar).map(([g, xs], k) => `<section class="g9-grupo" style="--k:${k}" aria-label="${esc(g)}"><h2 class="g9-grupo__t">${esc(g)} <small>${plural(xs.length, 'equipamento', 'equipamentos')}</small></h2>
    <ul class="g9-grelha" role="list">${xs.map((e, i) => EquipmentCard(e, i)).join('')}</ul></section>`).join('');
}

/* ---------- ComponentHotspot: só com um diagrama real do equipamento (nenhum dos de demonstração tem) ---------- */
export type Diagrama = { src: string; pontos: { ref: string; x: number; y: number }[] };
export function ComponentHotspot(d: Diagrama | undefined, comps: Componente[]): string {
  if (!d) return '';
  return `<figure class="g9-diagrama"><img src="${esc(d.src)}" alt="Diagrama do equipamento">${d.pontos.filter((p) => comps.some((c) => c.artigo.ref === p.ref)).map((p, i) => `<button type="button" class="g9-ponto" style="left:${p.x}%;top:${p.y}%;--i:${i}" data-g9-comp="${esc(p.ref)}" aria-label="${esc(p.ref)}"><span>${i + 1}</span></button>`).join('')}</figure>`;
}
/** sem diagrama: os componentes por grupo, com a posição de cada um (a «representação hierárquica» do briefing) */
function porZona(comps: Componente[], sel?: string): string {
  const gs = [...new Set(comps.map((c) => c.grupo))];
  return `<ol class="g9-zonas">${gs.map((g) => `<li><p class="g9-zonas__g">${esc(g)}</p><ul>${comps.filter((c) => c.grupo === g).map((c) => `<li><button type="button" class="g9-zonas__c${sel === c.artigo.ref ? ' is-sel' : ''}" data-g9-comp="${esc(c.artigo.ref)}" aria-pressed="${sel === c.artigo.ref}">${azulejoPeca(imgDe(c.artigo), 'g9-mini', c.artigo.ref)}<span><b>${esc(c.artigo.fabricante)} ${esc(c.artigo.ref)}</b><small>${esc(c.posicao)} · ${c.qtd} un.</small></span>${disponibilidade(c.artigo)}</button></li>`).join('')}</ul></li>`).join('')}</ol>`;
}

/* ---------- as recomendações do equipamento (e do componente escolhido) ---------- */
export function recomendacoesDe(e: Equipamento, ref?: string): { titulo: string; sub: string; recs: Recomendacao[]; icone: string }[] {
  const comps = S.parque.componentes(e.id), alvo = ref ? comps.filter((c) => c.artigo.ref === ref) : comps, ja = new Set(comps.map((c) => c.artigo.ref));
  const unico = (rs: Recomendacao[]) => { const v = new Set<string>(); return rs.filter((r) => valida(r) && !v.has(r.artigo.ref) && v.add(r.artigo.ref)); };
  const compras = S.parque.compras(e.id).filter((c) => c.artigo && (!ref || c.artigo.ref === ref));
  const porArtigo = new Map<string, Compra[]>(); compras.forEach((c) => porArtigo.set(c.artigo!.ref, [...(porArtigo.get(c.artigo!.ref) ?? []), c]));
  return [
    { titulo: 'Complete esta montagem', sub: 'Compatibilidade técnica, com a medida que a confirma', icone: ICONES.ruler, recs: unico(alvo.flatMap((c) => S.compat.compativeis(c.artigo.ref)).filter((r) => !ja.has(r.artigo.ref))) },
    { titulo: 'Consumíveis associados', sub: 'Associados a esta montagem', icone: droplets, recs: unico(comps.filter((c) => c.grupo === 'Lubrificação' && (!ref || alvo.some((a) => S.compat.compativeis(a.artigo.ref).some((r) => r.artigo.ref === c.artigo.ref)) || c.artigo.ref === ref)).map((c) => ({ artigo: c.artigo, base: 'consumivel' as const, razao: 'Consumível associado a esta montagem.', evidencia: `Associado ao ${e.codigo}: ${c.posicao}` }))) },
    { titulo: 'Frequentemente comprados em conjunto', sub: 'Relação comercial — não é uma compatibilidade', icone: ICONES.users, recs: unico(alvo.flatMap((c) => S.relacoes.compradosEmConjunto(c.artigo.ref)).filter((r) => !ja.has(r.artigo.ref))) },
    { titulo: 'Alternativas disponíveis', sub: 'Com as mesmas medidas na ficha', icone: ICONES.arrowLeftRight, recs: unico(alvo.flatMap((c) => S.compat.alternativas(c.artigo.ref))) },
    { titulo: 'Volte a encomendar', sub: 'Já adquirido para este equipamento', icone: ICONES.history, recs: [...porArtigo].map(([, cs]) => ({ artigo: cs[0].artigo!, base: 'historico' as const, razao: `Já adquirido para este equipamento: ${plural(cs.length, 'compra', 'compras')}, a última a ${cs[0].data}.` })) },
  ].filter((s) => s.recs.length);
}
export function EquipmentRecommendations(e: Equipamento, ref?: string): string {
  const comps = S.parque.componentes(e.id), ss = recomendacoesDe(e, ref);
  const filtro = comps.length > 1 ? `<div class="g9-chips" role="group" aria-label="Recomendações para"><button type="button" class="g9-chip" data-g9-comp="" aria-pressed="${!ref}">Todos os componentes</button>${comps.map((c) => `<button type="button" class="g9-chip" data-g9-comp="${esc(c.artigo.ref)}" aria-pressed="${ref === c.artigo.ref}">${esc(c.artigo.ref)}</button>`).join('')}</div>` : '';
  const origemDe = (alt: string) => ref ?? comps.find((c) => S.compat.alternativas(c.artigo.ref).some((r) => r.artigo.ref === alt))?.artigo.ref ?? '';
  if (!ss.length) return `${filtro}<p class="g9-vazio g9-vazio--linha">${L(ICONES.info)}<span>${comps.length ? 'Sem recomendações com dados que as sustentem para esta seleção.' : 'Sem componentes associados, não há recomendações para este equipamento.'}</span></p>`;
  return `${filtro}<div class="g9-recs">${ss.map((s, k) => `<div class="g9-recs__sec" style="--k:${k}">${ProductRecommendations(s.titulo, s.sub, s.recs, { icone: s.icone, compacto: true })}${s.titulo === 'Alternativas disponíveis' ? `<button type="button" class="btn btn--sm g9-comparar-b" data-g9-comparar="${esc(origemDe(s.recs[0].artigo.ref))}">${L(ICONES.arrowLeftRight, 'btn__icone')}<span class="btn__rotulo">Comparar as alternativas</span></button><div data-g9-comparacao></div>` : ''}</div>`).join('')}</div>`;
}
/** comparar o original e as alternativas, lado a lado, sem sair da Garagem */
export function comparacao(ref: string): string {
  const o = S.catalogo.artigo(ref); if (!o) return '';
  const xs = [o, ...S.compat.alternativas(ref).map((r) => r.artigo)];
  const campos = [...new Set(xs.flatMap((a) => Object.keys(S.fichas[a.ref] ?? {})))];
  return `<div class="g9-cmp"><table><thead><tr><th scope="col"><span class="sr-only">Característica</span></th>${xs.map((a, i) => `<th scope="col">${i ? 'Alternativa' : 'O seu'}<b>${esc(a.fabricante)} ${esc(a.ref)}</b></th>`).join('')}</tr></thead><tbody>
    ${campos.map((k) => `<tr><th scope="row">${esc(k)}</th>${xs.map((a) => { const v = S.fichas[a.ref]?.[k] ?? '—', igual = v === (S.fichas[o.ref]?.[k] ?? '—'); return `<td class="${igual ? 'is-igual' : 'is-dif'}">${esc(v)}</td>`; }).join('')}</tr>`).join('')}
    <tr><th scope="row">Preço</th>${xs.map((a) => `<td>${preco(a)}</td>`).join('')}</tr><tr><th scope="row">Disponibilidade</th>${xs.map((a) => `<td>${disponibilidade(a)}</td>`).join('')}</tr>
    <tr><th scope="row"><span class="sr-only">Ação</span></th>${xs.map((a) => `<td><button type="button" class="btn btn--acao btn--sm" data-v9-adicionar="${esc(a.ref)}">${L(ICONES.cart, 'btn__icone')}<span class="btn__rotulo">Adicionar</span></button></td>`).join('')}</tr></tbody></table></div>`;
}

/* ---------- EquipmentPartsList + EquipmentQuickOrder ---------- */
const PRESETS: [string, string][] = [['substituicao', 'Componentes de substituição'], ['consumiveis', 'Consumíveis habituais'], ['regulares', 'Comprados regularmente'], ['todos', 'Todos'], ['nenhum', 'Nenhum']];
export function refsDoPreset(e: Equipamento, k: string): string[] {
  const comps = S.parque.componentes(e.id);
  if (k === 'substituicao') return comps.filter((c) => c.grupo !== 'Lubrificação').map((c) => c.artigo.ref);
  if (k === 'consumiveis') return comps.filter((c) => c.grupo === 'Lubrificação').map((c) => c.artigo.ref);
  if (k === 'regulares') { const n = new Map<string, number>(); S.parque.compras(e.id).forEach((c) => c.artigo && n.set(c.artigo.ref, (n.get(c.artigo.ref) ?? 0) + 1)); return comps.filter((c) => (n.get(c.artigo.ref) ?? 0) >= 2).map((c) => c.artigo.ref); }
  if (k === 'todos') return comps.map((c) => c.artigo.ref);
  return [];
}
export function EquipmentPartsList(e: Equipamento, sel?: string): string {
  const comps = S.parque.componentes(e.id);
  if (!comps.length) return `<div class="g9-vazio">${L(list)}<b>Sem componentes associados.</b><span>${e.matricula ? 'As peças das viaturas confirmam-se no catálogo, pela versão exata.' : 'Associe uma compra no Histórico, ou peça ao bot que encontre as peças deste equipamento.'}</span>
    <div class="g9-vazio__b">${e.matricula ? `<button type="button" class="btn btn--acao btn--sm" data-pecas-matricula="${esc(e.matricula)}">${L(ICONES.search, 'btn__icone')}<span class="btn__rotulo">Peças compatíveis no catálogo</span></button>` : `<button type="button" class="btn btn--sm" data-g9-aba-ir="historico">${L(link, 'btn__icone')}<span class="btn__rotulo">Associar uma compra</span></button>`}<button type="button" class="btn btn--sm" data-g9-bot="eq-pecas">${L(ICONES.users, 'btn__icone')}<span class="btn__rotulo">Perguntar ao bot</span></button></div></div>`;
  return `<div class="g9-pl" data-g9-pl="${esc(e.id)}">
    <div class="g9-chips" role="group" aria-label="Selecionar">${PRESETS.map(([k, t]) => `<button type="button" class="g9-chip" data-g9-preset="${k}"${k !== 'todos' && k !== 'nenhum' && !refsDoPreset(e, k).length ? ' disabled' : ''}>${t}</button>`).join('')}</div>
    <div class="g9-tabela-caixa"><table class="g9-tabela g9-pl__t"><thead><tr><th scope="col"><span class="sr-only">Escolher</span></th><th scope="col">Componente</th><th scope="col">Posição</th><th scope="col">Quantidade</th><th scope="col">Disponibilidade</th><th scope="col" class="g9-num">Preço</th><th scope="col" class="g9-num">Total</th></tr></thead><tbody>
    ${comps.map((c, i) => `<tr class="g9-pl__l${sel === c.artigo.ref ? ' is-sel' : ''}" style="--i:${i}" data-v9-linha="${esc(c.artigo.ref)}" data-g9-linha="${esc(c.artigo.ref)}" data-preco="${c.artigo.preco ?? 0}">
      <td><input type="checkbox" class="g9-check" data-g9-sel="${esc(c.artigo.ref)}" aria-label="Escolher ${esc(c.artigo.ref)}"></td>
      <td><button type="button" class="g9-pl__peca" data-g9-comp="${esc(c.artigo.ref)}">${azulejoPeca(imgDe(c.artigo), 'g9-mini', c.artigo.ref)}<span><b>${esc(c.artigo.fabricante)} ${esc(c.artigo.ref)}</b><small>${esc(c.artigo.categoria)}</small></span></button></td>
      <td>${esc(c.posicao)}</td>
      <td><div class="v9-qtd" role="group" aria-label="Quantidade de ${esc(c.artigo.ref)}"><button type="button" data-v9-qtd="-1" aria-label="Menos uma">${L(ICONES.minus)}</button><output data-v9-qtd-v>${c.qtd}</output><button type="button" data-v9-qtd="1" aria-label="Mais uma">${L(ICONES.plus)}</button></div></td>
      <td>${disponibilidade(c.artigo)}</td><td class="g9-num">${c.artigo.preco === null ? '—' : euros(c.artigo.preco)}</td><td class="g9-num" data-g9-total-l>${c.artigo.preco === null ? '—' : euros(c.artigo.preco * c.qtd)}</td></tr>`).join('')}
    </tbody></table></div>
    <footer class="g9-qo" data-g9-qo>
      <p class="g9-qo__resumo" aria-live="polite"><span data-g9-qo-n>Nenhum componente escolhido</span><b data-g9-qo-total>${euros(0)}</b><small>sem IVA</small><span class="g9-qo__disp" data-g9-qo-disp></span></p>
      <div class="g9-qo__b">
        <button type="button" class="btn btn--sm" data-g9-guardar disabled>${L(save, 'btn__icone')}<span class="btn__rotulo">Guardar a lista</span></button>
        <button type="button" class="btn btn--acao g9-qo__add" data-g9-encomendar disabled>${L(ICONES.cart, 'btn__icone')}<span class="btn__rotulo">Adicionar ao carrinho</span></button>
      </div>
    </footer>
    <div class="g9-listas" data-g9-listas></div>
  </div>`;
}
export type ListaG9 = { id: string; equip: string; nome: string; criada: string; linhas: { ref: string; qtd: number }[] };
export function listasHtml(ls: ListaG9[]): string {
  if (!ls.length) return '';
  return `<h3 class="g9-sub-t">Listas guardadas</h3><ul class="g9-listas__l" role="list">${ls.map((l) => `<li><span><b>${esc(l.nome)}</b><small>${plural(l.linhas.length, 'artigo', 'artigos')} · ${esc(l.criada)}</small></span>
    <button type="button" class="btn btn--sm" data-g9-lista-abrir="${esc(l.id)}">${L(list, 'btn__icone')}<span class="btn__rotulo">Escolher estes</span></button>
    <button type="button" class="btn btn--sm" data-g9-lista-apagar="${esc(l.id)}" aria-label="Apagar a lista ${esc(l.nome)}">${L(trash, 'btn__icone')}<span class="btn__rotulo">Apagar</span></button></li>`).join('')}</ul>`;
}

/* ---------- EquipmentPurchaseHistory: a linha do tempo ---------- */
export function EquipmentPurchaseHistory(e: Equipamento): string {
  const cs = S.parque.compras(e.id), soltas = e.matricula ? [] : S.parque.porAssociar();
  const porArtigo = new Map<string, Compra[]>(); cs.forEach((c) => porArtigo.set(c.descricao, [...(porArtigo.get(c.descricao) ?? []), c]));
  const porData = new Map<string, Compra[]>(); cs.forEach((c) => { const k = `${c.data}|${c.encomenda}`; porData.set(k, [...(porData.get(k) ?? []), c]); });
  const freq = [...porArtigo].filter(([, xs]) => xs.length > 1);
  const soltasHtml = soltas.length ? `<section class="g9-soltas" aria-labelledby="g9-soltas-t"><h3 class="g9-sub-t" id="g9-soltas-t">${L(link)}Compras da conta sem equipamento</h3><p class="g9-sub">Se foram para o ${esc(e.codigo)}, associe-as: passam a contar no histórico e nas recomendações. ${seloDemo()}</p>
    <ul role="list">${soltas.map((c) => `<li><span class="g9-soltas__d">${esc(c.data)}</span><span><b>${c.qtd} × ${esc(c.descricao)}</b><small>${esc(c.encomenda)}</small></span><button type="button" class="btn btn--sm" data-g9-associar="${esc(c.chave)}">${L(link, 'btn__icone')}<span class="btn__rotulo">Associar ao ${esc(e.codigo)}</span></button></li>`).join('')}</ul></section>` : '';
  if (!cs.length) return `<div class="g9-vazio">${L(ICONES.history)}<b>Sem compras associadas a este equipamento.</b><span>Não inventamos histórico: só aparecem as compras ligadas ao ${esc(e.codigo)}.</span></div>${soltasHtml}`;
  return `<div class="g9-hist">
    ${freq.length ? `<ul class="g9-freq" role="list">${freq.map(([d, xs]) => `<li><b>${esc(d)}</b><span>${plural(xs.length, 'compra', 'compras')} · ${xs.reduce((s, x) => s + x.qtd, 0)} un. · primeira a ${esc(xs[xs.length - 1].data)}, última a ${esc(xs[0].data)}</span></li>`).join('')}</ul>` : ''}
    <ol class="g9-tempo" role="list">${[...porData].map(([k, xs], i) => { const [data, enc] = k.split('|'), doc = xs[0].documento; const rep = xs.filter((x) => x.artigo).map((x) => ({ ref: x.artigo!.ref, qtd: x.qtd }));
      return `<li class="g9-tempo__e" style="--i:${i}"><span class="g9-tempo__ponto" aria-hidden="true"></span>
        <p class="g9-tempo__data"><b>${esc(data)}</b><span>${esc(enc)}${e.origem === 'demo' ? ` ${seloDemo('Demo')}` : ''}</span></p>
        <ul class="g9-tempo__itens">${xs.map((x) => `<li>${x.artigo ? azulejoPeca(imgDe(x.artigo), 'g9-mini', x.artigo.ref) : ''}<span><b>${x.qtd} × ${esc(x.descricao)}</b>${x.artigo ? `<small>${esc(x.artigo.categoria)}</small>` : ''}</span></li>`).join('')}</ul>
        <div class="g9-tempo__b">${rep.length ? `<button type="button" class="btn btn--sm" data-g9-repetir="${esc(JSON.stringify(rep))}">${L(ICONES.repeat, 'btn__icone')}<span class="btn__rotulo">Repetir</span></button>` : ''}
          ${doc ? `<button type="button" class="btn btn--sm" data-g9-doc="${esc(doc.ecra)}" data-chave="${esc(doc.chave)}" data-valor="${esc(doc.valor)}">${L(fileText, 'btn__icone')}<span class="btn__rotulo">Ver o pedido</span></button>` : `<button type="button" class="btn btn--sm" disabled title="Encomenda de demonstração: não há documento">${L(fileText, 'btn__icone')}<span class="btn__rotulo">Documento</span></button>`}</div>
      </li>`; }).join('')}</ol>
  </div>${soltasHtml}`;
}

/* ---------- ComponentRelationshipGraph: equipamento → grupos → componentes → relações ---------- */
export type TipoNo = 'associado' | 'complementar' | 'alternativa' | 'conjunto';
export function ComponentRelationshipGraph(e: Equipamento, sel?: string): string {
  const comps = S.parque.componentes(e.id);
  if (!comps.length) return `<div class="g9-vazio">${L(mapIcon)}<b>Sem componentes associados, não há mapa.</b><span>O mapa mostra só relações com dados: os componentes associados ao equipamento e o que se liga a eles.</span></div>`;
  const ja = new Set(comps.map((c) => c.artigo.ref));
  const gs = [...new Set(comps.map((c) => c.grupo))];
  let linha = 1; const celulas: string[] = [];
  gs.forEach((g) => {
    const cs = comps.filter((c) => c.grupo === g), ini = linha;
    cs.forEach((c) => {
      const rel: [Recomendacao, TipoNo][] = [
        ...S.compat.compativeis(c.artigo.ref).filter((r) => !ja.has(r.artigo.ref)).map((r) => [r, 'complementar'] as [Recomendacao, TipoNo]),
        ...S.compat.alternativas(c.artigo.ref).map((r) => [r, 'alternativa'] as [Recomendacao, TipoNo]),
        ...S.relacoes.compradosEmConjunto(c.artigo.ref).filter((r) => !ja.has(r.artigo.ref)).map((r) => [r, 'conjunto'] as [Recomendacao, TipoNo]),
      ].filter(([r]) => valida(r));
      const ligadas = S.compat.compativeis(c.artigo.ref).filter((r) => ja.has(r.artigo.ref));
      celulas.push(`<div class="g9-m__cel g9-m__cel--comp" style="grid-row:${linha}" data-g9-de="g:${esc(g)}"><button type="button" class="g9-no g9-no--associado${sel === c.artigo.ref ? ' is-sel' : ''}" data-g9-no="c:${esc(c.artigo.ref)}" data-g9-pai="g:${esc(g)}" data-g9-ref="${esc(c.artigo.ref)}" data-g9-tipo="associado">${azulejoPeca(imgDe(c.artigo), 'g9-mini', c.artigo.ref)}<span><b>${esc(c.artigo.ref)}</b><small>${esc(c.posicao)}${ligadas.length ? ` · liga a ${ligadas.map((r) => esc(r.artigo.ref)).join(', ')}` : ''}</small></span></button></div>`);
      celulas.push(`<div class="g9-m__cel g9-m__cel--rel" style="grid-row:${linha}" data-g9-de="g:${esc(g)}">${rel.length ? rel.map(([r, t], i) => `<button type="button" class="g9-no g9-no--${t}" style="--i:${i}" data-g9-no="r:${esc(c.artigo.ref)}:${esc(r.artigo.ref)}" data-g9-pai="c:${esc(c.artigo.ref)}" data-g9-ref="${esc(r.artigo.ref)}" data-g9-tipo="${t}" data-g9-razao="${esc(r.razao)}" data-g9-ev="${esc(r.evidencia ?? '')}"><span><b>${esc(r.artigo.ref)}</b><small>${esc(r.artigo.categoria)}</small></span></button>`).join('') : '<span class="g9-m__nada">Sem relações com dados</span>'}</div>`);
      linha++;
    });
    celulas.push(`<div class="g9-m__cel g9-m__cel--grupo" style="grid-row:${ini} / ${linha}"><button type="button" class="g9-no g9-no--grupo" data-g9-no="g:${esc(g)}" data-g9-pai="eq" data-g9-recolher="${esc(g)}" aria-expanded="true"><span><b>${esc(g)}</b><small>${plural(cs.length, 'componente', 'componentes')}</small></span>${L(chevronRight, 'g9-no__seta')}</button></div>`);
  });
  return `<div class="g9-mapa" data-g9-mapa>
    <ul class="g9-legenda" aria-label="Legenda">${([['associado', 'Associado ao equipamento'], ['complementar', 'Complementar (técnico)'], ['alternativa', 'Alternativa técnica'], ['conjunto', 'Comprado em conjunto (comercial)']] as [TipoNo, string][]).map(([t, x]) => `<li><i class="g9-legenda__l g9-legenda__l--${t}"></i>${x}</li>`).join('')}</ul>
    <div class="g9-mapa__corpo">
      <div class="g9-m" data-g9-tela style="--linhas:${linha - 1}">
        <svg class="g9-m__fios" data-g9-fios aria-hidden="true"></svg>
        <div class="g9-m__cel g9-m__cel--eq" style="grid-row:1 / ${linha}"><button type="button" class="g9-no g9-no--eq" data-g9-no="eq">${L(ICONE_TIPO[e.tipo] ?? factory)}<span><b>${esc(e.nome)}</b><small>${esc(e.codigo)}</small></span></button></div>
        ${celulas.join('')}
      </div>
      <aside class="g9-mapa__info" data-g9-info aria-live="polite"><p class="g9-mapa__dica">${L(ICONES.info)}Escolha um nó para ver o artigo, a razão da ligação e as ações.</p></aside>
    </div>
  </div>`;
}
export function infoNo(ref: string, tipo: TipoNo, razao: string, ev: string, e: Equipamento): string {
  const a = S.catalogo.artigo(ref); if (!a) return '';
  const r: Recomendacao | undefined = tipo === 'associado' ? { artigo: a, base: 'associado', razao: `${S.parque.componentes(e.id).find((c) => c.artigo.ref === ref)?.posicao ?? ''} · associado ao ${e.codigo}.` }
    : { artigo: a, base: tipo === 'complementar' ? 'tecnica' : tipo === 'alternativa' ? 'alternativa' : 'conjunto', razao, evidencia: ev || undefined };
  return `${AssistantProductCard(a, { razao: r })}<div class="g9-mapa__acoes">${tipo === 'alternativa' ? '' : ''}<button type="button" class="btn btn--sm" data-g9-bot="eq-complementares" data-g9-bot-ref="${esc(ref)}">${L(ICONES.users, 'btn__icone')}<span class="btn__rotulo">Perguntar ao bot</span></button></div>`;
}

/* ---------- EquipmentDetail ---------- */
export function abaHtml(e: Equipamento, aba: Aba, sel?: string): string {
  const comps = S.parque.componentes(e.id);
  if (aba === 'componentes') return EquipmentPartsList(e, sel);
  if (aba === 'mapa') return ComponentRelationshipGraph(e, sel);
  if (aba === 'historico') return EquipmentPurchaseHistory(e);
  if (aba === 'recomendacoes') return EquipmentRecommendations(e, sel);
  if (aba === 'documentacao') return `<div class="g9-vazio">${L(bookOpen)}<b>Sem documentação técnica associada${e.origem === 'demo' ? ' a este equipamento' : ''}.</b><span>${e.matricula ? 'Os esquemas, os binários e os tempos de reparação desta viatura estão na Informação técnica.' : 'Quando houver manuais ou desenhos do fabricante, ficam aqui; não desenhamos esquemas que não existem.'}</span>${e.matricula ? `<button type="button" class="btn btn--sm" data-g9-ir="tecnica">${L(bookOpen, 'btn__icone')}<span class="btn__rotulo">Abrir a Informação técnica</span></button>` : ''}</div>`;
  /* visão geral */
  const recs = recomendacoesDe(e, sel).slice(0, 2);
  return `<div class="g9-geral">
    <section class="g9-geral__comp" aria-labelledby="g9-zonas-t"><h3 class="g9-sub-t" id="g9-zonas-t">Componentes por zona</h3>
      ${comps.length ? `${ComponentHotspot(undefined, comps)}${porZona(comps, sel)}<p class="g9-sub">Sem desenho técnico deste equipamento: os componentes vão pela zona onde estão montados.</p>` : `<p class="g9-sub">${e.matricula ? 'As viaturas não têm componentes associados: as peças confirmam-se no catálogo, pela versão exata.' : 'Ainda sem componentes associados.'}</p>${e.matricula ? `<button type="button" class="btn btn--acao btn--sm" data-pecas-matricula="${esc(e.matricula)}">${L(ICONES.search, 'btn__icone')}<span class="btn__rotulo">Peças compatíveis no catálogo</span></button>` : ''}`}
    </section>
    <section class="g9-geral__recs" aria-label="Recomendações">${recs.length ? recs.map((s) => ProductRecommendations(s.titulo, s.sub, s.recs.slice(0, 2), { icone: s.icone, compacto: true })).join('') : `<p class="g9-sub">Sem recomendações com dados para mostrar.</p>`}
      ${recs.length ? `<button type="button" class="mt__mais" data-g9-aba-ir="recomendacoes">Todas as recomendações${L(ICONES.arrowRight)}</button>` : ''}</section>
  </div>`;
}
export function EquipmentDetail(e: Equipamento, aba: Aba = 'geral', sel?: string): string {
  const comps = S.parque.componentes(e.id), cs = S.parque.compras(e.id);
  return `<section class="g9-det" data-g9-det="${esc(e.id)}" aria-labelledby="g9-det-t">
    <nav class="g9-det__nav" aria-label="Caminho"><button type="button" class="btn btn--sm g9-voltar" data-g9-voltar>${L(arrowLeft, 'btn__icone')}<span class="btn__rotulo">A minha garagem</span></button>
      <ol class="g9-migalhas"><li>${esc(e.instalacao)}</li><li>${esc(e.unidade)}</li><li>${esc(e.linha)}</li></ol></nav>
    <div class="g9-det__heroi">
      <div class="g9-det__media" data-g9-foto="${esc(e.id)}">${fotoDe(e)}</div>
      <div class="g9-det__txt">
        <p class="g9-card__tipo">${L(ICONE_TIPO[e.tipo] ?? factory)}${esc(e.tipo)}${e.origem === 'demo' ? ` ${seloDemo()}` : ''}</p>
        <h1 class="g9-det__t" id="g9-det-t">${esc(e.nome)} <span>${esc(e.codigo)}</span></h1>
        <p class="g9-det__mm">${esc(e.marca)} · ${esc(e.modelo)}</p>
        <dl class="g9-factos">
          <div><dt>Localização</dt><dd>${esc(e.carro ? e.unidade : `${e.linha} · ${e.posto}`)}</dd></div>
          <div><dt>Componentes</dt><dd>${comps.length || '—'}</dd></div>
          <div><dt>Compras</dt><dd>${cs.length || '—'}</dd></div>
          <div><dt>Última compra</dt><dd>${esc(cs[0]?.data ?? '—')}</dd></div>
        </dl>
        <div class="g9-det__b">
          ${e.matricula ? `<button type="button" class="btn btn--acao g9-det__acao" data-pecas-matricula="${esc(e.matricula)}">${L(ICONES.search, 'btn__icone')}<span class="btn__rotulo">Peças compatíveis</span></button>` : `<button type="button" class="btn btn--acao g9-det__acao" data-g9-aba-ir="componentes"${comps.length ? '' : ' disabled'}>${L(ICONES.cart, 'btn__icone')}<span class="btn__rotulo">Encomendar peças</span></button>`}
          <button type="button" class="btn btn--sm" data-g9-bot="eq-pecas">${L(ICONES.users, 'btn__icone')}<span class="btn__rotulo">Perguntar ao bot</span></button>
          <button type="button" class="g9-fav" data-g9-fav="${esc(e.id)}" aria-pressed="${e.favorito}" aria-label="${e.favorito ? 'Tirar dos favoritos' : 'Marcar como favorito'}">${L(star)}</button>
        </div>
      </div>
    </div>
    <div class="g9-abas" role="tablist" aria-label="Detalhe do equipamento">${ABAS.map(([k, t, ic]) => `<button type="button" role="tab" class="g9-aba" id="g9-aba-${k}" aria-controls="g9-painel" aria-selected="${k === aba}" tabindex="${k === aba ? 0 : -1}" data-g9-aba="${k}">${L(ic)}${t}${k === 'componentes' && comps.length ? `<small>${comps.length}</small>` : k === 'historico' && cs.length ? `<small>${cs.length}</small>` : ''}</button>`).join('')}<span class="g9-abas__marca" aria-hidden="true"></span></div>
    <div class="g9-painel" id="g9-painel" role="tabpanel" aria-labelledby="g9-aba-${aba}" tabindex="0" data-g9-painel>${abaHtml(e, aba, sel)}</div>
  </section>`;
}

/* ---------- a página ---------- */
const esqueleto = () => `<div class="g9-esq" aria-hidden="true">${Array.from({ length: 6 }, (_, i) => `<div class="g9-esq__c" style="--i:${i}"><i></i><b></b><span></span><span></span></div>`).join('')}</div>`;
export function garagemV9Html(est: EstadoG9 = ''): string {
  const f: Filtros = { agrupar: 'instalacao', vista: 'grelha', favoritos: false, texto: '' };
  const corpo = est === 'carga' ? esqueleto()
    : est === 'erro' ? `<div class="g9-vazio g9-vazio--erro" role="alert">${L(triangleAlert)}<b>A garagem não carregou.</b><span>Os equipamentos e as compras não chegaram agora. A pesquisa, o catálogo e o bot funcionam.</span><button type="button" class="btn btn--sm" data-g9-tentar>${L(rotateCcw, 'btn__icone')}<span class="btn__rotulo">Tentar de novo</span></button></div>`
    : est === 'vazia' ? `<div class="g9-vazio g9-vazio--grande">${L(factory)}<b>A sua garagem está vazia.</b><span>Adicione uma viatura pela matrícula, mais abaixo. Para registar os equipamentos industriais da sua empresa, o comercial da conta ou o bot ajudam.</span><button type="button" class="btn btn--sm" data-g9-bot="apoio">${L(ICONES.users, 'btn__icone')}<span class="btn__rotulo">Pedir ajuda para registar equipamentos</span></button></div>`
    : EquipmentExplorer(f);
  const d = dadosIniciais(); if (est === 'vazia') d.garagem = [];
  return `<div class="portal portal--v3 portal--v22 portal--noite portal--ini3 portal--ini4 portal--gar portal--gar2 portal--gar3 portal--v9 portal--g9">
  <main class="ini3 ini4 gar gar2 gar3 g9" data-garagem-pagina data-gar3 data-g9${est ? ` data-estado="${est}"` : ''}>
    <div class="g9-vista-geral" data-g9-geral>
      <header class="g9-cabeca">
        <div><h1 class="gar__titulo">A minha garagem</h1><p class="gar__sub">O seu parque: viaturas e equipamentos. Escolha um para ver os componentes, as compras e o que encomendar.</p></div>
      </header>
      <div class="g9-barra" role="toolbar" aria-label="Organizar a garagem"${est ? ' hidden' : ''}>
        <label class="g9-procura">${L(searchIcon)}<span class="sr-only">Filtrar equipamentos</span><input type="search" placeholder="Filtrar por nome, código, linha, marca…" data-g9-filtro autocomplete="off"></label>
        <div class="g9-seg" role="group" aria-label="Agrupar por"><span class="g9-seg__r">Agrupar</span>${AGRUPAR.map(([k, t]) => `<button type="button" class="g9-seg__b" data-g9-agrupar="${k}" aria-pressed="${k === f.agrupar}">${t}</button>`).join('')}</div>
        <button type="button" class="g9-seg__b g9-so-fav" data-g9-favoritos aria-pressed="false">${L(star)}Favoritos</button>
        <div class="g9-seg g9-seg--vista" role="group" aria-label="Vista"><button type="button" class="g9-seg__b" data-g9-vista="grelha" aria-pressed="true" title="Grelha">${L(layoutGrid)}<span>Grelha</span></button><button type="button" class="g9-seg__b" data-g9-vista="lista" aria-pressed="false" title="Lista">${L(list)}<span>Lista</span></button><button type="button" class="g9-seg__b" data-g9-vista="hierarquia" aria-pressed="false" title="Hierarquia">${L(network)}<span>Hierarquia</span></button></div>
      </div>
      <div class="g9-explorador" data-g9-explorador aria-live="polite"${est === 'carga' ? ' aria-busy="true"' : ''}>${corpo}</div>
      ${est === 'carga' || est === 'erro' ? '' : `<section class="g9-frota" data-g9-frota aria-labelledby="g9-frota-t"><h2 class="g9-grupo__t" id="g9-frota-t">Frota da oficina <small>viaturas · adicionar pela matrícula, mudar o nome, estrela</small></h2>
        <div class="gar__corpo gar2__corpo" data-blocos>${garagemV3Html(d)}</div></section>`}
    </div>
    <div class="g9-detalhe" data-g9-detalhe hidden></div>
    ${PartsAssistant()}
  </main>
  <p class="ini3__aviso" role="status" aria-live="polite"></p>
  <div class="ini4__brinde" data-por-cima role="status" aria-live="polite" hidden></div>
  <p class="sr-only" role="status" aria-live="polite" data-mt-aviso></p>
</div>`;
}
export { RecommendationReason };
