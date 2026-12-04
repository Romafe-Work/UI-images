/* =========================================================
   GOPARTS — os ecrãs do portal (depois de entrar)
   Vieram do Figma-WebShop-GoParts a 8 out. 2026; o HTML de cada um está no
   .html ao lado, e a base põe o topo, as abas e o rodapé.
   ========================================================= */

import { montraHtml, type EstadoMontra } from './montra';
import { garagemPagina, garagemPaginaV2, garagemPaginaV3 } from './garagem';
import { garagemV9Html, type EstadoG9 } from './v9/garagem-v9';
import { pesquisaV9Html, type EstadoP9 } from './v9/pesquisa-v9';
import { catalogoV9Html, type EstadoPaginaC9 } from './v9/catalogo-v9';
import { pedidosV9Html, type EstadoPaginaO } from './v9/pedidos-v9';
import { documentosV9Html } from './v9/documentos-v9';
import { tecnicaV9Html } from './v9/tecnica-v9';
import { listaV9Html } from './v9/lista-v9';
import type { EcraGoParts } from '../ids';
import { portal } from './base';
import { estadosInicio, estadosCatalogo, estadosPedidos, estadosGuias, estadosFaturas, estadosDevolucoes } from './estados';
import { devolucoesV1 } from './devolucoes';
import { tecnicaV1 } from './tecnica';
import { estadosTecnica } from './tecnica-estados';
import { faturasV2 } from './faturas-v2';
import { faturasV3 } from './faturas-v3';
import { devolucoesV2 } from './devolucoes-v2';
import { listaHtml, type EstadoLista } from './lista';
import { guiasV3 } from './guias-v3';
import { guiasV4 } from './guias-v4';
import { inicioV3 } from './inicio-v3';
import { catalogoV5 } from './catalogo-v5';

/** O catálogo v6: o da v5 com as classes do desenho novo (o Início v3) e do motor de transições. */
export const catalogoV6 = () => catalogoV5.replace('class="portal ', 'class="portal portal--ini3 portal--cat6 ').replace('<main class="cat2 cat3 cat4 cat5"', '<main class="cat2 cat3 cat4 cat5 cat6"');
import { pedidosV4 } from './pedidos-v4';
import { pedidosV6 } from './pedidos-v6';
import { comparadorHtml, loteHtml, fotoHtml, alertasHtml } from './sugestoes';

const FLUXO = 'Portal';

export const ecrasPortal: EcraGoParts[] = [
  /* 21 out.: a garagem passa a ecrã próprio, o primeiro do menu (ela: «a minha garagem deve ser a primeira opção de menu») */
  { id: 'garagem', nome: '09 · A minha garagem', fluxo: FLUXO, objetivo: 'Os veículos com que a oficina trabalha: o favorito primeiro, marcar, mudar o nome, tirar e adicionar pela matrícula; «Peças compatíveis» abre o Catálogo com o veículo e «Usar na pesquisa» identifica-o na Pesquisar peças.', versoes: [{ id: 'v1', nota: 'A garagem como ecrã (21 out.), com o bloco que estava na Pesquisar peças', html: portal('garagem', garagemPagina(), undefined, { menu: true, rodape: false }) },
    /* 26 nov. (briefing «Premium B2B Automotive Portal»): a v2 em lista, com o veículo em uso; a v1 sai da lista (uma versão por ecrã) */
    { id: 'v2', nota: 'A garagem como lista de trabalho (26 nov.): um veículo em uso (o círculo à esquerda; por omissão o favorito) com o único botão laranja; a identidade (matrícula, nome, versão) antes da ficha do catálogo (ano, combustível, potência, cilindrada, motor) e da última pesquisa; adicionar numa barra compacta pela matrícula, ou pela marca e modelo no Catálogo; a carroçaria em traço, parada', html: portal('garagem', garagemPaginaV2(), undefined, { menu: true, rodape: false }) },
    /* 26 nov. (ela: «quero ter mesmo o efeito como se fosse mesmo uma garagem»): a v3; a v2 sai da lista */
    { id: 'v3', nota: 'Uma garagem a sério (26 nov.): cada veículo num lugar visto de cima — chão, riscas pintadas, número do lugar, o carro em traço e a matrícula; a luz acende-se no lugar apontado; o lugar (ou «Ver peças compatíveis») abre o Grupo montagem da versão exata; a estrela põe-no no lugar 01; «…» muda o nome ou tira-o (com confirmação); o último lugar livre é onde se adiciona pela matrícula, e o carro entra de marcha-atrás', html: portal('garagem', garagemPaginaV3(), undefined, { menu: true, rodape: false }) },
    /* 2 dez. (briefing V9 da Garagem): a v3 fica disponível */
    { id: 'v9', nota: 'O parque do cliente (2 dez., briefing V9): as viaturas da conta (com a garagem da v3: adicionar pela matrícula, mudar o nome, estrela) e os equipamentos industriais (dados de demonstração). Agrupar por instalação, unidade, linha, tipo ou marca; só favoritos; filtrar; grelha (cada equipamento num posto pintado), lista ou hierarquia, com transição. O detalhe abre no sítio (a fotografia passa do cartão para o painel): visão geral com os componentes por zona (sem diagramas inventados), componentes com lista de peças e encomenda de uma vez (guardar a lista), mapa de relações (associado, complementar técnico, alternativa, comprado em conjunto — fios animados, recolher grupos), histórico em linha do tempo (repetir, abrir o pedido, associar compras), recomendações por equipamento e por componente (comparar alternativas) e documentação. O Bot Peça a Peça é o do Início V9, com «A consultar: …» o equipamento escolhido', html: portal('garagem', garagemV9Html(), undefined, { menu: true, rodape: false }) }].filter((v) => v.id !== 'v1' && v.id !== 'v2') as EcraGoParts['versoes'] },
  /* 20 out. 2026 (V5, briefing «New Command Dashboard & Separate Parts Search Workspace»): o Início passa a painel da
     atividade e a pesquisa de peças vai para o seu ecrã (18 · Pesquisar peças, logo a seguir). Uma só versão por
     ecrã: a v3 (o espaço de trabalho com a pesquisa) saiu daqui — o código dela é o da Pesquisar peças. */
  { id: 'inicio', nome: '10 · Início', fluxo: FLUXO, versoes: [
    { id: 'v7', nota: 'A montra (21 out., V10, briefings «The Living Machine» e «Beyond the Dashboard»): «A peça certa. À primeira.», «Encontrar peças» e «Explorar catálogo», os atalhos Matrícula/Veículo/Referência e, discreto, o que está em curso; à direita o SKF 6206 em 3D, que o scroll desmonta e monta; depois as categorias do catálogo, uma peça em destaque com dados reais, «Continuar de onde ficaste» e a pesquisa no fim. O painel de números, gráfico e atalhos saiu do Início', html: portal('inicio', montraHtml(), undefined, { menu: true, rodape: false }) },
    /* 25 nov. (ela: «quero esta parte mais wow»): a v8 muda o «Continuar de onde ficaste»; a v7 sai da lista */
    { id: 'v8', nota: 'A montra com «Continuar de onde ficaste» mais wow (25 nov.): o pedido em curso grande, com a rota do armazém à oficina e as horas reais de cada etapa — a carrinha anda até onde o pedido está quando a secção entra no ecrã, e o que ainda falta por baixo; o carro favorito em traço, que se desenha e roda as rodas, com a matrícula portuguesa; a lista em leque, que abre ao passar o rato, com o total e quantas peças há no Porto', html: portal('inicio', montraHtml('', { cont2: true, destaques: true }), undefined, { menu: true, rodape: false }) },
    { id: 'v9', nota: 'Plataforma B2B assistida (2 dez., briefing V9): a mesma montra da V8 (a peça 3D que o scroll desmonta, «Explorar componente», a carrinha de «Continuar de onde ficaste»), com a pesquisa ao centro da abertura — referência de artigo e de fabricante, designação, marca, categoria, equipamento e aplicação, e a lista que abre ao escrever (produtos, categorias, equipamentos, aplicações, pesquisas recentes); «Para a sua empresa», três módulos escolhidos pelo que a conta compra e consulta (os outros em «Mais para a sua empresa»; sem histórico, «Comece por aqui»); o conjunto rolamento + vedante + massa (dados de demonstração), com cada artigo à escolha e o total; recomendações sempre com a razão e a base (compras ou técnica; técnica só com evidência); e o Bot Peça a Peça no canto inferior direito — painel lateral redimensionável que não bloqueia a página, cartões de produto, minimizar e retomar. Componentes em portal/v9/, serviços por ligar em portal/v9/servicos.ts', html: portal('inicio', montraHtml('', { v9: true }), undefined, { menu: true, rodape: false }) }].filter((v) => v.id !== 'v7') as EcraGoParts['versoes'],
    objetivo: 'Perceber de relance a atividade da conta e agir: quanto se comprou e quando, onde está cada encomenda, o que pede uma ação (faturas vencidas, recolhas, devoluções), os últimos pedidos e documentos, e os atalhos para o resto do portal. Pesquisar peças é no ecrã seguinte.' },
  ...estadosPainel(),
  ...estadosGaragem9(),
  ...estadosPesquisa9(),
  { id: 'pesquisa', nome: '18 · Pesquisar peças', fluxo: FLUXO, versoes: [
    { id: 'v1', nota: 'A pesquisa que estava no Início (20 out., V5): «Como queres pesquisar?» — Matrícula, Veículo ou Referência, um formulário de cada vez; o veículo identificado por baixo; as opções da referência e a pesquisa avançada (catálogo, universal, informação técnica) que se abrem; e o que ajuda a pesquisar — continuar onde fiquei, a garagem, as peças frequentes, o stock por armazém e as categorias', html: portal('pesquisa', inicioV3(), undefined, { menu: true, rodape: false }) },
    /* 25 nov. (ela: «aqui no peça a peça coloca insights»): a v2 junta «Em destaque»; a v1 sai da lista (uma versão por ecrã) */
    { id: 'v2', nota: 'Com «Em destaque» (25 nov.; ela: «coloca insights»): ao lado das Peças frequentes, quatro destaques contados dos pedidos e do catálogo (26 nov.: passaram ao Início — «devia estar no Início») — a família em que mais se gasta, os pedidos que ainda não saíram, a peça a acabar no Porto (sem stock em Sacavém) e a equivalente mais barata; cada um com uma ação', html: portal('pesquisa', inicioV3(''), undefined, { menu: true, rodape: false }) },
    /* 2 dez. (briefing V9 da Pesquisar peças): a v2 fica disponível */
    { id: 'v9', nota: 'Descoberta e compra de componentes (2 dez., briefing V9): quatro modos (rápida, técnica, por equipamento, assistida) que guardam os critérios; a pesquisa lê frases («Rolamento 25x52x15», «vedante para altas temperaturas», «alternativa a 6205-C3», «componentes da linha 02», «que já comprei»), tolera erros de escrita e a formatação das referências, e mostra o que leu em filtros removíveis; filtros técnicos que mudam com a família (intervalos, mm ou polegadas, contagem por opção); grelha, lista e tabela técnica, com reorganização animada; detalhe rápido num painel com os complementares (nenhum escolhido); comparador com a barra de baixo e «só diferenças»; recomendações por baixo dos resultados, separadas; associar à Garagem e ver o equipamento; identificação assistida sem reconhecimento simulado; estado sem resultados com saídas; o Bot Peça a Peça com o contexto da pesquisa. Dados de demonstração assinalados', html: portal('pesquisa', pesquisaV9Html(), undefined, { menu: true, rodape: false }) }].filter((v) => v.id !== 'v1') as EcraGoParts['versoes'],
    objetivo: 'Encontrar a peça certa: identificar o veículo pela matrícula ou pelo VIN, escolhê-lo pela marca e modelo, ou pesquisar a referência (com equivalências); depois, as peças compatíveis no catálogo.' },
  /* os estados da pesquisa (18.1…), que eram os do Início v3 e do espaço de trabalho */
  ...estadosInicio(),
  /* 13 out. 2026: ela, «mostra só a v2» — a v3, a v4 e a v5 ficam aqui escritas mas fora da lista
     (o filtro no fim); para voltarem, basta tirar o filtro */
  /* 14 out. 2026: do briefing dela («todo o ciclo do catálogo»), uma só versão: o percurso completo da v5
     (Marcas → Modelos → Veículos → Grupo montagem → Referências → Detalhes, e o Universal) com o desenho do
     Início v3, transições partilhadas e os estados na linguagem do rolamento (catalogo-v6.css,
     comportamento/catalogo-v6.ts); a v2 (só Marcas) e as v3–v4 saíram — o código delas fica, a v5 é feita
     por cima delas */
  { id: 'catalogo', nome: '11 · Catálogo', fluxo: FLUXO, versoes: [
    { id: 'v3', nota: 'O ciclo completo do catálogo (14 out.): Marcas → Modelos → Veículos → Grupo montagem → Referências → Detalhes e o Universal; liso, sem gradientes; o logótipo da marca voa para o cabeçalho dos Modelos, a referência para os Detalhes; o veículo fica sempre à vista; o carrinho confirma e a peça voa para ele', html: portal('catalogo', catalogoV6(), undefined, { menu: true, rodape: false }) },
    /* 2 dez. (briefing V9 do Catálogo): a v3 fica disponível */
    { id: 'v9', nota: 'Explorar o portefólio (2 dez., briefing V9): a pesquisa encontra, o catálogo explora — entrada editorial (a área que a empresa mais compra em destaque, as outras em blocos de tamanhos diferentes, marcas, soluções, novidades e o que a empresa compra; «Para a sua empresa» ou «Catálogo completo»); por família (área → família → série → produtos, com contagens e breadcrumbs), por marca, por aplicação (soluções com produtos representativos e o conjunto para o carrinho) e «Explorar catálogo» (mapa com o ramo aceso, relações técnicas, de aplicação e comerciais distinguidas); a página da família com descrição, séries, marcas, aplicações, produtos, famílias complementares e «Descubra também»; «Pesquisar nesta família» e «Comparar esta gama» abrem a Pesquisar peças V9 já filtrada; o Bot Peça a Peça com o contexto da navegação; o fundo com a quadrícula e o desenho técnico do rolamento. A organização em áreas, os textos e as soluções são de demonstração', html: portal('catalogo', catalogoV9Html(), undefined, { menu: true, rodape: false }) }],
    objetivo: 'O catálogo de peças: a pesquisa por veículo ou por referência num só sítio, e as marcas de automóveis para escolher.' },
  ...estadosCatalogo(),
  ...estadosCatalogo9(),
  { id: 'pedidos', nome: '12 · Histórico de pedidos', fluxo: FLUXO, versoes: [
    /* 15 out. 2026: do briefing dela («Histórico de Pedidos»); uma só versão por ecrã — saíram a v2 e a v3 (o código fica) */
    /* 15 out. (tarde): o segundo briefing dela, «Order journey» — a cronologia passa a ser o ecrã; a tabela fica como alternativa */
    { id: 'v5', nota: 'Cronologia: os pedidos do mais recente para o mais antigo, por mês, numa linha vertical que se desenha com o scroll; o pedido ativo a laranja; cada cartão abre-se no sítio (resumo, percurso só com os passos confirmados, artigos, entrega, documentos). Filtros compactos com etiquetas; «Tabela» como alternativa.', html: portal('pedidos', pedidosV4(), undefined, { menu: true, rodape: false }) },
    /* 26 nov. (briefing «Redesign premium do Histórico de pedidos»): a v6 no motor comum dos documentos; a v5 sai da lista */
    { id: 'v6', nota: 'Os meus pedidos (26 nov.): cronologia compacta por mês (recolhível) com colunas fixas — pedido, data, artigos e armazém; estado da encomenda, processamento e modalidade separados, com ícone e texto; total sem IVA; uma barra de filtros com etiquetas e contagem; a mesma lista em Tabela ordenável; o painel à direita com o percurso real, os artigos pedidos e servidos, a entrega e a guia, a fatura e as devoluções que existem · 2 dez.: «Pontos de atenção» no topo, no painel o Resumo (uma frase que liga os documentos) e os Próximos passos (encomendar outra vez, devolver, perguntar ao assistente), e a pesquisa que percebe frases (Enter → filtros)', html: portal('pedidos', pedidosV6(), undefined, { menu: true, rodape: false }) },
    /* 2 dez. (briefing V9 dos Pedidos): a v6 fica disponível */
    { id: 'v9', nota: 'Centro de acompanhamento (2 dez., briefing V9): seis indicadores numa linha que filtram (em processamento, expedidos em parte, a aguardar artigos, expedidos, concluídos, a precisar de atenção); lista operacional, blocos expansíveis com progresso, cronologia e «Artigos pendentes» agrupáveis por referência, pedido, marca, família, equipamento ou previsão; pesquisa por pedido, referência interna, artigo, marca, equipamento, guia ou fatura; filtros guardáveis e CSV; o pedido num painel largo (resumo, artigos com barra de quantidades e histórico, acompanhamento com a linha do tempo, expedições em árvore, documentos pedido → guias → faturas → devoluções → notas de crédito, recomendações discretas nos pedidos com problemas, apoio comercial); repetir pedido, artigo, seleção ou compras habituais sempre por uma revisão com preço de então e de agora; associar a equipamentos; acontecimentos do que os dados registam; o Bot Peça a Peça com «A consultar: Pedido …». Só datas e previsões registadas; o pedido EX- é de demonstração', html: portal('pedidos', pedidosV9Html(), undefined, { menu: true, rodape: false }) }].filter((v) => v.id !== 'v5') as EcraGoParts['versoes'],
    objetivo: 'Os pedidos feitos: filtros por datas, número, referência e estado; os totais em cima e a lista com o estado de cada um.' },
  ...estadosPedidos(),
  ...estadosPedidos9(),
  /* 13 out. 2026: ela não gostou da v1 (a do Figma-WebShop-GoParts) — fica só a v2 */
  { id: 'guias', nome: '13 · Guias de remessa', fluxo: FLUXO, versoes: [
    /* 13 out. 2026: ela, «faz este screen com exemplos e animações» e «coloca animações e todos os estados possíveis» */
    /* 15 out. 2026: do briefing dela («Logistics Document Center») e «a guias faz tipo histórico também»: uma só versão — saiu a v2 (o código fica) */
    { id: 'v3', nota: 'Como o Histórico de pedidos (15 out.): as guias por ano e mês numa linha que se desenha com o scroll; cada guia abre-se no sítio com o percurso documental (Pedido → Guia → Fatura ou Nota de crédito, só as ligações que existem), a entrega, os valores e os artigos; o documento num painel com descarga; a Tabela com as colunas todas como alternativa', html: portal('guias', guiasV3(), undefined, { menu: true, rodape: false }) },
    /* 26 nov. (briefing «Redesign das Guias de remessa»): a v4 no motor comum, como os Pedidos v6; a v3 sai da lista */
    { id: 'v4', nota: 'Guias de remessa (26 nov.): a cronologia compacta dos Pedidos; estado da entrega (só o que o percurso do pedido diz), tipo de guia e documento financeiro separados; valor da guia com IVA; filtros por estado, tipo e armazém; Tabela ordenável; o painel com destino, artigos, base, IVA e total, as ligações reais (pedido, fatura ou nota de crédito, devoluções, guia de origem) e «Imprimir ou guardar em PDF» · 2 dez.: «Pontos de atenção» no topo, no painel o Resumo (uma frase que liga os documentos) e os Próximos passos (encomendar outra vez, devolver, perguntar ao assistente), e a pesquisa que percebe frases (Enter → filtros)', html: portal('guias', guiasV4(), undefined, { menu: true, rodape: false }) },
    { id: 'v9', nota: 'Guias de remessa V9, como os Pedidos V9 (3 dez.; ela: «com ui muito semelhante ao dos pedidos»): indicadores numa linha que filtram, pesquisa, filtros guardáveis e CSV; Lista, Blocos, Cronologia e Artigos (agrupáveis por documento, referência, marca, família, equipamento ou mês); o documento num painel largo — Resumo numa frase, Artigos, Acompanhamento só com as datas registadas, Valores, Documentos (pedido → guia → fatura → devolução → nota de crédito) e Apoio comercial; voltar a encomendar pela revisão dos Pedidos; o Bot Peça a Peça; «Devolver artigos» abre a Nova devolução já na guia', html: portal('guias', documentosV9Html('guias'), undefined, { menu: true, rodape: false }) }].filter((v) => v.id !== 'v3') as EcraGoParts['versoes'],
    objetivo: 'As guias de remessa e as notas de crédito: filtros, os totais faturados e a lista com bruto, desconto, portes e IVA.' },
  ...estadosGuias(),
  /* 13 out. 2026: ela, com a imagem das faturas do GO REPAIR: «para as faturas» (como nas guias) */
  /* 15 out. 2026: do briefing dela («Financial Document Center») e da nota («manteria a ordem cronológica, tal como nos
     Pedidos e Guias […] daria maior destaque ao desdobramento dos impostos»): uma só versão — saiu a v1 (o código fica) */
  { id: 'faturas', nome: '14 · Faturas', fluxo: FLUXO, versoes: [{ id: 'v2', nota: 'Como os Pedidos e as Guias (15 out.): as faturas e as notas de crédito por ano e mês, o pagamento por baixo da data; clicar abre o painel com a discriminação (valores comerciais, IVA por taxa, total), o pagamento, Pedido → Guia → Fatura, a entrega e os artigos; Tabela com as colunas todas do GO REPAIR', html: portal('faturas', faturasV2(), undefined, { menu: true, rodape: false }) },
    /* 26 nov. (briefing «Redesign de Faturas e Devoluções»): a v3 no motor comum; a v2 sai da lista */
    { id: 'v3', nota: 'Faturas (26 nov.): faturas e notas de crédito como documentos próprios; o pagamento dos dados (paga, em aberto, vencida, crédito emitido); resumo com faturado, em aberto, vencido e créditos; a cronologia e a Tabela dos Pedidos; o painel com valores, pago e por pagar, artigos, ligações reais e «Imprimir ou guardar em PDF» · 2 dez.: «Pontos de atenção» no topo, no painel o Resumo (uma frase que liga os documentos) e os Próximos passos (encomendar outra vez, devolver, perguntar ao assistente), e a pesquisa que percebe frases (Enter → filtros)', html: portal('faturas', faturasV3(), undefined, { menu: true, rodape: false }) },
    { id: 'v9', nota: 'Faturas V9, como os Pedidos V9 (3 dez.; ela: «com ui muito semelhante ao dos pedidos»): indicadores numa linha que filtram, pesquisa, filtros guardáveis e CSV; Lista, Blocos, Cronologia e Artigos (agrupáveis por documento, referência, marca, família, equipamento ou mês); o documento num painel largo — Resumo numa frase, Artigos, Acompanhamento só com as datas registadas, Valores, Documentos (pedido → guia → fatura → devolução → nota de crédito) e Apoio comercial; voltar a encomendar pela revisão dos Pedidos; o Bot Peça a Peça; em aberto, vencidas, pagas e notas de crédito com o valor de cada grupo', html: portal('faturas', documentosV9Html('faturas'), undefined, { menu: true, rodape: false }) }].filter((v) => v.id !== 'v2') as EcraGoParts['versoes'],
    objetivo: 'As faturas e as notas de crédito: filtros, o total e o que está por pagar, e a lista com os valores e o estado do pagamento.' },
  ...estadosFaturas(),
  /* 14 out. 2026: do briefing dela, a Minha lista — peças e mão de obra, o resumo ao vivo, guardar e enviar.
     16 out. 2026: substituída (uma só versão) pelo espaço de orçamento do segundo briefing */
  { id: 'lista', nome: '15 · Minha lista', fluxo: FLUXO, versoes: [{ id: 'v2', nota: 'O espaço de orçamento (16 out., do briefing «Premium My List & Quotation Builder» e do esquema dela): cabeçalho compacto com o estado e «Por guardar», «Guardar lista» e «Mais ações»; peças, mão-de-obra (à hora ou fixo), outros custos e notas; o resumo preso com base, IVA 23 % e total com IVA; a gaveta «Adicionar peças», a pré-visualização e «Minhas listas»', html: portal('lista', listaHtml(), undefined, { menu: true, rodape: false }) },
    { id: 'v9', nota: 'Minha lista V9, como os Pedidos V9 (4 dez.; ela: «de acordo à ui dos outros screens»): quatro indicadores numa linha que filtram (rascunho, guardadas, enviadas, a precisar de atenção — peça sem preço ou sem stock); pesquisa por nome, n.º, veículo, referência ou marca; Lista e Blocos expansíveis; CSV; a lista num painel largo — Resumo numa frase, Peças com a disponibilidade, Mão-de-obra e custos, Valores (base, IVA 23 %, total); «Editar a lista» e «Nova lista» abrem o editor (v2); pôr as peças no carrinho, duplicar e enviar orçamento; o Bot Peça a Peça. Só as listas do protótipo', html: portal('lista', listaV9Html(), undefined, { menu: true, rodape: false }) }],
    objetivo: 'Montar um orçamento: procurar e adicionar peças, acertar quantidades, preços e descontos, juntar mão-de-obra e outros custos, ver os totais com e sem IVA, pré-visualizar, guardar, enviar ou pôr as peças no carrinho.' },
  ...estadosLista(),
  /* 15 out. 2026: do briefing dela («Returns Management Center») e da nota («daria prioridade à criação de devoluções
     num fluxo guiado e à visualização cronológica»): o ecrã novo, da família dos Pedidos, Guias e Faturas */
  { id: 'devolucoes', nome: '16 · Devoluções', fluxo: FLUXO, versoes: [{ id: 'v1', nota: 'Como os Pedidos, as Guias e as Faturas (15 out.): as devoluções por ano e mês, o estado por baixo da data (Por enviar, Enviada, Creditada — só o que os dados dizem); clicar abre o painel com os artigos devolvidos, o percurso confirmado (a caixa desce uma vez), Pedido → Guia → Devolução → Nota de crédito; «Criar devolução» em três passos, com os artigos a passar da fatura para a devolução', html: portal('devolucoes', devolucoesV1(), undefined, { menu: true, rodape: false }) },
    /* 26 nov. (briefing «Redesign de Faturas e Devoluções»): a v2 no motor comum, com a «Nova devolução» em quatro passos; a v1 sai da lista */
    { id: 'v2', nota: 'Devoluções (26 nov.): os estados dos dados (Por enviar, Enviada, Creditada) e o próximo passo; o acompanhamento com os eventos que existem (criada, enviada, nota de crédito); «Nova devolução» em quatro passos — guia, artigos e quantidades (até ao elegível), motivo escrito, confirmar e submeter · 2 dez.: «Pontos de atenção» no topo, no painel o Resumo (uma frase que liga os documentos) e os Próximos passos (encomendar outra vez, devolver, perguntar ao assistente), e a pesquisa que percebe frases (Enter → filtros)', html: portal('devolucoes', devolucoesV2(), undefined, { menu: true, rodape: false }) },
    { id: 'v9', nota: 'Devoluções V9, como os Pedidos V9 (3 dez.; ela: «com ui muito semelhante ao dos pedidos»): indicadores numa linha que filtram, pesquisa, filtros guardáveis e CSV; Lista, Blocos, Cronologia e Artigos (agrupáveis por documento, referência, marca, família, equipamento ou mês); o documento num painel largo — Resumo numa frase, Artigos, Acompanhamento só com as datas registadas, Valores, Documentos (pedido → guia → fatura → devolução → nota de crédito) e Apoio comercial; voltar a encomendar pela revisão dos Pedidos; o Bot Peça a Peça; «Nova devolução» nos quatro passos da v2; o crédito só quando há nota de crédito', html: portal('devolucoes', documentosV9Html('devolucoes'), undefined, { menu: true, rodape: false }) }].filter((v) => v.id !== 'v1') as EcraGoParts['versoes'],
    objetivo: 'Criar, procurar e acompanhar as devoluções: filtros por datas, número e referência; a cronologia com o estado de cada uma; o painel com os artigos, o percurso e os documentos; a criação guiada a partir da fatura.' },
  ...estadosDevolucoes(),
  /* 15 out. 2026: v2 por cima da v1 (uma só versão por ecrã). Do briefing dela («Automotive Technical Intelligence Center») e da nota («seleção do veículo mais
     clara, navegação técnica agrupada e visualização de documentação com zoom […] depois, o explorador visual»):
     a aba «Inf. técnica», que ainda não tinha ecrã */
  { id: 'tecnica', nome: '17 · Informações técnicas', fluxo: FLUXO, versoes: [{ id: 'v2', nota: 'Do segundo briefing (15 out., «Automotive Engineering Workspace») e da nota dela («usaria o modelo 3D como porta de entrada»): três áreas — a navegação (recolhe-se a ícones), o conteúdo e o contexto (fecha-se); o carro em 3D na Visão geral (ilustrativo; a câmara vai ao sistema escolhido, exterior/técnica); a vista explodida do rolamento 6206; esquemas e fusíveis em galeria; o visor com as miniaturas; ao ler, o documento fica com o espaço', html: portal('tecnica', tecnicaV1(), undefined, { menu: true, rodape: false }) },
    { id: 'v9', nota: 'Informação técnica V9, como os Pedidos e o Catálogo V9 (4 dez.; ela: «de acordo à ui dos outros screens»): o veículo pelas viaturas da Garagem em cartões ou pesquisado no catálogo (marca, modelo ou código do motor), numa faixa compacta com «Mudar»; Manutenção, Reparação e Diagnóstico numa linha de indicadores que filtram (o número de documentos); pesquisa nos documentos, o sistema e a vista (Lista ou Blocos por secção); o documento num painel largo — secção, sistema, tipo, figuras, revisão e o lugar do conteúdo, que vem do WorkshopData; «Abrir no WorkshopData» e «Peças para este sistema»; Boletins e Notas vazios, como nos dados. Sem o carro 3D da v2; nenhum valor técnico inventado', html: portal('tecnica', tecnicaV9Html(), undefined, { menu: true, rodape: false }) }],
    objetivo: 'Consultar a informação técnica de um veículo: escolhê-lo pela marca, modelo ou código do motor, e depois a manutenção, a reparação, o diagnóstico e os esquemas do WorkshopData, com o veículo sempre à vista.' },
  ...estadosTecnica(),
  /* 26 nov. — quatro sugestões (ela colou as ideias e pediu-as no menu, por baixo da Minha lista, «(sugestão)») */
  { id: 'comparador', nome: '19 · Comparador de alternativas (sugestão)', fluxo: FLUXO, objetivo: 'Escolher entre referências equivalentes de fabricantes diferentes por preço, disponibilidade, prazo e características, sem perder a confirmação da compatibilidade.', versoes: [{ id: 'v1', nota: 'Sugestão (26 nov.): a peça e as equivalências do catálogo lado a lado; ordenar por preço, prazo ou stock; a compatibilidade confirma-se na ficha', html: portal('comparador', comparadorHtml(), undefined, { menu: true, rodape: false }) }] },
  { id: 'lote', nome: '20 · Encomenda em lote (sugestão)', fluxo: FLUXO, objetivo: 'Carregar uma lista de referências e quantidades (CSV ou colada do Excel) e preparar o carrinho: encontrados, a confirmar e não encontrados.', versoes: [{ id: 'v1', nota: 'Sugestão (26 nov.): CSV, arrastar ou colar do Excel; cada linha encontrada, a confirmar (parecida, sem stock suficiente, quantidade errada) ou não encontrada; corrigir no sítio e pôr no carrinho', html: portal('lote', loteHtml(), undefined, { menu: true, rodape: false }) }] },
  { id: 'foto', nome: '21 · Pesquisa por fotografia (sugestão)', fluxo: FLUXO, objetivo: 'Fotografar a etiqueta ou a referência gravada, ler o código, confirmá-lo e procurar no catálogo.', versoes: [{ id: 'v1', nota: 'Sugestão (26 nov.): câmara ou ficheiro; lê o texto onde o navegador o permite (TextDetector), senão escreve-se; confirma-se antes de ver os resultados', html: portal('foto', fotoHtml(), undefined, { menu: true, rodape: false }) }] },
  { id: 'alertas', nome: '22 · Alertas de disponibilidade (sugestão)', fluxo: FLUXO, objetivo: 'Pedir para ser avisado quando uma peça sem stock voltar a ter, com o veículo e o acesso rápido à encomenda.', versoes: [{ id: 'v1', nota: 'Sugestão (26 nov.): criar o alerta (peça e veículo), ver o estado pelo stock dos dados, pôr no carrinho quando houver, ver alternativas, apagar (com confirmação)', html: portal('alertas', alertasHtml(), undefined, { menu: true, rodape: false }) }] },
];

/** (20 out., V5) os estados do painel (10.1…). */
/* (2 dez.) os estados dos Pedidos V9 */
function estadosPedidos9(): EcraGoParts[] {
  const E: [EstadoPaginaO, string, string, string][] = [
    ['carga', 'pedidos9-carga', '12.9 · Pedidos a carregar', 'A lista espera em esqueleto, com a forma das linhas.'],
    ['vazio', 'pedidos9-vazio', '12.10 · Sem pedidos', 'Conta sem pedidos: diz-se o que vai aparecer e leva-se à pesquisa.'],
    ['erro', 'pedidos9-erro', '12.11 · Pedidos não carregaram', 'Diz-se o que falhou e tenta-se de novo; os documentos e o bot continuam.'],
  ];
  return E.map(([est, id, nome, objetivo]) => ({ id: id as EcraGoParts['id'], nome, fluxo: FLUXO, estadoDe: 'pedidos' as EcraGoParts['id'], objetivo, versoes: [{ id: 'v9', nota: 'Pedidos V9 (2 dez.)', html: portal('pedidos', pedidosV9Html(est).replace('class="portal ', 'class="portal portal--estado '), undefined, { menu: true, rodape: false }) }] }));
}

/* (2 dez.) os estados do Catálogo V9 */
function estadosCatalogo9(): EcraGoParts[] {
  const E: [EstadoPaginaC9, string, string, string][] = [
    ['carga', 'catalogo9-carga', '11.9 · Catálogo a carregar', 'O mosaico espera em esqueleto, com a forma dos blocos.'],
    ['vazia', 'catalogo9-vazia', '11.10 · Categoria sem produtos', 'Uma combinação sem artigos (uma marca numa família que não tem): diz-se e leva-se à família completa.'],
    ['erro', 'catalogo9-erro', '11.11 · Catálogo não carregou', 'Diz-se o que falhou e tenta-se de novo; a pesquisa e o bot continuam.'],
  ];
  return E.map(([est, id, nome, objetivo]) => ({ id: id as EcraGoParts['id'], nome, fluxo: FLUXO, estadoDe: 'catalogo' as EcraGoParts['id'], objetivo, versoes: [{ id: 'v9', nota: 'Catálogo V9 (2 dez.)', html: portal('catalogo', catalogoV9Html(est).replace('class="portal ', 'class="portal portal--estado '), undefined, { menu: true, rodape: false }) }] }));
}

/* (2 dez.) os estados da Pesquisar peças V9 */
function estadosPesquisa9(): EcraGoParts[] {
  const E: [EstadoP9, string, string, string][] = [
    ['carga', 'pesquisa-carga', '18.1 · Pesquisa a carregar', 'Os resultados esperam em esqueleto, com a forma das linhas.'],
    ['vazio', 'pesquisa-vazia', '18.2 · Sem resultados', 'Não há o que se procura: correção da escrita, filtros a menos, referências semelhantes, por encomenda, o bot e a equipa comercial.'],
    ['erro', 'pesquisa-erro', '18.3 · Pesquisa indisponível', 'O serviço de pesquisa não respondeu: diz-se e tenta-se de novo.'],
  ];
  return E.map(([est, id, nome, objetivo]) => ({ id: id as EcraGoParts['id'], nome, fluxo: FLUXO, estadoDe: 'pesquisa' as EcraGoParts['id'], objetivo, versoes: [{ id: 'v9', nota: 'Pesquisar peças V9 (2 dez.)', html: portal('pesquisa', pesquisaV9Html(est).replace('class="portal ', 'class="portal portal--estado '), undefined, { menu: true, rodape: false }) }] }));
}

/* (2 dez.) os estados da Garagem V9 */
function estadosGaragem9(): EcraGoParts[] {
  const E: [EstadoG9, string, string, string][] = [
    ['carga', 'garagem-carga', '09.1 · Garagem a carregar', 'Os postos esperam em esqueleto, com a forma dos cartões.'],
    ['vazia', 'garagem-vazia', '09.2 · Garagem vazia', 'Sem viaturas nem equipamentos: adicionar pela matrícula, e ajuda para registar os equipamentos industriais.'],
    ['erro', 'garagem-erro', '09.3 · Garagem não carregou', 'Diz-se o que falhou e tenta-se de novo; a pesquisa, o catálogo e o bot continuam.'],
  ];
  return E.map(([est, id, nome, objetivo]) => ({ id: id as EcraGoParts['id'], nome, fluxo: FLUXO, estadoDe: 'garagem' as EcraGoParts['id'], objetivo, versoes: [{ id: 'v9', nota: 'Garagem V9 (2 dez.)', html: portal('garagem', garagemV9Html(est).replace('class="portal ', 'class="portal portal--estado '), undefined, { menu: true, rodape: false }) }] }));
}

function estadosPainel(): EcraGoParts[] {
  /* (21 out., V10) os estados da montra (os ids são os do painel, que saiu) */
  const E: [EstadoMontra, EcraGoParts['id'], string, string][] = [
    ['carga', 'painel-carga', '10.1 · A carregar', 'A abertura e o rolamento já estão; as categorias esperam em esqueleto, com a forma do que vão mostrar.'],
    ['primeira', 'painel-vazio', '10.2 · Primeira utilização', 'Sem pedidos nem atividade: não há «Continuar de onde ficaste» nem a linha da conta; a pesquisa e o catálogo ganham o espaço.'],
    ['sem-3d', 'painel-graf-erro', '10.3 · Sem o modelo 3D', 'O navegador não abre o 3D: o rolamento desenhado fica no lugar e a página funciona igual.'],
    ['parcial', 'painel-parcial', '10.4 · Atividade indisponível', 'A atividade da conta não carregou: diz-se isso e tenta-se de novo; a pesquisa e o catálogo continuam.'],
    ['offline', 'painel-offline', '10.5 · Sem ligação', 'A faixa diz que os preços e o stock são os da última vez.'],
    ['sessao', 'painel-sessao', '10.6 · Sessão expirada', 'A página fica atrás, inerte; o diálogo pede para entrar outra vez.'],
  ];
  return E.map(([est, id, nome, objetivo]) => {
    let html = portal('inicio', montraHtml(est, { cont2: true }).replace('class="portal ', 'class="portal portal--estado '), undefined, { menu: true, rodape: false });
    if (est === 'sessao') html = html.replace('<header class="portal__topo"', '<header class="portal__topo" inert aria-hidden="true"').replace('<nav class="portal__lado"', '<nav class="portal__lado" inert aria-hidden="true"');
    /* (2 dez.) o mesmo estado na V9 (sem histórico: «Comece por aqui»; a carregar: o esqueleto de «Para a sua empresa») */
    let v9 = portal('inicio', montraHtml(est, { v9: true }).replace('class="portal ', 'class="portal portal--estado '), undefined, { menu: true, rodape: false });
    if (est === 'sessao') v9 = v9.replace('<header class="portal__topo"', '<header class="portal__topo" inert aria-hidden="true"').replace('<nav class="portal__lado"', '<nav class="portal__lado" inert aria-hidden="true"');
    return { id, nome, fluxo: FLUXO, estadoDe: 'inicio' as EcraGoParts['id'], objetivo, versoes: [{ id: 'v1', nota: 'A montra (21 out., V10)', html }, { id: 'v9', nota: 'Na V9 (2 dez.)', html: v9 }] };
  });
}

function estadosLista(): EcraGoParts[] {
  /* 16 out. 2026: os 24 estados do briefing do espaço de orçamento, e os que a lista já tinha (enviada, só de leitura,
     sem permissão) e os da pré-visualização, de «Minhas listas» e do editor do serviço */
  const E: [EstadoLista, string, string][] = [
    ['vazia', '15.1 · Lista vazia', 'Uma lista guardada sem nada: cada secção diz o que falta numa linha, com o botão; nada de tabelas vazias.'],
    ['nova', '15.2 · Lista nova', 'Estado «Nova», «Por guardar», o nome para escrever; «Eliminar» desligado até haver lista guardada.'],
    ['pecas', '15.3 · Só com peças', 'Peças com imagem, disponibilidade, PVP e desconto na linha; a mão-de-obra vazia e compacta.'],
    ['mao', '15.4 · Só com mão-de-obra', 'Serviços à hora e a preço fixo; as peças vazias com «Adicionar peças».'],
    ['completa', '15.5 · Peças e mão-de-obra', 'Tudo com preço: o resumo com peças, mão-de-obra, descontos, base, IVA 23 % e total com IVA.'],
    ['sem-preco', '15.6 · Peças sem preço', 'O Peça A Peça não devolveu preços: «Preço indisponível» em cada linha e «— €» no total — nunca 0,00 €.'],
    ['indisponivel', '15.7 · Peça indisponível', 'Uma peça sem stock no Porto nem em Sacavém: dito na linha (texto e cor); não entra no carrinho.'],
    ['qtd-invalida', '15.8 · Quantidade inválida', '«1,5» numa peça: a mensagem por baixo, o total da linha em «—», e «Guardar lista» à espera da correção.'],
    ['desc-invalido', '15.9 · Desconto inválido', '120 %: o desconto vai de 0 a 100 %; o valor escrito fica, não é trocado em silêncio.'],
    ['sujo', '15.10 · Alterações por guardar', 'Uma quantidade mudada: «Por guardar» ao lado do estado, o ponto no «Guardar lista», a linha marcada.'],
    ['a-guardar', '15.11 · A guardar', 'O rolamento no botão e no indicador enquanto o servidor não responde.'],
    ['guardada', '15.12 · Guardada', 'O servidor confirmou: «Guardada agora», o estado passa a Guardada e o aviso em baixo.'],
    ['falhou-guardar', '15.13 · Não foi guardada', 'O servidor não respondeu: o rolamento encrava, a referência do erro e «Tentar novamente»; nada se perdeu.'],
    ['offline', '15.14 · Sem ligação', 'O rolamento abranda até parar; continua-se a editar; «Guardar lista» e «Enviar» voltam com a ligação.'],
    ['sem-resultados', '15.15 · Procura sem resultados', 'Na gaveta: a peça a que falta uma esfera, o que fazer e «Ir ao Catálogo».'],
    ['adicionar', '15.16 · A adicionar uma peça', 'A gaveta aberta com a procura, a peça escolhida e a quantidade; a linha nova acesa e o aviso com «Desfazer».'],
    ['remover', '15.17 · A remover uma peça', 'A linha a sair (desvanece e as outras sobem); o aviso «Retiraste…» com «Desfazer».'],
    ['remover-ultima', '15.18 · Remover a última peça', 'A secção das peças volta ao vazio compacto; a faixa diz o que fica e deixa desfazer.'],
    ['a-carregar', '15.19 · A abrir uma lista', 'O rolamento monta-se e desmonta-se enquanto a lista não chega; o resumo em «—».'],
    ['duplicar', '15.20 · Lista duplicada', 'A cópia aberta, estado Nova e por guardar; a faixa diz que a original não muda e leva de volta.'],
    ['eliminar', '15.21 · Eliminar a lista', 'O diálogo diz o nome, o que sai e que não se desfaz; «Eliminar a lista» a vermelho.'],
    ['a-enviar', '15.22 · A enviar', 'Depois de confirmar o endereço: o rolamento no «Enviar» até o servidor confirmar.'],
    ['falhou-enviar', '15.23 · O envio falhou', 'O endereço não foi aceite: a faixa diz porquê; a lista ficou guardada; «Enviar outra vez».'],
    ['sessao', '15.24 · Sessão expirada', 'O diálogo por cima: a lista fica no ecrã com as alterações; «Iniciar sessão».'],
    ['enviada', '15.25 · Enviada', 'O servidor confirmou o envio: estado Enviada, só de leitura, «Duplicar lista».'],
    ['leitura', '15.26 · Só de leitura', 'Uma lista enviada antes: vê-se e duplica-se, não se edita.'],
    ['sem-permissao', '15.27 · Sem permissão', 'Uma lista de outro utilizador da empresa: vê-se e duplica-se.'],
    ['previsualizar', '15.28 · Pré-visualização', 'O orçamento como vai sair, por cima da edição: rascunho, não emitido; Imprimir e Voltar à edição.'],
    ['listas', '15.29 · Minhas listas', 'As listas guardadas: procurar, filtrar por estado, datas, artigos e total; abrir repõe o que foi guardado.'],
    ['servico', '15.30 · Adicionar serviço', 'O editor do serviço aberto na secção: descrição com sugestões, por hora ou preço fixo, preço, desconto e total.'],
  ];
  return E.map(([est, nome, objetivo]) => {
    let html = listaHtml(est);
    /* 15.10: a quantidade mudada (2 → 3) e a linha marcada */
    if (est === 'sujo') html = html.replace(/(data-ref="VKBA 6556"[^>]*>)/, '$1').replace('lst__linha lst__linha--peca" data-tipo="peca" data-flip data-ref="VKBA 6556"', 'lst__linha lst__linha--peca is-alterada" data-tipo="peca" data-flip data-ref="VKBA 6556"').replace(/(aria-label="Quantidade de SKF VKBA 6556" value=")2"/, '$13"');
    html = html.replace('class="portal ', 'class="portal portal--estado ');
    /* com um diálogo aberto, o resto fica inerte */
    if (['eliminar', 'sessao', 'previsualizar', 'adicionar', 'sem-resultados'].includes(est)) html = html.replace('<main class="lst', '<main inert aria-hidden="true" class="lst');
    let final = portal('lista', html, undefined, { menu: true, rodape: false });
    if (['eliminar', 'sessao', 'previsualizar', 'adicionar', 'sem-resultados'].includes(est)) final = final.replace('<header class="portal__topo"', '<header class="portal__topo" inert aria-hidden="true"').replace('<nav class="portal__abas"', '<nav class="portal__abas" inert aria-hidden="true"');
    return { id: `lista-${est}` as EcraGoParts['id'], nome, fluxo: FLUXO, estadoDe: 'lista' as EcraGoParts['id'], objetivo, versoes: [{ id: 'v1', nota: 'Do briefing do espaço de orçamento (16 out.)', html: final }] };
  });
}
