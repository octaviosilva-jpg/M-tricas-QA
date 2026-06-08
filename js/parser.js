/** Parser de planilhas Excel (.xlsx) */



function parseDate(value) {

  const { normalizeExcelDate } = window.VelotaxPeriod;



  if (!value && value !== 0) return null;



  const fromExcel = normalizeExcelDate(value);

  if (fromExcel) return fromExcel;



  if (typeof value === 'number') {

    const excelEpoch = new Date(1899, 11, 30);

    const d = new Date(excelEpoch.getTime() + value * 86400000);

    return isNaN(d) ? null : d;

  }



  const str = String(value).trim();



  const brDateTime = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);

  if (brDateTime) {

    const day = parseInt(brDateTime[1], 10);

    const month = parseInt(brDateTime[2], 10) - 1;

    let year = parseInt(brDateTime[3], 10);

    if (year < 100) year += 2000;

    const h = brDateTime[4] ? parseInt(brDateTime[4], 10) : 0;

    const min = brDateTime[5] ? parseInt(brDateTime[5], 10) : 0;

    const sec = brDateTime[6] ? parseInt(brDateTime[6], 10) : 0;

    const d = new Date(year, month, day, h, min, sec);

    return isNaN(d) ? null : d;

  }



  const brMatch = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);

  if (brMatch) {

    const day = parseInt(brMatch[1], 10);

    const month = parseInt(brMatch[2], 10) - 1;

    let year = parseInt(brMatch[3], 10);

    if (year < 100) year += 2000;

    const d = new Date(year, month, day);

    return isNaN(d) ? null : d;

  }



  const d = new Date(str);

  return isNaN(d) ? null : d;

}






function collectSearchAliases() {

  const { COLUMN_ALIASES, ALL_METRICS, METRIC_ALIASES } = window.VelotaxMetrics;

  const aliases = new Set();

  for (const list of Object.values(COLUMN_ALIASES)) {

    for (const alias of list) aliases.add(alias);

  }

  for (const metric of ALL_METRICS) {

    aliases.add(metric.toLowerCase());

    for (const alias of METRIC_ALIASES[metric] || []) aliases.add(alias);

  }

  return [...aliases];

}



function detectHeaderRowIndex(sheet) {

  const { normalizeHeader } = window.VelotaxMetrics;

  const aliases = collectSearchAliases();

  const ref = sheet['!ref'];

  if (!ref) return 0;



  const range = XLSX.utils.decode_range(ref);

  let bestRow = range.s.r;

  let bestScore = 0;



  for (let row = range.s.r; row <= Math.min(range.s.r + 20, range.e.r); row++) {

    let score = 0;

    for (let col = range.s.c; col <= range.e.c; col++) {

      const cell = sheet[XLSX.utils.encode_cell({ r: row, c: col })];

      const header = normalizeHeader(cell?.v);

      if (!header) continue;

      if (aliases.some((alias) => header === alias || (alias.length >= 4 && header.includes(alias)))) {

        score++;

      }

    }

    if (score > bestScore) {

      bestScore = score;

      bestRow = row;

    }

  }



  return bestScore >= 3 ? bestRow : range.s.r;

}



function buildParseDiagnostics(rows, columnMap, headers, headerRowIndex) {
  const { getAvailablePeriods } = window.VelotaxAnalytics;
  const { rowInPeriod } = window.VelotaxPeriod;
  const periods = getAvailablePeriods(rows);
  const semColaborador = rows.filter((r) => !r.colaboradorKey).length;
  const semDataLigacao = rows.filter((r) => !r.dataLigacao).length;
  const mesMonitoriaLabel = columnMap.mesAno ? `"${columnMap.mesAno}"` : null;
  const comMesAno = rows.filter((r) => r.mesReferencia != null && r.periodoFonte === 'mesAno').length;
  const comDataLigacao = rows.filter((r) => r.periodoFonte === 'dataLigacao').length;

  const lines = [
    `Linha de cabeçalho detectada: ${headerRowIndex + 1}`,
    `Colunas mapeadas — Colaborador: "${columnMap.colaborador || 'NÃO ENCONTRADA'}" | Data Ligação: "${columnMap.dataLigacao || '-'}" | Nota: "${columnMap.media || '-'}"`,
    mesMonitoriaLabel
      ? `Mês da Ligação (filtro): prioriza ${mesMonitoriaLabel}; Data Ligação usada como fallback (${comMesAno} por Mês/Ano · ${comDataLigacao} por data).`
      : `Mês da Ligação (filtro): definido pela coluna Data Ligação.`,
    `Semanas S1–S4: 1ª monitoria cronológica do colaborador no mês = S1, 2ª = S2… (sem faixas fixas de dias 1–7, 8–14).`,
    `${rows.length} monitorias carregadas · ${periods.length} mês(es) identificado(s)${periods.length ? ': ' + periods.slice(0, 6).map((p) => p.label).join(', ') + (periods.length > 6 ? '…' : '') : ''}`,
  ];

  if (periods.length) {
    const counts = periods
      .slice(0, 8)
      .map((p) => {
        const n = rows.filter((r) => rowInPeriod(r, p.mes, p.ano)).length;
        return `${p.label.split(' ')[0]}: ${n}`;
      })
      .join(' · ');
    lines.push(`Registros por mês: ${counts}${periods.length > 8 ? ' · …' : ''}`);
  }

  if (semColaborador > 0) {
    lines.push(`${semColaborador} linha(s) sem colaborador — verifique o nome da coluna na planilha.`);
  }
  if (semDataLigacao > 0) {
    const semMesAno = rows.filter((r) => !r.dataLigacao && r.mesReferencia == null).length;
    if (semMesAno > 0) {
      lines.push(`${semMesAno} linha(s) sem Data Ligação e sem Mês/Ano — excluídas dos filtros.`);
    }
    const soMesAno = semDataLigacao - semMesAno;
    if (soMesAno > 0) {
      lines.push(`${soMesAno} linha(s) sem Data Ligação, mas com Mês/Ano — incluídas no mês de referência.`);
    }
  }

  return lines;
}



function parseExcelBuffer(buffer) {

  const { parseSemanaValue, getDateMonthYear, parseMesAno, assignSequentialWeekNumbers } =
    window.VelotaxPeriod;

  const {

    ALL_METRICS,

    COLUMN_ALIASES,

    findColumnKey,

    findMetricColumn,

    interpretMetricValue,

    normalizeColaboradorKey,

  } = window.VelotaxMetrics;



  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });

  const sheetName = workbook.SheetNames[0];

  const sheet = workbook.Sheets[sheetName];

  const headerRowIndex = detectHeaderRowIndex(sheet);

  const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: '', range: headerRowIndex });



  if (!rawRows.length) {

    throw new Error('Planilha vazia ou sem dados legíveis.');

  }



  const headers = Object.keys(rawRows[0]).filter((h) => h && !/^unnamed:/i.test(h));

  const warnings = [];



  const columnMap = {

    dataLigacao: findColumnKey(headers, COLUMN_ALIASES.dataLigacao),

    data: null,

    colaborador: findColumnKey(headers, COLUMN_ALIASES.colaborador),

    avaliador: findColumnKey(headers, COLUMN_ALIASES.avaliador),

    mesAno: findColumnKey(headers, COLUMN_ALIASES.mesAno),

    semana: findColumnKey(headers, COLUMN_ALIASES.semana),

    media: findColumnKey(headers, COLUMN_ALIASES.media),

    observacoes: findColumnKey(headers, COLUMN_ALIASES.observacoes),

    metrics: {},

  };



  columnMap.data = findColumnKey(headers, COLUMN_ALIASES.data, {

    exclude: [columnMap.dataLigacao],

  });



  for (const metric of ALL_METRICS) {

    const col = findMetricColumn(headers, metric);

    if (col) columnMap.metrics[metric] = col;

  }



  if (!columnMap.colaborador) {

    warnings.push('Coluna de colaborador NÃO identificada — o dashboard pode aparecer vazio.');

  }



  if (!columnMap.media) {

    warnings.push('Coluna "Média" não identificada. Verifique se a planilha possui essa coluna.');

  }



  if (!columnMap.dataLigacao) {
    warnings.push('Coluna "Data Ligação" não identificada — mês e semanas não podem ser calculados.');
  }



  const foundMetrics = Object.keys(columnMap.metrics);

  if (foundMetrics.length === 0) {

    warnings.push('Nenhuma coluna de métrica identificada. Verifique os nomes das colunas.');

  } else if (foundMetrics.length < ALL_METRICS.length) {

    const missing = ALL_METRICS.filter((m) => !columnMap.metrics[m]);

    warnings.push(`Métricas não encontradas: ${missing.join(', ')}`);

  }



  const rows = rawRows.map((raw, index) => {

    const dataLigacao = columnMap.dataLigacao ? parseDate(raw[columnMap.dataLigacao]) : null;

    const dataMonitoria = columnMap.data ? parseDate(raw[columnMap.data]) : null;

    const mesAnoMonitoriaRaw = columnMap.mesAno ? raw[columnMap.mesAno] : '';
    const periodoMesAno = columnMap.mesAno ? parseMesAno(mesAnoMonitoriaRaw) : { mes: null, ano: null };
    const periodoLigacao = getDateMonthYear(dataLigacao);
    const mesReferencia = periodoMesAno.mes ?? periodoLigacao.mes;
    const anoReferencia = periodoMesAno.ano ?? periodoLigacao.ano;
    const periodoFonte =
      periodoMesAno.mes != null && periodoMesAno.ano != null ? 'mesAno' : 'dataLigacao';
    const mes = mesReferencia;
    const ano = anoReferencia;

    const metricResults = {};



    for (const [metric, col] of Object.entries(columnMap.metrics)) {

      metricResults[metric] = interpretMetricValue(metric, raw[col]);

    }



    const hasError = Object.values(metricResults).some((v) => v === 'erro');

    const evaluatedMetrics = Object.values(metricResults).filter((v) => v !== 'ignorado');

    const isFullyConform = evaluatedMetrics.length > 0 && evaluatedMetrics.every((v) => v === 'acerto');



    const colaboradorNome = columnMap.colaborador ? String(raw[columnMap.colaborador] || '').trim() : '';

    const semanaExplicit = columnMap.semana ? parseSemanaValue(raw[columnMap.semana]) : null;



    return {

      id: index + 1,

      dataLigacao,

      dataMonitoria,

      mes,

      ano,

      mesReferencia,
      anoReferencia,
      periodoFonte,
      semanaSequencial: null,
      semanaExplicit,

      colaborador: colaboradorNome,

      colaboradorKey: normalizeColaboradorKey(colaboradorNome),

      avaliador: columnMap.avaliador ? String(raw[columnMap.avaliador] || '').trim() : '',

      mesAnoMonitoriaRaw: columnMap.mesAno
        ? mesAnoMonitoriaRaw instanceof Date && !isNaN(mesAnoMonitoriaRaw)
          ? mesAnoMonitoriaRaw
          : String(mesAnoMonitoriaRaw || '').trim()
        : '',

      media: columnMap.media ? raw[columnMap.media] : null,

      observacoes: columnMap.observacoes ? String(raw[columnMap.observacoes] || '').trim() : '',

      metricResults,

      hasError,

      isFullyConform,

    };

  });



  assignSequentialWeekNumbers(rows);

  warnings.unshift(...buildParseDiagnostics(rows, columnMap, headers, headerRowIndex));

  return { rows, columnMap, warnings, headers, headerRowIndex };

}



window.VelotaxParser = { parseExcelBuffer };


