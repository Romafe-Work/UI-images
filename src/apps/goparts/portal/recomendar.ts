/* =========================================================
   PEÇA A PEÇA — recomendações de compra (2 dez. 2026)
   Do chefe, por ela: «o bot vai entrar no Peça A Peça… aquela cena das sugestões de comprei uma peça e aparece
   recomendações do género "as pessoas também compram" ou "compre juntamente esta peça porquê"».
   Duas fontes, sempre com o motivo à vista:
   - TRABALHO («Compre juntamente»): peças que saem na mesma desmontagem, com o porquê escrito como ao balcão.
     Regras por grupo de montagem; prefere a mesma marca e o que há em stock.
   - OUTROS («Outras oficinas também levaram»): o que vai nas mesmas encomendas, com a percentagem. Os números
     abaixo são DE EXEMPLO; em produção vêm das encomendas de todas as oficinas (o serviço de recomendações,
     que também alimenta o bot).
   Onde aparecem: a ficha da peça (catalogo-v5.ts), o balão do bot depois de «Adicionar» e o carrinho
   (comportamento/recomendar.ts), e as respostas do bot (comportamento/sugestoes.ts).
   ========================================================= */
import { REFERENCIAS, type Referencia } from './catalogo-dados';
import { L } from './catalogo-v3';
import cart from 'lucide-static/icons/shopping-cart.svg?raw';
import wrench from 'lucide-static/icons/wrench.svg?raw';
import users from 'lucide-static/icons/users.svg?raw';
import packagePlus from 'lucide-static/icons/package-plus.svg?raw';
import listPlus from 'lucide-static/icons/list-plus.svg?raw';

export type Fonte = 'trabalho' | 'outros';
export interface Recomendacao { r: Referencia; qtd: number; fonte: Fonte; porque: string; pct?: number }

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const liquido = (r: Referencia) => Math.round(r[4] * (1 - r[5] / 100) * 100) / 100;
const euros = (n: number) => `${n.toFixed(2).replace('.', ',')} €`;
const stock = (r: Referencia) => r[6] + r[7];

/** grupo → [grupo que vai junto (ou «mesma» para o par do outro lado), porquê] */
const TRABALHO: Record<string, [string, string]> = {
  'Kit de distribuição': ['Bomba de água', 'Em muitos motores a bomba é movida pela correia de distribuição: troca-se na mesma desmontagem, sem pagar a mão-de-obra duas vezes.'],
  'Bomba de água': ['Kit de distribuição', 'Se a bomba é movida pela distribuição, a correia e os rolos saem na mesma desmontagem: troca-se o kit de uma vez.'],
  'Correia de acessórios': ['Tensor da correia', 'O tensor gasta-se com a correia: uma correia nova num tensor cansado dura menos e pode chiar.'],
  'Tensor da correia': ['Correia de acessórios', 'Com o tensor desmontado a correia sai de qualquer forma: é a altura de a trocar.'],
  'Rolamento de roda': ['mesma', 'Os rolamentos do mesmo eixo trocam-se aos pares: o do outro lado tem os mesmos quilómetros.'],
  'Homocinética': ['Rolamento de roda', 'Com o cubo desmontado para a homocinética, o rolamento da roda fica à mão.'],
};
/** DE EXEMPLO: referência → [referência levada na mesma encomenda, % das encomendas] */
const OUTROS: Record<string, [string, number][]> = {
  'VKBA 6556': [['VKBA 6557', 22], ['VKJA 5446', 14]],
  'VKBA 6557': [['VKBA 6556', 26]],
  '713 6497 00': [['VKJA 5446', 12]],
  'VKMC 01250-2': [['VKMV 6PK1873', 35], ['VKM 38236', 31]],
  '530 0089 10': [['6PK1873', 18], ['VKM 38236', 16]],
  'K015569XS': [['6PK1873', 29]],
  'VKPC 88618': [['VKMV 6PK1873', 27]],
  '538 0001 10': [['6PK1873', 21]],
  'VKMV 6PK1873': [['VKPC 88618', 19]],
  '6PK1873': [['K015569XS', 15]],
  'VKM 38236': [['VKPC 88618', 17]],
  'VKJA 5446': [['VKBA 6556', 24]],
};

/** A melhor do grupo para ir com `r`: a mesma marca, depois a que há em stock, depois a mais barata. */
function melhorDe(grupo: string, r: Referencia): Referencia | undefined {
  return REFERENCIAS.filter((x) => x[0] === grupo && x !== r)
    .sort((a, b) => Number(b[1] === r[1]) - Number(a[1] === r[1]) || Number(stock(b) > 0) - Number(stock(a) > 0) || liquido(a) - liquido(b))[0];
}

/** As recomendações para uma referência (sem as que já estão em `ja`). No máximo uma de trabalho e duas de outros. */
export function recomendacoes(ref: string, ja: string[] = []): Recomendacao[] {
  const r = REFERENCIAS.find((x) => x[2] === ref); if (!r) return [];
  const out: Recomendacao[] = [];
  const t = TRABALHO[r[0]];
  if (t) {
    const alvo = t[0] === 'mesma' ? r : melhorDe(t[0], r);
    if (alvo && (t[0] === 'mesma' || !ja.includes(alvo[2]))) out.push({ r: alvo, qtd: 1, fonte: 'trabalho', porque: t[1] });
  }
  (OUTROS[ref] ?? []).forEach(([x, pct]) => {
    const o = REFERENCIAS.find((y) => y[2] === x);
    if (o && !ja.includes(x) && !out.some((q) => q.r === o)) out.push({ r: o, qtd: 1, fonte: 'outros', pct, porque: `Vai em ${pct} % das encomendas com a ${r[1]} ${r[2]}.` });
  });
  return out.slice(0, 3);
}

/** Para o carrinho: o que falta ao conjunto do que lá está (só «trabalho», sem pares nem o que já lá está). */
export function paraCompletar(refs: string[]): (Recomendacao & { de: Referencia })[] {
  const vistos = new Set<string>();
  return refs.flatMap((ref) => {
    const de = REFERENCIAS.find((x) => x[2] === ref)!;
    return recomendacoes(ref, refs).filter((q) => q.fonte === 'trabalho' && q.r !== de).map((q) => ({ ...q, de }));
  }).filter((q) => !vistos.has(q.r[2]) && vistos.add(q.r[2])).slice(0, 2);
}

const nomeCurto = (r: Referencia) => `${r[0].charAt(0).toLowerCase()}${r[0].slice(1)} ${r[1]} ${r[2]}`;
export { nomeCurto };

/** Um cartão: a peça (abre a ficha), o porquê, o preço, a disponibilidade e «Adicionar». */
export function cartao(q: Recomendacao, origem: string, destino: 'carrinho' | 'lista' = 'carrinho'): string {
  const s = stock(q.r);
  return `<li class="rec__c rec__c--${q.fonte}">
    <button type="button" class="rec__peca" data-sg-ficha="${esc(q.r[2])}" data-sg-fab="${esc(q.r[1])}"><small>${q.r[2] === origem ? 'O mesmo, para o outro lado' : `${esc(q.r[1])} · ${esc(q.r[0])}`}</small><b>${esc(q.r[2])}</b></button>
    <p class="rec__porque">${q.fonte === 'trabalho' ? L(wrench) : L(users)}<span>${esc(q.porque)}</span></p>
    <p class="rec__fim"><b>${euros(liquido(q.r))}</b><span class="rec__disp rec__disp--${s ? (q.r[6] ? 'ok' : 'pouco') : 'sem'}">${q.r[6] ? 'Porto · hoje' : q.r[7] ? 'Sacavém · amanhã' : 'Por encomenda'}</span></p>
    ${destino === 'lista' ? `<button type="button" class="btn btn--acao btn--sm rec__add" data-rec-lista="${esc(q.r[2])}">${L(listPlus, 'btn__icone')}<span class="btn__rotulo">Pôr na lista</span></button>`
      : `<button type="button" class="btn btn--acao btn--sm rec__add" data-rec-adicionar="${esc(q.r[2])}" data-rec-origem="${esc(origem)}">${L(cart, 'btn__icone')}<span class="btn__rotulo">Adicionar</span></button>`}
  </li>`;
}

/** A secção da ficha da peça: «Compre juntamente» (com o conjunto) e «Outras oficinas também levaram». */
export function fichaHtml(ref: string): string {
  const rs = recomendacoes(ref); if (!rs.length) return '';
  const trab = rs.filter((q) => q.fonte === 'trabalho'), outros = rs.filter((q) => q.fonte === 'outros');
  const r = REFERENCIAS.find((x) => x[2] === ref)!;
  const conj = trab.filter((q) => q.r !== r), soma = liquido(r) + conj.reduce((s, q) => s + liquido(q.r), 0);
  return `<section class="rec rec--ficha" aria-label="Recomendações para ${esc(ref)}">
    ${trab.length ? `<div class="rec__grupo"><h2 class="rec__t">${L(wrench)}Compre juntamente</h2><ul class="rec__lista">${trab.map((q) => cartao(q, ref)).join('')}</ul>
      ${conj.length ? `<p class="rec__conj"><span>As ${conj.length + 1} peças do trabalho: <b>${euros(soma)}</b> sem IVA</span><button type="button" class="btn btn--acao btn--sm" data-rec-conjunto="${esc([ref, ...conj.map((q) => q.r[2])].join('|'))}">${L(packagePlus, 'btn__icone')}<span class="btn__rotulo">Adicionar o conjunto</span></button></p>` : ''}</div>` : ''}
    ${outros.length ? `<div class="rec__grupo"><h2 class="rec__t">${L(users)}Outras oficinas também levaram</h2><ul class="rec__lista">${outros.map((q) => cartao(q, ref)).join('')}</ul></div>` : ''}
  </section>`;
}

/** (2 dez.) Para o Início: o que outras oficinas levam com as peças que esta oficina já pediu (sem o que já pediu
    e sem os pares, que no Início não fazem sentido). Cada uma diz de que pedido vem. */
export function paraSi(pedidos: { num: string; artigos: [number, number, string, number][] }[], n = 3): (Recomendacao & { pedido: string })[] {
  const ja = new Map<string, string>();
  pedidos.forEach((p) => p.artigos.forEach(([, , d]) => { const r = [...REFERENCIAS].sort((a, b) => b[2].length - a[2].length).find((x) => d.replace(/\s/g, '').includes(x[2].replace(/\s/g, ''))); if (r && !ja.has(r[2])) ja.set(r[2], p.num); }));
  const vistos = new Set<string>();
  return [...ja].flatMap(([ref, pedido]) => recomendacoes(ref, [...ja.keys()]).filter((q) => q.r[2] !== ref).map((q) => ({ ...q, pedido, porque: `${q.porque.replace(/\.$/, '')} — pediu-a no ${pedido}.` })))
    .sort((a, b) => (b.pct ?? 50) - (a.pct ?? 50))
    .filter((q) => !vistos.has(q.r[2]) && vistos.add(q.r[2])).slice(0, n);
}
export function inicioHtml(pedidos: Parameters<typeof paraSi>[0]): string {
  const qs = paraSi(pedidos, 8); if (!qs.length) return '';
  /* (2 dez.) ela: «quero scroll como em cima» — a mesma faixa que anda sozinha de «As mais compradas pelo cliente»
     (css/montra.css, .mt__faixa: para com o rato, o foco ou «reduzir movimento»). Cada metade da pista tem pelo menos
     seis cartões, para a volta não deixar buraco; a segunda metade é a cópia, escondida dos leitores de ecrã. */
  const meia = Array.from({ length: Math.ceil(6 / qs.length) }, () => qs).flat();
  const faixa = meia.map((q) => cartao(q, q.pedido)).join(''), copia = faixa.replace(/<li class="rec__c/g, '<li aria-hidden="true" inert class="rec__c');
  return `<section class="mt__sec rec rec--largo rec--inicio" aria-labelledby="mt-rec-t"><header class="mt__sec-cabeca"><div><h2 class="mt__sec-t" id="mt-rec-t">Quem pede o que pede, também leva.</h2><p class="mt__sec-sub">${L(users)}Das encomendas de outras oficinas, a partir das peças dos seus pedidos</p></div></header>
    <div class="mt__faixa" tabindex="0" aria-label="Quem pede o que pede, também leva; passa sozinha, para com o rato ou o foco"><ul class="mt__faixa-pista rec__pista" role="list">${faixa}${copia}</ul></div></section>`;
}
