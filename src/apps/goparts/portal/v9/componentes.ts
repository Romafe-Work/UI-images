/* =========================================================
   PEÇA A PEÇA — Início V9 · componentes reutilizáveis (2 dez. 2026)
   Do briefing da V9: SmartSearch, PartsAssistant, AssistantProductCard, ProductRecommendations,
   RecommendationReason, FrequentlyBoughtTogether, QuickReorder, PersonalizedHome (em inicio-v9.ts),
   CompatibleParts e ProductBundle. Cada um é uma função que devolve HTML e recebe os dados já prontos (ou os
   serviços, servicos.ts): o Catálogo, a ficha da peça, a Garagem, o Carrinho e os documentos podem usá-los sem
   mudar nada. Estilos e movimento: css/v9.css (tokens --v9-*). Comportamento: comportamento/v9.ts (data-v9-*).
   Regras do briefing que estão no código:
   - nenhuma recomendação diz «IA»; cada uma leva a razão (RecommendationReason) e a base: compras ou técnica;
   - «Compatibilidade técnica» só aparece com evidência; sem ela, a recomendação não é mostrada como técnica;
   - os artigos de demonstração levam sempre o selo «Dados de demonstração».
   ========================================================= */
import type { Artigo, Recomendacao, Base, Servicos } from './servicos';
import { saidaTexto } from './servicos';
import { azulejoPeca } from '../pecas-img';
import { L } from '../inicio-espaco';
import cart from 'lucide-static/icons/shopping-cart.svg?raw';
import search from 'lucide-static/icons/search.svg?raw';
import users from 'lucide-static/icons/users.svg?raw';
import history from 'lucide-static/icons/history.svg?raw';
import ruler from 'lucide-static/icons/ruler.svg?raw';
import arrowLeftRight from 'lucide-static/icons/arrow-left-right.svg?raw';
import wrench from 'lucide-static/icons/wrench.svg?raw';
import packagePlus from 'lucide-static/icons/package-plus.svg?raw';
import repeat from 'lucide-static/icons/repeat.svg?raw';
import fileText from 'lucide-static/icons/file-text.svg?raw';
import carFront from 'lucide-static/icons/car-front.svg?raw';
import arrowRight from 'lucide-static/icons/arrow-right.svg?raw';
import minus from 'lucide-static/icons/minus.svg?raw';
import plus from 'lucide-static/icons/plus.svg?raw';
import check from 'lucide-static/icons/check.svg?raw';
import info from 'lucide-static/icons/info.svg?raw';
import x from 'lucide-static/icons/x.svg?raw';
import minimize from 'lucide-static/icons/minimize-2.svg?raw';
import rotate from 'lucide-static/icons/rotate-ccw.svg?raw';
import send from 'lucide-static/icons/send.svg?raw';
import gripVertical from 'lucide-static/icons/grip-vertical.svg?raw';

/** o texto que escolhe o desenho da peça (pecas-img.ts): a massa não é um rolamento */
export const imgDe = (a: Pick<Artigo, 'designacao' | 'categoria'>) => (/massa|lubrific/i.test(a.categoria) ? 'Óleo' : `${a.designacao} ${a.categoria}`);
export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
export const euros = (n: number) => n.toLocaleString('pt-PT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
export { L };
export const ICONES = { cart, search, users, history, ruler, arrowLeftRight, wrench, packagePlus, repeat, fileText, carFront, arrowRight, minus, plus, check, info, x, minimize, rotate, send };

/** O desenho do Bot Peça a Peça: um rolamento visto de frente (anel, gaiola, esferas). Nada de robôs nem estrelas. */
export const MARCA_BOT = `<svg class="v9-marca" viewBox="0 0 32 32" fill="none" aria-hidden="true"><circle cx="16" cy="16" r="13" stroke="currentColor" stroke-width="2.2"/><circle cx="16" cy="16" r="5.2" stroke="currentColor" stroke-width="2.2"/><g class="v9-marca__esferas" fill="currentColor">${Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return `<circle cx="${(16 + Math.cos(a) * 9.1).toFixed(2)}" cy="${(16 + Math.sin(a) * 9.1).toFixed(2)}" r="1.75"/>`; }).join('')}</g></svg>`;

/* ---------- a disponibilidade e o preço, iguais em todo o lado ---------- */
export function disponibilidade(a: Pick<Artigo, 'porto' | 'sacavem'>): string {
  const k = a.porto ? 'ok' : a.sacavem ? 'pouco' : 'sem';
  return `<span class="v9-disp v9-disp--${k}"><i aria-hidden="true"></i>${saidaTexto(a.porto, a.sacavem)}</span>`;
}
export const preco = (a: Artigo) => (a.preco === null ? '<span class="v9-preco v9-preco--sem">Preço sob consulta</span>' : `<span class="v9-preco"><b>${euros(a.preco)}</b><small>sem IVA</small></span>`);
export const seloDemo = (texto = 'Dados de demonstração') => `<span class="v9-demo" title="Exemplo para mostrar o fluxo; não são dados reais">${L(info)}${texto}</span>`;
/** O atributo que abre a ficha: a do catálogo, ou o resumo da ficha de demonstração */
const abreFicha = (a: Artigo) => (a.origem === 'catalogo' ? ` data-mt-ficha="${esc(a.ref)}" data-mt-fab="${esc(a.fabricante)}"` : ` data-v9-ficha-demo="${esc(a.ref)}"`);
const botaoAdicionar = (a: Artigo, rotulo = 'Adicionar', cls = '') => `<button type="button" class="btn btn--acao btn--sm v9-add${cls ? ` ${cls}` : ''}" data-v9-adicionar="${esc(a.ref)}">${L(cart, 'btn__icone')}<span class="btn__rotulo">${rotulo}</span></button>`;

/* ---------- RecommendationReason: a base e a razão, numa linha ---------- */
const BASE: Record<Base, { grupo: 'compras' | 'tecnica'; rotulo: string; icone: string }> = {
  conjunto: { grupo: 'compras', rotulo: 'Frequentemente comprados em conjunto', icone: users },
  compras: { grupo: 'compras', rotulo: 'Com base nas suas compras', icone: history },
  historico: { grupo: 'compras', rotulo: 'Comprado pela sua empresa', icone: history },
  tecnica: { grupo: 'tecnica', rotulo: 'Compatibilidade técnica', icone: ruler },
  alternativa: { grupo: 'tecnica', rotulo: 'Alternativa a este artigo', icone: arrowLeftRight },
  aplicacao: { grupo: 'tecnica', rotulo: 'Complemento para esta aplicação', icone: wrench },
  associado: { grupo: 'tecnica', rotulo: 'Associado a este equipamento', icone: wrench },
  consumivel: { grupo: 'tecnica', rotulo: 'Consumível associado', icone: ruler },
};
/** Uma recomendação técnica sem evidência não se mostra como técnica (o briefing: «nunca sem dados que a sustentem») */
export const valida = (r: Recomendacao) => !(r.base === 'tecnica' || r.base === 'alternativa' || r.base === 'consumivel') || !!r.evidencia;
export function RecommendationReason(r: Recomendacao, compacto = false, semBase = false): string {
  const b = BASE[r.base];
  return `<p class="v9-razao v9-razao--${b.grupo}">${semBase ? '' : `<span class="v9-razao__base">${L(b.icone)}${b.rotulo}</span>`}${compacto ? '' : `<span class="v9-razao__t">${esc(r.razao)}</span>`}${r.evidencia && !compacto ? `<small class="v9-razao__ev">${L(ruler)}${esc(r.evidencia)}</small>` : ''}</p>`;
}

/* ---------- AssistantProductCard: o cartão de produto (no bot e nas recomendações) ---------- */
export function AssistantProductCard(a: Artigo, o: { razao?: Recomendacao; i?: number; compacto?: boolean; semBase?: boolean } = {}): string {
  return `<article class="v9-pc${o.compacto ? ' v9-pc--compacto' : ''}" style="--i:${o.i ?? 0}" data-v9-ref="${esc(a.ref)}">
    <button type="button" class="v9-pc__img"${abreFicha(a)} aria-label="Ver a ficha de ${esc(a.fabricante)} ${esc(a.ref)}">${azulejoPeca(imgDe(a), 'v9-pc__azulejo', a.ref)}</button>
    <div class="v9-pc__corpo">
      <p class="v9-pc__cat">${esc(a.fabricante)} · ${esc(a.categoria)}${a.origem === 'demo' ? ` ${seloDemo('Demo')}` : ''}</p>
      <button type="button" class="v9-pc__ref"${abreFicha(a)}>${esc(a.ref)}</button>
      <p class="v9-pc__desc">${esc(a.designacao)}</p>
      ${o.razao ? RecommendationReason(o.razao, false, o.semBase) : ''}
      <div class="v9-pc__pe">${disponibilidade(a)}${preco(a)}</div>
    </div>
    <div class="v9-pc__accoes">${botaoAdicionar(a)}<button type="button" class="btn btn--sm v9-pc__ficha"${abreFicha(a)}>${L(fileText, 'btn__icone')}<span class="btn__rotulo">Ficha</span></button></div>
  </article>`;
}

/* ---------- ProductRecommendations: um título, a base e os cartões ---------- */
export function ProductRecommendations(titulo: string, sub: string, recs: Recomendacao[], o: { id?: string; icone?: string; vazio?: string; compacto?: boolean } = {}): string {
  const ok = recs.filter(valida);
  if (!ok.length && !o.vazio) return '';
  return `<section class="v9-recs" ${o.id ? `aria-labelledby="${o.id}"` : `aria-label="${esc(titulo)}"`}>
    <header class="v9-mod__cabeca"><h3 class="v9-mod__t"${o.id ? ` id="${o.id}"` : ''}>${titulo}</h3><p class="v9-mod__sub">${o.icone ? L(o.icone) : ''}${sub}</p></header>
    ${ok.length ? `<div class="v9-recs__lista">${ok.map((r, i) => AssistantProductCard(r.artigo, { razao: r, i, compacto: o.compacto, semBase: ok.every((x) => BASE[x.base].rotulo === titulo) })).join('')}</div>` : `<p class="v9-vazio">${o.vazio}</p>`}
  </section>`;
}
export const FrequentlyBoughtTogether = (s: Servicos, ref: string) => ProductRecommendations('Frequentemente comprados em conjunto', 'Das encomendas com este artigo', s.relacoes.compradosEmConjunto(ref), { icone: users });

/* ---------- CompatibleParts: só com dados; sem eles, di-lo e leva ao sítio onde se confirma ---------- */
export function CompatibleParts(s: Servicos, alvo: { ref?: string; equipamento?: { id: string; nome: string; matricula?: string } }): string {
  const recs = alvo.ref ? s.compat.compativeis(alvo.ref) : alvo.equipamento ? s.compat.paraEquipamento(alvo.equipamento.id) : [];
  if (recs.length) return ProductRecommendations('Compatível com os seus equipamentos', 'Cada relação com a medida ou a característica que a confirma', recs, { icone: ruler });
  const nome = alvo.equipamento?.nome ?? alvo.ref ?? '';
  return `<div class="v9-compat-vazio"><p>${L(info)}<span>Ainda não temos dados de compatibilidade técnica para <b>${esc(nome)}</b>. As peças compatíveis confirmam-se no catálogo, pela versão exata.</span></p>
    ${alvo.equipamento?.matricula ? `<button type="button" class="btn btn--sm" data-pecas-matricula="${esc(alvo.equipamento.matricula)}">${L(carFront, 'btn__icone')}<span class="btn__rotulo">Ver peças compatíveis no catálogo</span></button>` : ''}</div>`;
}

/* ---------- QuickReorder: «Volte a encomendar» ---------- */
export function QuickReorder(s: Servicos, n = 4): string {
  const l = s.historico.maisCompradas(n), ult = s.historico.ultimaEncomenda();
  if (!l.length) return '';
  return `<section class="v9-reorder" aria-labelledby="v9-reorder-t">
    <header class="v9-mod__cabeca"><h3 class="v9-mod__t" id="v9-reorder-t">Volte a encomendar</h3><p class="v9-mod__sub">${L(history)}Os artigos que a sua empresa compra habitualmente</p></header>
    <ul class="v9-reorder__lista" role="list">${l.map((x, i) => `<li class="v9-reorder__linha" style="--i:${i}" data-v9-linha="${esc(x.artigo.ref)}">
      <button type="button" class="v9-reorder__img"${abreFicha(x.artigo)} aria-label="Ver a ficha de ${esc(x.artigo.ref)}">${azulejoPeca(imgDe(x.artigo), 'v9-reorder__azulejo', x.artigo.ref)}</button>
      <div class="v9-reorder__txt"><b>${esc(x.artigo.fabricante)} ${esc(x.artigo.ref)}</b><span>${x.vezes} ${x.vezes === 1 ? 'encomenda' : 'encomendas'} · ${x.qtd} un. · última no ${esc(x.ultima)}</span>${disponibilidade(x.artigo)}</div>
      <div class="v9-qtd" role="group" aria-label="Quantidade de ${esc(x.artigo.ref)}"><button type="button" data-v9-qtd="-1" aria-label="Menos uma">${L(minus)}</button><output data-v9-qtd-v>${Math.max(1, Math.round(x.qtd / x.vezes))}</output><button type="button" data-v9-qtd="1" aria-label="Mais uma">${L(plus)}</button></div>
      ${botaoAdicionar(x.artigo, 'Adicionar', 'v9-reorder__add')}
    </li>`).join('')}</ul>
    ${ult ? `<p class="v9-reorder__pe"><button type="button" class="btn v9-reorder__tudo" data-v9-repetir="${esc(JSON.stringify(ult.linhas.map((x) => ({ ref: x.artigo.ref, qtd: x.qtd }))))}">${L(repeat, 'btn__icone')}<span class="btn__rotulo">Repetir a encomenda ${esc(ult.num)}<small>${ult.linhas.length} ${ult.linhas.length === 1 ? 'artigo do catálogo' : 'artigos do catálogo'}</small></span></button></p>` : ''}
  </section>`;
}

/* ---------- ProductBundle: os artigos ligados, cada um escolhido à parte, e o total ---------- */
export function ProductBundle(s: Servicos, b: { titulo: string; explicacao: string; refs: string[]; papeis?: string[] }, o: { demo?: boolean; id?: string } = {}): string {
  const arts = b.refs.map((r) => s.catalogo.artigo(r)).filter((a): a is Artigo => !!a);
  if (arts.length < 2) return '';
  const papeis = b.papeis ?? arts.map((a) => a.categoria);
  const ligacoes = arts.slice(1).map((a) => s.compat.compativeis(arts[0].ref).find((r) => r.artigo.ref === a.ref) ?? s.relacoes.compradosEmConjunto(arts[0].ref).find((r) => r.artigo.ref === a.ref) ?? s.relacoes.complementos(arts[0].ref).find((r) => r.artigo.ref === a.ref));
  const total = arts.reduce((t, a) => t + (a.preco ?? 0), 0);
  const id = o.id ?? 'v9-conj';
  return `<section class="v9-conj" data-v9-conjunto aria-labelledby="${id}-t">
    <header class="v9-conj__cabeca">
      <div><p class="v9-conj__sobre">${L(packagePlus)}Complete a sua seleção ${o.demo ? seloDemo() : ''}</p><h3 class="v9-conj__t" id="${id}-t">${esc(b.titulo)}</h3><p class="v9-conj__exp">${esc(b.explicacao)}</p></div>
    </header>
    <ol class="v9-conj__eixo" role="list">
      ${arts.map((a, i) => `<li class="v9-conj__peca" style="--i:${i}">
        ${i ? `<div class="v9-conj__liga" aria-hidden="true"><span class="v9-conj__mais">${L(plus)}</span></div>` : ''}
        <label class="v9-conj__cartao">
          <input type="checkbox" class="v9-conj__check" data-v9-conj-ref="${esc(a.ref)}" data-v9-conj-preco="${a.preco ?? 0}" checked>
          <span class="v9-conj__visto" aria-hidden="true">${L(check)}</span>
          <span class="v9-conj__papel">${esc(papeis[i])}</span>
          <span class="v9-conj__img">${azulejoPeca(imgDe(a), 'v9-conj__azulejo', a.ref)}</span>
          <b class="v9-conj__ref">${esc(a.fabricante)} ${esc(a.ref)}</b>
          <span class="v9-conj__desc">${esc(a.designacao)}</span>
          <span class="v9-conj__pe">${disponibilidade(a)}${preco(a)}</span>
        </label>
        ${i && ligacoes[i - 1] ? `<div class="v9-conj__porque">${RecommendationReason(ligacoes[i - 1]!)}</div>` : i ? '' : '<div class="v9-conj__porque v9-conj__porque--base"><p class="v9-razao"><span class="v9-razao__base">O artigo de partida</span></p></div>'}
      </li>`).join('')}
    </ol>
    <footer class="v9-conj__pe-total">
      <p class="v9-conj__total" aria-live="polite"><span data-v9-conj-n>${arts.length} de ${arts.length} artigos</span><b data-v9-conj-total>${euros(total)}</b><small>sem IVA</small></p>
      <button type="button" class="btn btn--acao v9-conj__add" data-v9-conj-add>${L(cart, 'btn__icone')}<span class="btn__rotulo">Adicionar os selecionados</span></button>
    </footer>
  </section>`;
}

/* ---------- SmartSearch: a pesquisa, ao centro ---------- */
export function SmartSearch(o: { id?: string; exemplos: string[] }): string {
  const id = o.id ?? 'v9-q';
  return `<div class="v9-pesq" data-v9-pesq>
    <form class="v9-pesq__caixa" role="search" data-v9-pesq-form>
      <label class="sr-only" for="${id}">Pesquisar peças</label>
      ${L(search, 'v9-pesq__lupa')}
      <input id="${id}" class="v9-pesq__campo" type="search" autocomplete="off" spellcheck="false" enterkeyhint="search"
        role="combobox" aria-expanded="false" aria-controls="${id}-lista" aria-autocomplete="list" aria-describedby="${id}-dica" data-v9-pesq-campo
        placeholder="Referência, matrícula, designação ou marca">
      <span class="v9-pesq__exemplo" aria-hidden="true" data-v9-exemplos="${esc(JSON.stringify(o.exemplos))}"><span data-v9-exemplo>${esc(o.exemplos[0])}</span></span>
      <kbd class="v9-pesq__kbd" aria-hidden="true">/</kbd>
      <button type="submit" class="btn btn--acao v9-pesq__ir">${L(arrowRight, 'btn__icone')}<span class="btn__rotulo">Pesquisar</span></button>
    </form>
    <p class="sr-only" id="${id}-dica">Escreva para ver produtos, categorias, equipamentos e pesquisas recentes. Setas para escolher, Enter para abrir.</p>
    <div class="v9-pesq__lista" id="${id}-lista" role="listbox" aria-label="Sugestões de pesquisa" data-v9-pesq-lista hidden></div>
    <p class="v9-pesq__ajuda"><button type="button" class="v9-ajuda" data-v9-ajuda>${MARCA_BOT}<span>Precisa de ajuda a encontrar uma peça?</span></button></p>
  </div>`;
}

/* ---------- PartsAssistant: o botão flutuante e o painel lateral ---------- */
export const ACOES_BOT: [string, string][] = [
  ['encontrar', 'Encontrar uma peça'], ['equivalente', 'Referência equivalente'], ['compativeis', 'Peças compatíveis'],
  ['disponibilidade', 'Consultar disponibilidade'], ['encomenda', 'Consultar uma encomenda'], ['alternativa', 'Encontrar uma alternativa'], ['apoio', 'Apoio técnico ou comercial'],
];
/** (2 dez.) com um equipamento no contexto (Garagem V9), as ações rápidas passam a ser estas */
export const ACOES_EQUIP: [string, string][] = [
  ['eq-pecas', 'Peças para este equipamento'], ['equivalente', 'Componente equivalente'], ['disponibilidade', 'Consultar disponibilidade'],
  ['eq-complementares', 'Componentes complementares'], ['eq-compras', 'Compras anteriores'], ['apoio', 'Pedir apoio técnico'],
];
/** (2 dez.) com um pedido no contexto (Pedidos V9) */
export const ACOES_PED: [string, string][] = [
  ['o-onde', 'Onde está o meu pedido?'], ['o-pendentes', 'Que artigos ainda estão pendentes?'], ['o-entrega', 'Quando está prevista a entrega?'],
  ['o-alternativas', 'Existem alternativas disponíveis?'], ['o-repetir', 'Quero repetir esta encomenda'], ['o-guia', 'Onde está a guia de remessa?'], ['apoio', 'Falar com a equipa comercial'],
];
/** (2 dez.) com o catálogo no contexto (Catálogo V9) */
export const ACOES_CAT: [string, string][] = [
  ['c-escolher', 'Ajude-me a escolher um produto desta família'], ['c-gamas', 'Qual a diferença entre estas gamas?'], ['c-complementos', 'Que componentes complementam esta montagem?'],
  ['c-alternativas', 'Existem alternativas noutras marcas?'], ['c-equip', 'Que produtos servem o meu equipamento?'], ['apoio', 'Preciso de apoio técnico'],
];
/** (2 dez.) com uma pesquisa no contexto (Pesquisar peças V9) */
export const ACOES_PESQ: [string, string][] = [
  ['p-encontrar', 'Ajude-me a encontrar esta peça'], ['equivalente', 'Encontrar uma referência equivalente'], ['p-diferencas', 'Explicar as diferenças entre estes artigos'],
  ['p-alternativa', 'Encontrar uma alternativa disponível'], ['p-complementares', 'Procurar componentes complementares'], ['apoio', 'Pedir apoio técnico'],
];
export function PartsAssistant(): string {
  return `<div class="v9-bot" data-v9-bot data-estado="fechado">
    <aside class="v9-bot__painel" id="v9-bot-painel" aria-labelledby="v9-bot-t" data-v9-bot-painel hidden>
      <div class="v9-bot__puxar" role="separator" aria-orientation="vertical" aria-label="Largura do painel" aria-valuemin="340" aria-valuemax="720" aria-valuenow="400" tabindex="0" data-v9-bot-puxar>${L(gripVertical)}</div>
      <header class="v9-bot__topo">
        <span class="v9-bot__selo" aria-hidden="true">${MARCA_BOT}</span>
        <div class="v9-bot__nome"><h2 id="v9-bot-t">Bot Peça a Peça</h2><p>Especialista em componentes · responde com os dados da sua conta</p></div>
        <button type="button" class="v9-bot__icone" data-v9-bot-nova title="Nova conversa" aria-label="Nova conversa">${L(rotate)}</button>
        <button type="button" class="v9-bot__icone" data-v9-bot-min title="Minimizar (Esc)" aria-label="Minimizar a conversa">${L(minimize)}</button>
      </header>
      <div class="v9-bot__ctx" data-v9-bot-ctx hidden><span class="v9-bot__ctx-t">A consultar: <b data-v9-ctx-t></b></span>
        <label class="sr-only" for="v9-ctx-mudar">Mudar o equipamento</label><select id="v9-ctx-mudar" class="v9-bot__ctx-mudar" data-v9-ctx-mudar></select>
        <button type="button" class="v9-bot__ctx-x" data-v9-ctx-tirar aria-label="Tirar o contexto">${L(x)}</button></div>
      <ol class="v9-bot__conversa" data-v9-bot-conversa aria-live="polite" aria-relevant="additions"></ol>
      <div class="v9-bot__acoes" data-v9-bot-acoes role="group" aria-label="O que posso fazer">${ACOES_BOT.map(([k, t]) => `<button type="button" data-v9-bot-acao="${k}">${t}</button>`).join('')}</div>
      <form class="v9-bot__form" data-v9-bot-form><label class="sr-only" for="v9-bot-q">Mensagem</label><input id="v9-bot-q" autocomplete="off" placeholder="Referência, equipamento ou pergunta" data-v9-bot-q><button type="submit" class="btn btn--acao v9-bot__enviar" aria-label="Enviar">${L(send, 'btn__icone')}<span class="btn__rotulo">Enviar</span></button></form>
    </aside>
    <div class="v9-bot__nudge" data-v9-nudge role="status" hidden></div>
    <button type="button" class="v9-bot__fab" data-v9-bot-fab aria-expanded="false" aria-controls="v9-bot-painel">${MARCA_BOT}<span class="v9-bot__fab-t" data-v9-bot-fab-t>Bot Peça a Peça</span><span class="v9-bot__ponto" aria-hidden="true"></span></button>
  </div>`;
}
