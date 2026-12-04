/* =========================================================
   PEÇA A PEÇA — 15 · Minha lista V9 (4 dez. 2026)
   Ela: «coloca informação técnica e minha lista de acordo à ui dos outros screens, catálogo, pedidos,...». A v2 (o
   editor, portal/lista.ts) fica disponível e é para lá que «Editar a lista» e «Nova lista» levam. A V9 é a porta de
   entrada das listas, com a mesma linguagem dos Pedidos V9 e dos documentos V9 (mesmas classes o9-, g9-, d9-, v9-):
   - quatro indicadores numa linha (rascunho, guardadas, enviadas, a precisar de atenção), cada um é um filtro;
     «atenção» = uma lista com uma peça sem preço ou sem stock no Porto e em Sacavém;
   - pesquisa (nome, n.º, veículo, referência, marca), Lista ou Blocos, exportação CSV;
   - a lista num painel largo à direita: Resumo, Peças, Mão-de-obra e custos, Valores (base, IVA 23 %, total — as
     contas da v2, contas() de portal/lista.ts); «Editar a lista», «Pôr as peças no carrinho», «Duplicar» e
     «Enviar orçamento»;
   - o Bot Peça a Peça, como nos Pedidos V9.
   DADOS: as listas do protótipo (LISTAS, portal/lista.ts), só lidas; nada inventado. Comportamento:
   comportamento/lista-v9.ts. CSS: css/lista-v9.css (só o que não existe nos outros V9).
   ========================================================= */
import { LISTAS, contas, totalPeca, totalMao, ESTADO_NOME, type Lista, type Peca, type EstadoDaLista } from '../lista';
import { silhueta } from '../carros';
import { azulejoPeca } from '../pecas-img';
import { PartsAssistant, esc, euros, L, ICONES } from './componentes';
import { saidaTexto } from './servicos';
import list from 'lucide-static/icons/list.svg?raw';
import layoutGrid from 'lucide-static/icons/layout-grid.svg?raw';
import download from 'lucide-static/icons/download.svg?raw';
import alert from 'lucide-static/icons/triangle-alert.svg?raw';
import pencil from 'lucide-static/icons/pencil-line.svg?raw';
import save from 'lucide-static/icons/save.svg?raw';
import send from 'lucide-static/icons/send.svg?raw';
import copy from 'lucide-static/icons/copy.svg?raw';
import filePlus from 'lucide-static/icons/file-plus.svg?raw';
import fileText from 'lucide-static/icons/file-text.svg?raw';
import clipboard from 'lucide-static/icons/clipboard-list.svg?raw';
import chevronDown from 'lucide-static/icons/chevron-down.svg?raw';
import receipt from 'lucide-static/icons/receipt.svg?raw';
import note from 'lucide-static/icons/sticky-note.svg?raw';
import x from 'lucide-static/icons/x.svg?raw';
import pkg from 'lucide-static/icons/package.svg?raw';

/* ---------- o modelo: as listas da v2, com o que a V9 precisa de saber ---------- */
export type EstadoL9 = Exclude<EstadoDaLista, 'nova'>;
export const EST_L9: Record<EstadoL9, { nome: string; ic: string; tom: 'neutro' | 'ok' | 'atencao' | '' }> = {
  rascunho: { nome: ESTADO_NOME.rascunho, ic: pencil, tom: 'neutro' }, guardada: { nome: ESTADO_NOME.guardada, ic: save, tom: '' }, enviada: { nome: ESTADO_NOME.enviada, ic: send, tom: 'ok' },
};
const semStock = (p: Peca) => p.porto !== undefined && p.sacavem !== undefined && p.porto + p.sacavem === 0;
/** O que a lista tem por resolver (só o que os dados dizem): peças sem preço, peças sem stock. */
export function atencaoDe(l: Lista): string {
  const sp = l.pecas.filter((p) => p.pvp === null), ss = l.pecas.filter(semStock);
  return [sp.length ? `${sp.length === 1 ? 'Uma peça' : `${sp.length} peças`} sem preço (${sp.map((p) => p.ref).join(', ')})` : '', ss.length ? `${ss.length === 1 ? 'Uma peça' : `${ss.length} peças`} sem stock (${ss.map((p) => p.ref).join(', ')})` : ''].filter(Boolean).join(' · ');
}
export const listas = (): Lista[] => LISTAS.filter((l) => l.estado !== 'nova');
export const listaV9 = (id: string) => listas().find((l) => l.id === id);
const plural = (n: number, um: string, mais: string) => `${n} ${n === 1 ? um : mais}`;
export const nArtigos = (l: Lista) => l.pecas.length + l.mao.length + l.custos.length;
/** O total com IVA, ou «—» sem nada com preço (nunca 0,00 € de uma peça sem preço). */
export function totalTxt(l: Lista): string { const c = contas(l); return !nArtigos(l) || (c.nPecas && c.semPreco.length === c.nPecas && !c.nMao && !c.nCustos) ? '—' : euros(c.total); }
export const maoLiq = (l: Lista) => l.mao.reduce((s, m) => s + totalMao(m), 0);

/* ---------- pesquisa e filtros ---------- */
export type FiltrosL = { q: string; estado: '' | EstadoL9 | 'atencao'; vista: 'lista' | 'blocos' };
export const FILTROS_L0 = (): FiltrosL => ({ q: '', estado: '', vista: 'lista' });
const nrm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
export function filtrarL(f: FiltrosL): Lista[] {
  const q = nrm(f.q);
  return listas().filter((l) => {
    if (f.estado === 'atencao' ? !atencaoDe(l) : f.estado && l.estado !== f.estado) return false;
    if (!q) return true;
    return nrm([l.id, l.nome, l.carro ?? '', ...l.pecas.map((p) => `${p.marca} ${p.ref} ${p.desc}`), ...l.mao.map((m) => m.desc)].join(' ')).includes(q);
  });
}

/* =========================================================
   Componentes
   ========================================================= */
export function ListsOverview(f: FiltrosL): string {
  const ls = listas(), n = (k: FiltrosL['estado']) => (k === 'atencao' ? ls.filter((l) => atencaoDe(l)).length : ls.filter((l) => l.estado === k).length);
  const ind: [FiltrosL['estado'], string, string][] = [['rascunho', 'Rascunho', pencil], ['guardada', 'Guardadas', save], ['enviada', 'Enviadas', send], ['atencao', 'Precisam de atenção', alert]];
  return `<div class="o9-resumo d9-resumo" style="--n:${ind.length}" role="group" aria-label="Estado das listas — cada um filtra">${ind.map(([k, t, ic], i) => `<button type="button" class="o9-ind${k === 'atencao' ? ' o9-ind--atencao' : ''}" style="--i:${i}" data-l9-estado="${k}" aria-pressed="${f.estado === k}"${n(k) ? '' : ' disabled'}>${L(ic)}<b>${n(k)}</b><span>${t}</span></button>`).join('')}</div>`;
}
export const estadoSeloL = (l: Lista) => { const e = EST_L9[l.estado as EstadoL9], a = atencaoDe(l); return `<span class="o9-est d9-est${e.tom ? ` d9-est--${e.tom}` : ''}">${L(e.ic)}${e.nome}</span>${a ? `<span class="o9-atn" title="${esc(a)}">${L(alert)}<span class="sr-only">${esc(a)}</span></span>` : ''}`; };
const veiculo = (l: Lista) => (l.carro ? `<span class="l9-carro"><span class="l9-carro__s" aria-hidden="true">${silhueta(l.carro)}</span>${esc(l.carro)}</span>` : '<span class="l9-carro l9-carro--sem">—</span>');
const pecasTxt = (l: Lista) => { const sp = l.pecas.filter((p) => p.pvp === null).length; return `${l.pecas.length || '—'}${sp ? ` <small class="o9-falta">${sp} sem preço</small>` : ''}`; };

export function ListList(ls: Lista[]): string {
  return `<div class="g9-tabela-caixa o9-tab"><table class="g9-tabela"><thead><tr><th scope="col">Lista</th><th scope="col">Veículo</th><th scope="col">Estado</th><th scope="col" class="g9-num">Peças</th><th scope="col" class="g9-num">Mão-de-obra</th><th scope="col" class="g9-num">Total com IVA</th><th scope="col">Atualizada</th></tr></thead><tbody>
    ${ls.map((l, i) => { const c = contas(l); return `<tr style="--i:${i}" data-l9-linha="${esc(l.id)}"><td><span class="l9-nome"><button type="button" class="o9-num" data-l9-abrir="${esc(l.id)}">${esc(l.id)}</button><small>${esc(l.nome)}</small></span></td><td>${veiculo(l)}</td><td>${estadoSeloL(l)}</td>
      <td class="g9-num">${pecasTxt(l)}</td><td class="g9-num">${l.mao.length ? euros(maoLiq(l)) : '—'}</td><td class="g9-num"><b>${totalTxt(l)}</b>${c.semPreco.length ? ' <small class="l9-parcial">parcial</small>' : ''}</td><td>${esc(l.atualizada)}</td></tr>`; }).join('')}
  </tbody></table></div>`;
}

function pecasHtml(l: Lista): string {
  return `<ul class="o9-linhas" role="list">${l.pecas.map((p, i) => { const t = totalPeca(p); return `<li class="o9-l${p.pvp === null || semStock(p) ? ' o9-l--pend' : ''}" style="--i:${i}">
    ${azulejoPeca(p.desc, 'g9-mini', p.ref)}
    <span class="o9-l__t"><b>${esc(`${p.marca} ${p.ref}`)}</b><small>${esc(p.desc)}</small>${dispL9(p)}</span>
    <span class="o9-l__q"><b class="d9-q">${p.qtd} × ${p.pvp === null ? 'sem preço' : euros(p.pvp)}</b><small>${p.pvp === null ? 'Preço indisponível — entra quando o Peça A Peça o devolver' : `${p.d ? `desc. ${p.d} % · ` : ''}${euros(t!)} sem IVA`}</small></span></li>`; }).join('')}</ul>`;
}
function maoHtml(l: Lista): string {
  const linhas = [...l.mao.map((m) => ({ ic: ICONES.wrench, t: m.desc || '—', s: m.modo === 'fixo' ? 'Preço fixo' : `${String(m.horas).replace('.', ',')} h × ${euros(m.preco)}/h`, d: m.d, v: totalMao(m) })), ...l.custos.map((c) => ({ ic: receipt, t: c.desc, s: 'Outro custo', d: 0, v: c.valor }))];
  return `<ul class="o9-linhas" role="list">${linhas.map((m, i) => `<li class="o9-l" style="--i:${i}"><span class="l9-ic" aria-hidden="true">${L(m.ic)}</span>
    <span class="o9-l__t"><b>${esc(m.t)}</b><small>${esc(m.s)}</small></span>
    <span class="o9-l__q"><b class="d9-q">${euros(m.v)}</b><small>${m.d ? `desc. ${m.d} % · ` : ''}sem IVA</small></span></li>`).join('')}</ul>`;
}
/** A disponibilidade com as palavras dos outros V9 (Porto hoje / Sacavém amanhã); sem dados, diz que está por confirmar. */
export const dispL9 = (p: Pick<Peca, 'porto' | 'sacavem'>) => (p.porto === undefined || p.sacavem === undefined ? '<span class="v9-disp v9-disp--sem l9-disp--nada"><i aria-hidden="true"></i>Disponibilidade por confirmar</span>'
  : `<span class="v9-disp v9-disp--${p.porto ? 'ok' : p.sacavem ? 'pouco' : 'sem'}"><i aria-hidden="true"></i>${saidaTexto(p.porto, p.sacavem)}</span>`);

export function ListCard(l: Lista, i: number, aberto: boolean): string {
  const a = atencaoDe(l);
  return `<article class="o9-card${a ? ' o9-card--atencao' : ''}" style="--i:${i}" data-l9-linha="${esc(l.id)}">
    <header class="o9-card__cab"><button type="button" class="o9-card__exp" data-l9-expandir="${esc(l.id)}" aria-expanded="${aberto}" aria-controls="l9-c-${esc(l.id)}">${L(chevronDown, 'o9-card__seta')}<span class="o9-card__t"><b>${esc(l.id)}</b><small>${esc(l.nome)}</small></span></button>
      <span class="o9-card__d">${esc(l.atualizada)} · ${plural(nArtigos(l), 'artigo', 'artigos')} · ${totalTxt(l)}${totalTxt(l) === '—' ? '' : ' com IVA'}</span>${estadoSeloL(l)}
      <button type="button" class="btn btn--sm" data-l9-abrir="${esc(l.id)}">${L(fileText, 'btn__icone')}<span class="btn__rotulo">Detalhe</span></button></header>
    <div class="o9-card__corpo" id="l9-c-${esc(l.id)}"${aberto ? '' : ' hidden'}>
      ${nArtigos(l) ? `${l.pecas.length ? `<h4 class="o9-art__g">${L(pkg)}Peças</h4>${pecasHtml(l)}` : ''}${l.mao.length || l.custos.length ? `<h4 class="o9-art__g">${L(ICONES.wrench)}Mão-de-obra e custos</h4>${maoHtml(l)}` : ''}`
        : '<p class="g9-sub l9-vazia">Ainda sem peças nem serviços.</p>'}
      ${a ? `<p class="o9-aviso">${L(alert)}${esc(a)}</p>` : ''}
    </div>
  </article>`;
}
export const ListCards = (ls: Lista[], abertos: string[]) => `<div class="o9-cards">${ls.map((l, i) => ListCard(l, i, abertos.includes(l.id))).join('')}</div>`;

/* ---------- o detalhe ---------- */
export type AbaL = 'resumo' | 'pecas' | 'mao' | 'valores';
const ABAS: [AbaL, string][] = [['resumo', 'Resumo'], ['pecas', 'Peças'], ['mao', 'Mão-de-obra e custos'], ['valores', 'Valores']];
function frase(l: Lista): string {
  const c = contas(l);
  if (!nArtigos(l)) return `A lista <b>${esc(l.nome)}</b> ainda não tem peças nem serviços.`;
  const partes = [l.pecas.length ? plural(l.pecas.length, 'peça', 'peças') : '', l.mao.length ? plural(l.mao.length, 'serviço', 'serviços') : '', l.custos.length ? plural(l.custos.length, 'outro custo', 'outros custos') : ''].filter(Boolean);
  const est = { rascunho: 'Está em rascunho', guardada: 'Está guardada', enviada: 'Já foi enviada ao cliente', nova: '' }[l.estado];
  return `<b>${esc(l.nome)}</b>: ${partes.join(', ').replace(/, ([^,]*)$/, ' e $1')}${l.carro ? ` para ${/^(berlina|carrinha|pick-up)$/i.test(l.carro) ? 'uma' : 'um'} ${esc(l.carro.toLowerCase())}` : ''}, ${c.semPreco.length ? 'total parcial' : 'total'} de <b>${euros(c.total)}</b> com IVA. ${est}.`;
}
export function abaL(l: Lista, a: AbaL): string {
  const c = contas(l);
  if (a === 'pecas') return l.pecas.length ? `${pecasHtml(l)}<p class="g9-sub">Preços de tabela (PVP) sem IVA; o desconto é o que dá ao cliente. Líquido Romafe das peças: ${euros(c.custo)}.</p>` : `<div class="g9-vazio">${L(pkg)}<b>Sem peças nesta lista.</b><span>Junte peças no editor, ou no Catálogo com «Adicionar à minha lista».</span></div>`;
  if (a === 'mao') return l.mao.length || l.custos.length ? `${maoHtml(l)}${l.notas ? `<p class="g9-sub">${L(note)}Notas: ${esc(l.notas)}</p>` : ''}` : `<div class="g9-vazio">${L(ICONES.wrench)}<b>Sem mão-de-obra nem outros custos.</b><span>Os serviços (à hora ou a preço fixo) juntam-se no editor da lista.</span></div>`;
  if (a === 'valores') {
    if (!nArtigos(l)) return `<div class="g9-vazio">${L(receipt)}<b>Ainda sem valores.</b><span>A lista está vazia.</span></div>`;
    const v: [string, number, boolean?][] = [['Peças (PVP)', c.pecas], ['Mão-de-obra', c.mao], ...(c.outros ? [['Outros custos', c.outros] as [string, number]] : []), ['Descontos', -c.descontos], ['Base tributável', c.base, true], ['IVA 23 %', c.iva], ['Total com IVA', c.total, true]];
    return `<dl class="d9-val">${v.map(([t, n, forte]) => `<div class="${forte ? 'is-forte' : ''}"><dt>${esc(t)}</dt><dd>${euros(n)}</dd></div>`).join('')}</dl>
      ${c.semPreco.length ? `<p class="o9-aviso">${L(alert)}Total parcial: falta o preço de ${plural(c.semPreco.length, 'peça', 'peças')} (${c.semPreco.map((p) => esc(p.ref)).join(', ')}).</p>` : ''}
      <p class="g9-sub">Custo das peças na Romafe: ${euros(c.custo)} (líquido, sem IVA). IVA à taxa normal (23 %). Valores de exemplo, do catálogo; os arredondamentos são os do Peça A Peça.</p>`;
  }
  const a2 = atencaoDe(l);
  return `<div class="o9-res"><p class="d9-frase">${frase(l)}</p>
    <dl class="g9-factos o9-factos"><div><dt>Estado</dt><dd>${esc(ESTADO_NOME[l.estado])}</dd></div><div><dt>Criada</dt><dd>${esc(l.criada)}</dd></div><div><dt>Atualizada</dt><dd>${esc(l.atualizada)}</dd></div><div><dt>Veículo</dt><dd>${esc(l.carro ?? '—')}</dd></div><div><dt>Artigos</dt><dd>${nArtigos(l)}</dd></div><div><dt>Total com IVA</dt><dd>${totalTxt(l)}</dd></div></dl>
    ${a2 ? `<p class="o9-aviso">${L(alert)}${esc(a2)}</p>` : ''}
    <div class="o9-res__b">
      <button type="button" class="btn btn--acao btn--sm" data-l9-editar="${esc(l.id)}">${L(pencil, 'btn__icone')}<span class="btn__rotulo">Editar a lista</span></button>
      <button type="button" class="btn btn--sm" data-l9-carrinho="${esc(l.id)}"${c.noCarrinho ? '' : ' disabled'}>${L(ICONES.cart, 'btn__icone')}<span class="btn__rotulo">Pôr as peças no carrinho${c.noCarrinho ? ` (${c.noCarrinho})` : ''}</span></button>
      <button type="button" class="btn btn--sm" data-l9-duplicar="${esc(l.id)}">${L(copy, 'btn__icone')}<span class="btn__rotulo">Duplicar</span></button>
      <button type="button" class="btn btn--sm" data-l9-enviar="${esc(l.id)}"${nArtigos(l) ? '' : ' disabled'}>${L(send, 'btn__icone')}<span class="btn__rotulo">${l.estado === 'enviada' ? 'Enviar outra vez' : 'Enviar orçamento'}</span></button>
    </div>
    <div data-l9-msg aria-live="polite"></div></div>`;
}
export function ListDetail(l: Lista, a: AbaL = 'resumo'): string {
  return `<header class="o9-det__cab"><div><p class="g9-card__tipo">${L(clipboard)}Lista</p><h2 class="o9-det__t" id="l9-det-t">${esc(l.id)}</h2><p class="o9-det__s">${estadoSeloL(l)}<span>${esc(l.nome)} · ${plural(nArtigos(l), 'artigo', 'artigos')} · ${totalTxt(l)}</span></p></div>
      <button type="button" class="v9-bot__icone" data-l9-fechar aria-label="Fechar a lista">${L(x)}</button></header>
    <div class="g9-abas o9-abas" role="tablist" aria-label="Detalhe da lista">${ABAS.map(([k, t]) => `<button type="button" role="tab" class="g9-aba" id="l9-aba-${k}" aria-selected="${k === a}" tabindex="${k === a ? 0 : -1}" data-l9-aba="${k}">${t}${k === 'pecas' && contas(l).semPreco.length ? `<small>${contas(l).semPreco.length} sem preço</small>` : ''}</button>`).join('')}<span class="g9-abas__marca" aria-hidden="true"></span></div>
    <div class="g9-painel" role="tabpanel" aria-labelledby="l9-aba-${a}" tabindex="0" data-l9-painel>${abaL(l, a)}</div>`;
}

/* ---------- a página ---------- */
export function listaV9Html(): string {
  const f = FILTROS_L0();
  return `<div class="portal portal--v3 portal--v22 portal--noite portal--ini3 portal--v9 portal--l9">
  <main class="o9 l9" data-l9>
    <header class="o9-cabeca"><div><h1 class="gar__titulo">Minha lista</h1><p class="gar__sub">As peças, a mão-de-obra e os orçamentos que prepara para os seus clientes.</p></div>
      <div class="o9-cabeca__b"><button type="button" class="btn btn--acao btn--sm" data-l9-nova>${L(filePlus, 'btn__icone')}<span class="btn__rotulo">Nova lista</span></button></div></header>
    <div data-l9-resumo>${ListsOverview(f)}</div>
    <div class="o9-barra">
      <label class="g9-procura o9-procura">${L(ICONES.search)}<span class="sr-only">Pesquisar listas</span><input type="search" data-l9-q autocomplete="off" placeholder="Nome, n.º da lista, veículo, referência ou marca"></label>
      <div class="g9-seg g9-seg--vista" role="group" aria-label="Vista"><button type="button" class="g9-seg__b" data-l9-vista="lista" aria-pressed="true">${L(list)}<span>Lista</span></button><button type="button" class="g9-seg__b" data-l9-vista="blocos" aria-pressed="false">${L(layoutGrid)}<span>Blocos</span></button></div>
      <button type="button" class="btn btn--sm" data-l9-exportar>${L(download, 'btn__icone')}<span class="btn__rotulo">Exportar CSV</span></button>
    </div>
    <p class="o9-n" data-l9-n aria-live="polite">${plural(filtrarL(f).length, 'lista', 'listas')}</p>
    <div class="o9-corpo" data-l9-corpo>${ListList(filtrarL(f))}</div>
    <aside class="o9-det" data-l9-det aria-labelledby="l9-det-t" hidden></aside>
    ${PartsAssistant()}
  </main>
  <p class="sr-only" role="status" aria-live="polite" data-mt-aviso></p>
</div>`;
}
