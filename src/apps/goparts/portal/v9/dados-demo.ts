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

export type Relacao = { de: string; para: string; tipo: 'tecnica' | 'conjunto'; razao: string; evidencia?: string };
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
