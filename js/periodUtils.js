/** Utilitários de período — filtro por mês e distribuição sequencial S1–S4 */

/** Corrige datas do Excel (UTC meia-noite) para data local correta */
function normalizeExcelDate(value) {
  if (!value && value !== 0) return null;
  if (value instanceof Date && !isNaN(value)) {
    return new Date(
      value.getUTCFullYear(),
      value.getUTCMonth(),
      value.getUTCDate(),
      value.getUTCHours(),
      value.getUTCMinutes(),
      value.getUTCSeconds()
    );
  }
  return null;
}

function getDateMonthYear(date) {
  if (!date || !(date instanceof Date) || isNaN(date)) return { mes: null, ano: null };
  return { mes: date.getMonth() + 1, ano: date.getFullYear() };
}

function sameMonthYear(date, mes, ano) {
  const parts = getDateMonthYear(date);
  return parts.mes === mes && parts.ano === ano;
}

function parseMesAno(value) {
  if (value == null || value === '') return { mes: null, ano: null };

  if (value instanceof Date && !isNaN(value)) {
    const d = normalizeExcelDate(value);
    return { mes: d.getMonth() + 1, ano: d.getFullYear() };
  }

  if (typeof value === 'number') {
    const excelEpoch = new Date(1899, 11, 30);
    const d = new Date(excelEpoch.getTime() + value * 86400000);
    if (!isNaN(d)) return { mes: d.getMonth() + 1, ano: d.getFullYear() };
  }

  const str = String(value)
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  let match = str.match(/^(\d{1,2})[\/\-.](\d{4})$/);
  if (match) return { mes: parseInt(match[1], 10), ano: parseInt(match[2], 10) };

  match = str.match(/^(\d{1,2})[\/\-.](\d{2})$/);
  if (match) {
    let ano = parseInt(match[2], 10);
    if (ano < 100) ano += 2000;
    return { mes: parseInt(match[1], 10), ano };
  }

  match = str.match(/^(\d{4})[\/\-.](\d{1,2})$/);
  if (match) return { mes: parseInt(match[2], 10), ano: parseInt(match[1], 10) };

  match = str.match(/^(\d{4})-(\d{2})(?:-\d{2})?/);
  if (match) return { mes: parseInt(match[2], 10), ano: parseInt(match[1], 10) };

  match = str.match(/^(\d{4})(\d{2})$/);
  if (match) return { mes: parseInt(match[2], 10), ano: parseInt(match[1], 10) };

  const monthNames = {
    janeiro: 1, jan: 1,
    fevereiro: 2, fev: 2,
    marco: 3, mar: 3,
    abril: 4, abr: 4,
    maio: 5, mai: 5,
    junho: 6, jun: 6,
    julho: 7, jul: 7,
    agosto: 8, ago: 8,
    setembro: 9, set: 9,
    outubro: 10, out: 10,
    novembro: 11, nov: 11,
    dezembro: 12, dez: 12,
  };

  for (const [name, num] of Object.entries(monthNames)) {
    if (str.includes(name)) {
      const yearMatch = str.match(/(\d{4})/) || str.match(/(\d{2})(?!\d)/);
      if (yearMatch) {
        let ano = parseInt(yearMatch[1], 10);
        if (ano < 100) ano += 2000;
        return { mes: num, ano };
      }
    }
  }

  return { mes: null, ano: null };
}

function parseSemanaValue(value) {
  if (value == null || value === '') return null;
  if (typeof value === 'number' && !isNaN(value)) {
    const n = Math.round(value);
    return n >= 1 && n <= 4 ? n : null;
  }
  const str = String(value).trim().toLowerCase();
  const match = str.match(/(\d)/);
  if (match) {
    const n = parseInt(match[1], 10);
    return n >= 1 && n <= 4 ? n : null;
  }
  return null;
}

/** Período de referência: coluna Mês/Ano da planilha, com fallback na Data da Ligação */
function getRowPeriod(row) {
  const mes = row?.mesReferencia ?? row?.mes;
  const ano = row?.anoReferencia ?? row?.ano;
  if (mes != null && ano != null) return { mes, ano };
  return getDateMonthYear(row?.dataLigacao);
}

function rowInPeriod(row, mes, ano) {
  const m = Number(mes);
  const y = Number(ano);
  if (isNaN(m) || isNaN(y)) return true;
  const period = getRowPeriod(row);
  return period.mes === m && period.ano === y;
}

function sortRowsChronologically(rows) {
  return [...rows].sort((a, b) => {
    const dateA = a.dataLigacao;
    const dateB = b.dataLigacao;
    if (dateA && dateB) return dateA.getTime() - dateB.getTime();
    if (dateA) return -1;
    if (dateB) return 1;
    return a.id - b.id;
  });
}

/**
 * Distribui monitorias do mês em S1–S4.
 * Sequencial: 1ª monitoria cronológica = S1, 2ª = S2… (por colaborador, sem dias fixos do calendário).
 * Prioridade: manual > coluna Semana da planilha > sequencial por data da ligação
 */
function buildColaboradorWeekMap(colRows, weekMode = 'sequential', manualWeekMap = {}) {
  const weekMap = { 1: [], 2: [], 3: [], 4: [] };

  if (weekMode === 'manual') {
    const sorted = sortRowsChronologically(colRows);
    for (const row of sorted) {
      const semana = manualWeekMap[row.id];
      if (semana >= 1 && semana <= 4) weekMap[semana].push(row);
    }
    return weekMap;
  }

  if (weekMode === 'calendar') {
    const sorted = sortRowsChronologically(colRows);
    for (const row of sorted) {
      const semana = row.semanaExplicit ?? row.semanaSequencial;
      if (semana >= 1 && semana <= 4) weekMap[semana].push(row);
    }
    return weekMap;
  }

  const sorted = sortRowsChronologically(colRows);
  sorted.forEach((row, index) => {
    const semana = row.semanaSequencial ?? Math.min(index + 1, 4);
    if (semana >= 1 && semana <= 4) weekMap[semana].push(row);
  });

  return weekMap;
}

/** Atribui S1–S4 pela ordem cronológica das monitorias de cada colaborador no período */
function assignSequentialWeekNumbers(rows) {
  const groups = new Map();
  for (const row of rows) {
    if (!row.colaboradorKey) continue;
    const period = getRowPeriod(row);
    if (period.mes == null || period.ano == null) continue;
    const key = `${row.colaboradorKey}|${period.mes}|${period.ano}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }

  for (const group of groups.values()) {
    const sorted = sortRowsChronologically(group);
    sorted.forEach((row, index) => {
      row.semanaSequencial = Math.min(index + 1, 4);
    });
  }
}

window.VelotaxPeriod = {
  normalizeExcelDate,
  getDateMonthYear,
  getRowPeriod,
  sameMonthYear,
  parseMesAno,
  parseSemanaValue,
  rowInPeriod,
  sortRowsChronologically,
  buildColaboradorWeekMap,
  assignSequentialWeekNumbers,
};
