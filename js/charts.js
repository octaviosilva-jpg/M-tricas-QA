/** Gráficos Chart.js */

const CHART_COLORS = {
  acerto: '#10b981',
  erro: '#ef4444',
  conformidade: '#3b82f6',
  line: '#6366f1',
  grid: 'rgba(148, 163, 184, 0.15)',
};

const chartInstances = {};

function destroyChart(id) {
  if (chartInstances[id]) {
    chartInstances[id].destroy();
    delete chartInstances[id];
  }
}

function renderConformityChart(canvasId, ranking) {
  destroyChart(canvasId);
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;

  const labels = ranking.map((m) => m.metric);
  const acertos = ranking.map((m) => m.acertos);
  const erros = ranking.map((m) => m.erros);
  const conformidade = ranking.map((m) => m.conformidade);

  chartInstances[canvasId] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Acertos',
          data: acertos,
          backgroundColor: CHART_COLORS.acerto,
          borderRadius: 4,
          stack: 'stack0',
        },
        {
          label: 'Erros',
          data: erros,
          backgroundColor: CHART_COLORS.erro,
          borderRadius: 4,
          stack: 'stack0',
        },
        {
          label: 'Conformidade (%)',
          data: conformidade,
          type: 'line',
          borderColor: CHART_COLORS.conformidade,
          backgroundColor: 'transparent',
          yAxisID: 'y1',
          tension: 0.3,
          pointRadius: 4,
          pointBackgroundColor: CHART_COLORS.conformidade,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { position: 'top', labels: { color: '#94a3b8', font: { size: 11 } } },
        tooltip: {
          callbacks: {
            label(ctx) {
              if (ctx.dataset.label === 'Conformidade (%)') {
                return `${ctx.dataset.label}: ${ctx.raw.toLocaleString('pt-BR')}%`;
              }
              return `${ctx.dataset.label}: ${ctx.raw}`;
            },
          },
        },
      },
      scales: {
        x: {
          stacked: true,
          ticks: { color: '#94a3b8', font: { size: 10 }, maxRotation: 45 },
          grid: { color: CHART_COLORS.grid },
        },
        y: {
          stacked: true,
          position: 'left',
          ticks: { color: '#94a3b8' },
          grid: { color: CHART_COLORS.grid },
          title: { display: true, text: 'Quantidade', color: '#94a3b8' },
        },
        y1: {
          position: 'right',
          min: 0,
          max: 100,
          ticks: { color: CHART_COLORS.conformidade, callback: (v) => v + '%' },
          grid: { drawOnChartArea: false },
          title: { display: true, text: 'Conformidade', color: CHART_COLORS.conformidade },
        },
      },
    },
  });
}

function renderWeeklyEvolutionChart(canvasId, weeklyEvolution) {
  destroyChart(canvasId);
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;

  chartInstances[canvasId] = new Chart(ctx, {
    type: 'line',
    data: {
      labels: weeklyEvolution.map((w) => w.label),
      datasets: [
        {
          label: 'Conformidade Geral (%)',
          data: weeklyEvolution.map((w) => w.conformidade),
          borderColor: CHART_COLORS.line,
          backgroundColor: 'rgba(99, 102, 241, 0.1)',
          fill: true,
          tension: 0.35,
          pointRadius: 6,
          pointBackgroundColor: CHART_COLORS.line,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: '#94a3b8' } },
        tooltip: {
          callbacks: {
            afterLabel(ctx) {
              const week = weeklyEvolution[ctx.dataIndex];
              return `Monitorias: ${week.monitorias}`;
            },
          },
        },
      },
      scales: {
        x: { ticks: { color: '#94a3b8' }, grid: { color: CHART_COLORS.grid } },
        y: {
          min: 0,
          max: 100,
          ticks: { color: '#94a3b8', callback: (v) => v + '%' },
          grid: { color: CHART_COLORS.grid },
        },
      },
    },
  });
}

function renderIndividualScoreChart(canvasId, cronologia, options = {}) {
  destroyChart(canvasId);
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;

  const labels = cronologia.map((c) => c.label);
  const notas = cronologia.map((c) => c.nota);
  const hasAny = notas.some((n) => n != null);
  if (!hasAny) return;

  chartInstances[canvasId] = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: options.label || 'Nota da Semana',
          data: notas,
          borderColor: '#fbbf24',
          backgroundColor: 'rgba(251, 191, 36, 0.12)',
          fill: true,
          tension: 0.35,
          pointRadius: 7,
          pointBackgroundColor: '#fbbf24',
          pointBorderColor: '#1e293b',
          pointBorderWidth: 2,
          spanGaps: true,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: '#94a3b8' } },
        tooltip: {
          callbacks: {
            label(ctx) {
              const item = cronologia[ctx.dataIndex];
              const nota = item.nota != null
                ? item.nota.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
                : 'Sem avaliação';
              return `Nota: ${nota}`;
            },
            afterLabel(ctx) {
              const item = cronologia[ctx.dataIndex];
              const parts = [];
              if (item.data) parts.push(`Data: ${item.data.toLocaleDateString('pt-BR')}`);
              if (item.erros?.length) parts.push(`Desvios: ${item.erros.join(', ')}`);
              else if (item.hasData) parts.push('Sem desvios');
              return parts;
            },
          },
        },
      },
      scales: {
        x: { ticks: { color: '#94a3b8' }, grid: { color: CHART_COLORS.grid } },
        y: {
          min: 0,
          max: 100,
          ticks: { color: '#94a3b8' },
          grid: { color: CHART_COLORS.grid },
          title: { display: true, text: 'Nota', color: '#94a3b8' },
        },
      },
    },
  });
}

function renderIndividualTrimestralChart(canvasId, trimestralData) {
  destroyChart(canvasId);
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;

  const { meses, trendLine, scope = 'colaborador' } = trimestralData;
  const labels = meses.map((m) => m.labelShort);
  const notas = meses.map((m) => m.notaMedia);
  const equipe = meses.map((m) => m.notaEquipe);
  const hasAny = notas.some((n) => n != null);
  if (!hasAny) return;

  const datasets = [
    {
      label: scope === 'equipe' ? 'Nota Média da Equipe' : 'Nota do Colaborador',
      data: notas,
      backgroundColor: 'rgba(251, 191, 36, 0.55)',
      borderColor: '#fbbf24',
      borderWidth: 2,
      borderRadius: 6,
      order: 2,
    },
  ];

  if (scope !== 'equipe' && equipe.some((n) => n != null)) {
    datasets.push({
      label: 'Média da Equipe',
      data: equipe,
      type: 'line',
      borderColor: '#6366f1',
      backgroundColor: 'transparent',
      borderDash: [6, 4],
      tension: 0.3,
      pointRadius: 5,
      pointBackgroundColor: '#6366f1',
      order: 1,
      spanGaps: true,
    });
  }

  datasets.push({
    label: 'Linha de Tendência',
    data: trendLine,
    type: 'line',
    borderColor: '#10b981',
    backgroundColor: 'transparent',
    borderWidth: 2.5,
    tension: 0,
    pointRadius: 0,
    order: 0,
    spanGaps: true,
  });

  chartInstances[canvasId] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets,
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: '#94a3b8' } },
        tooltip: {
          callbacks: {
            label(ctx) {
              if (ctx.raw == null) return `${ctx.dataset.label}: —`;
              return `${ctx.dataset.label}: ${Number(ctx.raw).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`;
            },
          },
        },
      },
      scales: {
        x: { ticks: { color: '#94a3b8' }, grid: { color: CHART_COLORS.grid } },
        y: {
          min: 0,
          max: 100,
          ticks: { color: '#94a3b8' },
          grid: { color: CHART_COLORS.grid },
          title: { display: true, text: 'Nota mensal', color: '#94a3b8' },
        },
      },
    },
  });
}

window.VelotaxCharts = {
  renderConformityChart,
  renderWeeklyEvolutionChart,
  renderIndividualScoreChart,
  renderIndividualTrimestralChart,
  destroyAll() {
    Object.keys(chartInstances).forEach(destroyChart);
  },
};
