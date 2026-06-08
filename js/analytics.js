/** Motor de analytics — dashboards semanais e mensais */

function normalizeColaboradorKey(name) {
  return window.VelotaxMetrics.normalizeColaboradorKey(name);
}

function parseNotaValue(nota) {
  if (nota == null || nota === '') return null;
  if (typeof nota === 'number' && !isNaN(nota)) return nota;

  let str = String(nota).trim().replace(/\s/g, '').replace('%', '').replace(',', '.');
  const num = parseFloat(str);
  return isNaN(num) ? null : num;
}

function getRowNota(row) {
  return parseNotaValue(row.media);
}

/** Nota da semana: 1 valor da coluna Média (1 avaliação por semana) */
function computeWeeklyMedia(rows) {
  const notas = rows.map((r) => getRowNota(r)).filter((n) => n != null);
  if (!notas.length) return null;
  if (notas.length === 1) return notas[0];
  const sum = notas.reduce((a, b) => a + b, 0);
  return Math.round((sum / notas.length) * 10) / 10;
}

/** Média do mês = (S1 + S2 + S3 + S4) ÷ 4 */
function computeMonthlyMediaByWeeks(allRows, filters) {
  const data = getColaboradorMediasMes(
    allRows,
    filters.mes,
    filters.ano,
    filters.colaborador,
    filters.weekMode,
    filters.manualWeekMap
  );
  return data.notaMedia;
}

function computeTeamWeeklyMedia(rows, filters = {}) {
  const colaboradores = getColaboradores(rows, filters.mes, filters.ano);
  if (!colaboradores.length) return computeWeeklyMedia(rows);

  const medias = colaboradores
    .map((nome) => {
      const colRows = rows.filter((r) => r.colaboradorKey === normalizeColaboradorKey(nome));
      return computeWeeklyMedia(colRows);
    })
    .filter((n) => n != null);

  if (!medias.length) return null;
  const sum = medias.reduce((a, b) => a + b, 0);
  return Math.round((sum / medias.length) * 10) / 10;
}

/** @deprecated use computeWeeklyMedia ou computeMonthlyMediaByWeeks */
function computeNotaMedia(rows) {
  return computeWeeklyMedia(rows);
}

function formatNota(value) {
  if (value == null || isNaN(value)) return '-';
  return value.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

function pct(acertos, total) {
  if (total === 0) return 0;
  return Math.round((acertos / total) * 1000) / 10;
}

function computeMetricStats(rows) {
  const { ALL_METRICS } = window.VelotaxMetrics;
  const stats = {};

  for (const metric of ALL_METRICS) {
    let acertos = 0;
    let erros = 0;

    for (const row of rows) {
      const result = row.metricResults[metric];
      if (result === 'acerto') acertos++;
      else if (result === 'erro') erros++;
    }

    const total = acertos + erros;
    stats[metric] = { metric, acertos, erros, total, conformidade: pct(acertos, total) };
  }

  return stats;
}

function computeSummary(rows) {
  const { ALL_METRICS } = window.VelotaxMetrics;
  let totalAcertos = 0;
  let totalErros = 0;

  for (const row of rows) {
    for (const metric of ALL_METRICS) {
      const result = row.metricResults[metric];
      if (result === 'acerto') totalAcertos++;
      else if (result === 'erro') totalErros++;
    }
  }

  const colaboradores = new Set(rows.map((r) => r.colaborador).filter((c) => c));
  const totalAvaliacoes = totalAcertos + totalErros;

  return {
    monitoriasRealizadas: rows.length,
    conformidadeGeral: pct(totalAcertos, totalAvaliacoes),
    totalAcertos,
    totalErros,
    colaboradoresAvaliados: colaboradores.size,
    notaMedia: null,
  };
}

function filterRows(rows, filters = {}) {
  let filtered = [...rows];
  const { rowInPeriod, buildColaboradorWeekMap } = window.VelotaxPeriod;

  const mesFiltro = filters.mes != null ? Number(filters.mes) : null;
  const anoFiltro = filters.ano != null ? Number(filters.ano) : null;

  if (mesFiltro != null && !isNaN(mesFiltro) && anoFiltro != null && !isNaN(anoFiltro)) {
    filtered = filtered.filter((r) => rowInPeriod(r, mesFiltro, anoFiltro));
  } else {
    if (mesFiltro != null && !isNaN(mesFiltro)) {
      filtered = filtered.filter((r) => Number(r.mes) === mesFiltro);
    }
    if (anoFiltro != null && !isNaN(anoFiltro)) {
      filtered = filtered.filter((r) => Number(r.ano) === anoFiltro);
    }
  }

  if (filters.semana != null && filters.colaborador) {
    const colRows = filters.colaborador
      ? filtered.filter((r) => r.colaboradorKey === normalizeColaboradorKey(filters.colaborador))
      : filtered;
    const weekMode = filters.weekMode === 'calendar' ? 'calendar' : filters.weekMode === 'manual' ? 'manual' : 'sequential';
    const weekMap = buildColaboradorWeekMap(colRows, weekMode, filters.manualWeekMap || {});
    const semana = Number(filters.semana);
    filtered = weekMap[semana] || [];
  } else if (filters.semana != null) {
    const semana = Number(filters.semana);
    const weekMode = filters.weekMode === 'calendar' ? 'calendar' : filters.weekMode === 'manual' ? 'manual' : 'sequential';

    if (weekMode === 'calendar') {
      filtered = filtered.filter((r) => {
        const s = r.semanaExplicit ?? r.semanaSequencial;
        return s === semana;
      });
    } else if (weekMode === 'manual' && filters.manualWeekMap) {
      filtered = filtered.filter(
        (r) => (filters.manualWeekMap[r.id] ?? r.semanaSequencial ?? r.semanaExplicit) === semana
      );
    } else {
      const byColab = new Map();
      for (const row of filtered) {
        if (!row.colaboradorKey) continue;
        if (!byColab.has(row.colaboradorKey)) byColab.set(row.colaboradorKey, []);
        byColab.get(row.colaboradorKey).push(row);
      }
      filtered = [];
      for (const colRows of byColab.values()) {
        const weekMap = buildColaboradorWeekMap(colRows, 'sequential', {});
        filtered.push(...(weekMap[semana] || []));
      }
    }
  }

  if (filters.colaborador && filters.semana == null) {
    const key = normalizeColaboradorKey(filters.colaborador);
    filtered = filtered.filter((r) => r.colaboradorKey === key);
  }

  return filtered;
}

/** Médias S1–S4 e fechamento do mês para um colaborador (filtro só por mês) */
function getColaboradorMediasMes(allRows, mes, ano, colaborador, weekMode = 'sequential', manualWeekMap = {}) {
  const colRows = filterRows(allRows, { mes, ano, colaborador });
  const mode = weekMode === 'calendar' ? 'calendar' : weekMode === 'manual' ? 'manual' : 'sequential';
  const weekMap = window.VelotaxPeriod.buildColaboradorWeekMap(colRows, mode, manualWeekMap);

  const mediasSemanais = {};
  let sum = 0;
  for (let s = 1; s <= 4; s++) {
    mediasSemanais[s] = computeWeeklyMedia(weekMap[s]);
    sum += mediasSemanais[s] ?? 0;
  }

  const notasList = [1, 2, 3, 4].map((s) => mediasSemanais[s]).filter((n) => n != null);

  return {
    colRows,
    weekMap,
    mediasSemanais,
    monitorias: colRows.length,
    notaMedia: Math.round((sum / 4) * 10) / 10,
    notasList,
  };
}

function buildWeeklyDashboard(rows, mediaFilters = {}) {
  const summary = computeSummary(rows);
  summary.notaMedia = computeTeamWeeklyMedia(rows, mediaFilters);

  const metricStats = computeMetricStats(rows);

  const ranking = Object.values(metricStats)
    .filter((m) => m.total > 0)
    .sort((a, b) => a.conformidade - b.conformidade);

  const topOportunidades = [...ranking]
    .sort((a, b) => b.erros - a.erros)
    .slice(0, 5)
    .map((m) => m.metric);

  const rowsWithErrors = rows.filter((r) => r.hasError);

  return {
    summary,
    ranking,
    topOportunidades,
    metricStats,
    rowsWithErrors,
    observacoesParaAnalise: rowsWithErrors
      .filter((r) => r.observacoes)
      .map((r) => ({
        observacao: r.observacoes,
        erros: Object.entries(r.metricResults)
          .filter(([, v]) => v === 'erro')
          .map(([m]) => m),
      })),
  };
}

function buildMonthlyDashboard(allRows, mes, ano, weekMode = 'auto', manualWeekMap = {}, options = {}) {
  const { ALL_METRICS } = window.VelotaxMetrics;
  const monthRows = filterRows(allRows, { mes, ano });
  const evolutionSource = options.colaborador
    ? filterRows(allRows, { mes, ano, colaborador: options.colaborador })
    : allRows;

  const summary = computeSummary(
    options.colaborador ? filterRows(allRows, { mes, ano, colaborador: options.colaborador }) : monthRows
  );
  const metricStats = computeMetricStats(
    options.colaborador ? filterRows(allRows, { mes, ano, colaborador: options.colaborador }) : monthRows
  );

  const weeklyEvolution = [];
  const metricEvolution = {};
  for (const metric of ALL_METRICS) metricEvolution[metric] = {};

  for (let semana = 1; semana <= 4; semana++) {
    const weekRows = filterRows(evolutionSource, { mes, ano, semana, weekMode, manualWeekMap });
    const weekSummary = computeSummary(weekRows);

    weeklyEvolution.push({
      semana,
      label: `Semana ${semana}`,
      conformidade: weekSummary.conformidadeGeral,
      monitorias: weekSummary.monitoriasRealizadas,
    });

    const weekMetrics = computeMetricStats(weekRows);
    for (const metric of ALL_METRICS) {
      metricEvolution[metric][`S${semana}`] = weekMetrics[metric]?.conformidade ?? null;
    }
  }

  const rowsWithErrors = monthRows.filter((r) => r.hasError);
  const colaboradoresResumo = buildColaboradoresResumo(allRows, mes, ano, weekMode, manualWeekMap);
  const notaMediaEquipe =
    colaboradoresResumo.length > 0
      ? Math.round(
          (colaboradoresResumo.reduce((acc, c) => acc + (c.notaMedia ?? 0), 0) / colaboradoresResumo.length) * 10
        ) / 10
      : null;

  if (options.colaborador) {
    const resumo = findColaboradorResumo(colaboradoresResumo, options.colaborador);
    summary.notaMedia = resumo?.notaMedia ?? null;
  } else {
    summary.notaMedia = notaMediaEquipe;
  }

  return {
    summary,
    metricStats,
    weeklyEvolution,
    metricEvolution,
    rowsWithErrors,
    notaMediaEquipe,
    colaboradoresResumo,
    observacoesParaAnalise: rowsWithErrors
      .filter((r) => r.observacoes)
      .map((r) => ({
        observacao: r.observacoes,
        erros: Object.entries(r.metricResults)
          .filter(([, v]) => v === 'erro')
          .map(([m]) => m),
      })),
  };
}

function buildInsights(allRows, selectedWeekRows, mes, ano, weekMode = 'auto', manualWeekMap = {}) {
  const { ALL_METRICS } = window.VelotaxMetrics;
  const weeks = {};
  for (let s = 1; s <= 4; s++) {
    weeks[s] = filterRows(allRows, { mes, ano, semana: s, weekMode, manualWeekMap });
  }

  const monthMetricsByWeek = {};
  for (const metric of ALL_METRICS) monthMetricsByWeek[metric] = [];

  for (let s = 1; s <= 4; s++) {
    const stats = computeMetricStats(weeks[s]);
    for (const metric of ALL_METRICS) {
      monthMetricsByWeek[metric].push(stats[metric]?.conformidade ?? null);
    }
  }

  let maiorEvolucao = { metric: '-', delta: 0 };
  let maiorRegressao = { metric: '-', delta: 0 };

  for (const metric of ALL_METRICS) {
    const values = monthMetricsByWeek[metric].filter((v) => v != null);
    if (values.length >= 2) {
      const delta = values[values.length - 1] - values[0];
      if (delta > maiorEvolucao.delta) maiorEvolucao = { metric, delta };
      if (delta < maiorRegressao.delta) maiorRegressao = { metric, delta };
    }
  }

  const currentWeekStats = computeMetricStats(selectedWeekRows);
  const principalOportunidadeSemana =
    Object.values(currentWeekStats)
      .filter((m) => m.total > 0)
      .sort((a, b) => b.erros - a.erros)[0]?.metric || '-';

  const monthStats = computeMetricStats(filterRows(allRows, { mes, ano }));
  const principalOportunidadeMes =
    Object.values(monthStats)
      .filter((m) => m.total > 0)
      .sort((a, b) => b.erros - a.erros)[0]?.metric || '-';

  return {
    principalOportunidadeSemana,
    principalOportunidadeMes,
    metricaMaiorEvolucao: maiorEvolucao,
    metricaMaiorRegressao: maiorRegressao,
  };
}

function getColaboradores(rows, mes, ano) {
  const filtered = mes != null && ano != null ? filterRows(rows, { mes, ano }) : rows;
  const seen = new Map();
  for (const row of filtered) {
    if (!row.colaborador || !row.colaboradorKey) continue;
    if (!seen.has(row.colaboradorKey)) seen.set(row.colaboradorKey, row.colaborador);
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

function buildColaboradoresResumo(allRows, mes, ano, weekMode = 'sequential', manualWeekMap = {}) {
  const monthRows = filterRows(allRows, { mes, ano });
  const byColaborador = new Map();

  for (const row of monthRows) {
    if (!row.colaborador || !row.colaboradorKey) continue;
    if (!byColaborador.has(row.colaboradorKey)) {
      byColaborador.set(row.colaboradorKey, { nome: row.colaborador, rows: [] });
    }
    byColaborador.get(row.colaboradorKey).rows.push(row);
  }

  return [...byColaborador.values()]
    .map(({ nome, rows: colRows }) => {
      const medias = getColaboradorMediasMes(allRows, mes, ano, nome, weekMode, manualWeekMap);

      return {
        nome,
        colaboradorKey: colRows[0]?.colaboradorKey,
        monitorias: medias.monitorias,
        notaMedia: medias.notaMedia,
        mediasSemanais: medias.mediasSemanais,
        notasList: medias.notasList,
        weekMap: medias.weekMap,
        conformidade: computeSummary(colRows).conformidadeGeral,
        metricStats: computeMetricStats(colRows),
        rows: colRows,
      };
    })
    .sort((a, b) => (b.notaMedia ?? 0) - (a.notaMedia ?? 0));
}

function findColaboradorResumo(colaboradoresResumo, colaborador) {
  const key = normalizeColaboradorKey(colaborador);
  return colaboradoresResumo.find((c) => c.colaboradorKey === key) || null;
}

function buildColaboradorDashboard(rows, colaborador) {
  const key = colaborador ? normalizeColaboradorKey(colaborador) : null;
  const colRows = key ? rows.filter((r) => r.colaboradorKey === key) : rows;
  const summary = computeSummary(colRows);
  summary.notaMedia = computeWeeklyMedia(colRows);
  const metricStats = computeMetricStats(colRows);
  const ranking = Object.values(metricStats)
    .filter((m) => m.total > 0)
    .sort((a, b) => a.conformidade - b.conformidade);

  return { colaborador, summary, ranking, metricStats, rows: colRows };
}

function getAvailablePeriods(rows) {
  const periods = new Map();

  for (const row of rows) {
    const { mes, ano } = window.VelotaxPeriod.getRowPeriod(row);
    if (mes && ano) {
      const key = `${ano}-${String(mes).padStart(2, '0')}`;
      if (!periods.has(key)) {
        periods.set(key, { mes, ano, label: formatMonthYear(mes, ano) });
      }
    }
  }
  return Array.from(periods.values()).sort((a, b) =>
    a.ano !== b.ano ? b.ano - a.ano : b.mes - a.mes
  );
}

function formatMonthYear(mes, ano) {
  const months = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
  ];
  return `${months[mes - 1]} ${ano}`;
}

function formatMonthShort(mes) {
  const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  return months[mes - 1] || '';
}

function shiftMonth(mes, ano, delta) {
  let m = mes + delta;
  let a = ano;
  while (m < 1) {
    m += 12;
    a -= 1;
  }
  while (m > 12) {
    m -= 12;
    a += 1;
  }
  return { mes: m, ano: a };
}

/** Evolução mensal do colaborador nos últimos N meses (inclui mês de referência) */
function getColaboradorEvolucaoMeses(
  allRows,
  mesRef,
  anoRef,
  colaborador,
  numMeses = 3,
  weekMode = 'sequential',
  manualWeekMap = {}
) {
  const meses = [];

  for (let i = numMeses - 1; i >= 0; i--) {
    const { mes, ano } = shiftMonth(mesRef, anoRef, -i);
    const medias = getColaboradorMediasMes(allRows, mes, ano, colaborador, weekMode, manualWeekMap);
    const colRows = medias.colRows;
    const teamResumo = buildColaboradoresResumo(allRows, mes, ano, weekMode, manualWeekMap);
    const notaEquipe =
      teamResumo.length > 0
        ? Math.round(
            (teamResumo.reduce((acc, c) => acc + (c.notaMedia ?? 0), 0) / teamResumo.length) * 10
          ) / 10
        : null;

    const observacoes = colRows
      .filter((r) => r.observacoes)
      .map((r) => {
        let semana = null;
        for (let s = 1; s <= 4; s++) {
          if ((medias.weekMap[s] || []).some((row) => row.id === r.id)) {
            semana = s;
            break;
          }
        }
        return {
          observacao: r.observacoes,
          data: r.dataLigacao,
          semana,
          erros: Object.entries(r.metricResults || {})
            .filter(([, v]) => v === 'erro')
            .map(([m]) => m),
          nota: getRowNota(r),
        };
      });

    meses.push({
      mes,
      ano,
      label: formatMonthYear(mes, ano),
      labelShort: `${formatMonthShort(mes)}/${String(ano).slice(-2)}`,
      isCurrent: mes === mesRef && ano === anoRef,
      notaMedia: colRows.length ? medias.notaMedia : null,
      notaEquipe,
      conformidade: colRows.length ? computeSummary(colRows).conformidadeGeral : null,
      monitorias: medias.monitorias,
      metricStats: colRows.length ? computeMetricStats(colRows) : {},
      rows: colRows,
      mediasSemanais: medias.mediasSemanais,
      weekMap: medias.weekMap,
      observacoes,
      hasData: colRows.length > 0,
    });
  }

  return meses;
}

/** Cronologia semanal S1–S4 — equipe ou colaborador filtrado */
function buildTeamCronologiaSemanal(
  allRows,
  mes,
  ano,
  weekMode = 'sequential',
  manualWeekMap = {},
  colaborador = null
) {
  const cronologia = [];

  for (let s = 1; s <= 4; s++) {
    const weekRows = filterRows(allRows, {
      mes,
      ano,
      semana: s,
      weekMode,
      manualWeekMap,
      colaborador: colaborador || undefined,
    });
    const nota = colaborador
      ? computeWeeklyMedia(weekRows)
      : computeTeamWeeklyMedia(weekRows, { mes, ano });
    const stats = computeMetricStats(weekRows);
    const erros = Object.entries(stats)
      .filter(([, v]) => v.erros > 0)
      .map(([m]) => m);
    const acertos = Object.entries(stats)
      .filter(([, v]) => v.acertos > 0 && v.erros === 0)
      .map(([m]) => m);
    const dates = weekRows
      .map((r) => r.dataLigacao)
      .filter(Boolean)
      .sort((a, b) => a - b);

    cronologia.push({
      semana: s,
      label: `Semana ${s}`,
      nota,
      data: dates[0] || null,
      observacao: '',
      erros,
      acertos,
      hasData: weekRows.length > 0,
      monitorias: weekRows.length,
    });
  }

  return cronologia;
}

/** Evolução mensal da equipe (ou colaborador filtrado) nos últimos N meses */
function getTeamEvolucaoMeses(
  allRows,
  mesRef,
  anoRef,
  numMeses = 3,
  weekMode = 'sequential',
  manualWeekMap = {},
  colaborador = null
) {
  if (colaborador) {
    return getColaboradorEvolucaoMeses(
      allRows,
      mesRef,
      anoRef,
      colaborador,
      numMeses,
      weekMode,
      manualWeekMap
    );
  }

  const meses = [];

  for (let i = numMeses - 1; i >= 0; i--) {
    const { mes, ano } = shiftMonth(mesRef, anoRef, -i);
    const teamResumo = buildColaboradoresResumo(allRows, mes, ano, weekMode, manualWeekMap);
    const monthRows = filterRows(allRows, { mes, ano });
    const notaMedia =
      teamResumo.length > 0
        ? Math.round(
            (teamResumo.reduce((acc, c) => acc + (c.notaMedia ?? 0), 0) / teamResumo.length) * 10
          ) / 10
        : null;

    const observacoes = monthRows
      .filter((r) => r.observacoes)
      .map((r) => ({
        observacao: r.observacoes,
        data: r.dataLigacao,
        semana: r.semanaSequencial || r.semanaExplicit || null,
        erros: Object.entries(r.metricResults || {})
          .filter(([, v]) => v === 'erro')
          .map(([m]) => m),
        nota: getRowNota(r),
      }));

    meses.push({
      mes,
      ano,
      label: formatMonthYear(mes, ano),
      labelShort: `${formatMonthShort(mes)}/${String(ano).slice(-2)}`,
      isCurrent: mes === mesRef && ano === anoRef,
      notaMedia,
      notaEquipe: null,
      conformidade: monthRows.length ? computeSummary(monthRows).conformidadeGeral : null,
      monitorias: monthRows.length,
      metricStats: monthRows.length ? computeMetricStats(monthRows) : {},
      rows: monthRows,
      observacoes,
      hasData: monthRows.length > 0,
    });
  }

  return meses;
}

function formatPct(value) {
  if (value == null || isNaN(value)) return '-';
  return `${value.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
}

window.VelotaxAnalytics = {
  filterRows,
  buildWeeklyDashboard,
  buildMonthlyDashboard,
  buildInsights,
  buildColaboradorDashboard,
  buildColaboradoresResumo,
  findColaboradorResumo,
  getColaboradores,
  getAvailablePeriods,
  formatMonthYear,
  formatPct,
  formatNota,
  computeNotaMedia,
  getColaboradorMediasMes,
  getColaboradorEvolucaoMeses,
  buildTeamCronologiaSemanal,
  getTeamEvolucaoMeses,
  shiftMonth,
  formatMonthShort,
  computeWeeklyMedia,
  computeMonthlyMediaByWeeks,
  getRowNota,
  normalizeColaboradorKey,
};
