/* =========================================================
   PEÇA A PEÇA — Início V9: o que mexe (2 dez. 2026). Ver portal/v9/.
   - SmartSearch: a lista abre ao focar (pesquisas recentes e sugestões) e muda a cada letra (produtos, categorias,
     equipamentos, aplicações); setas, Enter, Esc; «/» foca a pesquisa. Escolher abre o sítio certo (a ficha, o grupo
     do catálogo, as peças do veículo, o conjunto); Enter sem escolha leva à Pesquisar peças com o texto.
   - Bot Peça a Peça: abre e minimiza sem perder a conversa (sessionStorage), largura pelo puxador (rato ou setas,
     guardada), não bloqueia a página (não é modal). Responde com os serviços de demonstração (servicos.ts) e, para
     pedidos, guias, faturas e devoluções, com o mesmo motor do assistente antigo. Sem serviço de conversação ligado.
   - Recomendações: depois de «Adicionar», a sugestão aparece por cima do botão do bot (uma vez por artigo) ou entra
     na conversa, se estiver aberta.
   - Conjunto, «Volte a encomendar», «Mais para a sua empresa», «Consultados recentemente» e a entrada escalonada.
   Com «reduzir movimento» nada anda: tudo aparece no sítio.
   ========================================================= */
import * as carrinho from './carrinho';
import { responder } from './sugestoes';
import { servicosDemo as S, norm, type Artigo, type Recomendacao } from '../portal/v9/servicos';
import { AssistantProductCard, RecommendationReason, CompatibleParts, ACOES_BOT, ACOES_EQUIP, ACOES_PESQ, ACOES_CAT, ACOES_PED, esc, euros, L, ICONES, valida, seloDemo, imgDe } from '../portal/v9/componentes';
import { MAIS_PESQUISADOS } from '../portal/montra';
import { mostrar } from '../../../comum/ecras';
import { servicoPedidos, EST, previsaoTexto } from '../portal/v9/pedidos-v9';
import { azulejoPeca } from '../portal/pecas-img';

const quieto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.animacoes === 'nao';
const vivoV9 = () => document.querySelector<HTMLElement>('.ecra:not([hidden]) > .versao:not([hidden]) .portal--v9');
const ler = <T,>(k: string, d: T, s: Storage = sessionStorage): T => { try { const v = s.getItem(k); return v ? JSON.parse(v) as T : d; } catch { return d; } };
const gravar = (k: string, v: unknown, s: Storage = sessionStorage) => { try { s.setItem(k, JSON.stringify(v)); } catch { /* sem armazenamento */ } };
const K = { contexto: 'goparts:v9:contexto', recentes: 'goparts:v9:pesquisas', vistos: 'goparts:v9:vistos', conversa: 'goparts:v9:conversa', bot: 'goparts:v9:bot', largura: 'goparts:v9:bot-largura', sugeridos: 'goparts:v9:sugeridos' };

/** Dispara os cliques que a montra já sabe tratar (data-mt-ficha, data-mt-grupo, data-pecas-matricula, data-mt-pesquisar…) */
function clicar(portal: HTMLElement, attrs: Record<string, string>): void {
  const b = document.createElement('button'); b.type = 'button'; b.hidden = true;
  Object.entries(attrs).forEach(([k, v]) => b.setAttribute(k, v)); portal.append(b); b.click(); b.remove();
}
function verArtigo(ref: string): void { const v = ler<string[]>(K.vistos, [], localStorage).filter((x) => x !== ref); gravar(K.vistos, [ref, ...v].slice(0, 8), localStorage); }

/* =========================================================
   SmartSearch
   ========================================================= */
type Opcao = { grupo: string; html: string; acao: (p: HTMLElement) => void; texto: string };
function realcar(txt: string, q: string): string {
  const e = esc(txt); if (!q) return e;
  const i = norm(txt).indexOf(norm(q)); if (i < 0 || norm(txt).length !== txt.length) return e;
  return `${esc(txt.slice(0, i))}<mark>${esc(txt.slice(i, i + q.length))}</mark>${esc(txt.slice(i + q.length))}`;
}
function opcoes(q: string): Opcao[] {
  const out: Opcao[] = [];
  if (!q.trim()) {
    const rec = ler<string[]>(K.recentes, [], localStorage);
    const termos = [...rec, ...MAIS_PESQUISADOS.map((m) => m.termo).filter((t) => !rec.includes(t))].slice(0, 5);
    termos.forEach((t, i) => out.push({ grupo: i < rec.length ? 'Pesquisas recentes' : 'Mais pesquisados pela sua conta', texto: t, html: `${L(i < rec.length ? ICONES.history : ICONES.search)}<span class="v9-op__t"><b>${esc(t)}</b></span>`, acao: (p) => pesquisar(p, t) }));
    S.aplicacoes.slice(0, 2).forEach((a) => out.push({ grupo: 'Aplicações industriais', texto: a.nome, html: `${L(ICONES.wrench)}<span class="v9-op__t"><b>${esc(a.nome)}</b><small>${a.refs.length} artigos · ${seloDemo('Demo')}</small></span>`, acao: (p) => abrirBot(p, a.nome) }));
    return out;
  }
  S.catalogo.procurar(q, 5).forEach((a) => out.push({ grupo: 'Produtos', texto: `${a.fabricante} ${a.ref}`, html: `${azulejoPeca(imgDe(a), 'v9-op__img', a.ref)}<span class="v9-op__t"><b>${esc(a.fabricante)} ${realcar(a.ref, q)}</b><small>${realcar(a.designacao, q)}</small></span><span class="v9-op__fim">${a.origem === 'demo' ? seloDemo('Demo') : ''}<span class="v9-disp v9-disp--${a.porto ? 'ok' : a.sacavem ? 'pouco' : 'sem'}"><i></i>${a.porto ? 'Hoje' : a.sacavem ? 'Amanhã' : 'Encomenda'}</span></span>`, acao: (p) => abrirArtigo(p, a) }));
  const nq = norm(q);
  S.catalogo.categorias().filter((c) => norm(c.nome).includes(nq)).slice(0, 3).forEach((c) => out.push({ grupo: 'Categorias', texto: c.nome, html: `${L(ICONES.packagePlus)}<span class="v9-op__t"><b>${realcar(c.nome, q)}</b><small>${c.n} ${c.n === 1 ? 'referência' : 'referências'}</small></span>`, acao: (p) => { const a = S.catalogo.procurar(c.nome, 1)[0]; if (a?.origem === 'demo') abrirBot(p, c.nome); else clicar(p, { 'data-mt-grupo': c.nome }); } }));
  S.catalogo.marcas().filter((m) => norm(m).startsWith(nq)).slice(0, 2).forEach((m) => out.push({ grupo: 'Marcas', texto: m, html: `${L(ICONES.search)}<span class="v9-op__t"><b>${realcar(m, q)}</b><small>Todas as referências ${esc(m)}</small></span>`, acao: (p) => pesquisar(p, m) }));
  S.equipamentos.lista().filter((g) => norm(`${g.nome} ${g.matricula ?? ''} ${g.detalhe}`).includes(nq) || norm(g.matricula ?? '').replace(/ /g, '') === nq.replace(/ /g, '')).slice(0, 2).forEach((g) => out.push({ grupo: 'Equipamentos', texto: g.nome, html: `<span class="ini4__matricula v9-op__mat">${esc(g.matricula ?? '')}</span><span class="v9-op__t"><b>${realcar(g.nome, q)}</b><small>Peças compatíveis no catálogo</small></span>`, acao: (p) => clicar(p, { 'data-pecas-matricula': g.matricula ?? '' }) }));
  S.aplicacoes.filter((a) => norm(a.nome).includes(nq)).slice(0, 2).forEach((a) => out.push({ grupo: 'Aplicações industriais', texto: a.nome, html: `${L(ICONES.wrench)}<span class="v9-op__t"><b>${realcar(a.nome, q)}</b><small>${a.refs.length} artigos · ${seloDemo('Demo')}</small></span>`, acao: (p) => abrirBot(p, a.nome) }));
  out.push({ grupo: '', texto: q, html: `${L(ICONES.search)}<span class="v9-op__t"><b>Pesquisar «${esc(q)}»</b><small>Em todas as referências e equivalências</small></span><kbd>Enter</kbd>`, acao: (p) => pesquisar(p, q) });
  return out;
}
function pesquisar(p: HTMLElement, t: string): void {
  const rec = ler<string[]>(K.recentes, [], localStorage).filter((x) => x !== t); gravar(K.recentes, [t, ...rec].slice(0, 4), localStorage);
  fecharLista(p); clicar(p, { 'data-mt-pesquisar': t, 'data-mt-modo': /^[A-Z0-9]{2}-?[A-Z0-9]{2}-?[A-Z0-9]{2}$/i.test(t.trim()) ? '0' : '2' });
}
function abrirArtigo(p: HTMLElement, a: Artigo): void {
  verArtigo(a.ref); fecharLista(p);
  if (a.origem === 'catalogo') { clicar(p, { 'data-mt-ficha': a.ref, 'data-mt-fab': a.fabricante }); return; }
  const c = p.querySelector<HTMLElement>('[data-v9-conjunto]'); if (!c) { abrirBot(p, a.ref); return; }
  c.scrollIntoView({ behavior: quieto() ? 'auto' : 'smooth', block: 'center' });
  const el = c.querySelector<HTMLElement>(`[data-v9-conj-ref="${CSS.escape(a.ref)}"]`)?.closest<HTMLElement>('.v9-conj__cartao');
  el?.classList.remove('is-apontado'); void el?.offsetWidth; el?.classList.add('is-apontado');
}
const estado = new WeakMap<HTMLElement, { ops: Opcao[]; i: number }>();
function desenharLista(p: HTMLElement): void {
  const campo = p.querySelector<HTMLInputElement>('[data-v9-pesq-campo]')!, lista = p.querySelector<HTMLElement>('[data-v9-pesq-lista]')!;
  const q = campo.value, ops = opcoes(q); estado.set(p, { ops, i: -1 });
  let g = '';
  lista.innerHTML = ops.map((o, i) => { const cab = o.grupo && o.grupo !== g ? `<p class="v9-op__grupo" role="presentation">${esc(o.grupo)}</p>` : ''; g = o.grupo || g; return `${cab}<div class="v9-op${o.grupo ? '' : ' v9-op--todas'}" role="option" id="v9-op-${i}" aria-selected="false" data-v9-op="${i}" style="--i:${i}">${o.html}</div>`; }).join('')
    + `<div class="v9-pesq__lista-pe"><button type="button" class="v9-ajuda" data-v9-ajuda>${L(ICONES.users)}<span>Precisa de ajuda a encontrar uma peça? <b>Falar com o Bot Peça a Peça</b></span></button></div>`;
  const abrir = lista.hidden; lista.hidden = false;
  lista.style.maxHeight = `${Math.max(220, Math.min(440, window.innerHeight - campo.getBoundingClientRect().bottom - 28))}px`; campo.setAttribute('aria-expanded', 'true'); campo.removeAttribute('aria-activedescendant');
  p.querySelector('[data-v9-pesq]')!.classList.add('is-aberta');
  if (abrir && !quieto()) { lista.classList.remove('is-a-abrir'); void lista.offsetWidth; lista.classList.add('is-a-abrir'); }
}
function fecharLista(p: HTMLElement): void {
  const lista = p.querySelector<HTMLElement>('[data-v9-pesq-lista]'); if (!lista || lista.hidden) return;
  lista.hidden = true; p.querySelector('[data-v9-pesq-campo]')?.setAttribute('aria-expanded', 'false'); p.querySelector('[data-v9-pesq]')?.classList.remove('is-aberta');
}
function moverLista(p: HTMLElement, d: number): void {
  const s = estado.get(p); if (!s || !s.ops.length) return;
  s.i = (s.i + d + s.ops.length) % s.ops.length;
  p.querySelectorAll('[data-v9-op]').forEach((el, i) => el.setAttribute('aria-selected', String(i === s.i)));
  const el = p.querySelector<HTMLElement>(`#v9-op-${s.i}`), lista = el?.closest<HTMLElement>('[data-v9-pesq-lista]');
  /* só a lista rola: scrollIntoView mexeria a página (e a cena 3D, que anda com o scroll) */
  if (el && lista) { const t = el.offsetTop, f = t + el.offsetHeight; if (t < lista.scrollTop) lista.scrollTop = t - 6; else if (f > lista.scrollTop + lista.clientHeight) lista.scrollTop = f - lista.clientHeight + 6; }
  p.querySelector('[data-v9-pesq-campo]')!.setAttribute('aria-activedescendant', `v9-op-${s.i}`);
}
/** o exemplo que muda no campo vazio (para com o foco e com «reduzir movimento») */
function exemplos(p: HTMLElement): void {
  const el = p.querySelector<HTMLElement>('[data-v9-exemplos]'); if (!el) return;
  const lista = JSON.parse(el.dataset.v9Exemplos!) as string[]; let i = 0;
  window.setInterval(() => {
    if (quieto() || !p.isConnected || document.activeElement?.matches('[data-v9-pesq-campo]') || p.querySelector<HTMLInputElement>('[data-v9-pesq-campo]')!.value) return;
    i = (i + 1) % lista.length; const s = el.querySelector<HTMLElement>('[data-v9-exemplo]')!;
    s.classList.add('is-a-sair'); window.setTimeout(() => { s.textContent = lista[i]; s.classList.remove('is-a-sair'); }, 220);
  }, 2600);
}

/* =========================================================
   Bot Peça a Peça
   ========================================================= */
/* (2 dez.) o contexto: o equipamento (e o componente) que a Garagem V9 tem aberto. Fica na sessão, por isso
   acompanha a conversa de ecrã em ecrã; muda-se ou tira-se na barra do painel. */
export type Contexto = { id: string; rotulo: string; ref?: string; tipo?: 'equipamento' | 'pesquisa' | 'catalogo' | 'pedido'; catalogo?: { familia?: string; serie?: string; marca?: string; aplicacao?: string; refs: string[] }; pesquisa?: { q: string; refs: string[]; resultados: string[]; sugestao?: string } };
export const contexto = () => ler<Contexto | null>(K.contexto, null);
export function definirContexto(c: Contexto | null): void {
  if (c) gravar(K.contexto, c); else try { sessionStorage.removeItem(K.contexto); } catch { /* nada */ }
  const p = vivoV9(); if (p) pintarContexto(p);
}
function pintarContexto(p: HTMLElement): void {
  const bar = p.querySelector<HTMLElement>('[data-v9-bot-ctx]'); if (!bar) return;
  const c = contexto(); bar.hidden = !c;
  const acoes = p.querySelector<HTMLElement>('[data-v9-bot-acoes]')!, lista = c ? (c.tipo === 'pesquisa' ? ACOES_PESQ : c.tipo === 'catalogo' ? ACOES_CAT : c.tipo === 'pedido' ? ACOES_PED : ACOES_EQUIP) : ACOES_BOT, k = lista.map(([x]) => x).join('|');
  if (acoes.dataset.k !== k) { acoes.dataset.k = k; acoes.innerHTML = lista.map(([x, t]) => `<button type="button" data-v9-bot-acao="${x}">${t}</button>`).join(''); }
  if (!c) return;
  const a = c.ref && !c.tipo?.match(/pesquisa|catalogo|pedido/) ? S.catalogo.artigo(c.ref) : undefined;
  bar.querySelector('[data-v9-ctx-t]')!.textContent = a ? `${c.rotulo} · ${a.fabricante} ${a.ref}` : c.rotulo;
  const sel = bar.querySelector<HTMLSelectElement>('[data-v9-ctx-mudar]')!;
  sel.hidden = c.tipo === 'pesquisa' || c.tipo === 'catalogo' || c.tipo === 'pedido';
  sel.innerHTML = `<option value="">Mudar…</option>${S.parque.lista().map((e) => `<option value="${esc(e.id)}"${e.id === c.id ? ' disabled' : ''}>${esc(e.codigo)} · ${esc(e.nome)}</option>`).join('')}`;
}
const rotuloDe = (id: string) => { const e = S.parque.equipamento(id); return e ? (e.carro ? `${e.nome} ${e.codigo}` : `${e.nome} ${e.codigo} — ${e.linha}`) : id; };
export { rotuloDe };
type EstadoBot = { aberto: boolean; intencao: string };
const botDe = (p: HTMLElement) => p.querySelector<HTMLElement>('[data-v9-bot]')!;
const conversa = (p: HTMLElement) => p.querySelector<HTMLElement>('[data-v9-bot-conversa]')!;
const guardar = (p: HTMLElement) => gravar(K.conversa, conversa(p).innerHTML);
const cartoes = (as: Artigo[], razoes?: (Recomendacao | undefined)[]) => `<div class="v9-msg__cartoes">${as.map((a, i) => AssistantProductCard(a, { compacto: true, i, razao: razoes?.[i] })).join('')}</div>`;
const saudar = () => { const h = new Date().getHours(); return h < 12 ? 'Bom dia' : h < 20 ? 'Boa tarde' : 'Boa noite'; };
const BOAS_VINDAS = () => `<li class="v9-msg">${saudar()}. Sou o <b>Bot Peça a Peça</b>: encontro peças, referências equivalentes e componentes compatíveis, e consulto stock e encomendas da sua conta. O que não souber, digo — e passo a um técnico.<small class="v9-msg__nota">Nesta demonstração respondo com os dados do portal; o serviço de conversação ainda não está ligado.</small></li>`;
const PEDIDOS_INTENCAO: Record<string, string> = {
  encontrar: 'Diga a referência, a designação, a marca, o equipamento ou a aplicação. Uma medida também serve (ex.: «furo 30 mm»).',
  equivalente: 'Qual é a referência? Procuro as equivalências registadas no catálogo.',
  compativeis: 'De que artigo ou equipamento? Só mostro compatibilidades com dados que as confirmem.',
  disponibilidade: 'Qual é a referência? Digo o stock no Porto e em Sacavém e quando sai.',
  encomenda: 'Indique o número do pedido, da guia ou da fatura — ou pergunte pelos pedidos em curso.',
  alternativa: 'Qual é a referência? Procuro alternativas com dimensões equivalentes.',
};
function refNoTexto(t: string): Artigo | undefined {
  const c = norm(t).replace(/ /g, '');
  return S.catalogo.procurar(t, 8).find((a) => c.includes(norm(a.ref).replace(/ /g, '')));
}
function porMedida(t: string): Artigo[] {
  const m = /(\d+(?:[.,]\d+)?)\s*mm/i.exec(t); if (!m) return [];
  const n = m[1].replace('.', ',');
  return Object.entries(S.fichas).filter(([, f]) => Object.values(f).some((v) => v === `${n} mm`)).map(([ref]) => S.catalogo.artigo(ref)!).filter(Boolean);
}
function responderPesquisa(intencao: string, c: Contexto): string | null {
  const ps = c.pesquisa; if (!ps) return null;
  const sel = ps.refs.length ? ps.refs : ps.resultados.slice(0, 1), arts = sel.map((r) => S.catalogo.artigo(r)).filter((a): a is Artigo => !!a);
  const nada = 'Escolha um artigo nos resultados (ou marque «Comparar») e pergunte outra vez.';
  if (intencao === 'p-encontrar') {
    const rs = ps.resultados.map((r) => S.catalogo.artigo(r)).filter((a): a is Artigo => !!a);
    const apl = ps.sugestao ? `<p class="v9-msg__apl">Posso aplicar à pesquisa: <b>${esc(ps.sugestao)}</b>. <button type="button" class="bot__ir" data-p9-aplicar="${esc(ps.sugestao)}">Aplicar estes filtros ›</button></p>` : '';
    if (rs.length) return `Para «${esc(ps.q)}» há ${rs.length} ${rs.length === 1 ? 'resultado' : 'resultados'}. Os primeiros:${cartoes(rs.slice(0, 3))}${apl}Se não é isto, diga-me as medidas (d × D × B), o material ou o equipamento onde monta.`;
    return `Não há resultados para «${esc(ps.q)}».${apl} Diga-me as medidas (ex.: «25x52x15»), a marca ou o equipamento — ou peço identificação à equipa técnica. <button type="button" class="bot__ir" data-v9-bot-acao="apoio">Pedir apoio técnico ›</button>`;
  }
  if (intencao === 'equivalente' || intencao === 'p-alternativa') {
    if (!arts.length) return nada;
    const rs = arts.flatMap((a) => S.compat.alternativas(a.ref)).filter((r) => intencao !== 'p-alternativa' || r.artigo.porto + r.artigo.sacavem > 0);
    return rs.length ? `${intencao === 'p-alternativa' ? 'Alternativas em stock' : 'Equivalências'} para ${arts.map((a) => `<b>${esc(a.ref)}</b>`).join(', ')}:${cartoes(rs.map((r) => r.artigo), rs)}` : `Não há ${intencao === 'p-alternativa' ? 'alternativas em stock' : 'equivalências registadas'} para ${arts.map((a) => esc(a.ref)).join(', ')}. Não sugiro uma sem esse dado.`;
  }
  if (intencao === 'p-diferencas') {
    if (arts.length < 2) return 'Marque «Comparar» em dois ou mais artigos e eu explico o que muda entre eles.';
    const campos = [...new Set(arts.flatMap((a) => Object.keys(S.fichas[a.ref] ?? {})))];
    const dif = campos.filter((k) => new Set(arts.map((a) => S.fichas[a.ref]?.[k] ?? '—')).size > 1), iguais = campos.filter((k) => !dif.includes(k));
    const pr = arts.map((a) => `${esc(a.ref)}: ${a.preco === null ? 'sob consulta' : euros(a.preco)}, ${a.porto ? 'sai hoje' : a.sacavem ? 'amanhã' : 'por encomenda'}`).join('; ');
    return `${dif.length ? `O que muda:<ul class="bot__recs">${dif.map((k) => `<li><b>${esc(k)}</b> — ${arts.map((a) => `${esc(a.ref)}: ${esc(S.fichas[a.ref]?.[k] ?? '—')}`).join('; ')}</li>`).join('')}</ul>` : 'Na ficha não há diferenças registadas. '}${iguais.length ? `Igual em: ${iguais.map(esc).join(', ')}. ` : ''}Preço e prazo — ${pr}. <small class="v9-msg__nota">Não digo qual é melhor: depende da montagem.</small>`;
  }
  if (intencao === 'p-complementares') {
    if (!arts.length) return nada;
    const v = new Set<string>(); const rs = arts.flatMap((a) => [...S.compat.compativeis(a.ref), ...S.relacoes.compradosEmConjunto(a.ref)]).filter((r) => valida(r) && !v.has(r.artigo.ref) && v.add(r.artigo.ref));
    return rs.length ? `Com ${arts.map((a) => `<b>${esc(a.ref)}</b>`).join(', ')}:${cartoes(rs.map((r) => r.artigo), rs)}` : `Não tenho complementares com dados para ${arts.map((a) => esc(a.ref)).join(', ')}.`;
  }
  return null;
}
function responderCatalogo(intencao: string, c: Contexto): string | null {
  const k = c.catalogo; if (!k) return null;
  const arts = k.refs.map((r) => S.catalogo.artigo(r)).filter((a): a is Artigo => !!a), onde = [k.familia, k.serie, k.marca].filter(Boolean).join(' · ') || 'este catálogo';
  const irFam = (f: string) => `<button type="button" class="bot__ir" data-c9-ir="${esc(JSON.stringify({ modo: 'familia', familia: f }))}">${esc(f)} ›</button>`;
  const pesq = (o: object, t: string) => `<button type="button" class="bot__ir" data-c9-pesquisar="${esc(JSON.stringify(o))}">${t} ›</button>`;
  if (intencao === 'c-escolher') return arts.length ? `Em <b>${esc(onde)}</b> há ${arts.length} ${arts.length === 1 ? 'artigo' : 'artigos'}. Para escolher, diga-me as medidas (d × D × B), a vedação ou a temperatura — ou filtre na pesquisa técnica. ${pesq({ familia: k.familia ?? '', marcas: k.marca ? [k.marca] : [] }, 'Abrir a pesquisa com esta família')}${cartoes(arts.slice(0, 3))}` : 'Escolha uma família no catálogo e eu ajudo a escolher dentro dela.';
  if (intencao === 'c-gamas') {
    const series = [...new Set(arts.map((a) => (/^(6\d)/.exec(a.ref)?.[1] ? `Série ${/^(6\d)/.exec(a.ref)![1]}` : '')).filter(Boolean))];
    if (series.length > 1) return `Em ${esc(onde)}: ${series.map(esc).join(' e ')}. A série 62 é a ligeira e a 63 a média: para o mesmo furo, a 63 tem mais diâmetro exterior e largura, e aguenta mais carga. Abra a tabela técnica para ver as medidas lado a lado. ${pesq({ familia: k.familia ?? '' }, 'Ver na tabela técnica')}`;
    const vs = [...new Set(arts.map((a) => S.fichas[a.ref]?.['Vedação'] ?? S.fichas[a.ref]?.['Material']).filter(Boolean))];
    return vs.length > 1 ? `Em ${esc(onde)} as gamas distinguem-se por ${vs.map(esc).join(', ')}. Diga-me a montagem e eu mostro as que servem.` : `Não tenho gamas registadas em ${esc(onde)} para comparar.`;
  }
  if (intencao === 'c-complementos') { const v = new Set<string>(); const rs = arts.flatMap((a) => [...S.compat.compativeis(a.ref), ...S.relacoes.complementos(a.ref)]).filter((r) => valida(r) && !arts.some((a) => a.ref === r.artigo.ref) && !v.has(r.artigo.ref) && v.add(r.artigo.ref)); return rs.length ? `Para ${esc(onde)}:${cartoes(rs.slice(0, 4).map((r) => r.artigo), rs.slice(0, 4))}` : `Não tenho complementos com dados para ${esc(onde)}.`; }
  if (intencao === 'c-alternativas') { const rs = arts.flatMap((a) => S.compat.alternativas(a.ref)).filter((r) => !k.marca || r.artigo.fabricante !== k.marca); return rs.length ? `Alternativas de outras marcas:${cartoes(rs.slice(0, 4).map((r) => r.artigo), rs.slice(0, 4))}` : `Não há equivalências registadas para ${esc(onde)} noutras marcas.`; }
  if (intencao === 'c-equip') { const xs = S.parque.lista().flatMap((e) => S.parque.componentes(e.id).filter((x) => !k.familia || x.artigo.ref && arts.some((a) => a.ref === x.artigo.ref) || (k.familia && S.catalogo.artigo(x.artigo.ref)?.categoria && arts.length === 0)).map((x) => ({ e, x }))); return xs.length ? `Nos seus equipamentos, desta seleção:<ul class="bot__recs">${xs.slice(0, 6).map(({ e, x }) => `<li><b>${esc(x.artigo.ref)}</b> — ${esc(e.nome)} ${esc(e.codigo)} (${esc(x.posicao)})</li>`).join('')}</ul>${pesq({ familia: k.familia ?? '', soEquip: true }, 'Pesquisar só os dos meus equipamentos')}` : `Nenhum equipamento da sua Garagem tem componentes de ${esc(onde)} associados. ${k.familia ? irFam(k.familia) : ''}`; }
  return null;
}
function responderPedido(intencao: string, c: Contexto): string | null {
  const p = servicoPedidos.pedido(c.id); if (!p) return null;
  const pend = p.linhas.filter((l) => l.pendente), semInfo = ' Não tenho essa informação confirmada: posso passar à equipa comercial. <button type="button" class="bot__ir" data-v9-bot-acao="apoio">Falar com a equipa comercial ›</button>';
  const nome = (l: (typeof p.linhas)[number]) => esc(l.artigo ? `${l.artigo.fabricante} ${l.artigo.ref}` : l.desc);
  if (intencao === 'o-onde') { const ult = [...p.etapas].reverse().find((e) => e.quando); return `<b>${esc(p.num)}</b>: ${EST[p.estado].nome.toLowerCase()}${ult ? ` — último passo «${esc(ult.nome)}» a ${esc(ult.quando)}${ult.nota ? ` (${esc(ult.nota)})` : ''}` : ''}. ${p.expedicoes.length ? `${p.expedicoes.length} ${p.expedicoes.length === 1 ? 'expedição' : 'expedições'}: ${p.expedicoes.map((e) => esc(e.guia)).join(', ')}.` : 'Ainda não saiu do armazém.'} <button type="button" class="bot__ir" data-o9-aba-bot="acompanhamento">Ver o acompanhamento ›</button>`; }
  if (intencao === 'o-pendentes') return pend.length ? `Por expedir em ${esc(p.num)}:<ul class="bot__recs">${pend.map((l) => `<li><b>${l.pendente} × ${nome(l)}</b> — ${l.previsao?.confirmada && l.previsao.data ? `previsto ${esc(l.previsao.data)} (${esc(l.previsao.origem.toLowerCase())})` : 'sem previsão confirmada'}</li>`).join('')}</ul>` : `Em ${esc(p.num)} não há artigos pendentes: foi tudo expedido.`;
  if (intencao === 'o-entrega') { const t = previsaoTexto(p); return p.estado === 'concluido' ? `${esc(p.num)} já foi entregue (${esc(p.etapas[p.etapas.length - 1].quando)}).` : pend.some((l) => !l.previsao?.confirmada) ? `${esc(p.num)}: ${esc(t)}.${semInfo}` : `${esc(p.num)}: ${esc(t)} — segundo ${esc(pend[0]?.previsao?.origem.toLowerCase() ?? 'o registo do pedido')}.`; }
  if (intencao === 'o-alternativas') { const alts = pend.filter((l) => l.artigo).flatMap((l) => S.compat.alternativas(l.artigo!.ref)).filter((r) => r.artigo.porto + r.artigo.sacavem > 0); return alts.length ? `Alternativas verificadas em stock para os pendentes:${cartoes(alts.map((r) => r.artigo), alts)}<small class="v9-msg__nota">Não troco nada no pedido: a substituição pede-se à equipa comercial e só avança com a sua confirmação.</small>` : pend.length ? `Não há alternativas verificadas em stock para os pendentes de ${esc(p.num)}.${semInfo}` : `${esc(p.num)} não tem artigos pendentes.`; }
  if (intencao === 'o-repetir') return `Abro a revisão de ${esc(p.num)}: vê o preço de então e o de agora, a disponibilidade e o que já não está no catálogo, antes de pôr no carrinho. <button type="button" class="bot__ir" data-o9-rep-pedido="${esc(p.num)}">Rever e repetir ›</button>`;
  if (intencao === 'o-guia') return p.expedicoes.length ? `Guias de ${esc(p.num)}: ${p.expedicoes.map((e) => `<b>${esc(e.guia)}</b> (${esc(e.data)}${e.fatura ? `, fatura ${esc(e.fatura)}` : ''})`).join('; ')}. <button type="button" class="bot__ir" data-o9-aba-bot="documentos">Ver os documentos ›</button>` : `${esc(p.num)} ainda não tem guia de remessa: não saiu do armazém.`;
  return null;
}
function responderEquip(intencao: string, c: Contexto): string | null {
  if (c.tipo === 'pedido') return responderPedido(intencao, c);
  if (c.tipo === 'catalogo') return responderCatalogo(intencao, c);
  if (c.tipo === 'pesquisa') return responderPesquisa(intencao, c);
  const e = S.parque.equipamento(c.id); if (!e) return null;
  const comps = S.parque.componentes(e.id), nome = `${e.nome} ${e.codigo}`;
  const alvo = c.ref ? comps.filter((x) => x.artigo.ref === c.ref) : comps;
  const semComp = () => e.matricula ? `A ${esc(nome)} não tem componentes associados. As peças compatíveis confirmam-se no catálogo, pela versão exata. <button type="button" class="bot__ir" data-pecas-matricula="${esc(e.matricula)}">Ver peças compatíveis ›</button>` : `O ${esc(nome)} ainda não tem componentes associados. Pode associar uma compra no histórico do equipamento, ou peço apoio técnico. <button type="button" class="bot__ir" data-v9-bot-acao="apoio">Pedir apoio técnico ›</button>`;
  if (intencao === 'eq-pecas') return comps.length ? `Os componentes associados ao <b>${esc(nome)}</b>:${cartoes(comps.map((x) => x.artigo), comps.map((x) => ({ artigo: x.artigo, base: 'associado' as const, razao: `${x.posicao} · ${x.qtd} un.` })))}` : semComp();
  if (intencao === 'eq-complementares') { if (!comps.length) return semComp(); const ja = new Set(comps.map((x) => x.artigo.ref)), vistos = new Set<string>(); const rs = alvo.flatMap((x) => [...S.compat.compativeis(x.artigo.ref), ...S.relacoes.compradosEmConjunto(x.artigo.ref)]).filter((r) => valida(r) && !ja.has(r.artigo.ref) && !vistos.has(r.artigo.ref) && vistos.add(r.artigo.ref)); return rs.length ? `Para os componentes do <b>${esc(nome)}</b>:${cartoes(rs.map((r) => r.artigo), rs)}` : `Os componentes do ${esc(nome)} já estão todos associados; não há complementos com dados que os sustentem.`; }
  if (intencao === 'eq-compras') { const cs = S.parque.compras(e.id); return cs.length ? `Compras associadas ao <b>${esc(nome)}</b>:<ul class="bot__recs">${cs.slice(0, 6).map((x) => `<li>${esc(x.data)} — ${x.qtd} × ${esc(x.descricao)} <small>(${esc(x.encomenda)})</small></li>`).join('')}</ul>` : `Não há compras associadas ao ${esc(nome)}. No histórico do equipamento pode associar compras da conta.`; }
  if ((intencao === 'equivalente' || intencao === 'alternativa') && alvo.length) { const rs = alvo.flatMap((x) => S.compat.alternativas(x.artigo.ref)); return rs.length ? `Alternativas para os componentes do <b>${esc(nome)}</b>:${cartoes(rs.map((r) => r.artigo), rs)}` : `Não há equivalências registadas para os componentes do ${esc(nome)}. Não sugiro alternativas sem esse dado.`; }
  if (intencao === 'disponibilidade' && alvo.length) return `Disponibilidade dos componentes do <b>${esc(nome)}</b>:${cartoes(alvo.map((x) => x.artigo))}`;
  return null;
}
function responderV9(t: string, intencao: string): string {
  const q = t.toLowerCase(), a = refNoTexto(t);
  const ctx = contexto();
  if (ctx && !a && intencao) { const r = responderEquip(intencao, ctx); if (r) return r; }
  const quer = (k: string, re: RegExp) => intencao === k || re.test(q);
  if (quer('apoio', /apoio|t[eé]cnico|comercial|falar com|contact|ligar|humano|pessoa/)) return `Posso passar o pedido a quem trata da sua conta.<div class="v9-msg__apoio"><button type="button" class="btn btn--sm" data-v9-apoio="tecnico">${L(ICONES.wrench, 'btn__icone')}<span class="btn__rotulo">Apoio técnico</span></button><button type="button" class="btn btn--sm" data-v9-apoio="comercial">${L(ICONES.users, 'btn__icone')}<span class="btn__rotulo">Apoio comercial</span></button></div>`;
  if (quer('equivalente', /equival|substitu/) || quer('alternativa', /alternativ|outra marca|mais barat/)) {
    if (!a) return PEDIDOS_INTENCAO.equivalente;
    const alt = S.compat.alternativas(a.ref);
    return alt.length ? `Para a <b>${esc(a.fabricante)} ${esc(a.ref)}</b> o catálogo tem ${alt.length} ${alt.length === 1 ? 'alternativa' : 'alternativas'}:${cartoes(alt.map((r) => r.artigo), alt)}` : `O catálogo não tem equivalências registadas para a <b>${esc(a.fabricante)} ${esc(a.ref)}</b>. Não sugiro uma alternativa sem esse dado — posso pedir a um técnico. <button type="button" class="bot__ir" data-v9-bot-acao="apoio">Pedir apoio técnico ›</button>`;
  }
  if (quer('compativeis', /compat[ií]v|serve|encaixa|monta/)) {
    if (a) { const c = S.compat.compativeis(a.ref); return c.length ? `Com a <b>${esc(a.fabricante)} ${esc(a.ref)}</b>, com dados que o confirmam:${cartoes(c.map((r) => r.artigo), c)}` : `Não tenho dados de compatibilidade técnica para a <b>${esc(a.fabricante)} ${esc(a.ref)}</b>, por isso não indico nenhuma. A ficha do artigo mostra as aplicações confirmadas.`; }
    const g = S.equipamentos.lista().find((x) => norm(t).includes(norm(x.matricula ?? '#')) || norm(t).includes(norm(x.nome)));
    if (g) return CompatibleParts(S, { equipamento: g });
    return PEDIDOS_INTENCAO.compativeis;
  }
  if (quer('disponibilidade', /stock|dispon|quando (sai|chega)|prazo/)) {
    if (!a) return PEDIDOS_INTENCAO.disponibilidade;
    const d = S.stock.disponibilidade(a.ref);
    return `<b>${esc(a.fabricante)} ${esc(a.ref)}</b>: ${d.porto} no Porto e ${d.sacavem} em Sacavém — ${d.texto.toLowerCase()}.${cartoes([a])}`;
  }
  if (quer('encomenda', /pedido|encomenda|entrega|guia|fatura|devolu|onde est/) || /^[pgf][rt]?\d{4}\//i.test(t.trim())) return responder(t);
  /* encontrar (por omissão) */
  const res = S.catalogo.procurar(t, 4), med = res.length ? [] : porMedida(t);
  const achados = res.length ? res : med;
  if (achados.length) {
    const prim = achados[0], extra = [...S.compat.compativeis(prim.ref), ...S.relacoes.compradosEmConjunto(prim.ref), ...S.relacoes.complementos(prim.ref)].filter(valida)[0];
    return `${achados.length === 1 ? 'Encontrei este artigo' : `Encontrei ${achados.length} artigos`} para «${esc(t)}»${med.length ? ' pela medida' : ''}:${cartoes(achados)}${extra ? `<div class="v9-msg__comp"><p class="v9-msg__comp-t">Complete a sua seleção</p>${cartoes([extra.artigo], [extra])}</div>` : ''}`;
  }
  const r = responder(t);
  if (!r.startsWith('Ainda não sei')) return r;
  return `Não encontrei «${esc(t)}» no catálogo. Diga-me uma medida (ex.: «furo 30 mm»), o equipamento ou a marca — ou passo a um técnico. <button type="button" class="bot__ir" data-v9-bot-acao="apoio">Pedir apoio técnico ›</button>`;
}
function dizer(p: HTMLElement, eu: string | null, resposta: () => string): void {
  const c = conversa(p);
  if (eu) c.insertAdjacentHTML('beforeend', `<li class="v9-msg v9-msg--eu">${esc(eu)}</li>`);
  const espera = document.createElement('li'); espera.className = 'v9-msg v9-msg--espera'; espera.setAttribute('aria-label', 'A procurar'); espera.innerHTML = '<i></i><i></i><i></i>';
  c.append(espera); c.scrollTop = c.scrollHeight;
  window.setTimeout(() => { espera.outerHTML = `<li class="v9-msg v9-msg--nova">${resposta()}</li>`; c.scrollTop = c.scrollHeight; guardar(p); }, quieto() ? 0 : 420);
}
function ajustarFab(p: HTMLElement): void {
  const b = botDe(p), aberto = b.dataset.estado === 'aberto', tem = conversa(p).querySelectorAll('.v9-msg--eu').length > 0;
  const fab = b.querySelector<HTMLElement>('[data-v9-bot-fab]')!;
  fab.setAttribute('aria-expanded', String(aberto));
  fab.querySelector('[data-v9-bot-fab-t]')!.textContent = !aberto && tem ? 'Retomar a conversa' : 'Bot Peça a Peça';
  b.classList.toggle('tem-conversa', !aberto && tem);
}
function abrirPainel(p: HTMLElement, foco = true): void {
  const b = botDe(p), painel = b.querySelector<HTMLElement>('[data-v9-bot-painel]')!;
  if (!conversa(p).children.length) conversa(p).innerHTML = BOAS_VINDAS();
  pintarContexto(p);
  painel.hidden = false; b.dataset.estado = 'aberto';
  requestAnimationFrame(() => painel.classList.add('is-aberto'));
  ajustarFab(p); gravar(K.bot, { aberto: true, intencao: (ler<EstadoBot>(K.bot, { aberto: false, intencao: '' })).intencao });
  if (foco) window.setTimeout(() => b.querySelector<HTMLInputElement>('[data-v9-bot-q]')!.focus({ preventScroll: true }), quieto() ? 0 : 180);
  conversa(p).scrollTop = conversa(p).scrollHeight;
}
function minimizar(p: HTMLElement): void {
  const b = botDe(p), painel = b.querySelector<HTMLElement>('[data-v9-bot-painel]')!;
  b.dataset.estado = 'fechado'; painel.classList.remove('is-aberto');
  window.setTimeout(() => { if (b.dataset.estado !== 'aberto') painel.hidden = true; }, quieto() ? 0 : 260);
  ajustarFab(p); gravar(K.bot, { ...ler<EstadoBot>(K.bot, { aberto: false, intencao: '' }), aberto: false });
  b.querySelector<HTMLElement>('[data-v9-bot-fab]')!.focus({ preventScroll: true });
}
function abrirBot(p: HTMLElement, contexto = ''): void {
  fecharLista(p); abrirPainel(p);
  if (contexto.trim()) dizer(p, `Procuro: ${contexto}`, () => responderV9(contexto, 'encontrar'));
  else dizer(p, null, () => PEDIDOS_INTENCAO.encontrar);
}
function acaoBot(p: HTMLElement, k: string): void {
  const nome = [...ACOES_BOT, ...ACOES_EQUIP, ...ACOES_PESQ, ...ACOES_CAT, ...ACOES_PED].find(([x]) => x === k)?.[1] ?? k;
  gravar(K.bot, { aberto: true, intencao: k });
  if (k === 'apoio') { dizer(p, nome, () => responderV9('apoio', 'apoio')); return; }
  const ctx = contexto(); if (ctx) { const r = responderEquip(k, ctx); if (r) { gravar(K.bot, { aberto: true, intencao: '' }); dizer(p, nome, () => r); return; } }
  dizer(p, nome, () => PEDIDOS_INTENCAO[k] ?? PEDIDOS_INTENCAO.encontrar);
  botDe(p).querySelector<HTMLInputElement>('[data-v9-bot-q]')!.focus({ preventScroll: true });
}
function largura(p: HTMLElement, w: number): void {
  const max = Math.min(720, window.innerWidth - 24), v = Math.round(Math.max(340, Math.min(max, w)));
  const b = botDe(p); b.style.setProperty('--v9-bot-w', `${v}px`);
  b.querySelector('[data-v9-bot-puxar]')!.setAttribute('aria-valuenow', String(v)); gravar(K.largura, v, localStorage);
}

/* =========================================================
   Recomendação depois de «Adicionar» (no bot)
   ========================================================= */
let emLote = false;
let semAbrir = false;
function sugerirDepois(ref: string): void {
  const p = vivoV9(); if (!p || emLote) return;
  const ja = ler<string[]>(K.sugeridos, []); if (ja.includes(ref)) return;
  const noCarrinho = carrinho.todas().map((l) => l.ref);
  const r = [...S.compat.compativeis(ref), ...S.relacoes.compradosEmConjunto(ref), ...S.relacoes.complementos(ref)].filter((x) => valida(x) && !noCarrinho.includes(x.artigo.ref))[0];
  if (!r) return; gravar(K.sugeridos, [...ja, ref]);
  const a = S.catalogo.artigo(ref);
  if (botDe(p).dataset.estado === 'aberto') { dizer(p, null, () => `Pôs <b>${esc(a ? `${a.fabricante} ${a.ref}` : ref)}</b> no carrinho. Complete a sua seleção:${cartoes([r.artigo], [r])}`); return; }
  const n = p.querySelector<HTMLElement>('[data-v9-nudge]')!;
  n.innerHTML = `<button type="button" class="v9-nudge__x" data-v9-nudge-x aria-label="Fechar a sugestão">${L(ICONES.x)}</button>
    <p class="v9-nudge__t">Complete a sua seleção</p>
    <p class="v9-nudge__peca"><b>${esc(r.artigo.fabricante)} ${esc(r.artigo.ref)}</b><span>${esc(r.artigo.categoria)}${r.artigo.preco !== null ? ` · ${euros(r.artigo.preco)}` : ''}</span></p>
    ${RecommendationReason(r)}
    <div class="v9-nudge__b"><button type="button" class="btn btn--acao btn--sm" data-v9-adicionar="${esc(r.artigo.ref)}">${L(ICONES.cart, 'btn__icone')}<span class="btn__rotulo">Adicionar</span></button><button type="button" class="btn btn--sm" data-v9-nudge-bot="${esc(ref)}">${L(ICONES.users, 'btn__icone')}<span class="btn__rotulo">Mais no bot</span></button></div>`;
  n.hidden = false; n.classList.remove('is-a-sair');
  window.clearTimeout(Number(n.dataset.t)); n.dataset.t = String(window.setTimeout(() => { if (!n.matches(':hover, :focus-within')) fecharNudge(n); }, 11000));
}
function fecharNudge(n: HTMLElement): void { if (n.hidden) return; n.classList.add('is-a-sair'); window.setTimeout(() => { n.hidden = true; n.classList.remove('is-a-sair'); }, quieto() ? 0 : 180); }

/* =========================================================
   Conjunto, Volte a encomendar, Mais, Recentes, entrada
   ========================================================= */
function contasConjunto(c: HTMLElement): void {
  const cs = [...c.querySelectorAll<HTMLInputElement>('[data-v9-conj-ref]')], sel = cs.filter((x) => x.checked);
  c.querySelector('[data-v9-conj-n]')!.textContent = `${sel.length} de ${cs.length} artigos`;
  c.querySelector('[data-v9-conj-total]')!.textContent = euros(sel.reduce((s, x) => s + Number(x.dataset.v9ConjPreco), 0));
  const b = c.querySelector<HTMLButtonElement>('[data-v9-conj-add]')!; b.disabled = !sel.length;
  b.querySelector('.btn__rotulo')!.textContent = sel.length === cs.length ? 'Adicionar os selecionados' : sel.length ? `Adicionar ${sel.length} ${sel.length === 1 ? 'artigo' : 'artigos'}` : 'Escolha pelo menos um';
}
async function adicionarVarios(b: HTMLButtonElement, linhas: { ref: string; qtd: number }[], aviso: (n: number) => string): Promise<void> {
  const r = b.querySelector('.btn__rotulo')!, antes = r.innerHTML; b.disabled = true; b.setAttribute('aria-busy', 'true'); r.textContent = 'A adicionar…';
  emLote = true; const p = Promise.all(linhas.map((l) => carrinho.adicionar(l.ref, l.qtd))); emLote = false;
  const n = (await p).filter(Boolean).length;
  b.removeAttribute('aria-busy'); r.textContent = n ? aviso(n) : 'Não foi possível adicionar'; b.classList.toggle('is-feito', !!n);
  const s = b.closest('.portal--v9')?.querySelector('[data-mt-aviso]'); if (s) s.textContent = n ? aviso(n) : 'Não foi possível adicionar ao carrinho.';
  window.setTimeout(() => { r.innerHTML = antes; b.disabled = false; b.classList.remove('is-feito'); }, 2600);
}
function recentes(p: HTMLElement): void {
  const sec = p.querySelector<HTMLElement>('.v9-empresa'), tpl = p.querySelector<HTMLTemplateElement>('[data-v9-recentes-tpl]'), grelha = p.querySelector<HTMLElement>('[data-v9-grelha]');
  if (!sec || !tpl || !grelha || grelha.querySelector('[data-v9-mod="recentes"]')) return;
  const vs = ler<string[]>(K.vistos, [], localStorage).map((r) => S.catalogo.artigo(r)).filter((a): a is Artigo => !!a).slice(0, 3);
  if (vs.length < 2) return;
  const n = tpl.content.firstElementChild!.cloneNode(true) as HTMLElement;
  n.querySelector('[data-v9-recentes]')!.innerHTML = vs.map((a, i) => AssistantProductCard(a, { compacto: true, i })).join('');
  grelha.prepend(n);
  /* fica em três: o último passa para «Mais para a sua empresa» */
  const ultimo = grelha.querySelectorAll<HTMLElement>(':scope > .v9-mod')[3], mais = p.querySelector<HTMLElement>('[data-v9-mais]');
  if (ultimo && mais) { mais.prepend(ultimo); const c = p.querySelector('[data-v9-ver-mais] small'); if (c) c.textContent = `(${mais.children.length})`; }
  grelha.querySelectorAll<HTMLElement>(':scope > .v9-mod').forEach((m, i) => m.style.setProperty('--i', String(i)));
}
function entrada(p: HTMLElement): void {
  const els = [...p.querySelectorAll<HTMLElement>('[data-v9-entra]')];
  if (quieto() || !('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('is-dentro')); return; }
  p.querySelector('.v9')?.classList.add('v9--anima');
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-dentro'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  els.forEach((e) => io.observe(e));
}

function armar(): void {
  const p = vivoV9(); if (!p || p.dataset.v9Pronto) return; p.dataset.v9Pronto = '1';
  exemplos(p); recentes(p); entrada(p);
  const w = ler<number>(K.largura, 400, localStorage); largura(p, w);
  const guardada = ler<string>(K.conversa, ''); if (guardada) conversa(p).innerHTML = guardada.replace(/ v9-msg--nova/g, '');
  if (ler<EstadoBot>(K.bot, { aberto: false, intencao: '' }).aberto) abrirPainel(p, false); else ajustarFab(p);
  p.querySelectorAll<HTMLElement>('[data-v9-conjunto]').forEach(contasConjunto);
  pintarContexto(p);
}

export function iniciar(): void {
  let pedido = 0;
  new MutationObserver(() => { if (!pedido) pedido = requestAnimationFrame(() => { pedido = 0; armar(); }); }).observe(document.body, { childList: true, subtree: true });
  ['romafe:versao', 'romafe:ecra'].forEach((e) => document.addEventListener(e, () => requestAnimationFrame(armar)));
  requestAnimationFrame(armar);
  window.addEventListener('carrinho:adicionado', (ev) => { const ref = (ev as CustomEvent<{ ref: string }>).detail.ref; window.setTimeout(() => sugerirDepois(ref), 650); });

  document.addEventListener('input', (ev) => { const t = ev.target as HTMLElement; if (!t.matches('[data-v9-pesq-campo]')) return; if (semAbrir) { semAbrir = false; return; } desenharLista(t.closest<HTMLElement>('.portal--v9')!); });
  document.addEventListener('focusin', (ev) => { const t = ev.target as HTMLElement; if (t.matches('[data-v9-pesq-campo]')) desenharLista(t.closest<HTMLElement>('.portal--v9')!); });
  document.addEventListener('focusout', (ev) => { const t = ev.target as HTMLElement; if (!t.closest('[data-v9-pesq]')) return; const p = t.closest<HTMLElement>('.portal--v9')!; window.setTimeout(() => { if (!p.querySelector('[data-v9-pesq]')!.contains(document.activeElement)) fecharLista(p); }, 120); });
  document.addEventListener('submit', (ev) => {
    const f = ev.target as HTMLElement, p = f.closest<HTMLElement>('.portal--v9'); if (!p) return;
    if (f.matches('[data-v9-pesq-form]')) { ev.preventDefault(); const s = estado.get(p), q = p.querySelector<HTMLInputElement>('[data-v9-pesq-campo]')!.value.trim(); if (s && s.i >= 0) s.ops[s.i].acao(p); else if (q) pesquisar(p, q); return; }
    if (f.matches('[data-v9-bot-form]')) { ev.preventDefault(); const i = f.querySelector<HTMLInputElement>('input')!, t = i.value.trim(); if (!t) return; i.value = ''; const st = ler<EstadoBot>(K.bot, { aberto: true, intencao: '' }); gravar(K.bot, { ...st, intencao: '' }); dizer(p, t, () => responderV9(t, st.intencao)); }
  });
  document.addEventListener('keydown', (ev) => {
    const t = ev.target as HTMLElement, p = vivoV9(); if (!p) return;
    if (t.matches('[data-v9-pesq-campo]')) {
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); if (p.querySelector<HTMLElement>('[data-v9-pesq-lista]')!.hidden) desenharLista(p); moverLista(p, ev.key === 'ArrowDown' ? 1 : -1); return; }
      /* Esc fecha a lista sem apagar o texto (o campo de pesquisa apagava-o); com a lista fechada, apaga como sempre */
      if (ev.key === 'Escape') { ev.stopPropagation(); const l = p.querySelector<HTMLElement>('[data-v9-pesq-lista]')!; if (!l.hidden) { ev.preventDefault(); fecharLista(p); } else semAbrir = true; return; }
    }
    if (t.matches('[data-v9-bot-puxar]') && (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight')) { ev.preventDefault(); const w = botDe(p).querySelector<HTMLElement>('[data-v9-bot-painel]')!.getBoundingClientRect().width; largura(p, w + (ev.key === 'ArrowLeft' ? 24 : -24)); return; }
    if (ev.key === '/' && !t.closest('input, textarea, select, [contenteditable]')) { const c = p.querySelector<HTMLInputElement>('[data-v9-pesq-campo], [data-p9-q-campo]'); if (c) { ev.preventDefault(); c.focus(); } return; }
    if (ev.key === 'Escape') {
      const n = p.querySelector<HTMLElement>('[data-v9-nudge]'); if (n && !n.hidden) { fecharNudge(n); return; }
      if (botDe(p).dataset.estado === 'aberto' && (t.closest('[data-v9-bot]') || !document.querySelector('dialog[open], [aria-modal="true"]:not([hidden])'))) minimizar(p);
    }
  });
  /* o puxador: arrastar muda a largura do painel */
  document.addEventListener('pointerdown', (ev) => {
    const h = (ev.target as HTMLElement).closest<HTMLElement>('[data-v9-bot-puxar]'); if (!h) return;
    const p = h.closest<HTMLElement>('.portal--v9')!, b = botDe(p); ev.preventDefault(); h.setPointerCapture(ev.pointerId); b.classList.add('is-a-puxar');
    const direita = window.innerWidth - b.querySelector<HTMLElement>('[data-v9-bot-painel]')!.getBoundingClientRect().right;
    const mover = (e: PointerEvent) => largura(p, window.innerWidth - direita - e.clientX);
    const fim = () => { b.classList.remove('is-a-puxar'); h.removeEventListener('pointermove', mover); h.removeEventListener('pointerup', fim); h.removeEventListener('pointercancel', fim); };
    h.addEventListener('pointermove', mover); h.addEventListener('pointerup', fim); h.addEventListener('pointercancel', fim);
  });
  document.addEventListener('change', (ev) => {
    const t = ev.target as HTMLElement; if (t.matches('[data-v9-conj-ref]')) contasConjunto(t.closest<HTMLElement>('[data-v9-conjunto]')!);
    if (t.matches('[data-v9-ctx-mudar]')) { const id = (t as HTMLSelectElement).value; if (!id) return; definirContexto({ id, rotulo: rotuloDe(id) }); const p = vivoV9(); if (p) dizer(p, null, () => `Agora a consultar: <b>${esc(rotuloDe(id))}</b>.`); window.dispatchEvent(new CustomEvent('assistente:contexto', { detail: id })); }
  });
  document.addEventListener('click', (ev) => {
    const t = ev.target as HTMLElement, p = t.closest<HTMLElement>('.portal--v9'); if (!p) return;
    let b: HTMLElement | null;
    if ((b = t.closest('[data-v9-op]'))) { const s = estado.get(p); s?.ops[Number(b.dataset.v9Op)]?.acao(p); return; }
    if ((b = t.closest('[data-v9-ajuda]'))) { abrirBot(p, p.querySelector<HTMLInputElement>('[data-v9-pesq-campo], [data-p9-q-campo]')?.value.trim() ?? ''); return; }
    if (t.closest('[data-v9-bot-fab]')) { if (botDe(p).dataset.estado === 'aberto') minimizar(p); else { fecharNudge(p.querySelector<HTMLElement>('[data-v9-nudge]')!); abrirPainel(p); } return; }
    if (t.closest('[data-v9-bot-min]')) { minimizar(p); return; }
    if (t.closest('[data-v9-bot-nova]')) { conversa(p).innerHTML = BOAS_VINDAS(); gravar(K.bot, { aberto: true, intencao: '' }); guardar(p); botDe(p).querySelector<HTMLInputElement>('[data-v9-bot-q]')!.focus(); return; }
    if ((b = t.closest('[data-v9-bot-acao]'))) { if (botDe(p).dataset.estado !== 'aberto') abrirPainel(p); acaoBot(p, b.dataset.v9BotAcao!); return; }
    if ((b = t.closest('[data-v9-apoio]'))) { const k = b.dataset.v9Apoio!; dizer(p, k === 'tecnico' ? 'Apoio técnico' : 'Apoio comercial', () => `Pedido de ${k === 'tecnico' ? 'apoio técnico' : 'apoio comercial'} preparado, com esta conversa em anexo. <small class="v9-msg__nota">Nesta demonstração o pedido não é enviado: em produção segue para ${k === 'tecnico' ? 'a equipa técnica' : 'o comercial da sua conta'}, que responde por telefone ou email.</small>`); return; }
    if ((b = t.closest('[data-bot-ir]'))) { if (b.dataset.botChave) try { sessionStorage.setItem(b.dataset.botChave, b.dataset.botValor!); } catch { /* abre só o ecrã */ } mostrar(b.dataset.botIr!); return; }
    if (t.closest('[data-v9-ctx-tirar]')) { definirContexto(null); dizer(p, null, () => 'Contexto retirado: respondo sobre toda a conta.'); return; }
    if ((b = t.closest('[data-mt-ficha]')) && !t.closest('.portal--mt')) { verArtigo(b.dataset.mtFicha!); try { sessionStorage.setItem('goparts:catalogo-abrir', JSON.stringify({ tipo: 'ref', fab: b.dataset.mtFab, ref: b.dataset.mtFicha })); } catch { /* abre o catálogo */ } mostrar('catalogo'); return; }
    if ((b = t.closest('[data-v9-nudge-x]'))) { fecharNudge(b.closest<HTMLElement>('[data-v9-nudge]')!); return; }
    if ((b = t.closest('[data-v9-nudge-bot]'))) { const ref = b.dataset.v9NudgeBot!; fecharNudge(p.querySelector<HTMLElement>('[data-v9-nudge]')!); abrirPainel(p); dizer(p, `O que levo com a ${ref}?`, () => responderV9(ref, 'encontrar')); return; }
    if ((b = t.closest('[data-v9-ficha-demo]'))) { const a = S.catalogo.artigo(b.dataset.v9FichaDemo!)!; verArtigo(a.ref); abrirPainel(p); dizer(p, `Ficha da ${a.fabricante} ${a.ref}`, () => `<b>${esc(a.fabricante)} ${esc(a.ref)}</b> — ${esc(a.designacao)} ${seloDemo()}<dl class="v9-msg__ficha">${Object.entries(S.fichas[a.ref] ?? {}).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>${cartoes([a])}`); return; }
    if ((b = t.closest('[data-mt-ficha]'))) verArtigo(b.dataset.mtFicha!); /* e a montra abre a ficha */
    if ((b = t.closest('[data-v9-qtd]'))) { const o = b.parentElement!.querySelector('output')!; o.textContent = String(Math.max(1, Math.min(99, Number(o.textContent) + Number(b.dataset.v9Qtd)))); return; }
    if ((b = t.closest<HTMLButtonElement>('[data-v9-adicionar]'))) {
      const ref = b.dataset.v9Adicionar!, q = Number(b.closest('[data-v9-linha]')?.querySelector('[data-v9-qtd-v]')?.textContent ?? 1);
      verArtigo(ref); void adicionarVarios(b as HTMLButtonElement, [{ ref, qtd: q }], () => 'No carrinho');
      if (b.closest('[data-v9-nudge]')) window.setTimeout(() => fecharNudge(p.querySelector<HTMLElement>('[data-v9-nudge]')!), 1200);
      return;
    }
    if ((b = t.closest<HTMLButtonElement>('[data-v9-repetir]'))) { void adicionarVarios(b as HTMLButtonElement, JSON.parse(b.dataset.v9Repetir!), (n) => `${n} ${n === 1 ? 'artigo' : 'artigos'} no carrinho`); return; }
    if ((b = t.closest<HTMLButtonElement>('[data-v9-conj-add]'))) { const c = b.closest<HTMLElement>('[data-v9-conjunto]')!; const refs = [...c.querySelectorAll<HTMLInputElement>('[data-v9-conj-ref]:checked')].map((x) => ({ ref: x.dataset.v9ConjRef!, qtd: 1 })); void adicionarVarios(b as HTMLButtonElement, refs, (n) => `${n} ${n === 1 ? 'artigo' : 'artigos'} no carrinho`); return; }
    if ((b = t.closest('[data-v9-ver-mais]'))) { const m = p.querySelector<HTMLElement>('[data-v9-mais]')!, abrir = m.hidden; m.hidden = !abrir; b.setAttribute('aria-expanded', String(abrir)); b.classList.toggle("is-aberto", abrir === true); if (abrir && !quieto()) { m.classList.remove('is-dentro'); void m.offsetWidth; m.classList.add('is-dentro'); } return; }
    /* fora da pesquisa fecha a lista */
    if (!t.closest('[data-v9-pesq]')) fecharLista(p);
  });
}
