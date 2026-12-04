/* =========================================================
   ROMAFE IDENTITY — 03 · Onde queres trabalhar? v3 (4 dez. 2026)
   Ela: «preciso depois do login um screen que me permita escolher se quero ir para a app do pick ou para a app do
   peça a peça» — «algo simples e bem ROMAFE». Só as duas: o nome ROMAFE com o risco laranja, a saudação, dois
   cartões grandes (o rolamento do Peça A Peça, o leitor da Pick), onde cada uma corre (computador, PDA) e «Entrar».
   (4 dez.) ela: a Pick chama-se PartPicker e também corre no computador: sai o «No computador / No PDA».
   (4 dez.) ela: «não com o nome dos portais, mais Automotive e Indústria»: Automotive abre o Peça A Peça, Indústria o PartPicker.
   Abre como os cartões da v2 (data-id-abrir, comportamento/identidade.ts). CSS: css/escolher.css.
   ========================================================= */
import { L } from '../goparts/portal/inicio-espaco';
import arrowRight from 'lucide-static/icons/arrow-right.svg?raw';
import scanBarcode from 'lucide-static/icons/scan-barcode.svg?raw';
import monitor from 'lucide-static/icons/monitor.svg?raw';
import smartphone from 'lucide-static/icons/smartphone.svg?raw';
import logOut from 'lucide-static/icons/log-out.svg?raw';
import phone from 'lucide-static/icons/phone.svg?raw';
import { CORREIO } from './ecras';

/** o rolamento visto de frente (anel, gaiola, esferas): a marca do Peça A Peça */
const ROLAMENTO = `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><circle cx="16" cy="16" r="13" stroke="currentColor" stroke-width="2.2"/><circle cx="16" cy="16" r="5.2" stroke="currentColor" stroke-width="2.2"/><g fill="currentColor">${Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return `<circle cx="${(16 + Math.cos(a) * 9.1).toFixed(2)}" cy="${(16 + Math.sin(a) * 9.1).toFixed(2)}" r="1.75"/>`; }).join('')}</g></svg>`;

type Opcao = { id: string; nome: string; desc: string; marca: string; onde: string; ondeIc: string; pagina: string };
const OPCOES: Opcao[] = [
  { id: 'pecaapeca', nome: 'Automotive', desc: 'Peças para oficinas e frotas: pesquisa, pedidos, guias e faturas.', marca: ROLAMENTO, onde: 'No computador', ondeIc: monitor, pagina: 'peca-a-peca/#ecra=abertura' },
  { id: 'pick', nome: 'Indústria', desc: 'Rolamentos e transmissão para a indústria: picking, arrumação e expedição.', marca: L(scanBarcode), onde: 'No PDA', ondeIc: smartphone, pagina: 'mobile/#ecra=abertura' },
];

const cartao = (o: Opcao, i: number) => `<li style="--i:${i}"><button type="button" class="id-esc__app" data-app="${o.id}" data-id-abrir="${o.pagina}">
    <span class="id-esc__marca" aria-hidden="true">${o.marca}</span>
    <span class="id-esc__nome">${o.nome}</span>
    <span class="id-esc__desc">${o.desc}</span>
    <span class="id-esc__pe"><span class="id-app__abrir id-esc__ir">Entrar${L(arrowRight)}</span></span>
  </button></li>`;

export function escolher(): string {
  return `<div class="id id-esc" data-id="escolher">
  <header class="id-esc__topo">
    <span class="romafe id-esc__romafe">ROMAFE</span>
    <div class="id-esc__eu"><span class="id-esc__inicial" aria-hidden="true">RM</span><span class="id-esc__quem"><b>Rui Matos</b><small>${CORREIO}</small></span><button type="button" class="id-esc__sair" data-ir="entrada" data-id-sair>${L(logOut)}Sair</button></div>
  </header>
  <main class="id-esc__meio">
    <p class="id-esc__ola">Olá, Rui</p>
    <h1 class="id-esc__titulo">Onde vais trabalhar hoje?</h1>
    <ul class="id-esc__apps" role="list" aria-label="As tuas aplicações">${OPCOES.map(cartao).join('')}</ul>
    <!-- (4 dez.) sem o «Abrir sempre a mesma aplicação neste computador»: não é preciso -->
  </main>
  <!-- (4 dez.) ela: «coloca uma animação a passear»: um rolamento ROMAFE a rolar pela linha do fundo e uma luz azul a passear por trás dos cartões -->
  <div class="id-esc__passeio" aria-hidden="true"><span class="id-esc__luz"></span><span class="id-esc__linha"></span><span class="id-esc__roda"><span class="id-esc__gira">${ROLAMENTO}</span></span></div>
  <footer class="id-esc__rodape"><span>2026 © Romafe SA</span><a href="tel:+351226158300">${L(phone)}+351 226 158 300</a></footer>
</div>`;
}
