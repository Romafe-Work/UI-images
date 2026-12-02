/* =========================================================
   PEÇA A PEÇA — processos agilizados nos documentos (2 dez. 2026)
   Ela: «pensa na questão da IA, de processos agilizados». Os «Próximos passos» do painel de detalhe dos quatro
   ecrãs de documentos (Pedidos, Guias, Faturas, Devoluções). Cada botão faz o que diz:
   - «Encomendar outra vez»: põe no carrinho os artigos que existem no catálogo online, com as mesmas quantidades
     (os que não existem ficam de fora e o botão diz quantos são);
   - «Devolver artigos»: abre a Nova devolução já nesta guia, no passo dos artigos (só se há artigos elegíveis);
   - «Perguntar ao assistente»: fecha o painel e faz a pergunta sobre este documento ao assistente.
   O comportamento está em comportamento/historico.ts (data-hx-encomendar, data-hx-devolver, data-hx-perguntar).
   ========================================================= */
import { L } from './inicio-espaco';
import { esc } from './historico';
import { REFERENCIAS } from './catalogo-dados';
import { elegiveis } from './devolucoes-v2';
import repeat from 'lucide-static/icons/repeat.svg?raw';
import undo from 'lucide-static/icons/undo-2.svg?raw';
import bot from 'lucide-static/icons/bot-message-square.svg?raw';

/** sem acentos, minúsculas, só letras e algarismos: «VKMV 6PK1873» → «vkmv6pk1873» */
export const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** As linhas [quantidade, descrição] que o catálogo online tem: a referência mais longa que aparece na descrição
    («VKMV 6PK1873» ganha a «6PK1873»). */
export function noCatalogo(linhas: [number, string][]): { ref: string; qtd: number }[] {
  const refs = [...REFERENCIAS].sort((a, b) => b[2].length - a[2].length);
  const out = new Map<string, number>();
  linhas.filter(([q]) => q > 0).forEach(([q, d]) => {
    const r = refs.find((x) => norm(d).includes(norm(x[2])));
    if (r) out.set(r[2], (out.get(r[2]) ?? 0) + q);
  });
  return [...out].map(([ref, qtd]) => ({ ref, qtd }));
}

const botao = (attrs: string, icone: string, rotulo: string, nota = '') =>
  `<button type="button" class="btn btn--acao hx__passo" ${attrs}>${L(icone, 'btn__icone')}<span class="btn__rotulo">${rotulo}${nota ? `<small>${nota}</small>` : ''}</span></button>`;

export function passoEncomendar(linhas: [number, string][]): string {
  const ok = noCatalogo(linhas), n = linhas.filter(([q]) => q > 0).length;
  if (!ok.length) return '';
  const fora = n - ok.length;
  return botao(`data-hx-encomendar="${esc(JSON.stringify(ok))}"`, repeat, 'Encomendar outra vez',
    fora > 0 ? `${ok.length} de ${n} artigos estão no catálogo online` : `${ok.length} ${ok.length === 1 ? 'artigo' : 'artigos'} para o carrinho`);
}
export function passoDevolver(guia: string): string {
  const e = elegiveis(guia);
  return e.length ? botao(`data-hx-devolver="${esc(guia)}"`, undo, 'Devolver artigos', `${e.length} ${e.length === 1 ? 'artigo elegível' : 'artigos elegíveis'}`) : '';
}
export const passoPerguntar = (pergunta: string) => botao(`data-hx-perguntar="${esc(pergunta)}"`, bot, 'Perguntar ao assistente', esc(pergunta));
