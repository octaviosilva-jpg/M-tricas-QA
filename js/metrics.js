/** Configuração das métricas e regras de interpretação */

const POSITIVE_METRICS = [
  'Saudação Adequada',
  'Escuta Ativa',
  'Clareza/Objetividade',
  'Resolução Questão',
  'Registro do Atendimento',
  'Empatia/Cordialidade',
  'Direcionou Pesquisa',
];

const INVERTED_METRICS = [
  'Não Consultou Bot',
  'Inconformidade no Ticket',
  'Procedimento Incorreto',
  'Encerramento Brusco',
];

const ALL_METRICS = [...POSITIVE_METRICS, ...INVERTED_METRICS];

const COLUMN_ALIASES = {
  dataLigacao: [
    'data da ligacao',
    'data da ligação',
    'data ligacao',
    'data ligação',
    'dt ligacao',
    'dt ligação',
    'data/hora ligacao',
    'data/hora ligação',
  ],
  data: ['data da monitoria', 'data monitoria', 'data', 'createdat', 'created at'],
  colaborador: [
    'colaborador avaliado',
    'colaborador avaliado(a)',
    'nome do colaborador',
    'nome colaborador',
    'colaborador',
    'atendente avaliado',
    'atendente',
    'agente avaliado',
    'agente',
    'operador',
    'nome do agente',
  ],
  avaliador: ['avaliador', 'monitor', 'revisor'],
  mesAno: [
    'mês/ano',
    'mes/ano',
    'mes ano',
    'mês ano',
    'mes/ano ref',
    'mês/ano ref',
    'competencia',
    'competência',
    'referencia',
    'referência',
    'periodo',
    'período',
    'mes referencia',
    'mês referência',
    'mes ref',
    'mês ref',
  ],
  semana: ['semana', 'sem', 'semana ref', 'week'],
  media: [
    'pontuacao total',
    'pontuação total',
    'media final',
    'média final',
    'nota final',
    'media',
    'média',
    'score',
    'pontuacao',
    'pontuação',
  ],
  observacoes: [
    'observações detalhadas',
    'observacoes detalhadas',
    'observações',
    'observacoes',
    'comentários',
    'comentarios',
    'feedback',
  ],
};

const METRIC_ALIASES = {
  'Saudação Adequada': ['saudação adequada', 'saudacao adequada', 'saudação', 'saudacao'],
  'Escuta Ativa': ['escuta ativa', 'escuta'],
  'Clareza/Objetividade': ['clareza/objetividade', 'clareza objetividade', 'clareza', 'objetividade'],
  'Resolução Questão': ['resolução questão', 'resolucao questao', 'resolução', 'resolucao'],
  'Registro do Atendimento': ['registro do atendimento', 'registro atendimento', 'registro'],
  'Empatia/Cordialidade': ['empatia/cordialidade', 'empatia cordialidade', 'empatia', 'cordialidade'],
  'Direcionou Pesquisa': ['direcionou pesquisa', 'direcionamento pesquisa', 'direcionamento para pesquisa'],
  'Não Consultou Bot': ['não consultou bot', 'nao consultou bot', 'nao consultou o bot'],
  'Inconformidade no Ticket': ['inconformidade no ticket', 'inconformidade ticket', 'inconformidade'],
  'Procedimento Incorreto': ['procedimento incorreto', 'procedimento errado'],
  'Encerramento Brusco': ['encerramento brusco', 'encerramento abrupto'],
};

function interpretMetricValue(metricName, rawValue) {
  if (rawValue == null || rawValue === '') return 'ignorado';

  const normalized = String(rawValue).trim().toLowerCase();
  const isSim = ['sim', 's', 'yes', 'y', '1', 'true', 'x'].includes(normalized);
  const isNao = ['não', 'nao', 'n', 'no', '0', 'false', '-'].includes(normalized);

  if (!isSim && !isNao) return 'ignorado';

  const inverted = INVERTED_METRICS.includes(metricName);
  if (inverted) return isNao ? 'acerto' : 'erro';
  return isSim ? 'acerto' : 'erro';
}

function normalizeHeader(header) {
  return String(header || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function findColumnKey(headers, aliases, options = {}) {
  const exclude = new Set((options.exclude || []).filter(Boolean));
  const normalizedHeaders = headers.map(normalizeHeader);

  for (const alias of aliases) {
    const idx = normalizedHeaders.findIndex((h, i) => !exclude.has(headers[i]) && h === alias);
    if (idx >= 0) return headers[idx];
  }

  for (const alias of aliases) {
    if (alias.length < 4) continue;
    const idx = normalizedHeaders.findIndex((h, i) => !exclude.has(headers[i]) && h.includes(alias));
    if (idx >= 0) return headers[idx];
  }

  for (const alias of aliases) {
    if (alias.length >= 4) continue;
    const pattern = new RegExp(`(^|[^a-z0-9])${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`);
    const idx = normalizedHeaders.findIndex((h, i) => !exclude.has(headers[i]) && pattern.test(h));
    if (idx >= 0) return headers[idx];
  }

  return null;
}

function findMetricColumn(headers, metricName) {
  const aliases = METRIC_ALIASES[metricName] || [metricName.toLowerCase()];
  return findColumnKey(headers, aliases);
}

function normalizeColaboradorKey(name) {
  return String(name || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

window.VelotaxMetrics = {
  POSITIVE_METRICS,
  INVERTED_METRICS,
  ALL_METRICS,
  COLUMN_ALIASES,
  METRIC_ALIASES,
  interpretMetricValue,
  normalizeHeader,
  findColumnKey,
  findMetricColumn,
  normalizeColaboradorKey,
};
