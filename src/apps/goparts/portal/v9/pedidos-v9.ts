/* =========================================================
   PEÇA A PEÇA — 12 · Pedidos V9 (2 dez. 2026)
   O briefing dela: «um centro de acompanhamento comercial interativo, onde o cliente gere e compreende todo o ciclo
   das encomendas» — não uma tabela de encomendas, nem um dashboard. A v6 fica disponível. A V9:
   - OrdersOverview: seis indicadores numa linha (em processamento, expedidos em parte, a aguardar artigos,
     expedidos, concluídos, a precisar de atenção), cada um é um filtro;
   - três vistas (lista operacional, blocos expansíveis, cronologia) e «Artigos pendentes» (PendingItems), com
     pesquisa (pedido, referência interna, artigo, marca, equipamento, guia, fatura), filtros, filtros guardados e
     exportação CSV;
   - OrderDetail num painel largo à direita (a lista fica onde estava): resumo, artigos (OrderLineProgress),
     acompanhamento (OrderTimeline), expedições (PartialShipmentTree), documentos (OrderDocumentFlow),
     recomendações (OrderRecommendations — discretas em pedidos com problemas) e apoio comercial;
   - repetir: o pedido, um artigo, uma seleção ou as compras habituais, sempre por uma revisão (ReorderReview) com o
     preço de então e o de agora, a disponibilidade, o que não está no catálogo online e as alternativas verificadas;
   - Garagem: associar artigos a equipamentos (um ou vários), agrupar por equipamento, ver o histórico do equipamento;
   - OrderNotifications: os acontecimentos que os dados têm (nada inventado);
   - o Bot Peça a Peça com «A consultar: Pedido …».
   Regras no código: só datas, estados e previsões que estão nos dados (uma previsão diz se está confirmada e por quem);
   nada substitui um artigo sem o cliente confirmar e sem a Romafe aceitar; nada entra no carrinho sem revisão.
   DADOS: os seis pedidos do protótipo + um de demonstração (dados-demo.ts, «EX-»). Comportamento:
   comportamento/pedidos-v9.ts. CSS: css/pedidos-v9.css.
   ========================================================= */
import { servicosDemo as S, artigoDe, type Artigo, type Recomendacao } from './servicos';
import { ProductRecommendations, PartsAssistant, disponibilidade, seloDemo, imgDe, valida, euros, esc, L, ICONES } from './componentes';
import { PEDIDOS_DEMO } from './dados-demo';
import { familiaDe, equipamentosDe } from './pesquisa-v9';
import { PEDIDOS, LINHAS } from '../pedidos-dados';
import { GUIAS } from '../guias-dados';
import { FATURAS } from '../faturas-dados';
import { DEVOLUCOES, estadoDev, NOME_ESTADO } from '../devolucoes-dados';
import { REFERENCIAS } from '../catalogo-dados';
import { azulejoPeca } from '../pecas-img';
import list from 'lucide-static/icons/list.svg?raw';
import layoutGrid from 'lucide-static/icons/layout-grid.svg?raw';
import calendar from 'lucide-static/icons/calendar-days.svg?raw';
import hourglass from 'lucide-static/icons/hourglass.svg?raw';
import truck from 'lucide-static/icons/truck.svg?raw';
import packageCheck from 'lucide-static/icons/package-check.svg?raw';
import cog from 'lucide-static/icons/cog.svg?raw';
import alert from 'lucide-static/icons/triangle-alert.svg?raw';
import splitIcon from 'lucide-static/icons/split.svg?raw';
import fileText from 'lucide-static/icons/file-text.svg?raw';
import receipt from 'lucide-static/icons/receipt.svg?raw';
import undo from 'lucide-static/icons/undo-2.svg?raw';
import bell from 'lucide-static/icons/bell.svg?raw';
import download from 'lucide-static/icons/download.svg?raw';
import save from 'lucide-static/icons/save.svg?raw';
import x from 'lucide-static/icons/x.svg?raw';
import link from 'lucide-static/icons/link.svg?raw';
import factory from 'lucide-static/icons/factory.svg?raw';
import chevronDown from 'lucide-static/icons/chevron-down.svg?raw';
import headset from 'lucide-static/icons/headset.svg?raw';
import scale from 'lucide-static/icons/scale.svg?raw';

/* =========================================================
   O modelo (preparado para o serviço de pedidos; os dados de cada cliente só com a sessão dele)
   ========================================================= */
export type EstadoK = 'processamento' | 'parcial' | 'aguarda' | 'expedido' | 'concluido';
export type Previsao = { data: string; confirmada: boolean; origem: string };
export type LinhaPed = { i: number; desc: string; artigo?: Artigo; pedida: number; expedida: number; pendente: number; valor: number; precoUn: number; guias: string[]; previsao?: Previsao; historico: { quando: string; texto: string }[] };
export type Expedicao = { guia: string; data: string; hora: string; linhas: { desc: string; qtd: number }[]; fatura?: string; demo: boolean };
export type Etapa = { nome: string; quando: string; nota?: string };
export type PedidoV9 = { num: string; refCliente: string; data: string; armazem: string; obs: string; recolher: boolean; processado: boolean; matricula?: string; demo: boolean;
  estado: EstadoK; atencao: string; etapas: Etapa[]; linhas: LinhaPed[]; expedicoes: Expedicao[]; faturas: string[]; devolucoes: { num: string; estado: string; credito?: string; nc?: string; guia: string }[]; valor: number };
export interface ServicoPedidos { lista(): PedidoV9[]; pedido(num: string): PedidoV9 | undefined }

const naDesc = (d: string) => { const c = d.toLowerCase().replace(/[^a-z0-9]/g, ''); return [...S.catalogo.todos()].sort((a, b) => b.ref.length - a.ref.length).find((a) => c.includes(a.ref.toLowerCase().replace(/[^a-z0-9]/g, ''))); };
const ano = (num: string) => (/(\d{4})/.exec(num)?.[1] ?? '');
function estadoDe(etapas: Etapa[], pend: number, exp: number): EstadoK {
  const fim = etapas[etapas.length - 1]; if (fim.quando && !pend) return 'concluido';
  const feito = [...etapas].reverse().find((e) => e.quando)?.nome ?? '';
  if (exp && pend) return 'parcial'; if (/Expedido/i.test(feito)) return 'expedido';
  if (!exp && etapas.some((e) => /confirmar o stock|aguard/i.test(e.nota ?? ''))) return 'aguarda';
  return 'processamento';
}
function doPrototipo(): PedidoV9[] {
  return PEDIDOS.map((p) => {
    const l = LINHAS.find((x) => x.num === p.num)!, y = ano(p.num);
    const etapas: Etapa[] = p.percurso.map(([nome, q, nota]) => ({ nome, quando: q ? `${q.slice(0, 5)}/${y} ${q.slice(6)}`.trim() : '', nota }));
    const g = GUIAS.find((x) => x.num === p.guia);
    const prev = p.percurso.map((s) => /chegam a (\d\d\/\d\d)/.exec(s[2] ?? '')?.[1]).find(Boolean);
    const linhas: LinhaPed[] = p.artigos.map(([q, s, d, v], i) => ({ i, desc: d, artigo: naDesc(d), pedida: q, expedida: s, pendente: q - s, valor: v, precoUn: v / q, guias: s > 0 && p.guia ? [p.guia] : [],
      previsao: q > s ? (prev ? { data: `${prev}/${y}`, confirmada: true, origem: 'Nota do armazém no pedido' } : { data: '', confirmada: false, origem: 'Sem previsão registada' }) : undefined,
      historico: [{ quando: etapas[0].quando, texto: `${q} pedidas` }, ...(s > 0 && g ? [{ quando: `${g.data}`, texto: `${s} expedidas na guia ${g.num}` }] : []), ...(q > s && prev ? [{ quando: `${prev}/${y}`, texto: `${q - s} previstas (nota do armazém)` }] : [])] }));
    const exp: Expedicao[] = g ? [{ guia: g.num, data: g.data, hora: etapas.find((e) => /Expedido/i.test(e.nome))?.quando.split(' ')[1] ?? '', linhas: linhas.filter((x) => x.expedida).map((x) => ({ desc: x.desc, qtd: x.expedida })), fatura: p.fatura, demo: false }] : [];
    const devs = DEVOLUCOES.filter((d) => exp.some((e) => e.guia === d.origem)).map((d) => ({ num: d.num, estado: NOME_ESTADO[estadoDev(d)], credito: d.credito, nc: GUIAS.find((x) => x.num === d.credito)?.doc, guia: d.origem }));
    const pend = linhas.reduce((s, x) => s + x.pendente, 0), expd = linhas.reduce((s, x) => s + x.expedida, 0);
    const estado = estadoDe(etapas, pend, expd);
    const atencao = l.estado === 'sem' && !expd ? `Sem processamento desde ${l.data}${l.obs ? ` · ${l.obs}` : ''}` : linhas.some((x) => x.pendente && !x.previsao?.confirmada) ? 'Artigos pendentes sem previsão confirmada' : '';
    return { num: p.num, refCliente: '', data: l.data, armazem: l.armazem, obs: l.obs, recolher: l.recolher, processado: l.estado === 'proc', matricula: p.matricula, demo: false, estado, atencao, etapas, linhas, expedicoes: exp, faturas: p.fatura ? [p.fatura] : [], devolucoes: devs, valor: linhas.reduce((s, x) => s + x.valor, 0) };
  });
}
function daDemo(): PedidoV9[] {
  return PEDIDOS_DEMO.map((d) => {
    const y = ano(d.num), etapas: Etapa[] = d.etapas.map(([nome, q, nota]) => ({ nome, quando: q ? `${q.slice(0, 5)}/${y} ${q.slice(6)}`.trim() : '', nota }));
    const linhas: LinhaPed[] = d.linhas.map((x, i) => {
      const a = S.catalogo.artigo(x.ref)!, exp = d.expedicoes.flatMap((e) => e.linhas.filter(([r]) => r === x.ref).map(([, q]) => ({ e, q }))), expedida = exp.reduce((s, z) => s + z.q, 0), pu = a.preco ?? 0;
      return { i, desc: `${a.fabricante} ${a.ref} — ${a.designacao.split(' · ')[0]}`, artigo: a, pedida: x.pedida, expedida, pendente: x.pedida - expedida, valor: pu * x.pedida, precoUn: pu, guias: exp.map((z) => z.e.guia), previsao: x.pedida > expedida ? x.previsao ?? { data: '', confirmada: false, origem: 'Sem previsão registada' } : undefined,
        historico: [{ quando: etapas[0].quando, texto: `${x.pedida} pedidas` }, ...exp.map((z) => ({ quando: `${z.e.data} ${z.e.hora}`, texto: `${z.q} expedidas na guia ${z.e.guia}` })), ...(x.previsao?.confirmada && x.pedida > expedida ? [{ quando: x.previsao.data, texto: `${x.pedida - expedida} previstas (${x.previsao.origem.toLowerCase()})` }] : [])] };
    });
    const exp: Expedicao[] = d.expedicoes.map((e) => ({ guia: e.guia, data: e.data, hora: e.hora, linhas: e.linhas.map(([r, q]) => ({ desc: `${S.catalogo.artigo(r)!.fabricante} ${r}`, qtd: q })), fatura: e.fatura, demo: true }));
    const pend = linhas.reduce((s, z) => s + z.pendente, 0), expd = linhas.reduce((s, z) => s + z.expedida, 0);
    return { num: d.num, refCliente: d.refCliente, data: d.data, armazem: d.armazem, obs: d.obs, recolher: false, processado: true, demo: true, estado: estadoDe(etapas, pend, expd), atencao: linhas.some((z) => z.pendente && !z.previsao?.confirmada) ? 'Artigos pendentes sem previsão confirmada' : '', etapas, linhas, expedicoes: exp, faturas: exp.map((e) => e.fatura).filter((f): f is string => !!f), devolucoes: [], valor: linhas.reduce((s, z) => s + z.valor, 0) };
  });
}
const k = (d: string) => d.split('/').reverse().join('');
export const servicoPedidos: ServicoPedidos = {
  lista: () => [...daDemo(), ...doPrototipo()].sort((a, b) => k(b.data).localeCompare(k(a.data))),
  pedido: (num) => servicoPedidos.lista().find((p) => p.num === num),
};
export const EST: Record<EstadoK, { nome: string; ic: string }> = {
  processamento: { nome: 'Em processamento', ic: cog }, parcial: { nome: 'Expedido em parte', ic: splitIcon }, aguarda: { nome: 'A aguardar artigos', ic: hourglass },
  expedido: { nome: 'Expedido', ic: truck }, concluido: { nome: 'Concluído', ic: packageCheck },
};
const plural = (n: number, um: string, mais: string) => `${n} ${n === 1 ? um : mais}`;
const somaQ = (p: PedidoV9, c: 'pedida' | 'expedida' | 'pendente') => p.linhas.reduce((s, l) => s + l[c], 0);
export const previsaoTexto = (p: PedidoV9) => { const ps = p.linhas.filter((l) => l.pendente).map((l) => l.previsao!); if (p.estado === 'concluido') return 'Entregue'; if (!ps.length) return p.estado === 'expedido' ? 'Em trânsito' : '—'; const c = ps.filter((x) => x.confirmada && x.data); return c.length === ps.length ? `Previsto ${c.map((x) => x.data.slice(0, 5)).sort().pop()}` : c.length ? `${ps.length - c.length} sem previsão` : 'Sem previsão'; };

/* ---------- pesquisa e filtros ---------- */
export type FiltrosO = { q: string; estado: '' | EstadoK | 'atencao'; de: string; ate: string; soPend: boolean; soParcial: boolean; equip: string; vmin: string; vmax: string; vista: 'lista' | 'blocos' | 'cronologia' | 'pendentes'; agrupar: 'pedido' | 'referencia' | 'marca' | 'familia' | 'equipamento' | 'previsao' };
export const FILTROS0 = (): FiltrosO => ({ q: '', estado: '', de: '', ate: '', soPend: false, soParcial: false, equip: '', vmin: '', vmax: '', vista: 'lista', agrupar: 'pedido' });
const iso = (d: string) => (d.includes('/') ? k(d) : d.replace(/-/g, ''));
const nrm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
export function filtrar(f: FiltrosO): PedidoV9[] {
  const q = nrm(f.q);
  return servicoPedidos.lista().filter((p) => {
    if (f.estado === 'atencao' ? !p.atencao : f.estado && p.estado !== f.estado) return false;
    if (f.de && iso(p.data) < iso(f.de)) return false; if (f.ate && iso(p.data) > iso(f.ate)) return false;
    if (f.soPend && !somaQ(p, 'pendente')) return false; if (f.soParcial && !(p.expedicoes.length && somaQ(p, 'pendente')) && p.expedicoes.length < 2) return false;
    if (f.vmin && p.valor < Number(f.vmin)) return false; if (f.vmax && p.valor > Number(f.vmax)) return false;
    if (f.equip && !p.linhas.some((l) => l.artigo && equipamentosDe(l.artigo.ref).some((e) => e.id === f.equip)) && !(p.matricula && `v-${p.matricula}` === f.equip)) return false;
    if (!q) return true;
    const eqs = p.linhas.flatMap((l) => (l.artigo ? equipamentosDe(l.artigo.ref).map((e) => e.codigo) : []));
    return nrm([p.num, p.refCliente, p.matricula ?? '', ...p.linhas.map((l) => `${l.desc} ${l.artigo?.fabricante ?? ''}`), ...p.expedicoes.map((e) => e.guia), ...p.faturas, ...eqs].join(' ')).includes(q);
  });
}

/* =========================================================
   Componentes
   ========================================================= */
export function OrdersOverview(f: FiltrosO): string {
  const ps = servicoPedidos.lista(), n = (k2: FiltrosO['estado']) => (k2 === 'atencao' ? ps.filter((p) => p.atencao).length : ps.filter((p) => p.estado === k2).length);
  const ind: [FiltrosO['estado'], string, string][] = [['processamento', 'Em processamento', cog], ['parcial', 'Expedidos em parte', splitIcon], ['aguarda', 'A aguardar artigos', hourglass], ['expedido', 'Expedidos', truck], ['concluido', 'Concluídos', packageCheck], ['atencao', 'Precisam de atenção', alert]];
  return `<div class="o9-resumo" role="group" aria-label="Estado dos pedidos — cada um filtra a lista">${ind.map(([k2, t, ic], i) => `<button type="button" class="o9-ind${k2 === 'atencao' ? ' o9-ind--atencao' : ''}" style="--i:${i}" data-o9-estado="${k2}" aria-pressed="${f.estado === k2}"${n(k2) ? '' : ' disabled'}>${L(ic)}<b>${n(k2)}</b><span>${t}</span></button>`).join('')}</div>`;
}
export const OrderLineProgress = (l: LinhaPed) => `<span class="o9-prog" role="img" aria-label="${l.expedida} de ${l.pedida} expedidas"><i style="--p:${l.pedida ? l.expedida / l.pedida : 0}"></i></span>`;
export const estadoSelo = (p: PedidoV9) => `<span class="o9-est o9-est--${p.estado}">${L(EST[p.estado].ic)}${EST[p.estado].nome}</span>${p.atencao ? `<span class="o9-atn" title="${esc(p.atencao)}">${L(alert)}<span class="sr-only">${esc(p.atencao)}</span></span>` : ''}`;
const docsCurto = (p: PedidoV9) => { const ds = [...p.expedicoes.map((e) => e.guia), ...p.faturas, ...p.devolucoes.map((d) => d.num)]; return ds.length ? `<span title="${esc(ds.join(', '))}">${esc(ds[0])}${ds.length > 1 ? ` <small>+${ds.length - 1}</small>` : ''}</span>` : '—'; };
export function OrderList(ps: PedidoV9[]): string {
  return `<div class="g9-tabela-caixa o9-tab"><table class="g9-tabela"><thead><tr><th scope="col">Pedido</th><th scope="col">Ref. interna</th><th scope="col">Data</th><th scope="col" class="g9-num">Artigos</th><th scope="col">Expedido</th><th scope="col" class="g9-num">Pendente</th><th scope="col" class="g9-num">Valor</th><th scope="col">Estado</th><th scope="col">Entrega</th><th scope="col">Documentos</th></tr></thead><tbody>
    ${ps.map((p, i) => { const pe = somaQ(p, 'pedida'), ex = somaQ(p, 'expedida'); return `<tr style="--i:${i}" data-o9-linha="${esc(p.num)}"><td><button type="button" class="o9-num" data-o9-abrir="${esc(p.num)}">${esc(p.num)}</button>${p.demo ? ` ${seloDemo('Demo')}` : ''}</td><td>${esc(p.refCliente || '—')}</td><td>${esc(p.data)}</td><td class="g9-num">${p.linhas.length}</td>
      <td><span class="o9-prog-t">${OrderLineProgress({ pedida: pe, expedida: ex } as LinhaPed)}<small>${ex}/${pe}</small></span></td><td class="g9-num${pe - ex ? ' o9-falta' : ''}">${pe - ex || '—'}</td><td class="g9-num">${euros(p.valor)}</td><td>${estadoSelo(p)}</td><td>${esc(previsaoTexto(p))}</td><td class="o9-docs-c">${docsCurto(p)}</td></tr>`; }).join('')}
  </tbody></table></div>`;
}
export function OrderCard(p: PedidoV9, i: number, aberto: boolean): string {
  const pe = somaQ(p, 'pedida'), ex = somaQ(p, 'expedida');
  return `<article class="o9-card${p.atencao ? ' o9-card--atencao' : ''}" style="--i:${i}" data-o9-linha="${esc(p.num)}">
    <header class="o9-card__cab"><button type="button" class="o9-card__exp" data-o9-expandir="${esc(p.num)}" aria-expanded="${aberto}" aria-controls="o9-c-${esc(p.num)}">${L(chevronDown, 'o9-card__seta')}<span class="o9-card__t"><b>${esc(p.num)}</b>${p.refCliente ? `<small>${esc(p.refCliente)}</small>` : ''}</span></button>
      <span class="o9-card__d">${esc(p.data)} · ${plural(p.linhas.length, 'artigo', 'artigos')} · ${euros(p.valor)}${p.demo ? ` ${seloDemo('Demo')}` : ''}</span>${estadoSelo(p)}
      <span class="o9-prog-t o9-prog-t--larga">${OrderLineProgress({ pedida: pe, expedida: ex } as LinhaPed)}<small>${ex} de ${pe} un. expedidas</small></span>
      <button type="button" class="btn btn--sm" data-o9-abrir="${esc(p.num)}">${L(fileText, 'btn__icone')}<span class="btn__rotulo">Detalhe</span></button></header>
    <div class="o9-card__corpo" id="o9-c-${esc(p.num)}"${aberto ? '' : ' hidden'}>
      <ol class="o9-mini-tempo">${p.etapas.map((e) => `<li class="${e.quando ? 'is-feita' : ''}"><i></i><span>${esc(e.nome)}</span><small>${esc(e.quando.slice(0, 5) || '—')}</small></li>`).join('')}</ol>
      ${linhasHtml(p, false)}
      ${p.atencao ? `<p class="o9-aviso">${L(alert)}${esc(p.atencao)}</p>` : ''}
    </div>
  </article>`;
}
function linhasHtml(p: PedidoV9, comSel: boolean): string {
  return `<ul class="o9-linhas" role="list">${p.linhas.map((l) => `<li class="o9-l${l.pendente ? ' o9-l--pend' : ''}" style="--i:${l.i}" data-o9-l="${l.i}">
    ${comSel ? `<input type="checkbox" class="g9-check o9-l__sel" data-o9-sel="${l.i}" aria-label="Escolher ${esc(l.desc)}">` : ''}
    ${l.artigo ? azulejoPeca(imgDe(l.artigo), 'g9-mini', l.artigo.ref) : azulejoPeca(l.desc, 'g9-mini')}
    <span class="o9-l__t"><b>${esc(l.artigo ? `${l.artigo.fabricante} ${l.artigo.ref}` : l.desc)}</b><small>${esc(l.artigo ? l.artigo.designacao.split(' · ')[0] : 'Fora do catálogo online')}</small></span>
    <span class="o9-l__q"><span class="o9-prog-t">${OrderLineProgress(l)}<small>${l.expedida}/${l.pedida}</small></span>${l.pendente ? `<small class="o9-falta">${l.pendente} pendente${l.pendente > 1 ? 's' : ''} · ${l.previsao?.confirmada && l.previsao.data ? `previsto ${esc(l.previsao.data)}` : 'sem previsão confirmada'}</small>` : `<small>${l.guias.map(esc).join(', ')}</small>`}</span>
    ${comSel ? `<button type="button" class="o9-l__mais" data-o9-l-exp="${l.i}" aria-expanded="false" aria-label="Histórico de ${esc(l.desc)}">${L(chevronDown)}</button>
    <div class="o9-l__hist" hidden><ol>${l.historico.map((h) => `<li><time>${esc(h.quando)}</time>${esc(h.texto)}</li>`).join('')}</ol>${l.previsao ? `<p class="g9-sub">Previsão: ${l.previsao.confirmada && l.previsao.data ? `${esc(l.previsao.data)} — ${esc(l.previsao.origem)}` : esc(l.previsao.origem)}</p>` : ''}
      <div class="o9-l__b">${l.artigo ? `<button type="button" class="btn btn--sm" data-o9-rep-linha="${l.i}">${L(ICONES.repeat, 'btn__icone')}<span class="btn__rotulo">Repetir este artigo</span></button><button type="button" class="btn btn--sm" data-o9-associar="${esc(l.artigo.ref)}">${L(link, 'btn__icone')}<span class="btn__rotulo">Associar a equipamento</span></button>${equipamentosDe(l.artigo.ref).length ? `<span class="p9-eq">${L(factory)}Associado a ${equipamentosDe(l.artigo.ref).map((e) => esc(e.codigo)).join(', ')}</span>` : ''}` : ''}</div></div>` : ''}
  </li>`).join('')}</ul>`;
}
export function OrderCards(ps: PedidoV9[], abertos: string[]): string { return `<div class="o9-cards">${ps.map((p, i) => OrderCard(p, i, abertos.includes(p.num))).join('')}</div>`; }
/** vista cronológica: os acontecimentos de todos os pedidos, por dia */
export function eventos(ps: PedidoV9[]): { quando: string; dia: string; num: string; texto: string; ic: string; demo: boolean }[] {
  const out: { quando: string; dia: string; num: string; texto: string; ic: string; demo: boolean }[] = [];
  ps.forEach((p) => p.etapas.filter((e) => e.quando).forEach((e) => out.push({ quando: e.quando, dia: e.quando.slice(0, 10), num: p.num, texto: `${e.nome}${e.nota ? ` — ${e.nota}` : ''}`, ic: /Expedido/.test(e.nome) ? truck : /Entregue|Levantado/.test(e.nome) ? packageCheck : /Recebido/.test(e.nome) ? receipt : cog, demo: p.demo })));
  const ord = (q: string) => `${k(q.slice(0, 10))}${q.slice(11)}`;
  return out.sort((a, b) => ord(b.quando).localeCompare(ord(a.quando)));
}
export function OrderChronology(ps: PedidoV9[]): string {
  const ev = eventos(ps), dias = [...new Set(ev.map((e) => e.dia))];
  return `<ol class="o9-crono">${dias.map((d, i) => `<li class="o9-crono__dia" style="--i:${Math.min(i, 10)}"><p class="o9-crono__d">${esc(d)}</p><ul>${ev.filter((e) => e.dia === d).map((e) => `<li><span class="o9-crono__ic">${L(e.ic)}</span><time>${esc(e.quando.slice(11) || '—')}</time><button type="button" class="o9-num" data-o9-abrir="${esc(e.num)}">${esc(e.num)}</button><span>${esc(e.texto)}</span>${e.demo ? seloDemo('Demo') : ''}</li>`).join('')}</ul></li>`).join('')}</ol>`;
}
/** PendingItems: os artigos por expedir, de todos os pedidos */
export function PendingItems(ps: PedidoV9[], ag: FiltrosO['agrupar']): string {
  const it = ps.flatMap((p) => p.linhas.filter((l) => l.pendente).map((l) => ({ p, l })));
  if (!it.length) return `<div class="g9-vazio">${L(packageCheck)}<b>Sem artigos pendentes.</b><span>Tudo o que foi pedido nestes pedidos já foi expedido.</span></div>`;
  const chave = ({ p, l }: (typeof it)[number]) => ({ pedido: p.num, referencia: l.artigo?.ref ?? l.desc, marca: l.artigo?.fabricante ?? (l.desc.split(' ').find((w) => /^[A-Z][a-zA-Z]+$/.test(w) && w.length > 2) ?? 'Outra'), familia: l.artigo ? familiaDe(l.artigo) : 'Fora do catálogo online', equipamento: l.artigo ? equipamentosDe(l.artigo.ref).map((e) => e.codigo).join(', ') || (p.matricula ?? 'Sem equipamento') : p.matricula ?? 'Sem equipamento', previsao: l.previsao?.confirmada && l.previsao.data ? `Previsto ${l.previsao.data}` : 'Sem previsão confirmada' })[ag];
  const gs = new Map<string, typeof it>(); it.forEach((x) => gs.set(chave(x), [...(gs.get(chave(x)) ?? []), x]));
  const AG: [FiltrosO['agrupar'], string][] = [['pedido', 'Pedido'], ['referencia', 'Referência'], ['marca', 'Marca'], ['familia', 'Família'], ['equipamento', 'Equipamento'], ['previsao', 'Previsão']];
  return `<div class="o9-pend"><div class="g9-seg o9-pend__ag" role="group" aria-label="Agrupar por"><span class="g9-seg__r">Agrupar</span>${AG.map(([v, t]) => `<button type="button" class="g9-seg__b" data-o9-agrupar="${v}" aria-pressed="${ag === v}">${t}</button>`).join('')}</div>
    ${[...gs].map(([g, xs], gi) => `<section class="o9-pend__g" style="--i:${gi}" aria-label="${esc(g)}"><h3 class="o9-pend__t">${esc(g)} <small>${xs.reduce((s, x) => s + x.l.pendente, 0)} un.</small></h3>
      <ul role="list">${xs.map(({ p, l }) => { const alts = l.artigo ? S.compat.alternativas(l.artigo.ref).filter((r) => r.artigo.porto + r.artigo.sacavem > 0) : []; return `<li class="o9-pi">
        ${l.artigo ? azulejoPeca(imgDe(l.artigo), 'g9-mini', l.artigo.ref) : azulejoPeca(l.desc, 'g9-mini')}
        <span class="o9-pi__t"><b>${esc(l.artigo ? `${l.artigo.fabricante} ${l.artigo.ref}` : l.desc)}</b><small><button type="button" class="o9-num" data-o9-abrir="${esc(p.num)}">${esc(p.num)}</button> · ${l.pendente} de ${l.pedida} por expedir</small></span>
        <span class="o9-pi__prev${l.previsao?.confirmada && l.previsao.data ? '' : ' o9-pi__prev--sem'}">${l.previsao?.confirmada && l.previsao.data ? `Previsto ${esc(l.previsao.data)}<small>${esc(l.previsao.origem)}</small>` : `Sem previsão confirmada<small>${esc(l.previsao?.origem ?? '')}</small>`}</span>
        <span class="o9-pi__b">${l.artigo ? `<button type="button" class="btn btn--sm" data-o9-disp="${esc(l.artigo.ref)}">${L(truck, 'btn__icone')}<span class="btn__rotulo">Ver disponibilidade</span></button>` : ''}
          ${alts.length ? `<button type="button" class="btn btn--sm" data-o9-alt="${esc(l.artigo!.ref)}">${L(ICONES.arrowLeftRight, 'btn__icone')}<span class="btn__rotulo">Alternativa verificada</span></button><button type="button" class="btn btn--sm" data-o9-comparar="${esc(l.artigo!.ref)}">${L(scale, 'btn__icone')}<span class="btn__rotulo">Comparar</span></button><button type="button" class="btn btn--sm" data-o9-substituir="${esc(JSON.stringify({ num: p.num, ref: l.artigo!.ref, alt: alts[0].artigo.ref, qtd: l.pendente }))}">${L(ICONES.repeat, 'btn__icone')}<span class="btn__rotulo">Solicitar substituição</span></button>` : ''}
          <button type="button" class="btn btn--sm" data-o9-comercial="${esc(p.num)}">${L(headset, 'btn__icone')}<span class="btn__rotulo">Equipa comercial</span></button></span>
        <div class="o9-pi__extra" data-o9-extra hidden></div></li>`; }).join('')}</ul></section>`).join('')}</div>`;
}

/* ---------- OrderTimeline + PartialShipmentTree + OrderDocumentFlow ---------- */
export function OrderTimeline(p: PedidoV9): string {
  const ult = p.etapas.reduce((m, e, i) => (e.quando ? i : m), 0);
  return `<ol class="o9-tempo" style="--n:${p.etapas.length};--feito:${ult}">${p.etapas.map((e, i) => `<li class="o9-tempo__e${e.quando ? ' is-feita' : ''}${i === ult && p.estado !== 'concluido' ? ' is-atual' : ''}" style="--i:${i}">
    <span class="o9-tempo__ponto" aria-hidden="true"></span><div><b>${esc(e.nome)}</b><time>${esc(e.quando || 'Ainda não aconteceu')}</time>${e.nota ? `<span>${esc(e.nota)}</span>` : ''}
    ${/Expedido/.test(e.nome) ? (() => { const g = p.expedicoes.find((x) => (e.nota ?? '').includes(x.guia)) ?? (p.expedicoes.length === 1 ? p.expedicoes[0] : undefined); return g ? `<small class="o9-tempo__art">${g.linhas.map((l) => `${l.qtd} × ${esc(l.desc)}`).join(' · ')}</small><button type="button" class="o9-doc-b" data-o9-doc="guia:${esc(g.guia)}">${L(fileText)}${esc(g.guia)}</button>` : ''; })() : ''}</div></li>`).join('')}</ol>
    <p class="g9-sub">Só os passos e as horas registados; o que ainda não aconteceu fica sem data.</p>`;
}
export function PartialShipmentTree(p: PedidoV9): string {
  const pend = p.linhas.filter((l) => l.pendente);
  if (!p.expedicoes.length) return `<div class="g9-vazio">${L(truck)}<b>Ainda sem expedições.</b><span>${p.recolher ? 'Este pedido levanta-se no balcão.' : 'O pedido ainda não saiu do armazém.'}</span></div>`;
  return `<div class="o9-arv"><div class="o9-arv__raiz">${L(receipt)}<b>${esc(p.num)}</b><small>${somaQ(p, 'pedida')} un. pedidas</small></div>
    <ul class="o9-arv__ramos">${p.expedicoes.map((e, i) => `<li class="o9-arv__r" style="--i:${i}"><details${i === 0 ? ' open' : ''}><summary>${L(truck)}<b>${esc(e.guia)}</b><small>${esc(e.data)}${e.hora ? ` ${esc(e.hora)}` : ''} · ${e.linhas.reduce((s, l) => s + l.qtd, 0)} un.${e.fatura ? ` · fatura ${esc(e.fatura)}` : ''}</small>${e.demo ? seloDemo('Demo') : ''}</summary>
      <ul class="o9-arv__l">${e.linhas.map((l) => `<li>${l.qtd} × ${esc(l.desc)}</li>`).join('')}</ul></details></li>`).join('')}
      ${pend.length ? `<li class="o9-arv__r o9-arv__r--pend" style="--i:${p.expedicoes.length}"><details open><summary>${L(hourglass)}<b>Por expedir</b><small>${pend.reduce((s, l) => s + l.pendente, 0)} un.</small></summary><ul class="o9-arv__l">${pend.map((l) => `<li>${l.pendente} × ${esc(l.artigo ? `${l.artigo.fabricante} ${l.artigo.ref}` : l.desc)} — ${l.previsao?.confirmada && l.previsao.data ? `previsto ${esc(l.previsao.data)}` : 'sem previsão confirmada'}</li>`).join('')}</ul></details></li>` : ''}</ul></div>`;
}
/** pedido → guias → faturas → devoluções → notas de crédito (sem assumir um para um); reutilizável nas Guias, Faturas e Devoluções */
export function OrderDocumentFlow(p: PedidoV9): string {
  const no = (tipo: string, num: string, ic: string, sub: string) => `<button type="button" class="o9-dn o9-dn--${tipo}" data-o9-doc="${tipo}:${esc(num)}">${L(ic)}<span><b>${esc(num)}</b><small>${esc(sub)}</small></span></button>`;
  if (!p.expedicoes.length) return `<div class="o9-flux"><div class="o9-flux__col">${no('pedido', p.num, receipt, 'Pedido')}</div><p class="g9-sub">Ainda sem guia nem fatura: o pedido não saiu do armazém.</p></div>`;
  return `<div class="o9-flux"><div class="o9-flux__col">${no('pedido', p.num, receipt, `Pedido · ${p.data}`)}</div>
    <ul class="o9-flux__ramos">${p.expedicoes.map((e, i) => { const devs = p.devolucoes.filter((d) => d.guia === e.guia); return `<li style="--i:${i}"><div class="o9-flux__seq">${no('guia', e.guia, fileText, `Guia de remessa · ${e.data}`)}${e.fatura ? `<span class="o9-flux__seta" aria-hidden="true"></span>${no('fatura', e.fatura, receipt, 'Fatura')}` : '<span class="o9-flux__nada">Sem fatura ainda</span>'}${devs.map((d) => `<span class="o9-flux__seta" aria-hidden="true"></span>${no('devolucao', d.num, undo, `Devolução · ${d.estado}`)}${d.nc ? `<span class="o9-flux__seta" aria-hidden="true"></span>${no('credito', d.nc, receipt, 'Nota de crédito')}` : ''}`).join('')}</div></li>`; }).join('')}</ul>
    <div class="o9-flux__ver" data-o9-docver aria-live="polite"></div></div>`;
}
export function documentoResumo(tipo: string, num: string): string {
  const abrir = (ecra: string, chave: string, t: string) => `<button type="button" class="btn btn--sm" data-o9-ir="${ecra}" data-chave="${chave}" data-valor="${esc(num)}">${L(fileText, 'btn__icone')}<span class="btn__rotulo">${t}</span></button>`;
  if (tipo === 'guia') { const g = GUIAS.find((x) => x.num === num); return g ? `<p><b>${esc(g.num)}</b> · ${esc(g.data)} · armazém ${esc(g.armazem)} · ${g.linhas.length} linhas · ${esc(g.obs)}</p>${abrir('guias', 'goparts:abrir-guia', 'Abrir nas Guias de remessa')}` : `<p><b>${esc(num)}</b> — guia de demonstração, sem documento.</p>`; }
  if (tipo === 'fatura') { const f = FATURAS.find((x) => x.num === num); return f ? `<p><b>${esc(f.num)}</b> · vence a ${esc(f.vencimento)} · ${esc({ paga: 'paga', aberto: 'por pagar', vencida: 'vencida', creditada: 'creditada' }[f.pagamento])}</p>${abrir('faturas', 'goparts:abrir-fatura', 'Abrir nas Faturas')}` : `<p><b>${esc(num)}</b> — fatura de demonstração, sem documento.</p>`; }
  if (tipo === 'devolucao') { const d = DEVOLUCOES.find((x) => x.num === num); return d ? `<p><b>${esc(d.num)}</b> · ${esc(NOME_ESTADO[estadoDev(d)])} · ${esc(d.obs)}</p>${abrir('devolucoes', 'goparts:abrir-devolucao', 'Abrir nas Devoluções')}` : ''; }
  if (tipo === 'credito') return `<p><b>${esc(num)}</b> — nota de crédito da devolução.</p>`;
  return `<p><b>${esc(num)}</b> — o pedido.</p>`;
}

/* ---------- recomendações (discretas em pedidos com problemas) ---------- */
export function OrderRecommendations(p: PedidoV9): string {
  const arts = p.linhas.map((l) => l.artigo).filter((a): a is Artigo => !!a), ja = new Set(arts.map((a) => a.ref));
  const v = new Set<string>(); const un = (rs: Recomendacao[]) => rs.filter((r) => valida(r) && !ja.has(r.artigo.ref) && !v.has(r.artigo.ref) && v.add(r.artigo.ref));
  if (p.atencao || p.estado === 'parcial' || p.estado === 'aguarda') {
    const alts = p.linhas.filter((l) => l.pendente && l.artigo).flatMap((l) => S.compat.alternativas(l.artigo!.ref)).filter((r) => r.artigo.porto + r.artigo.sacavem > 0);
    return `<p class="o9-nota">${L(ICONES.info)}Com artigos ainda por expedir, só mostramos o que ajuda a resolver.</p>${alts.length ? ProductRecommendations('Alternativas disponíveis', 'Para os artigos pendentes — com a medida que confirma a equivalência', alts, { compacto: true, icone: ICONES.arrowLeftRight }) : '<p class="g9-sub">Sem alternativas verificadas em stock para os artigos pendentes.</p>'}`;
  }
  const secs: [string, string, Recomendacao[]][] = [
    ['Volte a encomendar', 'Deste pedido, no catálogo online', arts.map((a) => ({ artigo: a, base: 'historico' as const, razao: 'Já comprado anteriormente pela sua empresa.' }))],
    ['Complete esta montagem', 'Compatibilidade técnica, com a medida que a confirma', un(arts.flatMap((a) => S.compat.compativeis(a.ref)))],
    ['Frequentemente comprados em conjunto', 'Relação comercial — não é uma compatibilidade', un(arts.flatMap((a) => S.relacoes.compradosEmConjunto(a.ref)))],
    ['Artigos complementares à sua compra', 'Habituais na mesma desmontagem', un(arts.flatMap((a) => S.relacoes.complementos(a.ref)))],
    ['Produtos para os seus equipamentos', 'Associados ao mesmo equipamento da sua Garagem', un(arts.flatMap((a) => equipamentosDe(a.ref).flatMap((e) => S.parque.componentes(e.id).map((c) => ({ artigo: c.artigo, base: 'associado' as const, razao: `Associado ao mesmo equipamento da sua Garagem: ${e.nome} ${e.codigo}.` })))))],
  ].filter(([, , rs]) => rs.length) as [string, string, Recomendacao[]][];
  return secs.length ? `<div class="o9-recs">${secs.map(([t, s, rs], i) => `<div class="o9-recs__s" style="--i:${i}">${ProductRecommendations(t, s, rs.slice(0, 3), { compacto: true })}</div>`).join('')}</div>` : '<p class="g9-sub">Os artigos deste pedido não estão no catálogo online: sem recomendações com dados.</p>';
}

/* ---------- ReorderReview ---------- */
export type ItemRep = { desc: string; ref?: string; qtd: number; precoAntes: number | null; origem: string };
export function ReorderReview(its: ItemRep[], titulo: string): string {
  const linhas = its.map((it, i) => {
    const a = it.ref ? S.catalogo.artigo(it.ref) : undefined, alt = a ? undefined : undefined;
    const agora = a?.preco ?? null, dif = agora !== null && it.precoAntes !== null ? agora - it.precoAntes : null;
    return `<li class="o9-rv__l${a ? '' : ' is-fora'}" style="--i:${i}" data-o9-rv="${i}" data-ref="${esc(it.ref ?? '')}" data-preco="${agora ?? 0}">
      ${a ? azulejoPeca(imgDe(a), 'g9-mini', a.ref) : azulejoPeca(it.desc, 'g9-mini')}
      <span class="o9-rv__t"><b>${esc(a ? `${a.fabricante} ${a.ref}` : it.desc)}</b><small>${esc(it.origem)}</small></span>
      ${a ? `<span class="o9-rv__p"><span>Antes ${it.precoAntes === null ? '—' : euros(it.precoAntes)}</span><b>Agora ${agora === null ? 'sob consulta' : euros(agora)}</b>${dif !== null && Math.abs(dif) > .005 ? `<small class="${dif > 0 ? 'o9-sobe' : 'o9-desce'}">${dif > 0 ? '+' : '−'}${euros(Math.abs(dif))} por un.</small>` : '<small>Sem alteração</small>'}</span>
        <span class="o9-rv__d">${disponibilidade(a)}${alt ?? ''}</span>
        <div class="v9-qtd" role="group" aria-label="Quantidade"><button type="button" data-o9-rv-q="-1" aria-label="Menos uma">${L(ICONES.minus)}</button><output>${it.qtd}</output><button type="button" data-o9-rv-q="1" aria-label="Mais uma">${L(ICONES.plus)}</button></div>`
      : `<span class="o9-rv__fora">Não está no catálogo online — pode estar descontinuada ou ter outro código. ${S.catalogo.procurar(it.desc, 1)[0] ? '' : ''}Peça-a à equipa comercial.</span><span></span><span></span>`}
      <button type="button" class="o9-rv__x" data-o9-rv-tirar="${i}" aria-label="Tirar ${esc(it.desc)}">${L(x)}</button></li>`;
  }).join('');
  return `<div class="o9-rv" data-o9-review><header class="o9-rv__cab"><h2 id="o9-rv-t">${esc(titulo)}</h2><p class="g9-sub">Reveja antes de pôr no carrinho: os preços e as condições de antes podem ter mudado.</p><button type="button" class="v9-bot__icone" data-o9-rv-fechar aria-label="Fechar a revisão">${L(x)}</button></header>
    <ul class="o9-rv__lista" role="list">${linhas}</ul>
    <footer class="o9-rv__pe"><p aria-live="polite"><span data-o9-rv-n></span><b data-o9-rv-total></b><small>sem IVA, preços de hoje</small></p><button type="button" class="btn btn--acao g9-qo__add" data-o9-rv-add>${L(ICONES.cart, 'btn__icone')}<span class="btn__rotulo">Adicionar ao carrinho</span></button></footer></div>`;
}
export const itensDoPedido = (p: PedidoV9, idx?: number[]): ItemRep[] => p.linhas.filter((l) => !idx || idx.includes(l.i)).map((l) => ({ desc: l.desc, ref: l.artigo?.ref, qtd: l.pedida, precoAntes: l.artigo ? l.precoUn : null, origem: `Do pedido ${p.num} (${l.pedida} un. a ${euros(l.precoUn)})` }));
export const itensHabituais = (): ItemRep[] => S.historico.maisCompradas(6).map((x) => ({ desc: `${x.artigo.fabricante} ${x.artigo.ref}`, ref: x.artigo.ref, qtd: Math.max(1, Math.round(x.qtd / x.vezes)), precoAntes: null, origem: `Compra habitual: ${plural(x.vezes, 'encomenda', 'encomendas')}` }));

/* ---------- OrderNotifications: só o que os dados registam ---------- */
export function OrderNotifications(lidas: string[]): string {
  const ps = servicoPedidos.lista();
  const evs = [
    ...ps.flatMap((p) => p.etapas.filter((e) => e.quando && /Confirmado|Expedido|Entregue|Levantado/.test(e.nome)).map((e) => ({ id: `${p.num}|${e.nome}|${e.quando}`, num: p.num, quando: e.quando, texto: /Expedido em parte/.test(e.nome) ? `Expedição parcial${e.nota ? ` — ${e.nota}` : ''}` : /Expedido/.test(e.nome) ? `Nova guia de remessa${e.nota ? ` — ${e.nota}` : ''}` : /Confirmado/.test(e.nome) ? 'Pedido confirmado' : 'Pedido concluído', demo: p.demo }))),
    ...ps.flatMap((p) => p.linhas.filter((l) => l.pendente && l.previsao?.confirmada && l.previsao.data).map((l) => ({ id: `${p.num}|prev|${l.i}`, num: p.num, quando: l.previsao!.data, texto: `Previsão: ${l.pendente} × ${l.artigo ? l.artigo.ref : l.desc} a ${l.previsao!.data}`, demo: p.demo }))),
  ].sort((a, b) => `${k(b.quando.slice(0, 10))}${b.quando.slice(11)}`.localeCompare(`${k(a.quando.slice(0, 10))}${a.quando.slice(11)}`)).slice(0, 6);
  const novas = evs.filter((e) => !lidas.includes(e.id)).length;
  return `<details class="o9-notif" data-o9-notif><summary>${L(bell)}Acontecimentos${novas ? `<b class="o9-notif__n">${novas}</b>` : ''}</summary>
    <ul role="list">${evs.map((e) => `<li class="${lidas.includes(e.id) ? 'is-lida' : ''}"><button type="button" data-o9-abrir="${esc(e.num)}" data-o9-ev="${esc(e.id)}"><time>${esc(e.quando)}</time><b>${esc(e.num)}</b><span>${esc(e.texto)}</span>${e.demo ? seloDemo('Demo') : ''}</button></li>`).join('')}</ul></details>`;
}

/* ---------- OrderDetail ---------- */
export type AbaO = 'resumo' | 'artigos' | 'acompanhamento' | 'expedicoes' | 'documentos' | 'recomendacoes' | 'apoio';
const ABAS: [AbaO, string][] = [['resumo', 'Resumo'], ['artigos', 'Artigos'], ['acompanhamento', 'Acompanhamento'], ['expedicoes', 'Expedições'], ['documentos', 'Documentos'], ['recomendacoes', 'Recomendações'], ['apoio', 'Apoio comercial']];
export function abaO(p: PedidoV9, a: AbaO, porEquip = false): string {
  if (a === 'artigos') {
    const grupos = porEquip ? (() => { const m = new Map<string, LinhaPed[]>(); p.linhas.forEach((l) => { const g = l.artigo ? equipamentosDe(l.artigo.ref).map((e) => `${e.nome} ${e.codigo}`).join(' · ') || (p.matricula ? `Viatura ${p.matricula}` : 'Sem equipamento associado') : p.matricula ? `Viatura ${p.matricula}` : 'Sem equipamento associado'; m.set(g, [...(m.get(g) ?? []), l]); }); return [...m]; })() : [];
    return `<div class="o9-art"><div class="o9-art__barra"><label class="p9-op"><input type="checkbox" data-o9-todos><span>Escolher todos</span></label><span class="o9-art__n" data-o9-sel-n>Nenhum escolhido</span>
      <button type="button" class="btn btn--sm" data-o9-rep-sel disabled>${L(ICONES.repeat, 'btn__icone')}<span class="btn__rotulo">Repetir os escolhidos</span></button><button type="button" class="btn btn--sm" data-o9-assoc-sel disabled>${L(link, 'btn__icone')}<span class="btn__rotulo">Associar a uma montagem</span></button>
      <label class="p9-op o9-art__eq"><input type="checkbox" data-o9-por-equip${porEquip ? ' checked' : ''}><span>Agrupar por equipamento</span></label></div>
      ${porEquip ? grupos.map(([g, ls]) => `<h4 class="o9-art__g">${L(factory)}${esc(g)}</h4>${linhasHtml({ ...p, linhas: ls }, true)}`).join('') : linhasHtml(p, true)}</div>`;
  }
  if (a === 'acompanhamento') return OrderTimeline(p);
  if (a === 'expedicoes') return PartialShipmentTree(p);
  if (a === 'documentos') return OrderDocumentFlow(p);
  if (a === 'recomendacoes') return OrderRecommendations(p);
  if (a === 'apoio') return `<form class="o9-apoio" data-o9-apoio-form><p>Sobre o pedido <b>${esc(p.num)}</b>${p.atencao ? ` — ${esc(p.atencao.toLowerCase())}` : ''}.</p><label for="o9-apoio-t">O que precisa</label><textarea id="o9-apoio-t" rows="4" placeholder="Ex.: preciso dos amortecedores até sexta; aceito outra marca."></textarea>
    <div class="o9-apoio__b"><button type="submit" class="btn btn--acao btn--sm">${L(headset, 'btn__icone')}<span class="btn__rotulo">Enviar à equipa comercial</span></button><button type="button" class="btn btn--sm" data-g9-bot-o="apoio">${L(ICONES.users, 'btn__icone')}<span class="btn__rotulo">Perguntar ao bot</span></button></div><p class="o9-apoio__ok" data-o9-apoio-ok role="status" hidden></p></form>`;
  /* resumo */
  const pe = somaQ(p, 'pedida'), ex = somaQ(p, 'expedida');
  return `<div class="o9-res"><dl class="g9-factos o9-factos"><div><dt>Data</dt><dd>${esc(p.data)}</dd></div><div><dt>Ref. interna</dt><dd>${esc(p.refCliente || '—')}</dd></div><div><dt>Armazém</dt><dd>${esc(p.armazem)}</dd></div><div><dt>${p.recolher ? 'Levantamento' : 'Entrega'}</dt><dd>${esc(previsaoTexto(p))}</dd></div><div><dt>Valor</dt><dd>${euros(p.valor)}</dd></div><div><dt>Expedido</dt><dd>${ex} de ${pe} un.</dd></div></dl>
    ${p.atencao ? `<p class="o9-aviso">${L(alert)}${esc(p.atencao)}</p>` : ''}${p.obs ? `<p class="g9-sub">Observações: ${esc(p.obs)}</p>` : ''}
    <div class="o9-res__b"><button type="button" class="btn btn--acao btn--sm" data-o9-rep-pedido="${esc(p.num)}">${L(ICONES.repeat, 'btn__icone')}<span class="btn__rotulo">Repetir o pedido</span></button>${p.linhas.some((l) => l.pendente) ? `<button type="button" class="btn btn--sm" data-o9-aba="artigos">${L(hourglass, 'btn__icone')}<span class="btn__rotulo">Ver o que falta</span></button>` : ''}${p.matricula ? `<button type="button" class="btn btn--sm" data-o9-garagem="v-${esc(p.matricula)}">${L(factory, 'btn__icone')}<span class="btn__rotulo">Viatura ${esc(p.matricula)} na Garagem</span></button>` : ''}</div>
    ${OrderTimeline(p)}</div>`;
}
export function OrderDetail(p: PedidoV9, a: AbaO = 'resumo'): string {
  return `<header class="o9-det__cab"><div><p class="g9-card__tipo">${L(receipt)}Pedido${p.demo ? ` ${seloDemo()}` : ''}</p><h2 class="o9-det__t" id="o9-det-t">${esc(p.num)}</h2><p class="o9-det__s">${estadoSelo(p)}<span>${esc(p.data)} · ${plural(p.linhas.length, 'artigo', 'artigos')} · ${euros(p.valor)}</span></p></div>
      <button type="button" class="v9-bot__icone" data-o9-fechar aria-label="Fechar o pedido">${L(x)}</button></header>
    <div class="g9-abas o9-abas" role="tablist" aria-label="Detalhe do pedido">${ABAS.map(([k2, t]) => `<button type="button" role="tab" class="g9-aba" id="o9-aba-${k2}" aria-selected="${k2 === a}" tabindex="${k2 === a ? 0 : -1}" data-o9-aba="${k2}">${t}${k2 === 'artigos' && p.linhas.some((l) => l.pendente) ? `<small>${p.linhas.filter((l) => l.pendente).length} pend.</small>` : ''}</button>`).join('')}<span class="g9-abas__marca" aria-hidden="true"></span></div>
    <div class="g9-painel" role="tabpanel" aria-labelledby="o9-aba-${a}" tabindex="0" data-o9-painel>${abaO(p, a)}</div>`;
}

/* ---------- a página ---------- */
export type EstadoPaginaO = '' | 'carga' | 'erro' | 'vazio';
const esq = () => `<div class="p9-esq" aria-hidden="true">${Array.from({ length: 6 }, (_, i) => `<div class="p9-esq__r" style="--i:${i}"><i></i><span><b></b><b></b><b></b></span><em></em></div>`).join('')}</div>`;
export function pedidosV9Html(est: EstadoPaginaO = ''): string {
  const f = FILTROS0();
  const corpo = est === 'carga' ? esq() : est === 'erro' ? `<div class="g9-vazio g9-vazio--erro" role="alert">${L(alert)}<b>Os pedidos não carregaram.</b><span>A lista não chegou agora; os documentos e o bot continuam.</span><button type="button" class="btn btn--sm" data-o9-tentar>${L(ICONES.rotate, 'btn__icone')}<span class="btn__rotulo">Tentar de novo</span></button></div>`
    : est === 'vazio' ? `<div class="g9-vazio g9-vazio--grande">${L(receipt)}<b>Ainda não há pedidos nesta conta.</b><span>Quando encomendar, cada pedido aparece aqui com o que foi expedido e o que falta.</span><button type="button" class="btn btn--acao btn--sm" data-o9-ir="pesquisa">${L(ICONES.search, 'btn__icone')}<span class="btn__rotulo">Pesquisar peças</span></button></div>` : '';
  return `<div class="portal portal--v3 portal--v22 portal--noite portal--ini3 portal--v9 portal--o9">
  <main class="o9" data-o9${est ? ` data-estado="${est}"` : ''}>
    <header class="o9-cabeca"><div><h1 class="gar__titulo">Pedidos</h1><p class="gar__sub">O que comprou, o que já recebeu e o que falta — e voltar a encomendar.</p></div>
      <div class="o9-cabeca__b">${est ? '' : OrderNotifications([])}<button type="button" class="btn btn--sm" data-o9-habituais>${L(ICONES.repeat, 'btn__icone')}<span class="btn__rotulo">Compras habituais</span></button></div></header>
    <div data-o9-resumo>${est ? '' : OrdersOverview(f)}</div>
    <div class="o9-barra"${est ? ' hidden' : ''}>
      <label class="g9-procura o9-procura">${L(ICONES.search)}<span class="sr-only">Pesquisar pedidos</span><input type="search" data-o9-q autocomplete="off" placeholder="Pedido, referência interna, artigo, marca, equipamento, guia ou fatura"></label>
      <details class="o9-filtros" data-o9-filtros-d><summary>${L(ICONES.ruler)}Filtros<b data-o9-filtros-n></b></summary>
        <form class="o9-filtros__f" data-o9-filtros onsubmit="return false">
          <label>De<input type="date" data-o9-f="de"></label><label>Até<input type="date" data-o9-f="ate"></label>
          <label>Valor mín. (€)<input inputmode="decimal" data-o9-f="vmin"></label><label>Valor máx. (€)<input inputmode="decimal" data-o9-f="vmax"></label>
          <label>Equipamento<select data-o9-f="equip"><option value="">Todos</option>${S.parque.lista().map((e) => `<option value="${esc(e.id)}">${esc(e.codigo)} · ${esc(e.nome)}</option>`).join('')}</select></label>
          <label class="p9-op"><input type="checkbox" data-o9-f="soPend"><span>Com artigos pendentes</span></label><label class="p9-op"><input type="checkbox" data-o9-f="soParcial"><span>Entregas parciais</span></label>
          <div class="o9-filtros__b"><button type="button" class="btn btn--sm" data-o9-guardar-f>${L(save, 'btn__icone')}<span class="btn__rotulo">Guardar estes filtros</span></button><button type="button" class="btn btn--sm" data-o9-limpar>${L(x, 'btn__icone')}<span class="btn__rotulo">Limpar</span></button></div>
          <div class="o9-guardados" data-o9-guardados></div></form></details>
      <div class="g9-seg g9-seg--vista" role="group" aria-label="Vista"><button type="button" class="g9-seg__b" data-o9-vista="lista" aria-pressed="true">${L(list)}<span>Lista</span></button><button type="button" class="g9-seg__b" data-o9-vista="blocos" aria-pressed="false">${L(layoutGrid)}<span>Blocos</span></button><button type="button" class="g9-seg__b" data-o9-vista="cronologia" aria-pressed="false">${L(calendar)}<span>Cronologia</span></button><button type="button" class="g9-seg__b" data-o9-vista="pendentes" aria-pressed="false">${L(hourglass)}<span>Artigos pendentes</span></button></div>
      <button type="button" class="btn btn--sm" data-o9-exportar>${L(download, 'btn__icone')}<span class="btn__rotulo">Exportar CSV</span></button>
    </div>
    <p class="o9-n" data-o9-n aria-live="polite"></p>
    <div class="o9-corpo" data-o9-corpo${est === 'carga' ? ' aria-busy="true"' : ''}>${corpo}</div>
    <aside class="o9-det" data-o9-det aria-labelledby="o9-det-t" hidden></aside>
    <dialog class="o9-rvj" data-o9-rvj aria-labelledby="o9-rv-t"></dialog>
    <div class="p9-menu" data-p9-menu role="menu" hidden></div>
    ${PartsAssistant()}
  </main>
  <p class="sr-only" role="status" aria-live="polite" data-mt-aviso></p>
</div>`;
}
export { artigoDe, REFERENCIAS };
