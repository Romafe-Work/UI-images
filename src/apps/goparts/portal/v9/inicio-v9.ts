/* =========================================================
   PEÇA A PEÇA — 10 · Início V9 (2 dez. 2026)
   O briefing dela: «evoluir a página inicial para uma plataforma B2B de comércio industrial moderna, personalizada
   e assistida, mantendo a identidade visual e o efeito WOW» — sem ser uma aplicação de IA.
   A V8 fica como está. A V9 é a mesma montra (a peça 3D que o scroll desmonta, os seis exemplos, «Explorar
   componente», «Continuar de onde ficaste» com a carrinha), com:
   1. A pesquisa ao centro da abertura (SmartSearch): referência de artigo e de fabricante, designação, marca,
      categoria, equipamento e aplicação; a lista abre ao escrever, com produtos, categorias, equipamentos,
      aplicações e as pesquisas recentes; «Precisa de ajuda a encontrar uma peça?» abre o bot com a pesquisa.
   2. «Para a sua empresa» (PersonalizedHome): três módulos escolhidos pelo que a conta tem (comprar outra vez, com
      base nas compras, consultados recentemente, a garagem, os destaques, as novidades das marcas); os outros
      ficam atrás de «Mais para a sua empresa». Sem histórico, «Comece por aqui»: categorias, artigos em destaque e
      acessos rápidos, sem personalização inventada.
   3. O conjunto (ProductBundle): o 6206 da montra com o vedante e a massa — DADOS DE DEMONSTRAÇÃO.
   4. O Bot Peça a Peça (PartsAssistant): botão no canto inferior direito, painel lateral redimensionável que não
      bloqueia a página, cartões de produto, minimizar e retomar.
   O assistente antigo (o botão redondo de todos os ecrãs) não aparece na V9: o Bot Peça a Peça toma o lugar dele.
   ========================================================= */
import { servicosDemo as S, type Recomendacao } from './servicos';
import { ProductRecommendations, QuickReorder, CompatibleParts, ProductBundle, SmartSearch, PartsAssistant, AssistantProductCard, seloDemo, L, ICONES, esc } from './componentes';
import { CONJUNTO_DEMO } from './dados-demo';
import { destaquesHtml } from '../pesquisa-destaques';
import { REFERENCIAS } from '../catalogo-dados';
import { azulejoPeca } from '../pecas-img';
import layoutGrid from 'lucide-static/icons/layout-grid.svg?raw';
import carFront from 'lucide-static/icons/car-front.svg?raw';
import car from 'lucide-static/icons/car.svg?raw';
import hash from 'lucide-static/icons/hash.svg?raw';
import listPlus from 'lucide-static/icons/list-plus.svg?raw';
import sparkle from 'lucide-static/icons/badge-check.svg?raw';
import building from 'lucide-static/icons/building-2.svg?raw';
import chevronDown from 'lucide-static/icons/chevron-down.svg?raw';
import eye from 'lucide-static/icons/eye.svg?raw';
import tag from 'lucide-static/icons/tag.svg?raw';

type Estado = '' | 'carga' | 'primeira' | 'sem-3d' | 'offline' | 'sessao' | 'parcial';

/* ---------- 1. A abertura: a pesquisa no centro (o resto da cena é o da V8) ---------- */
export function heroiV9(ola: string, conta: string): string {
  return `<div class="mt__heroi v9-heroi" data-mt-heroi>
    <p class="mt__ola">${ola}</p>
    <h1 class="mt__titulo v9-heroi__t" id="mt-t">A peça certa.<br><span>À primeira.</span></h1>
    ${SmartSearch({ exemplos: ['SKF 6206', 'VKBA 6556', 'Kit de distribuição', 'Bombas centrífugas', 'AA-12-BC', 'Gates', 'Massa lubrificante'] })}
    <p class="mt__atalhos v9-heroi__atalhos"><span>Ou por</span>
      <button type="button" class="mt__atalho" data-pn-modo="0">${L(carFront)}Matrícula</button>
      <button type="button" class="mt__atalho" data-pn-modo="1">${L(car)}Veículo</button>
      <button type="button" class="mt__atalho" data-pn-ir="catalogo">${L(layoutGrid)}Catálogo</button></p>
    ${conta}
    <p class="mt__movimento"><button type="button" class="mt__anim" data-animacoes-botao aria-pressed="false"><span>Desligar animações</span></button></p>
  </div>`;
}

/* ---------- 2. Para a sua empresa ---------- */
type Modulo = { id: string; peso: number; html: string; largo?: boolean };
function modulos(): Modulo[] {
  const compras: Recomendacao[] = S.relacoes.comBaseNasCompras(3);
  const garagem = S.equipamentos.lista();
  const marcas = new Set(S.historico.maisCompradas(20).map((x) => x.artigo.fabricante));
  const novidades = S.novidades.filter((n) => marcas.has(n.marca));
  const out: Modulo[] = [
    { id: 'reorder', peso: S.historico.maisCompradas(4).length >= 2 ? 90 : 0, largo: true, html: QuickReorder(S, 4) },
    { id: 'compras', peso: compras.length >= 2 ? 80 : 0, html: ProductRecommendations('Com base nas suas compras', 'O que acompanha os artigos que a sua empresa compra', compras, { id: 'v9-compras-t', icone: ICONES.history }) },
    { id: 'garagem', peso: garagem.length ? 60 : 0, html: `<section class="v9-gar" aria-labelledby="v9-gar-t"><header class="v9-mod__cabeca"><h3 class="v9-mod__t" id="v9-gar-t">Os seus equipamentos</h3><p class="v9-mod__sub">${L(carFront)}Da sua garagem · ${garagem.length} ${garagem.length === 1 ? 'veículo' : 'veículos'}</p></header>
      <ul class="v9-gar__lista" role="list">${garagem.map((g, i) => `<li style="--i:${i}"><button type="button" class="v9-gar__item" data-pecas-matricula="${esc(g.matricula ?? '')}"><span class="ini4__matricula">${esc(g.matricula ?? '')}</span><span><b>${esc(g.nome)}</b><small>Ver peças compatíveis no catálogo</small></span>${L(ICONES.arrowRight, 'mt__seta')}</button></li>`).join('')}</ul>
      ${CompatibleParts(S, { equipamento: garagem[0] })}</section>` },
    { id: 'destaques', peso: 50, largo: true, html: destaquesHtml() },
    { id: 'novidades', peso: novidades.length ? 30 : 0, html: `<section class="v9-nov" aria-labelledby="v9-nov-t"><header class="v9-mod__cabeca"><h3 class="v9-mod__t" id="v9-nov-t">Novidades das marcas que usa</h3><p class="v9-mod__sub">${L(tag)}${[...marcas].join(', ')} ${seloDemo()}</p></header>
      <ul class="v9-nov__lista" role="list">${novidades.map((n, i) => `<li style="--i:${i}"><button type="button" class="v9-nov__item" data-mt-pesquisar="${esc(n.marca + ' ' + n.titulo)}" data-mt-modo="2"><span class="v9-nov__marca">${esc(n.marca)}</span><b>${esc(n.titulo)}</b><small>${esc(n.texto)}</small></button></li>`).join('')}</ul></section>` },
  ];
  return out.filter((m) => m.peso > 0 && m.html).sort((a, b) => b.peso - a.peso);
}
const esqueleto = () => `<div class="v9-esq" aria-hidden="true">${Array.from({ length: 3 }, (_, i) => `<div class="v9-esq__mod${i ? '' : ' v9-esq__mod--largo'}" style="--i:${i}"><i class="v9-esq__l v9-esq__l--t"></i><i class="v9-esq__l v9-esq__l--s"></i>${Array.from({ length: i ? 2 : 4 }, () => '<i class="v9-esq__linha"><b></b><span><i></i><i></i></span></i>').join('')}</div>`).join('')}</div>`;

function comeceAqui(): string {
  const cats = S.catalogo.categorias().filter((c) => REFERENCIAS.some((r) => r[0] === c.nome)).slice(0, 6);
  const destaque = [...REFERENCIAS].sort((a, b) => b[6] + b[7] - (a[6] + a[7])).slice(0, 3).map((r) => S.catalogo.artigo(r[2])!);
  return `<section class="mt__sec v9-empresa v9-empresa--nova" data-v9-entra aria-labelledby="v9-emp-t">
    <header class="mt__sec-cabeca"><div><h2 class="mt__sec-t" id="v9-emp-t">Comece por aqui.</h2><p class="mt__sec-sub">${L(building)}Quando a sua empresa fizer as primeiras encomendas, esta área passa a mostrar o que compra.</p></div></header>
    <div class="v9-empresa__grelha">
      <section class="v9-mod v9-mod--largo" style="--i:0" aria-labelledby="v9-cats-t"><header class="v9-mod__cabeca"><h3 class="v9-mod__t" id="v9-cats-t">Categorias</h3><p class="v9-mod__sub">${L(layoutGrid)}Do catálogo</p></header>
        <ul class="v9-cats" role="list">${cats.map((c, i) => `<li style="--i:${i}"><button type="button" class="v9-cats__item" data-mt-grupo="${esc(c.nome)}">${azulejoPeca(c.nome, 'v9-cats__img')}<b>${esc(c.nome)}</b><small>${c.n} ${c.n === 1 ? 'referência' : 'referências'}</small></button></li>`).join('')}</ul></section>
      <section class="v9-mod" style="--i:1" aria-labelledby="v9-dest-t"><header class="v9-mod__cabeca"><h3 class="v9-mod__t" id="v9-dest-t">Em destaque</h3><p class="v9-mod__sub">${L(sparkle)}Com mais stock para entrega hoje</p></header>
        <div class="v9-recs__lista">${destaque.map((a, i) => AssistantProductCard(a, { i, compacto: true })).join('')}</div></section>
      <section class="v9-mod" style="--i:2" aria-labelledby="v9-rap-t"><header class="v9-mod__cabeca"><h3 class="v9-mod__t" id="v9-rap-t">Acessos rápidos</h3></header>
        <div class="v9-rapidos"><button type="button" class="mt__atalho mt__atalho--grande" data-pn-modo="0">${L(carFront)}Pela matrícula</button><button type="button" class="mt__atalho mt__atalho--grande" data-pn-modo="2">${L(hash)}Pela referência</button><button type="button" class="mt__atalho mt__atalho--grande" data-pn-ir="lote">${L(listPlus)}Encomenda em lote</button></div></section>
    </div>
  </section>`;
}

export function PersonalizedHome(e: Estado): string {
  if (e === 'primeira') return comeceAqui();
  const cab = `<header class="mt__sec-cabeca"><div><h2 class="mt__sec-t" id="v9-emp-t">Para a sua empresa.</h2><p class="mt__sec-sub">${L(building)}Oficina Fernando Lopes · Conta Porto · escolhido pelo que a conta compra e consulta</p></div></header>`;
  if (e === 'carga') return `<section class="mt__sec v9-empresa" aria-busy="true" aria-labelledby="v9-emp-t">${cab}${esqueleto()}</section>`;
  if (e === 'parcial') return `<section class="mt__sec v9-empresa" aria-labelledby="v9-emp-t">${cab}<p class="mt__falha" role="alert">${L(ICONES.info)}<span>As compras da sua empresa não carregaram agora. A pesquisa, o catálogo e o bot funcionam.</span></p></section>`;
  const ms = modulos(), prim = ms.slice(0, 3), resto = ms.slice(3);
  const mod = (m: Modulo, i: number) => `<div class="v9-mod${m.largo ? ' v9-mod--largo' : ''}" style="--i:${i}" data-v9-mod="${m.id}">${m.html}</div>`;
  return `<section class="mt__sec v9-empresa" data-v9-entra aria-labelledby="v9-emp-t">${cab}
    <div class="v9-empresa__grelha" data-v9-grelha>${prim.map(mod).join('')}</div>
    ${resto.length ? `<div class="v9-empresa__mais" data-v9-mais hidden>${resto.map((m, i) => mod(m, i)).join('')}</div>
      <p class="v9-empresa__ver"><button type="button" class="mt__mais" data-v9-ver-mais aria-expanded="false">Mais para a sua empresa <small>(${resto.length})</small>${L(chevronDown)}</button></p>` : ''}
    <template data-v9-recentes-tpl><div class="v9-mod" data-v9-mod="recentes"><section class="v9-recs" aria-labelledby="v9-rec-t"><header class="v9-mod__cabeca"><h3 class="v9-mod__t" id="v9-rec-t">Consultados recentemente</h3><p class="v9-mod__sub">${L(eye)}Neste navegador</p></header><div class="v9-recs__lista" data-v9-recentes></div></section></div></template>
  </section>`;
}

/* ---------- 3. O conjunto ---------- */
export const conjuntoV9 = (e: Estado) => (e === 'carga' ? '' : `<div class="mt__sec v9-conj-sec" data-v9-entra>${ProductBundle(S, { ...CONJUNTO_DEMO, papeis: ['Rolamento', 'Vedação', 'Lubrificação'] }, { demo: true })}</div>`);

/* ---------- 4. O bot ---------- */
export const assistenteV9 = () => PartsAssistant();
