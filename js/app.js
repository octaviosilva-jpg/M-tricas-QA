/** Aplicação principal — Relatório de Qualidade Velotax */

(function () {
  const state = {
    allRows: [],
    columnMap: null,
    warnings: [],
    weekMode: 'sequential',
    manualWeekMap: {},
    selectedMes: null,
    selectedAno: null,
    selectedSemana: 1,
    selectedColaborador: '',
    individualColaborador: '',
    individualPeriodo: 'mes',
    activeTab: 'semanal',
  };

  const els = {};

  function $(id) {
    return document.getElementById(id);
  }

  function initElements() {
    els.fileInput = $('fileInput');
    els.uploadZone = $('uploadZone');
    els.uploadSection = $('uploadSection');
    els.dashboardSection = $('dashboardSection');
    els.warningsBox = $('warningsBox');
    els.periodSelect = $('periodSelect');
    els.semanaSelect = $('semanaSelect');
    els.weekModeAuto = $('weekModeAuto');
    els.weekModeManual = $('weekModeManual');
    els.manualWeekPanel = $('manualWeekPanel');
    els.fileName = $('fileName');
    els.recordCount = $('recordCount');
    els.colaboradorSelect = $('colaboradorSelect');
    els.individualColaboradorSelect = $('individualColaboradorSelect');
    els.individualPeriodoSelect = $('individualPeriodoSelect');
    els.semanaControlGroup = els.semanaSelect ? els.semanaSelect.closest('.control-group') : null;
  }

  function showWarnings(warnings) {
    if (!warnings.length) {
      els.warningsBox.classList.add('hidden');
      return;
    }
    els.warningsBox.innerHTML = warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join('');
    els.warningsBox.classList.remove('hidden');
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function handleFile(file) {
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const { rows, columnMap, warnings } = window.VelotaxParser.parseExcelBuffer(e.target.result);
        state.allRows = rows;
        state.columnMap = columnMap;
        state.warnings = warnings;
        state.manualWeekMap = {};

        els.fileName.textContent = file.name;
        els.recordCount.textContent = `${rows.length} monitorias carregadas`;

        showWarnings(warnings);
        setupPeriodSelector();
        setupColaboradorSelector();
        els.uploadSection.classList.add('compact');
        els.dashboardSection.classList.remove('hidden');
        refreshDashboard();
      } catch (err) {
        alert('Erro ao processar planilha: ' + err.message);
      }
    };
    reader.readAsArrayBuffer(file);
  }

  function setupPeriodSelector() {
    const periods = window.VelotaxAnalytics.getAvailablePeriods(state.allRows);
    els.periodSelect.innerHTML = periods.length
      ? periods
          .map(
            (p) =>
              `<option value="${p.ano}-${String(p.mes).padStart(2, '0')}">${p.label}</option>`
          )
          .join('')
      : '<option value="">Nenhum período identificado</option>';

    if (periods.length) {
      state.selectedAno = periods[0].ano;
      state.selectedMes = periods[0].mes;
      els.periodSelect.value = `${periods[0].ano}-${String(periods[0].mes).padStart(2, '0')}`;
    } else {
      state.selectedAno = null;
      state.selectedMes = null;
    }
  }

  function setupColaboradorSelector() {
    const colaboradores = window.VelotaxAnalytics.getColaboradores(
      state.allRows,
      state.selectedMes,
      state.selectedAno
    );

    const options = `<option value="">Equipe (visão geral)</option>${colaboradores
      .map((c) => `<option value="${escapeHtml(c)}" ${state.selectedColaborador === c ? 'selected' : ''}>${escapeHtml(c)}</option>`)
      .join('')}`;

    els.colaboradorSelect.innerHTML = options;
    if (els.individualColaboradorSelect) {
      els.individualColaboradorSelect.innerHTML = colaboradores
        .map(
          (c) =>
            `<option value="${escapeHtml(c)}" ${(state.individualColaborador || colaboradores[0]) === c ? 'selected' : ''}>${escapeHtml(c)}</option>`
        )
        .join('');
      if (!state.individualColaborador && colaboradores.length) {
        state.individualColaborador = colaboradores[0];
      }
    }

    if (state.selectedColaborador && !colaboradores.includes(state.selectedColaborador)) {
      state.selectedColaborador = '';
      els.colaboradorSelect.value = '';
    }
  }

  function getFilteredWeekRows() {
    const { filterRows } = window.VelotaxAnalytics;
    return filterRows(state.allRows, {
      mes: state.selectedMes,
      ano: state.selectedAno,
      semana: state.selectedSemana,
      weekMode: state.weekMode,
      manualWeekMap: state.manualWeekMap,
      colaborador: state.selectedColaborador || undefined,
    });
  }

  function renderKPIs(containerId, summary, options = {}) {
    const el = $(containerId);
    const { formatPct, formatNota } = window.VelotaxAnalytics;
    const isIndividual = !!options.isIndividual;
    const notaCard = summary.notaMedia != null
      ? `<div class="kpi-card ${isIndividual ? 'highlight' : 'nota-card'}">
          <span class="kpi-label">${isIndividual ? 'Média Individual' : 'Média'}</span>
          <span class="kpi-value">${formatNota(summary.notaMedia)}</span>
        </div>`
      : '';

    el.innerHTML = `
      <div class="kpi-card">
        <span class="kpi-label">Monitorias Realizadas</span>
        <span class="kpi-value">${summary.monitoriasRealizadas}</span>
      </div>
      <div class="kpi-card highlight">
        <span class="kpi-label">Conformidade Geral</span>
        <span class="kpi-value">${formatPct(summary.conformidadeGeral)}</span>
      </div>
      ${notaCard}
      <div class="kpi-card success">
        <span class="kpi-label">Total de Acertos</span>
        <span class="kpi-value">${summary.totalAcertos.toLocaleString('pt-BR')}</span>
      </div>
      <div class="kpi-card danger">
        <span class="kpi-label">Total de Erros</span>
        <span class="kpi-value">${summary.totalErros.toLocaleString('pt-BR')}</span>
      </div>
      ${!isIndividual ? `<div class="kpi-card">
        <span class="kpi-label">Colaboradores Avaliados</span>
        <span class="kpi-value">${summary.colaboradoresAvaliados}</span>
      </div>` : ''}
    `;
  }

  function renderMonthlyClosing(containerId, notaMediaEquipe, colaboradoresResumo) {
    const el = $(containerId);
    const { formatNota, formatPct } = window.VelotaxAnalytics;

    el.innerHTML = `
      <div class="closing-highlight">
        <div class="closing-score">
          <span class="closing-label">Média Geral da Equipe</span>
          <span class="closing-value">${formatNota(notaMediaEquipe)}</span>
          <span class="closing-sub">Fechamento do mês — consolidado de todos os colaboradores</span>
        </div>
      </div>
      ${
        colaboradoresResumo.length
          ? `<table class="data-table closing-table" style="margin-top: 1rem;">
        <thead>
          <tr>
            <th>Colaborador</th>
            <th>Monitorias</th>
            <th>S1</th>
            <th>S2</th>
            <th>S3</th>
            <th>S4</th>
            <th>Média Mês</th>
            <th>Conformidade</th>
          </tr>
        </thead>
        <tbody>
          ${colaboradoresResumo
            .map(
              (c) => `<tr class="clickable-row" data-colaborador="${escapeHtml(c.nome)}">
              <td>${escapeHtml(c.nome)}</td>
              <td>${c.monitorias}</td>
              ${[1, 2, 3, 4]
                .map((s) => {
                  const v = c.mediasSemanais[s];
                  return `<td class="text-accent">${v != null ? formatNota(v) : '-'}</td>`;
                })
                .join('')}
              <td class="text-accent"><strong>${formatNota(c.notaMedia)}</strong></td>
              <td>${formatPct(c.conformidade)}</td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>
      <p class="table-hint">Mês e semanas pela Data Ligação (não usa mês da criação da monitoria) · S1→S4 ordem cronológica · Média = (S1+S2+S3+S4)÷4</p>`
          : '<p class="empty-state">Sem dados de colaboradores para o mês selecionado. Verifique o aviso amarelo acima — pode ser coluna de colaborador ou mês/ano não reconhecida.</p>'
      }
    `;

    el.querySelectorAll('.clickable-row').forEach((row) => {
      row.addEventListener('click', () => {
        state.individualColaborador = row.dataset.colaborador;
        state.individualPeriodo = 'mes';
        if (els.individualColaboradorSelect) {
          els.individualColaboradorSelect.value = state.individualColaborador;
        }
        if (els.individualPeriodoSelect) {
          els.individualPeriodoSelect.value = 'mes';
        }
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
        document.querySelector('[data-tab="individual"]').classList.add('active');
        $('tab-individual').classList.add('active');
        state.activeTab = 'individual';
        refreshDashboard();
      });
    });
  }

  function updateControlsVisibility() {
    if (els.semanaControlGroup) {
      els.semanaControlGroup.classList.toggle('hidden-control', state.activeTab === 'individual');
    }
  }

  function syncPeriodFromSelect() {
    const val = els.periodSelect.value;
    if (!val) {
      state.selectedAno = null;
      state.selectedMes = null;
      return;
    }
    const [ano, mes] = val.split('-').map(Number);
    if (!isNaN(ano) && !isNaN(mes)) {
      state.selectedAno = ano;
      state.selectedMes = mes;
    }
  }

  function renderMetricResultBadge(result) {
    if (result === 'acerto') {
      return '<span class="metric-result acerto" title="Acerto">✓</span>';
    }
    if (result === 'erro') {
      return '<span class="metric-result erro" title="Desvio">✗</span>';
    }
    return '<span class="metric-result vazio">—</span>';
  }

  function renderIndividualMetricEvolution(containerId, evolucaoMetricas) {
    const el = $(containerId);
    if (!evolucaoMetricas?.porMetrica?.length) {
      el.innerHTML = '<p class="empty-state">Sem dados de evolução por métrica no mês selecionado.</p>';
      return;
    }

    const { porMetrica, desvios, melhorias, regressoes, sinteseEvolucao } = evolucaoMetricas;
    const metricsWithActivity = porMetrica.filter(
      (m) => m.totalErros > 0 || m.totalAcertos > 0
    );

    el.innerHTML = `
      <div class="metric-evolution-block">
        <h4>Evolução de acertos e erros por métrica</h4>
        <p class="report-block-desc">${escapeHtml(sinteseEvolucao)}</p>
        <table class="data-table evolution-table metric-result-table">
          <thead>
            <tr>
              <th>Métrica</th>
              <th>S1</th>
              <th>S2</th>
              <th>S3</th>
              <th>S4</th>
              <th>Resumo</th>
            </tr>
          </thead>
          <tbody>
            ${metricsWithActivity
              .map((m) => {
                const resumo =
                  m.totalErros > 0 && m.totalAcertos > 0
                    ? `${m.totalAcertos} acerto(s), ${m.totalErros} desvio(s)`
                    : m.totalErros > 0
                      ? `${m.totalErros} desvio(s)`
                      : `${m.totalAcertos} acerto(s)`;
                const rowClass = m.totalErros > 0 ? (m.totalErros >= 2 ? 'row-recorrente' : 'row-desvio') : 'row-ok';
                return `<tr class="${rowClass}">
                  <td>${escapeHtml(m.metric)}</td>
                  ${[1, 2, 3, 4].map((s) => `<td>${renderMetricResultBadge(m.semanas[`S${s}`])}</td>`).join('')}
                  <td class="metric-resumo">${escapeHtml(resumo)}</td>
                </tr>`;
              })
              .join('')}
          </tbody>
        </table>

        <div class="metric-evolution-summary-grid">
          <div class="metric-evolution-summary desvios">
            <h5>⚠️ Métricas com desvio</h5>
            ${renderReportList(
              desvios,
              'Nenhuma métrica com desvio no mês.',
              (d) => d.texto + (d.recorrente ? ' (reincidente)' : '')
            )}
          </div>
          <div class="metric-evolution-summary melhorias">
            <h5>📈 Métricas com melhoria</h5>
            ${renderReportList(melhorias, 'Nenhuma melhoria identificada entre as semanas do mês.', (m) => m.texto)}
          </div>
          <div class="metric-evolution-summary sem-desvio">
            <h5>✅ Sem desvio no mês</h5>
            ${renderReportList(
              evolucaoMetricas.semDesvio || [],
              'Nenhuma métrica com acerto contínuo no mês.',
              (s) => s.texto
            )}
          </div>
          ${
            regressoes.length
              ? `<div class="metric-evolution-summary regressoes">
                  <h5>📉 Regressões</h5>
                  ${renderReportList(regressoes, '', (r) => r.texto)}
                </div>`
              : ''
          }
        </div>
      </div>
    `;
  }

  function renderIndividualTimeline(containerId, cronologia, tendencia) {
    const el = $(containerId);
    const { formatNota } = window.VelotaxAnalytics;

    el.innerHTML = `
      <div class="timeline-track">
        ${cronologia
          .map((item, idx) => {
            const prevNota = idx > 0 ? cronologia[idx - 1].nota : null;
            let trendIcon = '→';
            let trendClass = 'neutral';
            if (item.nota != null && prevNota != null) {
              if (item.nota > prevNota) {
                trendIcon = '↑';
                trendClass = 'up';
              } else if (item.nota < prevNota) {
                trendIcon = '↓';
                trendClass = 'down';
              }
            }

            const statusClass = !item.hasData
              ? 'empty'
              : item.erros.length === 0
                ? 'success'
                : 'warning';

            return `
              <div class="timeline-node ${statusClass}">
                <div class="timeline-badge">S${item.semana}</div>
                <div class="timeline-score">${item.nota != null ? formatNota(item.nota) : '—'}</div>
                <div class="timeline-date">${item.data ? item.data.toLocaleDateString('pt-BR') : 'Sem data'}</div>
                ${idx > 0 && item.hasData ? `<span class="timeline-trend ${trendClass}">${trendIcon}</span>` : ''}
                <div class="timeline-meta">
                  ${
                    !item.hasData
                      ? 'Sem monitoria'
                      : item.monitorias > 1
                        ? `${item.monitorias} monitoria(s)${item.erros.length ? ` · ${item.erros.length} métrica(s) com desvio` : ' · sem desvios'}`
                        : item.erros.length
                          ? `${item.erros.length} desvio(s)`
                          : 'Sem desvios'
                  }
                </div>
              </div>
              ${idx < cronologia.length - 1 ? '<div class="timeline-connector"></div>' : ''}
            `;
          })
          .join('')}
      </div>
      <p class="timeline-summary">
        Tendência do mês:
        <strong class="trend-${tendencia}">${
          tendencia === 'melhoria' ? 'Evolução positiva' : tendencia === 'queda' ? 'Queda de desempenho' : 'Estável'
        }</strong>
      </p>
    `;
  }

  function renderImprovementInsights(insights, emptyMessage) {
    if (!insights?.length) {
      return `<p class="empty-state">${escapeHtml(emptyMessage)}</p>`;
    }

    return `<div class="improvement-insights-list">
      ${insights
        .map(
          (insight) => `
        <article class="improvement-insight-card ${insight.prioridade || 'media'} ${insight.recorrente ? 'recorrente' : ''}">
          <header>
            <span class="insight-context">${escapeHtml(insight.contexto)}</span>
            ${
              insight.metricas?.length
                ? `<div class="obs-tags">${insight.metricas.map((m) => `<span class="obs-tag error">${escapeHtml(m)}</span>`).join('')}</div>`
                : ''
            }
            ${insight.ocorrencias > 1 ? `<span class="insight-badge-recorrente">${insight.ocorrencias}× no período</span>` : ''}
            ${insight.recorrente ? '<span class="insight-badge-recorrente">Reincidente</span>' : ''}
          </header>
          <div class="insight-apontamento">
            <strong>Condução do atendimento — observação do monitor</strong>
            ${
              insight.apontamentosLista?.length
                ? `<ul class="insight-apontamentos-list">${insight.apontamentosLista.map((a) => `<li>${escapeHtml(a)}</li>`).join('')}</ul>`
                : `<p>${escapeHtml(insight.apontamentoMonitor)}</p>`
            }
          </div>
          <div class="insight-recomendacao">
            <strong>Melhoria sugerida para o atendente</strong>
            <p>${escapeHtml(insight.recomendacao)}</p>
          </div>
        </article>
      `
        )
        .join('')}
    </div>`;
  }

  function renderReportList(items, emptyMessage, formatter = (item) => item) {
    if (!items?.length) {
      return `<p class="empty-state">${escapeHtml(emptyMessage)}</p>`;
    }
    return `<ul>${items.map((item) => `<li>${escapeHtml(formatter(item))}</li>`).join('')}</ul>`;
  }

  function renderNarrativeSection(title, text, variant = '') {
    return `
      <section class="report-narrative-section ${variant}">
        <h4>${title}</h4>
        <p class="report-narrative-text">${escapeHtml(text)}</p>
      </section>
    `;
  }

  function renderIndividualMonthlyReport(containerId, report) {
    const el = $(containerId);
    const n = report.narrativa;

    if (!n) {
      el.innerHTML = '<p class="empty-state">Relatório indisponível para o período selecionado.</p>';
      return;
    }

    el.innerHTML = `
      <div class="individual-report narrative-report">
        <p class="report-narrative-intro">
          Análise interpretativa com base nas observações dos avaliadores e nos padrões identificados no período.
          Os indicadores quantitativos estão disponíveis nas seções anteriores do dashboard.
        </p>
        ${renderNarrativeSection('1. Desempenho Geral', n.desempenhoGeral)}
        ${renderNarrativeSection('2. Principais Destaques', n.principaisDestaques, 'destaques')}
        ${renderNarrativeSection('3. Principais Oportunidades', n.principaisOportunidades, 'oportunidades')}
        ${renderNarrativeSection('4. Evolução do Período', n.evolucaoPeriodo, 'evolucao')}
        <section class="report-narrative-section conclusao">
          <h4>5. Conclusão do Período</h4>
          <p class="report-narrative-text conclusao-text">${escapeHtml(n.conclusaoExecutiva)}</p>
        </section>
      </div>
    `;
  }

  function renderIndividualTrimestralCompare(containerId, trimestralData) {
    const el = $(containerId);
    const { formatNota } = window.VelotaxAnalytics;
    const { meses, tendenciaTrimestral, deltaTrimestral } = trimestralData;

    el.innerHTML = meses
      .map((m) => {
        const deltaClass =
          m.deltaMes == null ? '' : m.deltaMes > 0 ? 'positive' : m.deltaMes < 0 ? 'negative' : 'neutral';
        const deltaLabel =
          m.deltaMes == null
            ? '—'
            : `${m.deltaMes >= 0 ? '+' : ''}${m.deltaMes.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} vs mês ant.`;

        return `
          <article class="trimestral-month-card ${m.isCurrent ? 'current' : ''} ${m.hasData ? '' : 'empty'}">
            <span class="trimestral-month-label">${escapeHtml(m.labelShort)}</span>
            <span class="trimestral-month-score">${m.notaMedia != null ? formatNota(m.notaMedia) : '—'}</span>
            <span class="trimestral-month-meta">${m.hasData ? `${m.monitorias} monitoria(s)` : 'Sem dados'}</span>
            <span class="trimestral-month-delta ${deltaClass}">${deltaLabel}</span>
            ${
              trimestralData.showEquipeRef !== false &&
              m.notaEquipe != null &&
              m.notaMedia != null
                ? `<span class="trimestral-team-ref">Equipe: ${formatNota(m.notaEquipe)}</span>`
                : ''
            }
          </article>
        `;
      })
      .join('') +
      `<p class="timeline-summary trimestral-trend">
        Tendência trimestral:
        <strong class="trend-${tendenciaTrimestral}">${
          tendenciaTrimestral === 'melhoria'
            ? 'Evolução positiva'
            : tendenciaTrimestral === 'queda'
              ? 'Retração no período'
              : 'Desempenho estável'
        }</strong>
      </p>`;
  }

  function renderIndividualTrimestralAnalysis(containerId, trimestralData) {
    const el = $(containerId);

    el.innerHTML = `
      <div class="individual-report trimestral-report narrative-report">
        <section class="report-narrative-section conclusao trimestral-conclusao">
          <h4>Resumo trimestral — conclusão do período</h4>
          <p class="report-narrative-text conclusao-text">${escapeHtml(trimestralData.resumoTrimestral)}</p>
        </section>
      </div>
    `;
  }

  function toggleIndividualMonthlySections(show) {
    $('individualEvolutionSection')?.classList.toggle('hidden', !show);
    $('individualTrimestralSection')?.classList.toggle('hidden', !show);
    $('individualReportSection')?.classList.toggle('hidden', !show);
  }

  function renderIndividualView(colaborador, monthlyData) {
    syncPeriodFromSelect();

    const mes = Number(state.selectedMes);
    const ano = Number(state.selectedAno);
    const { formatNota, formatPct, findColaboradorResumo, getColaboradorMediasMes, buildColaboradorDashboard } =
      window.VelotaxAnalytics;

    if (!colaborador || isNaN(mes) || isNaN(ano)) {
      $('individualHeader').textContent = colaborador || '—';
      $('individualPeriodLabel').textContent = 'Selecione um mês/ano válido';
      toggleIndividualMonthlySections(false);
      return;
    }

    const periodLabel = window.VelotaxAnalytics.formatMonthYear(mes, ano);
    const isMonthClosing = state.individualPeriodo === 'mes';
    const periodoLabel = isMonthClosing ? 'Fechamento do Mês' : `Semana ${state.individualPeriodo}`;

    let notaMedia;
    let conformidade;
    let monitorias;
    let ranking;
    let resumo = null;

    if (isMonthClosing) {
      resumo = findColaboradorResumo(monthlyData.colaboradoresResumo, colaborador);
      if (!resumo) {
        $('individualHeader').textContent = colaborador;
        $('individualPeriodLabel').textContent = `${periodLabel} · Nenhuma monitoria encontrada no mês`;
        $('individualNota').textContent = '-';
        $('individualConformidade').textContent = '-';
        $('individualMonitorias').textContent = '0';
        $('individualRanking').innerHTML = '<p class="empty-state">Sem dados para este colaborador no mês selecionado.</p>';
        toggleIndividualMonthlySections(false);
        return;
      }

      notaMedia = resumo.notaMedia;
      conformidade = resumo.conformidade;
      monitorias = resumo.monitorias;
      ranking = Object.values(resumo.metricStats)
        .filter((m) => m.total > 0)
        .sort((a, b) => a.conformidade - b.conformidade);
      $('individualHeader').textContent = resumo.nome;

      const semanasInfo = [1, 2, 3, 4]
        .map((s) => {
          const v = resumo.mediasSemanais[s];
          const row = resumo.weekMap[s]?.[0];
          const dt = row?.dataLigacao;
          const dtLabel = dt ? dt.toLocaleDateString('pt-BR') : '?';
          return `S${s}: ${v != null ? formatNota(v) : '-'} (${dtLabel})`;
        })
        .join(' · ');
      $('individualWeekBreakdown').textContent = `Notas por semana (Data da Ligação, menor→maior): ${semanasInfo}`;
      $('individualWeekBreakdown').classList.remove('hidden');
    } else {
      const semana = Number(state.individualPeriodo);
      const medias = getColaboradorMediasMes(
        state.allRows,
        mes,
        ano,
        colaborador,
        state.weekMode,
        state.manualWeekMap
      );
      const periodRows = medias.weekMap[semana] || [];
      const data = buildColaboradorDashboard(periodRows);
      notaMedia = medias.mediasSemanais[semana];
      conformidade = data.summary.conformidadeGeral;
      monitorias = periodRows.length;
      ranking = data.ranking;
      $('individualHeader').textContent = colaborador;
      $('individualWeekBreakdown').classList.add('hidden');
    }

    const notaMediaEquipe = monthlyData.notaMediaEquipe;

    $('individualPeriodLabel').textContent = `${periodLabel} · ${periodoLabel} · ${monitorias} monitoria(s)`;
    $('individualNotaLabel').textContent = isMonthClosing
      ? 'Média do Mês — (S1 + S2 + S3 + S4) ÷ 4'
      : `Média da Semana ${state.individualPeriodo} — 1 avaliação`;
    $('individualNota').textContent = formatNota(notaMedia);
    $('individualConformidade').textContent = formatPct(conformidade);
    $('individualMonitorias').textContent = String(monitorias);
    $('individualTeamNota').textContent = formatNota(notaMediaEquipe);
    $('individualMetricsTitle').textContent = `Métricas — ${periodoLabel}`;
    $('individualChartTitle').textContent = `Gráfico de Conformidade — ${periodoLabel}`;

    const diff = notaMedia != null && notaMediaEquipe != null ? notaMedia - notaMediaEquipe : null;
    $('individualVsTeam').textContent =
      isMonthClosing && diff != null
        ? `${diff >= 0 ? '+' : ''}${diff.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} vs equipe`
        : isMonthClosing
          ? '-'
          : 'Comparação vs equipe disponível no fechamento do mês';
    $('individualVsTeam').className =
      isMonthClosing && diff != null
        ? diff >= 0
          ? 'comparison positive'
          : 'comparison negative'
        : 'comparison';

    renderRankingTable('individualRanking', ranking);
    window.VelotaxCharts.renderConformityChart('individualChart', ranking);

    if (isMonthClosing && resumo) {
      const report = window.VelotaxAI.generateIndividualMonthlyReport(resumo, periodLabel);
      const evolucaoMeses = window.VelotaxAnalytics.getColaboradorEvolucaoMeses(
        state.allRows,
        mes,
        ano,
        colaborador,
        3,
        state.weekMode,
        state.manualWeekMap
      );
      const trimestral = window.VelotaxAI.generateIndividualTrimestralAnalysis(evolucaoMeses, resumo.nome);

      toggleIndividualMonthlySections(true);
      renderIndividualTimeline('individualTimeline', report.cronologia, report.tendencia);
      renderIndividualMetricEvolution('individualMetricEvolution', report.evolucaoMetricas);
      renderIndividualMonthlyReport('individualMonthlyReport', report);
      window.VelotaxCharts.renderIndividualScoreChart('individualEvolutionChart', report.cronologia);
      renderIndividualTrimestralCompare('individualTrimestralCompare', trimestral);
      renderIndividualTrimestralAnalysis('individualTrimestralAnalysis', trimestral);
      window.VelotaxCharts.renderIndividualTrimestralChart('individualTrimestralChart', trimestral);
    } else {
      toggleIndividualMonthlySections(false);
    }
  }

  function renderRankingTable(containerId, ranking) {
    const el = $(containerId);
    if (!ranking.length) {
      el.innerHTML = '<p class="empty-state">Sem dados de métricas para o período selecionado.</p>';
      return;
    }

    el.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Métrica</th>
            <th>Acertos</th>
            <th>Erros</th>
            <th>Conformidade</th>
          </tr>
        </thead>
        <tbody>
          ${ranking
            .map(
              (m) => `
            <tr>
              <td>${escapeHtml(m.metric)}</td>
              <td class="text-success">${m.acertos}</td>
              <td class="text-danger">${m.erros}</td>
              <td>
                <div class="conformity-cell">
                  <div class="conformity-bar" style="width: ${m.conformidade}%"></div>
                  <span>${window.VelotaxAnalytics.formatPct(m.conformidade)}</span>
                </div>
              </td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;
  }

  function renderTopOportunidades(containerId, topOportunidades, ranking) {
    const el = $(containerId);
    const errorMap = Object.fromEntries(ranking.map((m) => [m.metric, m.erros]));

    el.innerHTML = topOportunidades.length
      ? `<ol class="opportunity-list">
          ${topOportunidades
            .map(
              (m, i) =>
                `<li><strong>${i + 1}.</strong> ${escapeHtml(m)} <span class="badge">${errorMap[m] || 0} erros</span></li>`
            )
            .join('')}
        </ol>`
      : '<p class="empty-state">Nenhuma oportunidade identificada.</p>';
  }

  function renderMetricAnalysis(containerId, analysis) {
    const el = $(containerId);
    const metrics = Object.keys(analysis);

    if (!metrics.length) {
      el.innerHTML =
        '<p class="empty-state">Nenhuma observação com erro encontrada para análise de padrões.</p>';
      return;
    }

    el.innerHTML = metrics
      .map(
        (metric) => `
      <div class="analysis-block">
        <h4>${escapeHtml(metric)}</h4>
        <p class="analysis-subtitle">Principais oportunidades identificadas:</p>
        <ul>
          ${analysis[metric].map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
        </ul>
      </div>`
      )
      .join('');
  }

  function renderRootCauses(containerId, causes) {
    const el = $(containerId);
    el.innerHTML = causes.length
      ? `<ol class="root-cause-list">${causes.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ol>`
      : '<p class="empty-state">Sem causas raiz identificadas.</p>';
  }

  function renderMetricEvolution(containerId, metricEvolution) {
    const el = $(containerId);
    const { ALL_METRICS } = window.VelotaxMetrics;
    const metricsWithData = ALL_METRICS.filter((m) =>
      Object.values(metricEvolution[m]).some((v) => v != null)
    );

    if (!metricsWithData.length) {
      el.innerHTML = '<p class="empty-state">Sem dados de evolução por métrica.</p>';
      return;
    }

    el.innerHTML = `
      <table class="data-table evolution-table">
        <thead>
          <tr>
            <th>Métrica</th>
            <th>S1</th>
            <th>S2</th>
            <th>S3</th>
            <th>S4</th>
          </tr>
        </thead>
        <tbody>
          ${metricsWithData
            .map((metric) => {
              const weeks = metricEvolution[metric];
              return `<tr>
                <td>${escapeHtml(metric)}</td>
                ${[1, 2, 3, 4]
                  .map((s) => {
                    const val = weeks[`S${s}`];
                    const cls =
                      val == null ? '' : val >= 85 ? 'text-success' : val < 75 ? 'text-danger' : '';
                    return `<td class="${cls}">${val != null ? window.VelotaxAnalytics.formatPct(val) : '-'}</td>`;
                  })
                  .join('')}
              </tr>`;
            })
            .join('')}
        </tbody>
      </table>
    `;
  }

  function renderInsights(insights, executiveInsights) {
    const el = $('insightsContent');
    el.innerHTML = `
      <div class="insight-grid">
        <div class="insight-card">
          <span class="insight-icon">📌</span>
          <h4>Principal oportunidade da semana</h4>
          <p>${escapeHtml(executiveInsights.principalOportunidadeSemana)}</p>
        </div>
        <div class="insight-card">
          <span class="insight-icon">📌</span>
          <h4>Principal oportunidade do mês</h4>
          <p>${escapeHtml(executiveInsights.principalOportunidadeMes)}</p>
        </div>
        <div class="insight-card success-border">
          <span class="insight-icon">📈</span>
          <h4>Métrica com maior evolução</h4>
          <p>${escapeHtml(executiveInsights.metricaMaiorEvolucao)}</p>
        </div>
        <div class="insight-card danger-border">
          <span class="insight-icon">📉</span>
          <h4>Métrica com maior regressão</h4>
          <p>${escapeHtml(executiveInsights.metricaMaiorRegressao)}</p>
        </div>
        <div class="insight-card wide">
          <span class="insight-icon">🎯</span>
          <h4>Principal causa raiz identificada</h4>
          <p>${escapeHtml(executiveInsights.principalCausaRaiz)}</p>
        </div>
        <div class="insight-card wide executive">
          <span class="insight-icon">📋</span>
          <h4>Resumo consolidado</h4>
          <p>${escapeHtml(executiveInsights.resumoExecutivo)}</p>
        </div>
      </div>
    `;
  }

  function refreshDashboard() {
    if (!state.allRows.length) return;

    syncPeriodFromSelect();

    const weekRows = getFilteredWeekRows();
    const weekly = window.VelotaxAnalytics.buildWeeklyDashboard(weekRows, {
      mes: state.selectedMes,
      ano: state.selectedAno,
      semana: state.selectedSemana,
    });

    if (state.selectedColaborador) {
      weekly.summary.notaMedia = window.VelotaxAnalytics.computeWeeklyMedia(weekRows);
    }
    const monthly = window.VelotaxAnalytics.buildMonthlyDashboard(
      state.allRows,
      state.selectedMes,
      state.selectedAno,
      state.weekMode,
      state.manualWeekMap,
      { colaborador: state.selectedColaborador || undefined }
    );

    const monthlyFiltered = { ...monthly, summary: monthly.summary };

    const metricAnalysis = window.VelotaxAI.analyzeByMetric(weekly.observacoesParaAnalise);
    const rootCauses = window.VelotaxAI.analyzeRootCauses(monthly.observacoesParaAnalise);
    const weeklyConclusion = window.VelotaxAI.generateWeeklyConclusion(
      weekly.summary,
      weekly.topOportunidades,
      metricAnalysis
    );
    const monthlyConclusion = window.VelotaxAI.generateMonthlyConclusion(
      monthly.summary,
      monthly.weeklyEvolution,
      rootCauses,
      monthly.metricEvolution
    );

    const insights = window.VelotaxAnalytics.buildInsights(
      state.allRows,
      weekRows,
      state.selectedMes,
      state.selectedAno,
      state.weekMode,
      state.manualWeekMap
    );
    const executiveInsights = window.VelotaxAI.generateExecutiveInsights(
      insights,
      weekly.summary,
      weekly,
      monthly,
      rootCauses,
      weeklyConclusion
    );

    // Semanal
    renderKPIs('weeklyKpis', weekly.summary, { isIndividual: !!state.selectedColaborador });
    renderRankingTable('weeklyRanking', weekly.ranking);
    renderTopOportunidades('topOportunidades', weekly.topOportunidades, weekly.ranking);
    renderMetricAnalysis('metricAnalysis', metricAnalysis);
    $('weeklyConclusion').textContent = weeklyConclusion;

    window.VelotaxCharts.renderConformityChart('conformityChart', weekly.ranking);

    // Mensal
    renderKPIs('monthlyKpis', monthlyFiltered.summary, { isIndividual: !!state.selectedColaborador });
    renderMonthlyClosing('monthlyClosing', monthly.notaMediaEquipe, monthly.colaboradoresResumo);

    const periodLabel = window.VelotaxAnalytics.formatMonthYear(state.selectedMes, state.selectedAno);
    const monthlyChronology = window.VelotaxAI.generateMonthlyChronology(
      state.allRows,
      state.selectedMes,
      state.selectedAno,
      state.weekMode,
      state.manualWeekMap,
      state.selectedColaborador || null,
      periodLabel
    );
    const monthlyTrimestral = window.VelotaxAI.generateMonthlyTrimestralAnalysis(
      state.allRows,
      state.selectedMes,
      state.selectedAno,
      state.weekMode,
      state.manualWeekMap,
      state.selectedColaborador || null
    );

    if (monthlyChronology) {
      const scopeLabel =
        monthlyChronology.scope === 'colaborador' ? monthlyChronology.nome : 'Equipe';
      $('monthlyEvolutionTitle').textContent = `Evolução Mensal — ${scopeLabel}`;
      $('monthlyTrimestralTitle').textContent = `Evolução Trimestral — ${scopeLabel}`;
      $('monthlyEvolutionSection')?.classList.remove('hidden');
      $('monthlyTrimestralSection')?.classList.remove('hidden');
      renderIndividualTimeline('monthlyTimeline', monthlyChronology.cronologia, monthlyChronology.tendencia);
      renderIndividualMetricEvolution('monthlyMetricEvolution', monthlyChronology.evolucaoMetricas);
      window.VelotaxCharts.renderIndividualScoreChart('monthlyEvolutionChart', monthlyChronology.cronologia, {
        label: monthlyChronology.scope === 'colaborador' ? 'Nota da Semana' : 'Nota Média da Semana',
      });
      renderIndividualTrimestralCompare('monthlyTrimestralCompare', monthlyTrimestral);
      renderIndividualTrimestralAnalysis('monthlyTrimestralAnalysis', monthlyTrimestral);
      window.VelotaxCharts.renderIndividualTrimestralChart('monthlyTrimestralChart', monthlyTrimestral);
    } else {
      $('monthlyEvolutionSection')?.classList.add('hidden');
      $('monthlyTrimestralSection')?.classList.add('hidden');
    }

    window.VelotaxCharts.renderWeeklyEvolutionChart('weeklyEvolutionChart', monthly.weeklyEvolution);
    renderMetricEvolution('metricEvolution', monthly.metricEvolution);
    renderRootCauses('rootCauses', rootCauses);
    $('monthlyConclusion').textContent = monthlyConclusion;

    // Individual
    if (state.individualColaborador) {
      renderIndividualView(state.individualColaborador, monthly);
    }

    updateControlsVisibility();

    // Insights
    renderInsights(insights, executiveInsights);

    // Header info
    $('periodLabel').textContent = window.VelotaxAnalytics.formatMonthYear(
      state.selectedMes,
      state.selectedAno
    );
    $('weekLabel').textContent = `Semana ${state.selectedSemana}`;
    $('colaboradorLabel').textContent = state.selectedColaborador || 'Equipe';
  }

  function setupManualWeekAssignment() {
    if (state.weekMode !== 'manual') {
      els.manualWeekPanel.classList.add('hidden');
      return;
    }

    els.manualWeekPanel.classList.remove('hidden');
    const monthRows = window.VelotaxAnalytics.filterRows(state.allRows, {
      mes: state.selectedMes,
      ano: state.selectedAno,
    });

    els.manualWeekPanel.innerHTML = `
      <p class="manual-hint">Atribua manualmente cada monitoria do mês a uma semana (Semana 1 a 4):</p>
      <div class="manual-grid">
        ${monthRows
          .slice(0, 50)
          .map((row) => {
            const current = state.manualWeekMap[row.id] || row.semanaSequencial || row.semanaExplicit || 1;
            return `
            <div class="manual-row">
              <span>#${row.id} — ${row.dataLigacao ? row.dataLigacao.toLocaleDateString('pt-BR') : 'Sem data'}</span>
              <select data-row-id="${row.id}" class="manual-week-select">
                ${[1, 2, 3, 4].map((s) => `<option value="${s}" ${current === s ? 'selected' : ''}>S${s}</option>`).join('')}
              </select>
            </div>`;
          })
          .join('')}
        ${monthRows.length > 50 ? `<p class="manual-hint">Exibindo 50 de ${monthRows.length} registros. Demais registros usam semana automática.</p>` : ''}
      </div>
    `;

    els.manualWeekPanel.querySelectorAll('.manual-week-select').forEach((select) => {
      select.addEventListener('change', (e) => {
        state.manualWeekMap[parseInt(e.target.dataset.rowId, 10)] = parseInt(e.target.value, 10);
        refreshDashboard();
      });
    });
  }

  function bindEvents() {
    els.fileInput.addEventListener('change', (e) => handleFile(e.target.files[0]));

    els.uploadZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      els.uploadZone.classList.add('dragover');
    });
    els.uploadZone.addEventListener('dragleave', () => els.uploadZone.classList.remove('dragover'));
    els.uploadZone.addEventListener('drop', (e) => {
      e.preventDefault();
      els.uploadZone.classList.remove('dragover');
      handleFile(e.dataTransfer.files[0]);
    });
    els.uploadZone.addEventListener('click', () => els.fileInput.click());

    els.periodSelect.addEventListener('change', (e) => {
      const [ano, mes] = e.target.value.split('-').map(Number);
      state.selectedAno = ano;
      state.selectedMes = mes;
      setupColaboradorSelector();
      setupManualWeekAssignment();
      refreshDashboard();
    });

    els.colaboradorSelect.addEventListener('change', (e) => {
      state.selectedColaborador = e.target.value;
      refreshDashboard();
    });

    if (els.individualColaboradorSelect) {
      els.individualColaboradorSelect.addEventListener('change', (e) => {
        state.individualColaborador = e.target.value;
        refreshDashboard();
      });
    }

    if (els.individualPeriodoSelect) {
      els.individualPeriodoSelect.addEventListener('change', (e) => {
        state.individualPeriodo = e.target.value;
        refreshDashboard();
      });
    }

    els.semanaSelect.addEventListener('change', (e) => {
      state.selectedSemana = parseInt(e.target.value, 10);
      refreshDashboard();
    });

    els.weekModeAuto.addEventListener('change', () => {
      state.weekMode = 'sequential';
      setupManualWeekAssignment();
      refreshDashboard();
    });

    els.weekModeCalendar = $('weekModeCalendar');
    if (els.weekModeCalendar) {
      els.weekModeCalendar.addEventListener('change', () => {
        state.weekMode = 'calendar';
        setupManualWeekAssignment();
        refreshDashboard();
      });
    }

    els.weekModeManual.addEventListener('change', () => {
      state.weekMode = 'manual';
      setupManualWeekAssignment();
      refreshDashboard();
    });

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
        btn.classList.add('active');
        $(`tab-${btn.dataset.tab}`).classList.add('active');
        state.activeTab = btn.dataset.tab;
        refreshDashboard();
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initElements();
    bindEvents();
  });
})();
