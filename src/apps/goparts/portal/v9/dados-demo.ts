/* =========================================================
   PEÇA A PEÇA — Início V9 · DADOS DE DEMONSTRAÇÃO (2 dez. 2026)
   Tudo o que está neste ficheiro é de EXEMPLO e existe só para mostrar os fluxos da V9. Não são dados reais da
   Romafe nem de nenhum cliente, e nenhuma relação aqui é uma relação comercial verificada.
   - ARTIGOS_DEMO: três artigos industriais para o conjunto «rolamento + vedante + lubrificante» (o 6206 é o mesmo
     da montra 3D). Preços e stock inventados.
   - RELACOES_DEMO: as relações técnicas do conjunto, cada uma com a EVIDÊNCIA que a sustenta (uma medida, uma
     característica da ficha). Sem evidência, o componente não mostra «compatível» (ver componentes.ts).
   - APLICACOES_DEMO: aplicações industriais para a pesquisa.
   - NOVIDADES_DEMO: novidades de marca (exemplo).
   Em produção, cada lista vem de um serviço (ver servicos.ts); o resto da V9 não muda.
   ========================================================= */
import type { Referencia } from '../catalogo-dados';

export const ORIGEM_DEMO = 'Dados de demonstração';

/** [grupo, fabricante, referência, designação, PVP, desconto %, Porto, Sacavém] — o mesmo formato do catálogo */
export const ARTIGOS_DEMO: Referencia[] = [
  ['Rolamento rígido de esferas', 'SKF', '6206-C3', 'Rolamento rígido de esferas, aberto, folga C3 · d 30 × D 62 × B 16 mm', 14.9, 40, 46, 120],
  ['Vedante radial', 'SKF', '30X47X7 HMS5 RG', 'Retentor radial para veio de 30 mm · 30 × 47 × 7 mm, NBR', 6.4, 40, 25, 60],
  ['Massa lubrificante', 'SKF', 'LGMT 2/1', 'Massa lubrificante de uso geral para rolamentos · lata de 1 kg', 38.5, 40, 8, 14],
];

/** Medidas e características da ficha (exemplo), para a evidência das relações */
export const FICHAS_DEMO: Record<string, Record<string, string>> = {
  '6206-C3': { 'Furo (d)': '30 mm', 'Diâmetro exterior (D)': '62 mm', 'Largura (B)': '16 mm', 'Vedação': 'Aberto (sem vedantes)', 'Folga': 'C3' },
  '30X47X7 HMS5 RG': { 'Veio': '30 mm', 'Alojamento': '47 mm', 'Largura': '7 mm', 'Material': 'NBR' },
  'LGMT 2/1': { 'Consistência': 'NLGI 2', 'Uso': 'Geral, rolamentos de esferas e de rolos', 'Embalagem': '1 kg' },
};

export type Relacao = { de: string; para: string; tipo: 'tecnica' | 'conjunto' | 'alternativa'; razao: string; evidencia?: string };
export const RELACOES_DEMO: Relacao[] = [
  { de: '6206-C3', para: '30X47X7 HMS5 RG', tipo: 'tecnica', razao: 'Vedante complementar para esta montagem.', evidencia: 'Veio de 30 mm = furo do 6206 (d 30 mm)' },
  { de: '6206-C3', para: 'LGMT 2/1', tipo: 'tecnica', razao: 'O rolamento é aberto: lubrifica-se na montagem.', evidencia: 'Ficha do 6206: aberto, sem vedantes · LGMT 2: uso geral em rolamentos de esferas' },
  { de: '30X47X7 HMS5 RG', para: '6206-C3', tipo: 'conjunto', razao: 'Habitualmente adquirido em conjunto com este vedante.' },
];

export const APLICACOES_DEMO: { nome: string; refs: string[] }[] = [
  { nome: 'Motores elétricos', refs: ['6206-C3', 'LGMT 2/1'] },
  { nome: 'Bombas centrífugas', refs: ['6206-C3', '30X47X7 HMS5 RG'] },
  { nome: 'Redutores e caixas de engrenagens', refs: ['30X47X7 HMS5 RG', 'LGMT 2/1'] },
];

export const NOVIDADES_DEMO: { marca: string; titulo: string; texto: string }[] = [
  { marca: 'SKF', titulo: 'Kits de distribuição com bomba de água', texto: 'Mais referências para motores a gasóleo do grupo VW.' },
  { marca: 'Gates', titulo: 'Correias poli-V reforçadas', texto: 'Para alternadores com roda livre.' },
];

/** O conjunto de demonstração (rolamento + vedante + lubrificante) */
export const CONJUNTO_DEMO = {
  titulo: 'Montagem de um 6206 num motor elétrico',
  explicacao: 'O 6206 aberto não traz vedação nem massa: o retentor de 30 mm fecha a tampa sobre o veio e a massa lubrifica o rolamento na montagem.',
  refs: ['6206-C3', '30X47X7 HMS5 RG', 'LGMT 2/1'],
};

/* =========================================================
   (2 dez.) GARAGEM V9 — o parque de equipamentos do cliente. TUDO DE DEMONSTRAÇÃO.
   As marcas dos equipamentos são inventadas (para não atribuir a um fabricante real uma montagem que não
   verificámos); as posições dos componentes, as compras e as encomendas (EX-…) também. As viaturas da Garagem
   NÃO estão aqui: são as da conta (inicio-espaco.ts), com os pedidos reais do protótipo.
   ========================================================= */
/** mais dois artigos para as relações do mapa: uma alternativa com as mesmas medidas e uma ferramenta comprada em conjunto */
ARTIGOS_DEMO.push(
  ['Rolamento rígido de esferas', 'NSK', '6206C3', 'Rolamento rígido de esferas, aberto, folga C3 · d 30 × D 62 × B 16 mm', 13.6, 35, 0, 40],
  ['Ferramenta de montagem', 'SKF', 'TMFT 24', 'Kit de montagem de rolamentos: anéis e casquilhos de impacto, martelo', 189, 30, 2, 3],
);
FICHAS_DEMO['6206C3'] = { 'Furo (d)': '30 mm', 'Diâmetro exterior (D)': '62 mm', 'Largura (B)': '16 mm', 'Vedação': 'Aberto (sem vedantes)', 'Folga': 'C3' };
FICHAS_DEMO['TMFT 24'] = { 'Para rolamentos com furo': '10 a 50 mm', 'Conteúdo': '24 anéis, 3 casquilhos, martelo' };
RELACOES_DEMO.push(
  { de: '6206-C3', para: '6206C3', tipo: 'alternativa', razao: 'Alternativa dimensionalmente equivalente.', evidencia: 'd 30 × D 62 × B 16 mm, aberto, folga C3 — as mesmas medidas da ficha' },
  { de: '6206-C3', para: 'TMFT 24', tipo: 'conjunto', razao: 'Frequentemente comprado em conjunto com este rolamento.' },
);

export type ComponenteDemo = { ref: string; posicao: string; qtd: number; grupo: 'Rolamentos' | 'Vedação' | 'Lubrificação' | 'Transmissão' };
export type EquipamentoDemo = { id: string; nome: string; codigo: string; tipo: string; marca: string; modelo: string; instalacao: string; unidade: string; linha: string; posto: string; favorito?: boolean; componentes: ComponenteDemo[] };
export const EQUIPAMENTOS_DEMO: EquipamentoDemo[] = [
  { id: 'eq-m201', nome: 'Motor elétrico', codigo: 'M-201', tipo: 'Motor elétrico', marca: 'Voltec', modelo: 'VT 112 · 4 kW', instalacao: 'Fábrica da Maia', unidade: 'Unidade 1', linha: 'Linha 02 · Transporte', posto: 'Posto 3', favorito: true,
    componentes: [{ ref: '6206-C3', posicao: 'Lado do acoplamento', qtd: 1, grupo: 'Rolamentos' }, { ref: '30X47X7 HMS5 RG', posicao: 'Tampa do lado do acoplamento', qtd: 1, grupo: 'Vedação' }, { ref: 'LGMT 2/1', posicao: 'Lubrificação dos rolamentos', qtd: 1, grupo: 'Lubrificação' }] },
  { id: 'eq-b12', nome: 'Bomba centrífuga', codigo: 'B-12', tipo: 'Bomba', marca: 'Hidrocent', modelo: 'HC 32-160', instalacao: 'Fábrica da Maia', unidade: 'Unidade 1', linha: 'Linha 01 · Lavagem', posto: 'Posto 1',
    componentes: [{ ref: '6206-C3', posicao: 'Veio, dos dois lados', qtd: 2, grupo: 'Rolamentos' }, { ref: '30X47X7 HMS5 RG', posicao: 'Saída do veio', qtd: 1, grupo: 'Vedação' }] },
  { id: 'eq-r07', nome: 'Redutor', codigo: 'R-07', tipo: 'Redutor', marca: 'Transmar', modelo: 'TR 37', instalacao: 'Fábrica da Maia', unidade: 'Unidade 1', linha: 'Linha 02 · Transporte', posto: 'Posto 4',
    componentes: [{ ref: '30X47X7 HMS5 RG', posicao: 'Veio de entrada', qtd: 2, grupo: 'Vedação' }, { ref: 'LGMT 2/1', posicao: 'Rolamentos do veio de saída', qtd: 1, grupo: 'Lubrificação' }] },
  { id: 'eq-t03', nome: 'Transportador de tela', codigo: 'T-03', tipo: 'Transportador', marca: 'Fabrico próprio', modelo: '6 m · tela 500 mm', instalacao: 'Fábrica da Maia', unidade: 'Unidade 1', linha: 'Linha 02 · Transporte', posto: 'Posto 5', componentes: [] },
  { id: 'eq-c02', nome: 'Compressor de ar', codigo: 'C-02', tipo: 'Compressor', marca: 'Aeron', modelo: 'AR 7,5', instalacao: 'Armazém de Gaia', unidade: 'Armazém', linha: 'Serviços gerais', posto: 'Casa das máquinas',
    componentes: [{ ref: '6206-C3', posicao: 'Motor do compressor', qtd: 2, grupo: 'Rolamentos' }] },
];
/** [equipamento, data dd/mm/aaaa, referência, quantidade, encomenda] */
export const COMPRAS_EQUIP_DEMO: [string, string, string, number, string][] = [
  ['eq-m201', '14/09/2023', '6206-C3', 2, 'EX-2023/0914'], ['eq-m201', '14/09/2023', 'LGMT 2/1', 1, 'EX-2023/0914'],
  ['eq-m201', '20/01/2024', 'LGMT 2/1', 1, 'EX-2024/0120'], ['eq-m201', '12/03/2024', '6206-C3', 1, 'EX-2024/0312'],
  ['eq-m201', '12/03/2024', '30X47X7 HMS5 RG', 1, 'EX-2024/0312'], ['eq-m201', '05/06/2024', 'LGMT 2/1', 1, 'EX-2024/0605'],
  ['eq-b12', '02/02/2024', '6206-C3', 2, 'EX-2024/0202'], ['eq-r07', '30/11/2023', '30X47X7 HMS5 RG', 2, 'EX-2023/1130'],
];
/** compras da conta sem equipamento associado (o cliente pode associá-las) */
export const POR_ASSOCIAR_DEMO: [string, string, number, string][] = [['18/06/2024', '6206-C3', 2, 'EX-2024/0618'], ['07/05/2024', 'LGMT 2/1', 1, 'EX-2024/0507']];

/* =========================================================
   (2 dez.) PESQUISAR PEÇAS V9 — mais artigos com medidas na ficha, para a pesquisa técnica (DEMONSTRAÇÃO).
   As medidas são as das séries normalizadas (6205 = 25 × 52 × 15, 6305 = 25 × 62 × 17, 6207 = 35 × 72 × 17); os
   preços, o stock e as temperaturas dos vedantes são de exemplo. Não há fotografias reais: os desenhos são os
   ilustrativos do portal (pecas-img.ts).
   ========================================================= */
ARTIGOS_DEMO.push(
  ['Rolamento rígido de esferas', 'SKF', '6205-2RSH', 'Rolamento rígido de esferas, vedado dos dois lados · d 25 × D 52 × B 15 mm', 11.2, 40, 60, 140],
  ['Rolamento rígido de esferas', 'FAG', '6205-C3', 'Rolamento rígido de esferas, aberto, folga C3 · d 25 × D 52 × B 15 mm', 9.8, 35, 0, 0],
  ['Rolamento rígido de esferas', 'SKF', '6305-2Z', 'Rolamento rígido de esferas, blindado dos dois lados · d 25 × D 62 × B 17 mm', 16.4, 40, 12, 30],
  ['Rolamento rígido de esferas', 'NSK', '6207ZZ', 'Rolamento rígido de esferas, blindado dos dois lados · d 35 × D 72 × B 17 mm', 18.9, 35, 4, 0],
  ['Vedante radial', 'SKF', '25X52X7 HMS5 RG', 'Retentor radial para veio de 25 mm · 25 × 52 × 7 mm, NBR', 5.9, 40, 20, 40],
  ['Vedante radial', 'SKF', '30X47X7 HMSA10 V', 'Retentor radial para veio de 30 mm · 30 × 47 × 7 mm, FKM', 14.8, 40, 3, 10],
);
Object.assign(FICHAS_DEMO, {
  '6205-2RSH': { 'Furo (d)': '25 mm', 'Diâmetro exterior (D)': '52 mm', 'Largura (B)': '15 mm', 'Vedação': 'Vedado (2RS)', 'Folga': 'Normal' },
  '6205-C3': { 'Furo (d)': '25 mm', 'Diâmetro exterior (D)': '52 mm', 'Largura (B)': '15 mm', 'Vedação': 'Aberto (sem vedantes)', 'Folga': 'C3' },
  '6305-2Z': { 'Furo (d)': '25 mm', 'Diâmetro exterior (D)': '62 mm', 'Largura (B)': '17 mm', 'Vedação': 'Blindado (2Z)', 'Folga': 'Normal' },
  '6207ZZ': { 'Furo (d)': '35 mm', 'Diâmetro exterior (D)': '72 mm', 'Largura (B)': '17 mm', 'Vedação': 'Blindado (2Z)', 'Folga': 'Normal' },
  '25X52X7 HMS5 RG': { 'Veio': '25 mm', 'Alojamento': '52 mm', 'Largura': '7 mm', 'Material': 'NBR', 'Perfil': 'HMS5 (com mola, lábio contra o pó)', 'Temperatura máx.': '100 °C' },
  '30X47X7 HMSA10 V': { 'Veio': '30 mm', 'Alojamento': '47 mm', 'Largura': '7 mm', 'Material': 'FKM', 'Perfil': 'HMSA10 (com mola, lábio contra o pó)', 'Temperatura máx.': '200 °C' },
});
Object.assign(FICHAS_DEMO['30X47X7 HMS5 RG'], { 'Perfil': 'HMS5 (com mola, lábio contra o pó)', 'Temperatura máx.': '100 °C' });
RELACOES_DEMO.push(
  { de: '6205-2RSH', para: '6205-C3', tipo: 'alternativa', razao: 'Mesmas medidas, mas aberto: confirme a vedação na montagem.', evidencia: 'd 25 × D 52 × B 15 mm — iguais; vedação diferente' },
  { de: '6205-C3', para: '6205-2RSH', tipo: 'alternativa', razao: 'Mesmas medidas, vedado: não precisa de massa.', evidencia: 'd 25 × D 52 × B 15 mm — iguais; vedação diferente' },
  { de: '6205-C3', para: '25X52X7 HMS5 RG', tipo: 'tecnica', razao: 'Vedante complementar para esta montagem.', evidencia: 'Veio de 25 mm = furo do 6205 (d 25 mm)' },
  { de: '6205-C3', para: 'LGMT 2/1', tipo: 'tecnica', razao: 'O rolamento é aberto: lubrifica-se na montagem.', evidencia: 'Ficha do 6205-C3: aberto · LGMT 2: uso geral em rolamentos de esferas' },
  { de: '30X47X7 HMS5 RG', para: '30X47X7 HMSA10 V', tipo: 'alternativa', razao: 'Mesmas medidas, em FKM: para temperaturas mais altas.', evidencia: '30 × 47 × 7 mm — iguais; material NBR (100 °C) → FKM (200 °C)' },
  { de: '6205-2RSH', para: 'TMFT 24', tipo: 'conjunto', razao: 'Frequentemente comprado em conjunto com este rolamento.' },
);
/** pesquisas recentes de exemplo da conta (a pesquisa guarda as novas no navegador) */
export const PESQUISAS_DEMO = ['6206', 'Rolamento 25x52x15', 'Vedante FKM', 'LGMT 2'];

/* =========================================================
   (2 dez.) CATÁLOGO V9 — a organização do portefólio (DEMONSTRAÇÃO).
   As famílias e as marcas são as que o catálogo do protótipo tem; o agrupamento em quatro grandes áreas, os textos
   e as soluções por aplicação são de exemplo (em produção vêm da hierarquia do catálogo e do marketing técnico).
   Sem logótipos oficiais nem fotografias: as marcas aparecem pelo nome e as peças pelos desenhos ilustrativos.
   ========================================================= */
export type AreaDemo = { id: string; nome: string; descricao: string; familias: string[] };
export const AREAS_DEMO: AreaDemo[] = [
  { id: 'rolamentos', nome: 'Rolamentos e montagem', descricao: 'Rolamentos rígidos de esferas para motores, bombas e redutores, kits de rolamento de roda e as ferramentas para os montar sem os danificar.', familias: ['Rolamentos', 'Rolamentos de roda', 'Ferramentas de montagem'] },
  { id: 'vedacao', nome: 'Vedação e lubrificação', descricao: 'Retentores radiais em NBR e FKM e massas para rolamentos: o que protege a montagem e a mantém a trabalhar.', familias: ['Vedantes', 'Lubrificantes'] },
  { id: 'transmissao', nome: 'Transmissão de potência', descricao: 'Kits de distribuição, correias poli-V, tensores e juntas homocinéticas: o que leva o movimento do motor às rodas e aos acessórios.', familias: ['Distribuição', 'Correias', 'Tensores', 'Transmissão'] },
  { id: 'refrigeracao', nome: 'Refrigeração do motor', descricao: 'Bombas de água — em muitos motores movidas pela correia de distribuição e trocadas com ela.', familias: ['Bombas de água'] },
];
export const DESCRICAO_FAMILIA: Record<string, string> = {
  Rolamentos: 'Rolamentos rígidos de esferas, abertos, blindados (2Z) ou vedados (2RS), com folga normal ou C3. Escolhem-se pelo furo, pelo diâmetro exterior e pela largura.',
  'Rolamentos de roda': 'Kits de rolamento de roda por eixo, com as porcas e os anéis de retenção do fabricante.',
  'Ferramentas de montagem': 'Anéis e casquilhos de impacto para montar rolamentos a frio sem passar a força pelas esferas.',
  Vedantes: 'Retentores radiais com mola: o perfil e o material dizem a velocidade, a pressão e a temperatura que aguentam.',
  Lubrificantes: 'Massas para rolamentos: a consistência (NLGI) e o óleo base escolhem-se pela velocidade e pela temperatura.',
  'Distribuição': 'Kits de distribuição com correia, rolos e, nalguns, a bomba de água: trocam-se de uma vez.',
  Correias: 'Correias poli-V para os acessórios do motor: escolhem-se pelo número de nervuras e pelo comprimento.',
  Tensores: 'Tensores automáticos da correia de acessórios: gastam-se com a correia.',
  'Transmissão': 'Juntas homocinéticas do lado da roda, com o fole e a massa.',
  'Bombas de água': 'Bombas de água do circuito de refrigeração.',
};
export type SolucaoDemo = { id: string; nome: string; explicacao: string; familias: string[]; refs: string[]; conjunto?: { titulo: string; explicacao: string; refs: string[]; papeis: string[] } };
export const SOLUCOES_DEMO: SolucaoDemo[] = [
  { id: 'montagem', nome: 'Montagem de rolamentos', explicacao: 'O rolamento, a vedação da tampa, a massa e a ferramenta para o montar a frio: o que uma montagem precisa para não voltar a abrir cedo.', familias: ['Rolamentos', 'Vedantes', 'Lubrificantes', 'Ferramentas de montagem'], refs: ['6206-C3', '30X47X7 HMS5 RG', 'LGMT 2/1', 'TMFT 24'],
    conjunto: { titulo: 'Montagem de um 6206 aberto', explicacao: 'O rolamento aberto não traz vedação nem massa: o retentor de 30 mm fecha a tampa e a massa lubrifica-o na montagem.', refs: ['6206-C3', '30X47X7 HMS5 RG', 'LGMT 2/1'], papeis: ['Rolamento', 'Vedação', 'Lubrificação'] } },
  { id: 'vedacao', nome: 'Vedação industrial', explicacao: 'Retentores radiais por medida de veio e alojamento; o material decide a temperatura: NBR até 100 °C, FKM até 200 °C.', familias: ['Vedantes'], refs: ['30X47X7 HMS5 RG', '30X47X7 HMSA10 V', '25X52X7 HMS5 RG'] },
  { id: 'lubrificacao', nome: 'Lubrificação de rolamentos', explicacao: 'Os rolamentos abertos lubrificam-se na montagem; os blindados e os vedados já vêm com massa.', familias: ['Lubrificantes', 'Rolamentos'], refs: ['LGMT 2/1', '6205-C3', '6206-C3'] },
  { id: 'transmissao', nome: 'Transmissão de potência no motor', explicacao: 'A distribuição, a bomba de água e a correia de acessórios com o tensor: as que se trocam na mesma desmontagem.', familias: ['Distribuição', 'Bombas de água', 'Correias', 'Tensores'], refs: ['VKMC 01250-2', 'VKPC 88618', 'VKMV 6PK1873', 'VKM 38236'],
    conjunto: { titulo: 'Correia de acessórios com o tensor', explicacao: 'O tensor gasta-se com a correia: uma correia nova num tensor cansado dura menos e pode chiar.', refs: ['VKMV 6PK1873', 'VKM 38236'], papeis: ['Correia', 'Tensor'] } },
];

/* =========================================================
   (2 dez.) PEDIDOS V9 — um pedido industrial de DEMONSTRAÇÃO, com duas expedições parciais e linhas pendentes
   (uma com previsão confirmada pelo fornecedor, outra sem previsão). Os seis pedidos do protótipo (pedidos-dados.ts)
   continuam a ser os da conta. Números EX… = demonstração.
   ========================================================= */
export type PedidoDemo = { num: string; refCliente: string; data: string; armazem: string; obs: string;
  linhas: { ref: string; pedida: number; previsao?: { data: string; confirmada: boolean; origem: string } }[];
  expedicoes: { guia: string; data: string; hora: string; linhas: [string, number][]; fatura?: string }[];
  etapas: [string, string, string?][] };
export const PEDIDOS_DEMO: PedidoDemo[] = [
  { num: 'EX-2024/0702', refCliente: 'OT-2207 · Linha 02', data: '01/07/2024', armazem: 'Porto (1)', obs: 'Paragem programada da Linha 02',
    linhas: [{ ref: '6206-C3', pedida: 10, previsao: { data: '12/07/2024', confirmada: true, origem: 'Confirmada pelo fornecedor a 03/07' } }, { ref: '30X47X7 HMS5 RG', pedida: 10 }, { ref: 'LGMT 2/1', pedida: 2 }, { ref: '6205-C3', pedida: 4, previsao: { data: '', confirmada: false, origem: 'Sem previsão do fornecedor' } }],
    expedicoes: [{ guia: 'EXG-2024/1101', data: '02/07/2024', hora: '15:10', linhas: [['6206-C3', 4], ['30X47X7 HMS5 RG', 10], ['LGMT 2/1', 2]], fatura: 'EXF-2024/0880' }, { guia: 'EXG-2024/1120', data: '05/07/2024', hora: '11:40', linhas: [['6206-C3', 2]] }],
    etapas: [['Recebido', '01/07 08:05'], ['Confirmado', '01/07 09:30'], ['Em preparação', '01/07 10:15', 'Faltam 6206-C3 e 6205-C3 no Porto'], ['Expedido em parte', '02/07 15:10', 'Guia EXG-2024/1101'], ['Expedido em parte', '05/07 11:40', 'Guia EXG-2024/1120'], ['Entregue', '', 'Faltam 4 × 6206-C3 e 4 × 6205-C3']] },
];
