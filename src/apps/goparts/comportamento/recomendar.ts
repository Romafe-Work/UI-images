/* =========================================================
   PEÇA A PEÇA — comportamento das recomendações (2 dez. 2026)
   Ver portal/recomendar.ts.
   - «Adicionar» de um cartão e «Adicionar o conjunto» põem no carrinho (carrinho.ts) e o botão diz que ficou.
   - O BALÃO DO BOT: depois de um «Adicionar» em qualquer sítio do portal, o bot mostra por cima do seu botão a
     peça que vai junto e porquê, com «Adicionar» e «Mais sugestões» (abre o bot com a pergunta). Uma vez por
     referência e por sessão; não aparece quando o que se adicionou já veio de uma recomendação, nem com o painel
     do bot aberto (aí a sugestão entra na conversa). Fecha com ×, com Esc, ou sozinho aos 12 s (para enquanto o
     rato ou o foco estiverem nele).
   ========================================================= */
import * as carrinho from './carrinho';
import { recomendacoes, nomeCurto } from '../portal/recomendar';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const VISTOS = 'goparts:rec:vistos';
let deRecomendacao = false;
let relogio = 0;

function visto(ref: string): boolean {
  try { const v = JSON.parse(sessionStorage.getItem(VISTOS) || '[]') as string[]; if (v.includes(ref)) return true; sessionStorage.setItem(VISTOS, JSON.stringify([...v, ref])); } catch { /* nada */ }
  return false;
}

async function adicionar(refs: string[], b: HTMLElement): Promise<void> {
  const r = b.querySelector('.btn__rotulo'), antes = r?.innerHTML ?? b.innerHTML;
  (b as HTMLButtonElement).disabled = true;
  deRecomendacao = true; const p = Promise.all(refs.map((x) => carrinho.adicionar(x, 1))); deRecomendacao = false;
  const oks = await p, n = oks.filter(Boolean).length;
  if (r) r.textContent = n ? (refs.length > 1 ? `${n} no carrinho` : 'No carrinho') : antes; else b.textContent = n ? 'No carrinho ✓' : antes;
  (b as HTMLButtonElement).disabled = !!n;
}

function fecharBalao(): void {
  window.clearTimeout(relogio);
  const b = document.querySelector<HTMLElement>('.bot__balao'); if (!b) return;
  b.classList.add('is-a-sair'); window.setTimeout(() => b.remove(), 160);
}
function armarRelogio(b: HTMLElement): void {
  window.clearTimeout(relogio); relogio = window.setTimeout(() => { if (!b.matches(':hover, :focus-within')) fecharBalao(); else armarRelogio(b); }, 12000);
}

function balao(ref: string): void {
  const bot = document.querySelector<HTMLElement>('.bot'); if (!bot) return;
  const rs = recomendacoes(ref, carrinho.todas().map((l) => l.ref).filter((x) => x !== ref)); if (!rs.length) return;
  const q = rs[0], r = carrinho.referencia(ref)!;
  const painel = bot.querySelector<HTMLElement>('.bot__painel');
  /* com o painel aberto, a sugestão entra na conversa */
  if (painel && !painel.hidden) {
    const c = bot.querySelector('[data-bot-conversa]')!;
    c.insertAdjacentHTML('beforeend', `<li class="bot__msg">Pôs <b>${esc(r[1])} ${esc(r[2])}</b> no carrinho. ${q.fonte === 'trabalho' ? 'Vai junto' : 'Outras oficinas também levaram'}: <b>${esc(nomeCurto(q.r))}</b> — ${esc(q.porque)} <button type="button" class="bot__ir" data-rec-adicionar="${esc(q.r[2])}" data-rec-origem="bot">Adicionar ›</button></li>`);
    c.scrollTop = c.scrollHeight; return;
  }
  bot.querySelector('.bot__balao')?.remove();
  bot.insertAdjacentHTML('afterbegin', `<section class="bot__balao" role="status" aria-label="Sugestão do assistente">
    <button type="button" class="bot__balao-x" data-rec-fechar aria-label="Fechar a sugestão"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
    <p class="bot__balao-de">${q.r === r ? 'E o do outro lado?' : q.fonte === 'trabalho' ? `Vai junto com ${esc(r[1])} ${esc(r[2])}` : `Quem leva ${esc(r[1])} ${esc(r[2])} também leva`}</p>
    <p class="bot__balao-peca"><b>${esc(q.r[1])} ${esc(q.r[2])}</b><span>${esc(q.r[0])}</span></p>
    <p class="bot__balao-porque">${esc(q.porque)}</p>
    <div class="bot__balao-b"><button type="button" class="btn btn--acao btn--sm" data-rec-adicionar="${esc(q.r[2])}" data-rec-origem="balao"><svg class="btn__icone" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-lucide="shopping-cart"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg><span class="btn__rotulo">Adicionar</span></button>
      <button type="button" class="btn btn--ghost btn--sm" data-rec-mais="${esc(ref)}"><svg class="btn__icone" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-lucide="message-square-text"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M13 8H7M17 12H7"/></svg><span class="btn__rotulo">Mais sugestões</span></button></div>
  </section>`);
  armarRelogio(bot.querySelector<HTMLElement>('.bot__balao')!);
}

export function iniciar(): void {
  window.addEventListener('carrinho:adicionado', (ev) => {
    /* nem quando veio de uma recomendação, nem com um painel modal aberto (o «Encomendar outra vez» de um
       documento põe vários de uma vez: não é a altura de sugerir) */
    if (deRecomendacao || document.querySelector('dialog[open]')) return;
    const ref = (ev as CustomEvent<{ ref: string }>).detail.ref;
    if (visto(ref)) return;
    window.setTimeout(() => balao(ref), 700); /* depois de a peça voar para o carrinho */
  });
  document.addEventListener('click', (ev) => {
    const t = ev.target as HTMLElement; let b: HTMLElement | null;
    if ((b = t.closest('[data-rec-adicionar]'))) { void adicionar([b.dataset.recAdicionar!], b); if (b.closest('.bot__balao')) window.setTimeout(fecharBalao, 1200); return; }
    if ((b = t.closest('[data-rec-conjunto]'))) { void adicionar(b.dataset.recConjunto!.split('|'), b); return; }
    if (t.closest('[data-rec-fechar]')) { fecharBalao(); return; }
    if ((b = t.closest('[data-rec-mais]'))) { const ref = b.dataset.recMais!; fecharBalao(); window.dispatchEvent(new CustomEvent('assistente:perguntar', { detail: `O que levo com o ${ref}?` })); }
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && document.querySelector('.bot__balao')) fecharBalao(); });
}
