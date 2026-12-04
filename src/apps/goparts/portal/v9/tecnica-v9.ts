/* =========================================================
   PEÇA A PEÇA — 17 · Informação técnica V9 (4 dez. 2026)
   Ela: «coloca informação técnica e minha lista de acordo à ui dos outros screens, catálogo, pedidos,...».
   A v2 (o espaço de trabalho com o carro em 3D) fica disponível. A V9 tem a cara dos Pedidos e do Catálogo V9
   (as mesmas classes o9-*, g9-*, v9-*):
   - o veículo: as viaturas da Garagem (o parque da conta, servicos.ts) em cartões, ou qualquer veículo do Catálogo
     (catalogo-dados.ts, por tecnica-dados.ts) pesquisado pela marca, modelo ou código do motor; o escolhido fica
     numa faixa compacta (marca, modelo, motor, código, kW/cv, cc, combustível, anos) com «Mudar»;
   - os grupos Manutenção, Reparação e Diagnóstico numa linha de indicadores (o número de documentos), cada um é um
     filtro; pesquisa nos documentos, o sistema e a vista (Lista ou Blocos por secção);
   - o documento num painel largo à direita (a lista fica onde estava): secção, sistema, tipo, figuras, revisão e o
     lugar do conteúdo, que vem do WorkshopData; «Abrir no WorkshopData» e «Peças para este sistema».
   Regra de tecnica-dados.ts: nenhum valor técnico, binário, intervalo, procedimento ou código de avaria é escrito
   aqui; só o que o fornecedor diz de cada documento. Boletins e Notas estão vazios nos dados e dizem-no.
   Comportamento: comportamento/tecnica-v9.ts. CSS: pedidos-v9.css + garagem-v9.css + tecnica-v9.css.
   ========================================================= */
import { servicosDemo as S, type Equipamento } from './servicos';
import { PartsAssistant, esc, L, ICONES } from './componentes';
import { fotoDe } from './garagem-v9';
import { veiculosDe } from '../catalogo-dados';
import { ic } from '../tecnica';
import { SECCOES, GRUPOS, SISTEMAS, EXEMPLO, ANO_SEM_DADOS, docsDe, veiculoDe, procurarVeiculos, seccaoDe, sistemaDe, grupoDe, quando,
  type Doc, type VeiculoTec, type IdGrupo, type IdSistema, type IdSeccao } from '../tecnica-dados';
import list from 'lucide-static/icons/list.svg?raw';
import layoutGrid from 'lucide-static/icons/layout-grid.svg?raw';
import clipboardList from 'lucide-static/icons/clipboard-list.svg?raw';
import wrench from 'lucide-static/icons/wrench.svg?raw';
import activity from 'lucide-static/icons/activity.svg?raw';
import fileText from 'lucide-static/icons/file-text.svg?raw';
import image from 'lucide-static/icons/image.svg?raw';
import externalLink from 'lucide-static/icons/external-link.svg?raw';
import carFront from 'lucide-static/icons/car-front.svg?raw';
import check from 'lucide-static/icons/check.svg?raw';
import x from 'lucide-static/icons/x.svg?raw';
import bookOpen from 'lucide-static/icons/book-open.svg?raw';
import cog from 'lucide-static/icons/settings-2.svg?raw';

/* =========================================================
   O estado (na sessão, como os Pedidos V9)
   ========================================================= */
export type GrupoT9 = Extract<IdGrupo, 'manutencao' | 'reparacao' | 'diagnostico'>;
export type EstadoT9 = { chave: string; grupo: '' | GrupoT9; sistema: '' | IdSistema; q: string; vista: 'lista' | 'blocos'; escolher: boolean; vq: string };
export const GRUPOS_T9: [GrupoT9, string][] = [['manutencao', clipboardList], ['reparacao', wrench], ['diagnostico', activity]];

/* as viaturas da conta: as da Garagem (o parque), cada uma na versão exata do catálogo */
export type ViaturaT9 = { e: Equipamento; v: VeiculoTec };
export function viaturasDaConta(): ViaturaT9[] {
  return S.parque.lista().flatMap((e) => {
    const c = e.carro; if (!c) return [];
    const ver = veiculosDe(c.marca, c.modelo)[c.v]; if (!ver) return [];
    const v = veiculoDe(`${c.marca}|${c.modelo}|${ver.versao}`);
    return v ? [{ e, v }] : [];
  });
}
export const T9_0 = (): EstadoT9 => ({ chave: viaturasDaConta()[0]?.v.chave ?? EXEMPLO, grupo: '', sistema: '', q: '', vista: 'lista', escolher: false, vq: '' });

const plural = (n: number, um: string, mais: string) => `${n} ${n === 1 ? um : mais}`;
const nrm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const ordemS = (s: IdSeccao) => SECCOES.findIndex((x) => x.id === s);
/** «Atualizado»: mês/ano de revisão do fornecedor (não é um valor técnico). */
const mesAno = (d: Doc) => { const [m, a] = d.atualizado.split('/'); return `${['jan.', 'fev.', 'mar.', 'abr.', 'mai.', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'][Number(m) - 1]} ${a}`; };

export function filtrarDocs(docs: Doc[], e: EstadoT9): Doc[] {
  const termos = nrm(e.q).split(/\s+/).filter(Boolean);
  return docs.filter((d) => (!e.grupo || seccaoDe(d.seccao).grupo === e.grupo) && (!e.sistema || d.sistema === e.sistema)
    && termos.every((t) => nrm(`${d.titulo} ${seccaoDe(d.seccao).nome} ${d.sistema ? sistemaDe(d.sistema).nome : ''} ${d.tipo}`).includes(t)))
    .sort((a, b) => quando(b).localeCompare(quando(a)) || ordemS(a.seccao) - ordemS(b.seccao));
}

/* =========================================================
   O veículo
   ========================================================= */
export function VehicleCards(e: EstadoT9): string {
  const vs = viaturasDaConta();
  if (!vs.length) return `<p class="g9-vazio g9-vazio--linha">${L(carFront)}<span>Não há viaturas na sua garagem. Pesquise o veículo pela marca, modelo ou código do motor.</span></p>`;
  return `<ul class="g9-grelha t9-frota" role="list">${vs.map(({ e: q, v }, i) => { const sel = v.chave === e.chave; return `<li class="g9-card g9-card--carro t9-carro${sel ? ' is-escolhido' : ''}" style="--i:${i}">
      <button type="button" class="g9-card__abrir" data-t9-veiculo="${esc(v.chave)}" aria-pressed="${sel}" aria-label="${esc(`${q.nome} ${q.codigo}`)}">
        <span class="g9-card__chao" aria-hidden="true"><span class="g9-card__posto">${esc(q.codigo)}</span></span>
        <span class="g9-card__media">${fotoDe(q)}</span>
        <span class="g9-card__txt">
          <span class="g9-card__tipo">${L(carFront)}Viatura${sel ? `<span class="t9-carro__sel">${L(check)}Escolhida</span>` : ''}</span>
          <b class="g9-card__nome">${esc(v.marca === 'VW' ? 'Volkswagen' : v.marca)} ${esc(v.versao)}</b>
          <span class="g9-card__mm">${esc(v.modelo)}</span>
          <span class="g9-card__dados"><span>Motor <b>${esc(v.motor)}</b></span><span><b>${v.kw}</b> kW · <b>${v.cv}</b> cv</span><span>${esc(v.combustivel)}</span></span>
        </span></button></li>`; }).join('')}</ul>`;
}
export function VehicleResults(e: EstadoT9): string {
  if (!e.vq.trim()) return '';
  const vs = procurarVeiculos(e.vq), n = vs.length;
  if (!n) return `<div class="g9-vazio">${L(ICONES.search)}<b>Nenhum veículo com «${esc(e.vq)}».</b><span>Experimente só a marca, o modelo ou o código do motor (por exemplo, N47).</span></div>`;
  return `<p class="o9-n">${plural(n, 'veículo', 'veículos')} no catálogo${n > 12 ? ' · os primeiros 12' : ''}</p>
    <div class="g9-tabela-caixa o9-tab"><table class="g9-tabela"><thead><tr><th scope="col">Marca e modelo</th><th scope="col">Motor</th><th scope="col">Código</th><th scope="col" class="g9-num">kW / cv</th><th scope="col" class="g9-num">cc</th><th scope="col">Combustível</th><th scope="col">Anos</th><th scope="col"><span class="sr-only">Escolher</span></th></tr></thead><tbody>
    ${vs.slice(0, 12).map((v, i) => `<tr style="--i:${i}"><td><b>${esc(v.marca)}</b> ${esc(v.modelo)}</td><td>${esc(v.versao)}</td><td class="t9-mono">${esc(v.motor)}</td><td class="g9-num">${v.kw} / ${v.cv}</td><td class="g9-num">${v.cc}</td><td>${esc(v.combustivel)}</td><td>${esc(v.anos)}</td>
      <td><button type="button" class="btn btn--sm" data-t9-veiculo="${esc(v.chave)}"${v.chave === e.chave ? ' aria-pressed="true"' : ''}>${L(check, 'btn__icone')}<span class="btn__rotulo">${v.chave === e.chave ? 'Escolhido' : 'Escolher'}</span></button></td></tr>`).join('')}
    </tbody></table></div>`;
}
export function VehicleBar(v: VeiculoTec | undefined, e: EstadoT9): string {
  if (!v) return '';
  const da = viaturasDaConta().find((x) => x.v.chave === v.chave);
  const f: [string, string][] = [['Motor', v.versao], ['Código', v.motor], ['Potência', `${v.kw} kW / ${v.cv} cv`], ['Cilindrada', `${v.cc} cc`], ['Combustível', v.combustivel], ['Anos', v.anos]];
  return `<section class="t9-faixa" aria-label="Veículo escolhido">
    <span class="t9-faixa__ic" aria-hidden="true">${L(carFront)}</span>
    <div class="t9-faixa__t"><p class="g9-card__tipo">${da ? `Da sua garagem · <span class="t9-mono">${esc(da.e.codigo)}</span>` : 'Do catálogo'}</p><b>${esc(v.marca === 'VW' ? 'Volkswagen' : v.marca)} ${esc(v.modelo)}</b></div>
    <dl class="g9-factos t9-faixa__f">${f.map(([t, d]) => `<div><dt>${t}</dt><dd${t === 'Código' ? ' class="t9-mono"' : ''}>${esc(d)}</dd></div>`).join('')}</dl>
    <button type="button" class="btn btn--sm" data-t9-mudar aria-expanded="${e.escolher}" aria-controls="t9-escolha">${L(e.escolher ? x : ICONES.arrowLeftRight, 'btn__icone')}<span class="btn__rotulo">${e.escolher ? 'Fechar' : 'Mudar'}</span></button>
  </section>`;
}

/* =========================================================
   Os documentos
   ========================================================= */
export function GroupOverview(docs: Doc[], e: EstadoT9): string {
  const n = (g: GrupoT9) => docs.filter((d) => seccaoDe(d.seccao).grupo === g).length;
  return `<div class="o9-resumo t9-resumo" role="group" aria-label="Grupos de documentos — cada um filtra a lista">${GRUPOS_T9.map(([g, icone], i) => `<button type="button" class="o9-ind" style="--i:${i}" data-t9-grupo="${g}" aria-pressed="${e.grupo === g}"${n(g) ? '' : ' disabled'}>${L(icone)}<b>${n(g)}</b><span>${esc(grupoDe(g).nome)} · ${plural(SECCOES.filter((s) => s.grupo === g).length, 'secção', 'secções')}</span></button>`).join('')}</div>`;
}
const seccaoCel = (d: Doc) => `<span class="t9-sec">${ic(seccaoDe(d.seccao).icone)}${esc(seccaoDe(d.seccao).nome)}</span>`;
export function DocList(ds: Doc[]): string {
  return `<div class="g9-tabela-caixa o9-tab"><table class="g9-tabela"><thead><tr><th scope="col">Título</th><th scope="col">Secção</th><th scope="col">Sistema</th><th scope="col">Tipo</th><th scope="col" class="g9-num">Figuras</th><th scope="col">Atualizado</th></tr></thead><tbody>
    ${ds.map((d, i) => `<tr style="--i:${i}" data-t9-linha="${d.id}"><td><button type="button" class="t9-doc" data-t9-abrir="${d.id}">${esc(d.titulo)}</button></td><td>${seccaoCel(d)}</td><td>${d.sistema ? esc(sistemaDe(d.sistema).nome) : '<span class="t9-nada">Geral</span>'}</td><td>${esc(d.tipo)}</td><td class="g9-num">${d.figuras || '—'}</td><td><time datetime="${quando(d)}">${mesAno(d)}</time></td></tr>`).join('')}
  </tbody></table></div>`;
}
/** Boletins e Notas: os dados não têm nenhum (um título de boletim já afirmaria uma avaria). */
const vazioSeccao = (s: IdSeccao) => `<p class="g9-vazio g9-vazio--linha">${L(ICONES.info)}<span>${s === 'boletins' ? 'O WorkshopData não tem boletins do fabricante para este veículo.' : 'Não há notas do WorkshopData para este veículo.'}</span></p>`;
export function DocBlocks(ds: Doc[], e: EstadoT9): string {
  const filtrado = !!(e.q || e.sistema);
  const grupos = GRUPOS_T9.map(([g]) => g).filter((g) => !e.grupo || e.grupo === g);
  let i = 0;
  return `<div class="g9-explorador t9-blocos">${grupos.map((g) => {
    const ss = SECCOES.filter((s) => s.grupo === g).filter((s) => ds.some((d) => d.seccao === s.id) || (!filtrado && (s.id === 'boletins' || s.id === 'notas')));
    if (!ss.length) return '';
    return `<section class="g9-grupo"><h2 class="g9-grupo__t">${esc(grupoDe(g).nome)} <small>${plural(ds.filter((d) => seccaoDe(d.seccao).grupo === g).length, 'documento', 'documentos')}</small></h2>
      <div class="t9-blocos__g">${ss.map((s) => { const sd = ds.filter((d) => d.seccao === s.id); return `<article class="o9-card t9-bloco" style="--i:${i++}">
        <header class="t9-bloco__cab">${ic(s.icone)}<b>${esc(s.nome)}</b><small>${sd.length ? plural(sd.length, 'documento', 'documentos') : 'Vazio'}</small></header>
        ${sd.length ? `<ul class="t9-bloco__l" role="list">${sd.map((d) => `<li data-t9-linha="${d.id}"><button type="button" class="t9-bloco__d" data-t9-abrir="${d.id}"><b>${esc(d.titulo)}</b><small>${[d.sistema ? sistemaDe(d.sistema).nome : 'Geral', d.tipo, d.figuras ? plural(d.figuras, 'figura', 'figuras') : '', mesAno(d)].filter(Boolean).map(esc).join(' · ')}</small></button></li>`).join('')}</ul>` : vazioSeccao(s.id)}
      </article>`; }).join('')}</div></section>`;
  }).join('')}</div>`;
}
export function semDocs(v: VeiculoTec): string {
  return `<div class="g9-vazio g9-vazio--grande">${L(bookOpen)}<b>O WorkshopData ainda não tem documentos para este veículo.</b><span>Os veículos fabricados a partir de ${ANO_SEM_DADOS} chegam ao fornecedor mais tarde. Escolha outra versão do ${esc(v.marca)} ${esc(v.modelo)}, ou consulte o WorkshopData diretamente.</span><button type="button" class="btn btn--sm" data-t9-mudar>${L(ICONES.arrowLeftRight, 'btn__icone')}<span class="btn__rotulo">Mudar de veículo</span></button></div>`;
}
export function corpoT9(v: VeiculoTec | undefined, e: EstadoT9): string {
  if (!v) return `<div class="g9-vazio g9-vazio--grande">${L(carFront)}<b>Escolha um veículo.</b><span>Uma viatura da sua garagem, ou qualquer veículo do catálogo pela marca, modelo ou código do motor.</span></div>`;
  const docs = docsDe(v); if (!docs.length) return semDocs(v);
  const ds = filtrarDocs(docs, e);
  if (!ds.length && (e.q || e.sistema)) return `<div class="g9-vazio">${L(ICONES.search)}<b>Nenhum documento com estes critérios.</b><span>Tire um filtro ou procure por outra palavra do título, da secção ou do sistema.</span><button type="button" class="btn btn--sm" data-t9-limpar>${L(ICONES.rotate, 'btn__icone')}<span class="btn__rotulo">Limpar os filtros</span></button></div>`;
  if (e.vista === 'blocos') return DocBlocks(ds, e);
  const reparacao = !e.q && !e.sistema && (!e.grupo || e.grupo === 'reparacao');
  return `${DocList(ds)}${reparacao ? `<p class="g9-vazio g9-vazio--linha t9-nota">${L(ICONES.info)}<span><b>Boletins</b> e <b>Notas</b>: o WorkshopData não tem nenhum para este veículo.</span></p>` : ''}`;
}
export const contagemT9 = (v: VeiculoTec | undefined, e: EstadoT9) => {
  if (!v) return ''; const docs = docsDe(v); if (!docs.length) return '';
  const n = filtrarDocs(docs, e).length;
  return `${plural(n, 'documento', 'documentos')}${e.grupo ? ` · ${grupoDe(e.grupo).nome}` : ''}${e.sistema ? ` · ${sistemaDe(e.sistema).nome}` : ''}${e.q ? ` · «${e.q}»` : ''}`;
};

/* ---------- o documento, no painel largo ---------- */
export function DocDetail(v: VeiculoTec, d: Doc): string {
  const s = seccaoDe(d.seccao);
  return `<header class="o9-det__cab"><div><p class="g9-card__tipo">${ic(s.icone)}${esc(grupoDe(s.grupo).nome)} · ${esc(s.nome)}</p><h2 class="o9-det__t t9-det__t" id="t9-det-t">${esc(d.titulo)}</h2><p class="o9-det__s"><span>${esc(v.marca)} ${esc(v.modelo)} ${esc(v.versao)} · <span class="t9-mono">${esc(v.motor)}</span></span></p></div>
      <button type="button" class="v9-bot__icone" data-t9-fechar aria-label="Fechar o documento">${L(x)}</button></header>
    <div class="g9-painel" tabindex="0" data-t9-painel><div class="o9-res">
      <dl class="g9-factos o9-factos"><div><dt>Secção</dt><dd>${esc(s.nome)}</dd></div><div><dt>Sistema</dt><dd>${d.sistema ? esc(sistemaDe(d.sistema).nome) : 'Geral'}</dd></div><div><dt>Tipo</dt><dd>${esc(d.tipo)}</dd></div><div><dt>Figuras</dt><dd>${d.figuras || 'Sem figuras'}</dd></div><div><dt>Revisão do fornecedor</dt><dd>${mesAno(d)}</dd></div><div><dt>Fonte</dt><dd>WorkshopData</dd></div></dl>
      <div class="o9-res__b"><button type="button" class="btn btn--acao btn--sm" data-t9-wd>${L(externalLink, 'btn__icone')}<span class="btn__rotulo">Abrir no WorkshopData</span></button><button type="button" class="btn btn--sm" data-t9-ir="pesquisa">${L(ICONES.search, 'btn__icone')}<span class="btn__rotulo">Peças para ${d.sistema ? `o sistema ${esc(sistemaDe(d.sistema).nome.toLowerCase())}` : 'este veículo'}</span></button></div>
      <section class="t9-visor" aria-label="Conteúdo do documento">
        <div class="t9-visor__folha">${L(d.tipo === 'Esquema' || d.tipo === 'Figura' ? image : fileText)}<b>O conteúdo deste documento vem do WorkshopData.</b><span>${d.tipo === 'Tabela' ? 'Os valores da tabela' : d.tipo === 'Procedimento' ? 'Os passos do procedimento' : d.tipo === 'Plano' ? 'O plano do fabricante' : 'O desenho'} e ${d.figuras ? `as ${plural(d.figuras, 'figura', 'figuras')}` : 'as notas'} aparecem aqui, como o fornecedor os publica. Este protótipo não reproduz conteúdo técnico.</span></div>
        ${d.figuras ? `<ul class="t9-visor__figs" role="list" aria-label="Figuras do documento">${Array.from({ length: d.figuras }, (_, i) => `<li>${L(image)}<span>Figura ${i + 1}</span></li>`).join('')}</ul>` : ''}
      </section>
      <p class="g9-sub">${L(ICONES.info)} Os documentos de cada veículo e a data de revisão são do fornecedor; o acesso usa a conta WorkshopData da oficina.</p>
    </div></div>`;
}

/* =========================================================
   A página
   ========================================================= */
export function tecnicaV9Html(): string {
  const e = T9_0(), v = veiculoDe(e.chave);
  const docs = v ? docsDe(v) : [];
  return `<div class="portal portal--v3 portal--v22 portal--noite portal--ini3 portal--v9 portal--t9">
  <main class="o9 t9" data-t9>
    <header class="o9-cabeca"><div><h1 class="gar__titulo">Informação técnica</h1><p class="gar__sub">Manutenção, reparação e diagnóstico do veículo, com os documentos do WorkshopData.</p></div>
      <div class="o9-cabeca__b"><button type="button" class="btn btn--sm" data-t9-wd>${L(externalLink, 'btn__icone')}<span class="btn__rotulo">WorkshopData</span></button></div></header>
    <section class="t9-escolha" id="t9-escolha" data-t9-escolha aria-labelledby="t9-escolha-t"${v ? ' hidden' : ''}>
      <div class="t9-escolha__cab"><h2 class="g9-sub-t" id="t9-escolha-t">${L(carFront)}Escolher o veículo</h2><p class="g9-sub">As viaturas da sua garagem, ou qualquer veículo do catálogo.</p></div>
      <div data-t9-frota>${VehicleCards(e)}</div>
      <label class="g9-procura t9-vprocura">${L(ICONES.search)}<span class="sr-only">Pesquisar um veículo</span><input type="search" data-t9-vq autocomplete="off" placeholder="Outro veículo: marca, modelo ou código do motor (ex.: BMW 118d, N47, Clio)"></label>
      <div class="t9-vres" data-t9-vres aria-live="polite"></div>
    </section>
    <div data-t9-faixa>${VehicleBar(v, e)}</div>
    <div data-t9-resumo${docs.length ? '' : ' hidden'}>${GroupOverview(docs, e)}</div>
    <div class="o9-barra" data-t9-barra${docs.length ? '' : ' hidden'}>
      <label class="g9-procura o9-procura">${L(ICONES.search)}<span class="sr-only">Pesquisar nos documentos</span><input type="search" data-t9-q autocomplete="off" placeholder="Pesquisar nos documentos: título, secção, sistema ou tipo"></label>
      <label class="t9-sel">${L(cog)}<span class="sr-only">Sistema</span><select data-t9-sistema><option value="">Todos os sistemas</option>${SISTEMAS.map((s) => `<option value="${s.id}"${docs.some((d) => d.sistema === s.id) ? '' : ' disabled'}>${esc(s.nome)}</option>`).join('')}</select></label>
      <div class="g9-seg g9-seg--vista" role="group" aria-label="Vista"><button type="button" class="g9-seg__b" data-t9-vista="lista" aria-pressed="true">${L(list)}<span>Lista</span></button><button type="button" class="g9-seg__b" data-t9-vista="blocos" aria-pressed="false">${L(layoutGrid)}<span>Blocos por secção</span></button></div>
    </div>
    <p class="o9-n" data-t9-n aria-live="polite">${contagemT9(v, e)}</p>
    <div class="o9-corpo" data-t9-corpo>${corpoT9(v, e)}</div>
    <aside class="o9-det t9-det" data-t9-det aria-labelledby="t9-det-t" hidden></aside>
    ${PartsAssistant()}
  </main>
  <p class="sr-only" role="status" aria-live="polite" data-mt-aviso></p>
</div>`;
}
export { GRUPOS, veiculoDe, docsDe };
