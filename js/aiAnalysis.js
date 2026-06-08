/** Análise inteligente de observações — padrões operacionais, sem expor indivíduos */

const PATTERN_LIBRARY = {
  'Empatia/Cordialidade': [
    { pattern: /acolhimento|acolher|empat/i, insight: 'Baixa demonstração de acolhimento durante o atendimento.' },
    { pattern: /valida(ç|c)(ã|a)o|validar|compreens(ã|a)o/i, insight: 'Pouca validação da situação relatada pelo cliente.' },
    { pattern: /objetiv|frio|mec(â|a)nic|robotic/i, insight: 'Interações excessivamente objetivas em cenários de maior sensibilidade.' },
    { pattern: /cordial|empat|humaniz/i, insight: 'Oportunidade de reforçar cordialidade e humanização no contato.' },
    { pattern: /tom|postura|educa(ç|c)(ã|a)o/i, insight: 'Ajuste necessário no tom e na postura de comunicação.' },
  ],
  'Escuta Ativa': [
    { pattern: /aprofund|investig|pergunt|question|pouca investig|cen[aá]rio|solu(ç|c)(ã|a)o/i, insight: 'Aprofundamento insuficiente do cenário apresentado pelo cliente.' },
    { pattern: /confirm|validar inform|checar|verificar/i, insight: 'Validação e confirmação insuficientes das informações recebidas.' },
    { pattern: /interromp|n(ã|a)o ouvi|n(ã|a)o escut/i, insight: 'Escuta ativa comprometida durante o diálogo.' },
    { pattern: /detalh|complement|context/i, insight: 'Aprofundamento insuficiente do cenário apresentado pelo cliente.' },
  ],
  'Clareza/Objetividade': [
    { pattern: /confus|confuso|n(ã|a)o entend|d(ú|u)vida/i, insight: 'Comunicação gerando dúvidas ou confusão ao cliente.' },
    { pattern: /objetiv|clar|diret/i, insight: 'Oportunidade de maior clareza e objetividade nas orientações.' },
    { pattern: /explic|orient|inform/i, insight: 'Explicações incompletas ou pouco estruturadas.' },
  ],
  'Resolução Questão': [
    { pattern: /n(ã|a)o resolv|sem solu(ç|c)(ã|a)o|pendente|n(ã|a)o solucion/i, insight: 'Demanda do cliente não resolvida de forma satisfatória.' },
    { pattern: /retorno|follow|acompanh/i, insight: 'Falta de acompanhamento até a resolução efetiva.' },
    { pattern: /transfer|escalon|encaminh/i, insight: 'Encaminhamento ou escalonamento inadequado da demanda.' },
  ],
  'Saudação Adequada': [
    { pattern: /sauda(ç|c)(ã|a)o|apresent|identific/i, insight: 'Saudação ou identificação profissional inadequada.' },
    { pattern: /inicio|abertura|come(ç|c)o/i, insight: 'Abertura do atendimento não conforme ao padrão esperado.' },
  ],
  'Registro do Atendimento': [
    { pattern: /registr|document|anot/i, insight: 'Registro incompleto ou ausente no sistema.' },
    { pattern: /ticket|chamado|hist(ó|o)ric/i, insight: 'Inconsistências no registro do ticket ou histórico.' },
  ],
  'Direcionou Pesquisa': [
    { pattern: /pesquis|nps|csat|avalia(ç|c)(ã|a)o/i, insight: 'Oportunidade de direcionamento para pesquisa de satisfação.' },
    { pattern: /feedback|satisf/i, insight: 'Ausência de convite para feedback do cliente.' },
  ],
  'Não Consultou Bot': [
    { pattern: /bot|automa(ç|c)(ã|a)o|base de conhecimento|kb/i, insight: 'Consulta insuficiente à base de conhecimento ou automações.' },
  ],
  'Inconformidade no Ticket': [
    { pattern: /ticket|chamado|classifica(ç|c)(ã|a)o|categoria/i, insight: 'Inconformidade na classificação ou preenchimento do ticket.' },
    { pattern: /campos?|informa(ç|c)(õ|o)es/i, insight: 'Campos obrigatórios ou informações críticas omitidas.' },
  ],
  'Procedimento Incorreto': [
    { pattern: /procedimento|processo|fluxo|script/i, insight: 'Desvio do procedimento ou fluxo operacional padrão.' },
    { pattern: /protocolo|norma|pol(í|i)tica/i, insight: 'Não conformidade com protocolos estabelecidos.' },
  ],
  'Encerramento Brusco': [
    { pattern: /encerr|finaliz|deslig|brusc|abrupt/i, insight: 'Encerramento abrupto ou sem validação final com o cliente.' },
    { pattern: /despedida|agrade|fechamento/i, insight: 'Fechamento do atendimento sem despedida adequada.' },
  ],
};

const ROOT_CAUSE_PATTERNS = [
  { pattern: /aprofund|investig|detalh|context/i, cause: 'Falta de aprofundamento do cenário do cliente.' },
  { pattern: /orient|explic|inform|instru/i, cause: 'Orientações incompletas ou insuficientes.' },
  { pattern: /personal|empat|acolh|humaniz/i, cause: 'Falta de personalização e acolhimento.' },
  { pattern: /valid|confirm|checar|verificar/i, cause: 'Baixa validação das informações recebidas.' },
  { pattern: /omit|falt|n(ã|a)o inform|n(ã|a)o passou/i, cause: 'Omissão de informações importantes.' },
  { pattern: /registr|document|ticket|chamado/i, cause: 'Falhas no registro e documentação do atendimento.' },
  { pattern: /procedimento|processo|fluxo|protocolo/i, cause: 'Desvios de procedimento operacional.' },
  { pattern: /encerr|finaliz|despedida/i, cause: 'Encerramento inadequado do atendimento.' },
  { pattern: /bot|base de conhecimento|kb/i, cause: 'Subutilização de recursos de autoatendimento e base.' },
  { pattern: /resolv|solu(ç|c)(ã|a)o|pendente/i, cause: 'Resolução insatisfatória da demanda do cliente.' },
];

function countPatternMatches(text, patterns) {
  const counts = new Map();
  for (const { pattern, insight, cause } of patterns) {
    if (pattern.test(text)) {
      const key = insight || cause;
      counts.set(key, (counts.get(key) || 0) + 1);
    }
  }
  return counts;
}

function analyzeByMetric(observacoesData) {
  const byMetric = {};

  for (const { observacao, erros } of observacoesData) {
    if (!observacao) continue;

    for (const metric of erros) {
      if (!byMetric[metric]) byMetric[metric] = new Map();
      const patterns = PATTERN_LIBRARY[metric] || [];
      const matches = countPatternMatches(observacao, patterns);

      for (const [insight, count] of matches) {
        byMetric[metric].set(insight, (byMetric[metric].get(insight) || 0) + count);
      }

      if (matches.size === 0 && patterns.length > 0) {
        const fallback = `Desvios recorrentes identificados na métrica ${metric}.`;
        byMetric[metric].set(fallback, (byMetric[metric].get(fallback) || 0) + 1);
      }
    }
  }

  const result = {};
  for (const [metric, insightMap] of Object.entries(byMetric)) {
    result[metric] = [...insightMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([text]) => text);
  }

  return result;
}

function analyzeRootCauses(observacoesData, limit = 5) {
  const counts = new Map();

  for (const { observacao } of observacoesData) {
    if (!observacao) continue;
    const matches = countPatternMatches(observacao, ROOT_CAUSE_PATTERNS);
    for (const [cause, count] of matches) {
      counts.set(cause, (counts.get(cause) || 0) + count);
    }
  }

  if (counts.size === 0) {
    return ['Padrões operacionais requerem monitoramento contínuo para consolidação de causas raiz.'];
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([cause]) => cause);
}

function generateWeeklyConclusion(summary, topOportunidades, metricAnalysis) {
  const lines = [];
  const { monitoriasRealizadas, conformidadeGeral } = summary;

  lines.push(
    `Foram realizadas ${monitoriasRealizadas} monitorias na semana, resultando em conformidade geral de ${conformidadeGeral.toLocaleString('pt-BR', { minimumFractionDigits: 1 })}%.`
  );

  if (topOportunidades.length >= 2) {
    const top2Errors = topOportunidades.slice(0, 2);
    const totalErrosTop = topOportunidades.slice(0, 2).reduce((acc, m) => {
      return acc;
    }, 0);

    lines.push(
      `As principais oportunidades identificadas concentram-se nas métricas de ${topOportunidades[0]} e ${topOportunidades[1] || 'demais indicadores'}, representando os maiores volumes de desvio da semana.`
    );
  } else if (topOportunidades.length === 1) {
    lines.push(
      `A principal oportunidade identificada concentra-se na métrica de ${topOportunidades[0]}.`
    );
  }

  const analysisKeys = Object.keys(metricAnalysis);
  if (analysisKeys.length > 0) {
    const firstMetric = analysisKeys[0];
    const insights = metricAnalysis[firstMetric];
    if (insights?.length) {
      lines.push(
        `A análise das observações aponta predominância de falhas relacionadas a ${insights[0].replace(/\.$/, '').toLowerCase()}.`
      );
    }
  }

  if (conformidadeGeral >= 90) {
    lines.push('A operação mantém patamar elevado de conformidade, com oportunidades pontuais de refinamento.');
  } else if (conformidadeGeral >= 80) {
    lines.push('Recomenda-se ação corretiva focada nas métricas de menor conformidade para recuperação do patamar operacional.');
  } else {
    lines.push('Situação requer atenção imediata da liderança, com plano de ação estruturado nas métricas críticas.');
  }

  return lines.slice(0, 5).join(' ');
}

function generateMonthlyConclusion(summary, weeklyEvolution, rootCauses, metricEvolution) {
  const lines = [];
  const { monitoriasRealizadas, conformidadeGeral } = summary;

  const validWeeks = weeklyEvolution.filter((w) => w.monitorias > 0);
  let tendencia = 'estável';
  if (validWeeks.length >= 2) {
    const first = validWeeks[0].conformidade;
    const last = validWeeks[validWeeks.length - 1].conformidade;
    const delta = last - first;
    if (delta > 2) tendencia = 'de melhoria';
    else if (delta < -2) tendencia = 'de queda';
  }

  lines.push(
    `No período analisado, foram consolidadas ${monitoriasRealizadas} monitorias com conformidade geral de ${conformidadeGeral.toLocaleString('pt-BR', { minimumFractionDigits: 1 })}%.`
  );

  lines.push(`A tendência operacional do mês é ${tendencia}, com evolução semanal ${validWeeks.length >= 2 ? `de ${validWeeks[0].conformidade.toLocaleString('pt-BR')}% para ${validWeeks[validWeeks.length - 1].conformidade.toLocaleString('pt-BR')}%` : 'em consolidação'}.`);

  if (rootCauses.length > 0) {
    lines.push(`As principais causas raiz identificadas incluem: ${rootCauses.slice(0, 2).join(' e ').toLowerCase()}.`);
  }

  const metricsWithData = Object.entries(metricEvolution).filter(([, weeks]) =>
    Object.values(weeks).some((v) => v != null)
  );

  if (metricsWithData.length > 0) {
    const worst = metricsWithData
      .map(([metric, weeks]) => {
        const vals = Object.values(weeks).filter((v) => v != null);
        return { metric, avg: vals.reduce((a, b) => a + b, 0) / vals.length };
      })
      .sort((a, b) => a.avg - b.avg)[0];

    lines.push(`Principal risco operacional: ${worst.metric}, com conformidade média de ${worst.avg.toLocaleString('pt-BR', { minimumFractionDigits: 1 })}%.`);
  }

  if (tendencia === 'de melhoria') {
    lines.push('Oportunidade de consolidar ganhos com ações de reforço nas métricas que ainda apresentam desvios.');
  } else if (tendencia === 'de queda') {
    lines.push('Recomenda-se plano de recuperação imediato, com foco nas causas raiz e acompanhamento semanal.');
  } else {
    lines.push('Manter ritmo de monitorias e ações corretivas direcionadas para sustentar o patamar atual.');
  }

  return lines.slice(0, 8).join(' ');
}

function generateExecutiveInsights(insights, summary, weeklyData, monthlyData, rootCauses, weeklyConclusion) {
  const { principalOportunidadeSemana, principalOportunidadeMes, metricaMaiorEvolucao, metricaMaiorRegressao } = insights;

  return {
    principalOportunidadeSemana: principalOportunidadeSemana !== '-'
      ? `Reforço imediato em ${principalOportunidadeSemana}, principal vetor de desvio da semana atual.`
      : 'Sem desvios significativos identificados na semana.',
    principalOportunidadeMes: principalOportunidadeMes !== '-'
      ? `${principalOportunidadeMes} concentra o maior volume de erros no mês — priorizar ação corretiva estruturada.`
      : 'Operação com conformidade consistente no mês analisado.',
    metricaMaiorEvolucao: metricaMaiorEvolucao.delta > 0
      ? `${metricaMaiorEvolucao.metric} (+${metricaMaiorEvolucao.delta.toLocaleString('pt-BR', { minimumFractionDigits: 1 })} p.p.) — evolução positiva a ser replicada.`
      : 'Dados insuficientes para identificar evolução significativa.',
    metricaMaiorRegressao: metricaMaiorRegressao.delta < 0
      ? `${metricaMaiorRegressao.metric} (${metricaMaiorRegressao.delta.toLocaleString('pt-BR', { minimumFractionDigits: 1 })} p.p.) — requer atenção prioritária da gestão.`
      : 'Nenhuma regressão significativa identificada no período.',
    principalCausaRaiz: rootCauses[0] || 'Consolidar análise com maior volume de observações.',
    resumoExecutivo: weeklyConclusion,
  };
}

const POSITIVE_PATTERNS = [
  { pattern: /cordial|empat|acolh|humaniz/i, insight: 'Boa demonstração de cordialidade e acolhimento na condução do contato.' },
  { pattern: /clar|objetiv|did[aá]tic/i, insight: 'Comunicação clara e objetiva na condução das orientações.' },
  { pattern: /escuta|aten(ç|c)(ã|a)o|ouviu/i, insight: 'Escuta ativa e atenção adequada ao relato do cliente.' },
  { pattern: /registr|document|ticket/i, insight: 'Registro e documentação conduzidos conforme o procedimento.' },
  { pattern: /procedimento|protocolo|conforme|ader[eê]ncia/i, insight: 'Aderência consistente aos procedimentos na condução do atendimento.' },
  { pattern: /condu(ç|c)(ã|a)o|conduziu|postura|tom/i, insight: 'Condução do atendimento adequada, com postura profissional.' },
  { pattern: /valid|confirm|investig|aprofund/i, insight: 'Boa condução investigativa, com validação das informações.' },
  { pattern: /sem ressalva|sem desvio|conforme padr/i, insight: 'Condução sem ressalvas operacionais na monitoria.' },
];

const ELOGIO_PATTERNS = [
  { pattern: /excelente|exemplar|destaque|parab/i, elogio: 'Desempenho destacado na condução do atendimento, reconhecido pelo monitor.' },
  { pattern: /boa condu(ç|c)(ã|a)o|condução adequada|conduziu bem/i, elogio: 'Boa condução do atendimento ao longo do contato.' },
  { pattern: /evolu(ç|c)(ã|a)o|melhora|progresso|consistente/i, elogio: 'Evolução perceptível na condução do atendimento.' },
  { pattern: /manter const[aâ]ncia|manter o padr[aã]o|manter o n[ií]vel/i, elogio: 'Condução consistente — manter o padrão observado.' },
];

const CRITICAL_CONDUCAO_METRICS = [
  'Procedimento Incorreto',
  'Encerramento Brusco',
  'Inconformidade no Ticket',
  'Registro do Atendimento',
];

function analyzePositiveObservations(observacoesTextos) {
  const counts = new Map();
  for (const texto of observacoesTextos) {
    if (!texto) continue;
    for (const { pattern, insight } of POSITIVE_PATTERNS) {
      if (pattern.test(texto)) {
        counts.set(insight, (counts.get(insight) || 0) + 1);
      }
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([text]) => text);
}

function extractElogiosFromObservations(cronologia) {
  const elogios = [];
  const seen = new Set();

  for (const item of cronologia) {
    if (!item.hasData || !item.observacao) continue;

    for (const { pattern, elogio } of ELOGIO_PATTERNS) {
      if (!pattern.test(item.observacao)) continue;
      const key = `${item.semana}-${elogio.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      elogios.push({
        semana: item.semana,
        texto: elogio,
        observacao: item.observacao,
      });
    }
  }

  return elogios.slice(0, 6);
}

function extractPontosFortesConducao(cronologia) {
  const pontosFortes = [];
  const seen = new Set();

  function pushUnique(text) {
    const key = text.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    pontosFortes.push(text);
  }

  for (const item of cronologia) {
    if (!item.hasData || !item.observacao) continue;

    const positives = analyzePositiveObservations([item.observacao]);
    positives.forEach((p) => pushUnique(`Semana ${item.semana}: ${p}`));

    if (item.erros.length === 0 && item.observacao && !ELOGIO_PATTERNS.some(({ pattern }) => pattern.test(item.observacao))) {
      const excerpt =
        item.observacao.length > 120 ? `${item.observacao.slice(0, 117).trim()}…` : item.observacao;
      pushUnique(`Semana ${item.semana}: ${excerpt}`);
    }
  }

  return pontosFortes.slice(0, 8);
}

function extractFalhasConducao(cronologia) {
  const falhas = [];
  const seen = new Set();

  for (const item of cronologia) {
    if (!item.hasData || !item.observacao || !item.erros.length) continue;

    const analysis = analyzeByMetric([{ observacao: item.observacao, erros: item.erros }]);

    for (const metric of item.erros) {
      const descricoes = analysis[metric]?.length
        ? analysis[metric]
        : [`Desvio na condução do atendimento em ${metric}, conforme observação do monitor.`];

      for (const descricao of descricoes) {
        const key = `${item.semana}-${metric}-${descricao}`.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        falhas.push({
          semana: item.semana,
          metrica: metric,
          descricao,
        });
      }
    }
  }

  return falhas.slice(0, 10);
}

function buildApontamentosConducao(falhas, insightsMelhoria, periodoLabel = 'mês vigente') {
  const apontamentos = [];
  const seen = new Set();
  const mesRef = periodoLabel;

  function pushApontamento(texto, prioridade = 'media', tipo = 'reincidência') {
    const key = texto.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    apontamentos.push({ texto, prioridade, tipo, periodo: mesRef });
  }

  const metricCounts = new Map();
  falhas.forEach((f) => {
    metricCounts.set(f.metrica, (metricCounts.get(f.metrica) || 0) + 1);
  });

  for (const [metrica, count] of [...metricCounts.entries()].sort((a, b) => b[1] - a[1])) {
    if (count >= 2) {
      pushApontamento(
        `[${mesRef}] Reincidência na condução em ${metrica} (${count} monitoria(s) no mês). Necessário plano de correção e acompanhamento.`,
        'alta',
        'reincidência'
      );
    } else if (CRITICAL_CONDUCAO_METRICS.includes(metrica)) {
      pushApontamento(
        `[${mesRef}] Apontamento em ${metrica}: desvio crítico na condução identificado pelo monitor neste mês.`,
        'alta',
        'crítico'
      );
    }
  }

  for (const insight of insightsMelhoria.filter((i) => i.recorrente)) {
    const metrica = insight.metricas?.[0] || 'métrica';
    pushApontamento(
      `[${mesRef}] Padrão reincidente na condução (${metrica}): ${insight.apontamentosLista?.[0] || insight.apontamentoMonitor}`,
      insight.prioridade || 'alta',
      'padrão'
    );
  }

  return apontamentos.slice(0, 5);
}

/** Evolução semanal de acertos e erros por métrica a partir da cronologia S1–S4 */
function buildMetricEvolutionFromCronologia(cronologia) {
  const { ALL_METRICS } = window.VelotaxMetrics;
  const porMetrica = [];
  const desvios = [];
  const melhorias = [];
  const regressoes = [];
  const semDesvio = [];

  for (const metric of ALL_METRICS) {
    const semanas = {};
    const resultados = [];

    for (let s = 1; s <= 4; s++) {
      const item = cronologia[s - 1];
      if (!item?.hasData) {
        semanas[`S${s}`] = null;
        continue;
      }
      const result = item.erros.includes(metric)
        ? 'erro'
        : item.acertos.includes(metric)
          ? 'acerto'
          : null;
      semanas[`S${s}`] = result;
      if (result) resultados.push({ semana: s, result });
    }

    if (!resultados.length) continue;

    const errosSemanas = resultados.filter((r) => r.result === 'erro').map((r) => r.semana);
    const acertosSemanas = resultados.filter((r) => r.result === 'acerto').map((r) => r.semana);
    const entry = {
      metric,
      semanas,
      errosSemanas,
      acertosSemanas,
      totalErros: errosSemanas.length,
      totalAcertos: acertosSemanas.length,
    };
    porMetrica.push(entry);

    if (errosSemanas.length) {
      desvios.push({
        metric,
        semanas: errosSemanas,
        recorrente: errosSemanas.length >= 2,
        texto: `${metric}: desvio na(s) semana(s) ${errosSemanas.map((s) => `S${s}`).join(', ')}.`,
      });
    } else {
      semDesvio.push({
        metric,
        texto: `${metric}: acerto em todas as monitorias do mês (${acertosSemanas.map((s) => `S${s}`).join(', ')}).`,
      });
    }

    const ultimo = resultados[resultados.length - 1];
    const primeiroErro = errosSemanas.length ? Math.min(...errosSemanas) : null;

    if (errosSemanas.length && ultimo.result === 'acerto' && primeiroErro < ultimo.semana) {
      melhorias.push({
        metric,
        semanasErro: errosSemanas,
        semanaRecuperacao: ultimo.semana,
        texto: `${metric}: melhoria — desvio em ${errosSemanas.map((s) => `S${s}`).join(', ')}, acerto recuperado até S${ultimo.semana}.`,
      });
    }

    for (let i = 1; i < resultados.length; i++) {
      if (resultados[i - 1].result === 'acerto' && resultados[i].result === 'erro') {
        regressoes.push({
          metric,
          deSemana: resultados[i - 1].semana,
          paraSemana: resultados[i].semana,
          texto: `${metric}: regressão de acerto (S${resultados[i - 1].semana}) para desvio (S${resultados[i].semana}).`,
        });
        break;
      }
    }
  }

  const partes = [];
  if (desvios.length) {
    partes.push(
      `${desvios.length} métrica(s) com desvio no mês${desvios.filter((d) => d.recorrente).length ? ` (${desvios.filter((d) => d.recorrente).length} reincidente(s))` : ''}.`
    );
  }
  if (melhorias.length) {
    partes.push(`${melhorias.length} métrica(s) com melhoria entre as semanas do mês.`);
  }
  if (semDesvio.length) {
    partes.push(`${semDesvio.length} métrica(s) sem desvio em todas as monitorias.`);
  }
  if (regressoes.length) {
    partes.push(`${regressoes.length} métrica(s) com regressão semanal.`);
  }
  if (!partes.length) {
    partes.push('Sem monitorias suficientes para consolidar evolução por métrica.');
  }

  return {
    porMetrica,
    desvios,
    melhorias,
    regressoes,
    semDesvio,
    sinteseEvolucao: partes.join(' '),
  };
}

/** Evolução semanal de acertos e erros por métrica no mês selecionado */
function buildIndividualMetricEvolution(resumo) {
  return buildMetricEvolutionFromCronologia(buildCronologiaSemanal(resumo));
}

function buildTeamMetricEvolution(allRows, mes, ano, weekMode, manualWeekMap, colaborador = null) {
  const cronologia = window.VelotaxAnalytics.buildTeamCronologiaSemanal(
    allRows,
    mes,
    ano,
    weekMode,
    manualWeekMap,
    colaborador
  );
  return buildMetricEvolutionFromCronologia(cronologia);
}

const ACTION_RECOMMENDATIONS = {
  'Empatia/Cordialidade': [
    { pattern: /acolhimento|acolher|empat/i, action: 'Validar a emoção do cliente antes de orientar e usar frases de acolhimento no início do contato.' },
    { pattern: /valida(ç|c)(ã|a)o|compreens(ã|a)o/i, action: 'Demonstrar compreensão do relato do cliente antes de apresentar a solução.' },
    { pattern: /cordial|humaniz|tom|postura/i, action: 'Revisar tom de voz e postura para reforçar cordialidade sem perder clareza.' },
  ],
  'Escuta Ativa': [
    { pattern: /aprofund|investig|detalh|context/i, action: 'Fazer perguntas abertas para entender o cenário completo antes de concluir.' },
    { pattern: /confirm|validar inform|checar|verificar/i, action: 'Confirmar dados e entendimento do cliente antes de encerrar.' },
    { pattern: /interromp|n(ã|a)o ouvi|n(ã|a)o escut/i, action: 'Evitar interrupções e resumir o entendimento antes de responder.' },
  ],
  'Clareza/Objetividade': [
    { pattern: /confus|d(ú|u)vida|n(ã|a)o entend/i, action: 'Estruturar explicações em etapas curtas e confirmar compreensão.' },
    { pattern: /explic|orient|inform|objetiv|clar/i, action: 'Usar linguagem simples e revisar se todas as informações foram repassadas.' },
  ],
  'Resolução Questão': [
    { pattern: /n(ã|a)o resolv|sem solu(ç|c)(ã|a)o|pendente/i, action: 'Garantir fechamento completo da demanda com próximos passos claros.' },
    { pattern: /transfer|escalon|encaminh/i, action: 'Escalonar somente após esgotar as possibilidades de solução na linha.' },
  ],
  'Saudação Adequada': [
    { pattern: /sauda(ç|c)(ã|a)o|apresent|identific|abertura/i, action: 'Padronizar abertura com identificação e saudação cordial.' },
  ],
  'Registro do Atendimento': [
    { pattern: /registr|document|anot|ticket|chamado/i, action: 'Revisar checklist de registro antes de encerrar o atendimento.' },
  ],
  'Direcionou Pesquisa': [
    { pattern: /pesquis|nps|csat|feedback|satisf/i, action: 'Incluir convite para pesquisa de satisfação ao final do atendimento.' },
  ],
  'Não Consultou Bot': [
    { pattern: /bot|automa(ç|c)(ã|a)o|base de conhecimento|kb/i, action: 'Consultar base de conhecimento antes de responder.' },
  ],
  'Inconformidade no Ticket': [
    { pattern: /ticket|chamado|classifica(ç|c)(ã|a)o|campos?/i, action: 'Conferir classificação e campos obrigatórios do ticket.' },
  ],
  'Procedimento Incorreto': [
    { pattern: /procedimento|processo|fluxo|script|protocolo/i, action: 'Revisar fluxo operacional e seguir o procedimento padrão.' },
  ],
  'Encerramento Brusco': [
    { pattern: /encerr|finaliz|deslig|brusc|despedida|fechamento/i, action: 'Validar dúvidas finais, agradecer e encerrar com despedida cordial.' },
  ],
};

function getRecommendationForMetric(metric, apontamentoText = '') {
  const actions = ACTION_RECOMMENDATIONS[metric] || [];
  const text = String(apontamentoText);
  for (const { pattern, action } of actions) {
    if (pattern.test(text)) return action;
  }
  return actions[0]?.action || `Reforçar práticas de ${metric} conforme régua de monitoria.`;
}

/**
 * Consolida gaps de melhoria no fechamento do período (mês ou trimestre).
 * Usa a mesma lógica do projeto: analyzeByMetric apenas sobre observações
 * vinculadas às métricas com desvio registrado na monitoria.
 */
function buildConsolidatedImprovementGaps(entries, options = {}) {
  const { periodoLabel = 'Fechamento do mês', metricStats = {}, limit = 8 } = options;

  const errorCounts = new Map();
  entries.forEach((entry) => {
    (entry.erros || []).forEach((metric) => {
      errorCounts.set(metric, (errorCounts.get(metric) || 0) + 1);
    });
  });

  Object.values(metricStats).forEach((m) => {
    if (m.erros > 0) {
      errorCounts.set(m.metric, Math.max(errorCounts.get(m.metric) || 0, m.erros));
    }
  });

  if (!errorCounts.size) {
    return {
      insightsMelhoria: [],
      sinteseMelhoria: 'Nenhum desvio de métrica registrado no período — sem gaps de melhoria identificados.',
    };
  }

  const observacoesParaAnalise = entries
    .filter((e) => e.erros?.length > 0 && e.observacao)
    .map((e) => ({ observacao: e.observacao, erros: e.erros }));

  const analysisByMetric = analyzeByMetric(observacoesParaAnalise);

  const insights = [];
  const metricsOrdered = [...errorCounts.entries()].sort((a, b) => b[1] - a[1]);

  for (const [metric, ocorrencias] of metricsOrdered) {
    const apontamentos = analysisByMetric[metric] || [];
    const stat = metricStats[metric];
    const conformidadeLabel =
      stat?.conformidade != null
        ? ` Conformidade no período: ${stat.conformidade.toLocaleString('pt-BR', { minimumFractionDigits: 1 })}%.`
        : '';

    if (apontamentos.length) {
      insights.push({
        contexto: periodoLabel,
        metricas: [metric],
        apontamentoMonitor: apontamentos.join(' '),
        apontamentosLista: apontamentos,
        recomendacao: getRecommendationForMetric(metric, apontamentos.join(' ')),
        ocorrencias,
        recorrente: ocorrencias > 1,
        prioridade: ocorrencias > 1 ? 'alta' : 'media',
      });
    } else {
      insights.push({
        contexto: periodoLabel,
        metricas: [metric],
        apontamentoMonitor: `Desvio registrado na monitoria em ${ocorrencias} avaliação(ões) do período.${conformidadeLabel}`,
        apontamentosLista: [],
        recomendacao: getRecommendationForMetric(metric, metric),
        ocorrencias,
        recorrente: ocorrencias > 1,
        prioridade: ocorrencias > 1 ? 'alta' : 'media',
      });
    }
  }

  insights.sort((a, b) => b.ocorrencias - a.ocorrencias || (b.recorrente ? 1 : 0) - (a.recorrente ? 1 : 0));

  const recorrentes = insights.filter((i) => i.recorrente).length;
  const sinteseMelhoria =
    recorrentes > 0
      ? `${insights.length} gap(s) consolidado(s) no ${periodoLabel.toLowerCase()}, com ${recorrentes} métrica(s) reincidente(s) nas monitorias.`
      : `${insights.length} gap(s) consolidado(s) no ${periodoLabel.toLowerCase()}, com base nos desvios registrados nas monitorias.`;

  return {
    insightsMelhoria: insights.slice(0, limit),
    sinteseMelhoria,
  };
}

function formatInsightAsText(insight) {
  const metricaLabel = insight.metricas?.length ? `[${insight.metricas.join(', ')}] ` : '';
  const recorrenteLabel = insight.recorrente ? ' (reincidente no período)' : '';
  return `${metricaLabel}${insight.contexto}: ${insight.apontamentoMonitor} → ${insight.recomendacao}${recorrenteLabel}`;
}

function buildCronologiaSemanal(resumo) {
  const { weekMap, mediasSemanais } = resumo;
  const cronologia = [];

  for (let s = 1; s <= 4; s++) {
    const weekRows = weekMap[s] || [];
    const row = weekRows[0] || null;
    const erros = row
      ? Object.entries(row.metricResults || {})
          .filter(([, v]) => v === 'erro')
          .map(([m]) => m)
      : [];
    const acertos = row
      ? Object.entries(row.metricResults || {})
          .filter(([, v]) => v === 'acerto')
          .map(([m]) => m)
      : [];

    cronologia.push({
      semana: s,
      label: `Semana ${s}`,
      nota: mediasSemanais[s] ?? null,
      data: row?.dataLigacao || null,
      observacao: row?.observacoes || '',
      erros,
      acertos,
      hasData: !!row,
    });
  }

  return cronologia;
}

function computeTendenciaNotas(notas) {
  if (notas.length < 2) return { tendencia: 'estável', delta: 0 };
  const delta = Math.round((notas[notas.length - 1] - notas[0]) * 10) / 10;
  if (delta > 2) return { tendencia: 'melhoria', delta };
  if (delta < -2) return { tendencia: 'queda', delta };
  return { tendencia: 'estável', delta };
}

/** Temas agrupados — observações semelhantes consolidadas em um único comportamento */
const GROUPED_OBSERVATION_THEMES = [
  {
    tema: 'Aprofundamento insuficiente do cenário apresentado pelo cliente.',
    patterns: [
      /n(ã|a)o aprofund|aprofundamento|pouca investig|investiga(ç|c)(ã|a)o insuficiente|pouca investiga/i,
      /cen[aá]rio do cliente|antes da orienta|diretamente para a solu|seguiu diretamente/i,
      /baixo aprofundamento|aus[eê]ncia de investiga/i,
    ],
    metrics: ['Escuta Ativa'],
    tipo: 'oportunidade',
  },
  {
    tema: 'Validação e confirmação insuficientes das informações recebidas.',
    patterns: [/confirm|validar inform|checar|verificar|valida(ç|c)(ã|a)o insuficiente/i],
    metrics: ['Escuta Ativa'],
    tipo: 'oportunidade',
  },
  {
    tema: 'Escuta ativa comprometida durante o diálogo.',
    patterns: [/interromp|n(ã|a)o ouvi|n(ã|a)o escut|escuta insuficiente/i],
    metrics: ['Escuta Ativa'],
    tipo: 'oportunidade',
  },
  {
    tema: 'Oportunidade de reforço na cordialidade e humanização do contato.',
    patterns: [/acolhimento|acolher|empat|cordial|humaniz|tom|postura/i, /frio|mec(â|a)nic|robotic/i],
    metrics: ['Empatia/Cordialidade'],
    tipo: 'oportunidade',
  },
  {
    tema: 'Comunicação que gera dúvidas ou exige maior clareza nas orientações.',
    patterns: [/confus|confuso|n(ã|a)o entend|d(ú|u)vida|explica(ç|c)(õ|o)es incompletas/i],
    metrics: ['Clareza/Objetividade'],
    tipo: 'oportunidade',
  },
  {
    tema: 'Condução da resolução com lacunas no fechamento da demanda.',
    patterns: [/n(ã|a)o resolv|sem solu(ç|c)(ã|a)o|pendente|retorno|acompanh|transfer|escalon/i],
    metrics: ['Resolução Questão'],
    tipo: 'oportunidade',
  },
  {
    tema: 'Desvio na abertura ou identificação profissional do atendimento.',
    patterns: [/sauda(ç|c)(ã|a)o|apresent|identific|abertura|inicio|come(ç|c)o/i],
    metrics: ['Saudação Adequada'],
    tipo: 'oportunidade',
  },
  {
    tema: 'Registro ou documentação do atendimento com inconsistências.',
    patterns: [/registr|document|anot|ticket|chamado|hist(ó|o)ric/i],
    metrics: ['Registro do Atendimento', 'Inconformidade no Ticket'],
    tipo: 'oportunidade',
  },
  {
    tema: 'Desvio nos procedimentos ou fluxos operacionais de atendimento.',
    patterns: [/procedimento|processo|fluxo|script|protocolo|norma|pol(í|i)tica/i],
    metrics: ['Procedimento Incorreto'],
    tipo: 'oportunidade',
  },
  {
    tema: 'Encerramento do contato sem validação ou despedida adequada.',
    patterns: [/encerr|finaliz|deslig|brusc|abrupt|despedida|fechamento/i],
    metrics: ['Encerramento Brusco'],
    tipo: 'oportunidade',
  },
  {
    tema: 'Cordialidade e acolhimento consistentes na condução do contato.',
    patterns: [/cordial|empat|acolh|humaniz|postura profissional/i],
    metrics: ['Empatia/Cordialidade'],
    tipo: 'destaque',
  },
  {
    tema: 'Clareza e assertividade nas orientações prestadas ao cliente.',
    patterns: [/clar|objetiv|did[aá]tic|seguran|assertiv|boas orienta/i],
    metrics: ['Clareza/Objetividade', 'Resolução Questão'],
    tipo: 'destaque',
  },
  {
    tema: 'Escuta ativa e atenção adequada ao relato do cliente.',
    patterns: [/escuta|aten(ç|c)(ã|a)o|ouviu|investig|aprofund/i],
    metrics: ['Escuta Ativa'],
    tipo: 'destaque',
  },
  {
    tema: 'Aderência consistente aos procedimentos operacionais.',
    patterns: [/procedimento|protocolo|conforme|ader[eê]ncia|fluxo/i, /sem ressalva|sem desvio|conforme padr/i],
    metrics: ['Procedimento Incorreto', 'Registro do Atendimento'],
    tipo: 'destaque',
  },
  {
    tema: 'Condução exemplar reconhecida pelo avaliador.',
    patterns: [/excelente|exemplar|destaque|parab|boa condu(ç|c)(ã|a)o/i],
    metrics: [],
    tipo: 'destaque',
  },
];

function joinNaturalList(items) {
  if (!items.length) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} e ${items[1]}`;
  return `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`;
}

function extractGroupedThemes(cronologia, options = {}) {
  const { apenasComErro = false, tipo = null } = options;
  const themeMap = new Map();

  function addTheme(tema, tipoTema, item, metrics = []) {
    if (!themeMap.has(tema)) {
      themeMap.set(tema, {
        tema,
        tipo: tipoTema,
        count: 0,
        semanas: new Set(),
        metrics: new Set(),
      });
    }
    const entry = themeMap.get(tema);
    entry.count += 1;
    entry.semanas.add(item.semana);
    metrics.forEach((m) => entry.metrics.add(m));
    item.erros.forEach((m) => entry.metrics.add(m));
  }

  for (const item of cronologia) {
    if (!item.hasData || !item.observacao?.trim()) continue;
    if (apenasComErro && !item.erros.length) continue;

    let matchedTheme = false;

    for (const themeDef of GROUPED_OBSERVATION_THEMES) {
      if (tipo && themeDef.tipo !== tipo) continue;
      if (!themeDef.patterns.some((p) => p.test(item.observacao))) continue;

      const metricasRelacionadas = item.erros.length
        ? item.erros.filter((m) => !themeDef.metrics.length || themeDef.metrics.includes(m))
        : themeDef.metrics;

      if (apenasComErro && themeDef.tipo === 'oportunidade' && !metricasRelacionadas.length && item.erros.length) {
        continue;
      }

      addTheme(themeDef.tema, themeDef.tipo, item, metricasRelacionadas);
      matchedTheme = true;
    }

    if (apenasComErro && !matchedTheme && item.erros.length) {
      const byMetric = analyzeByMetric([{ observacao: item.observacao, erros: item.erros }]);
      for (const [metric, insights] of Object.entries(byMetric)) {
        for (const insight of insights) {
          addTheme(insight, 'oportunidade', item, [metric]);
        }
      }
    }
  }

  return [...themeMap.values()]
    .map((e) => ({
      ...e,
      semanas: [...e.semanas].sort((a, b) => a - b),
      metrics: [...e.metrics],
      recorrente: e.count >= 2 || e.semanas.length >= 2,
    }))
    .sort((a, b) => b.count - a.count || (b.recorrente ? 1 : 0) - (a.recorrente ? 1 : 0));
}

function getTopMetricsByConformidade(metricStats, minConformidade = 0, order = 'desc', limit = 3) {
  return Object.values(metricStats || {})
    .filter((m) => m.total > 0 && m.conformidade >= minConformidade)
    .sort((a, b) => (order === 'desc' ? b.conformidade - a.conformidade : a.conformidade - b.conformidade))
    .slice(0, limit);
}

function getTopMetricsByErros(metricStats, limit = 3) {
  return Object.values(metricStats || {})
    .filter((m) => m.erros > 0)
    .sort((a, b) => b.erros - a.erros || a.conformidade - b.conformidade)
    .slice(0, limit);
}

function describeDesempenhoGeral(resumo, temasOportunidade, temasDestaque) {
  const conf = resumo.conformidade ?? 0;
  const temRessalvas = temasOportunidade.length > 0;

  let abertura;
  if (conf >= 92 && !temRessalvas) {
    abertura =
      'O colaborador apresentou desempenho consistente durante o período analisado, mantendo elevados índices de conformidade na maior parte das métricas avaliadas.';
  } else if (conf >= 85) {
    abertura = temRessalvas
      ? 'O colaborador manteve desempenho sólido no período, com conformidade estável na maior parte das métricas, embora com ressalvas pontuais registradas pelos avaliadores.'
      : 'O colaborador apresentou desempenho consistente ao longo do período, com aderência satisfatória aos critérios de qualidade monitorados.';
  } else if (conf >= 75) {
    abertura =
      'O colaborador apresentou desempenho moderado no período, com conformidade aceitável em parte das métricas, porém com oportunidades relevantes sinalizadas nas observações dos avaliadores.';
  } else {
    abertura =
      'O desempenho do colaborador no período demanda atenção da liderança, com ressalvas recorrentes nas observações dos avaliadores e necessidade de reforço na condução do atendimento.';
  }

  const complementos = [];
  if (temasDestaque.length) {
    complementos.push(
      'Os comentários dos avaliadores indicam comportamentos positivos recorrentes na condução dos atendimentos.'
    );
  }
  if (temRessalvas) {
    complementos.push(
      'As observações registradas nas monitorias convergem para padrões específicos de comportamento que orientam as oportunidades de desenvolvimento.'
    );
  } else if (!temasDestaque.length) {
    complementos.push(
      'As observações disponíveis são limitadas; recomenda-se ampliar o registro qualitativo nas próximas monitorias para enriquecer a análise.'
    );
  }

  return [abertura, ...complementos].join(' ');
}

function describePrincipaisDestaques(metricStats, temasDestaque, cronologia) {
  const fortesMetricas = getTopMetricsByConformidade(metricStats, 88, 'desc', 3);
  const partes = [];

  if (fortesMetricas.length) {
    const nomes = fortesMetricas.map((m) => m.metric);
    const comportamentos = {
      'Clareza/Objetividade': 'segurança na condução dos atendimentos e assertividade nas orientações prestadas',
      'Resolução Questão': 'eficácia na condução da resolução das demandas apresentadas',
      'Empatia/Cordialidade': 'cordialidade e acolhimento consistentes ao longo do contato',
      'Escuta Ativa': 'atenção ao relato do cliente e condução investigativa do cenário',
      'Procedimento Incorreto': 'aderência aos fluxos e procedimentos operacionais',
      'Registro do Atendimento': 'disciplina no registro e documentação dos atendimentos',
    };
    const descricoes = nomes.map((n) => comportamentos[n] || `consistência em ${n}`);
    partes.push(
      `Destacou-se principalmente nas métricas de ${joinNaturalList(nomes)}, demonstrando ${joinNaturalList(descricoes)}.`
    );
  }

  const temasPositivos = temasDestaque.filter((t) => t.tipo === 'destaque').slice(0, 2);
  if (temasPositivos.length) {
    const temasTexto = temasPositivos.map((t) => t.tema.replace(/\.$/, '').toLowerCase());
    partes.push(
      `Os avaliadores reiteraram comportamentos positivos relacionados a ${joinNaturalList(temasTexto)} ao longo das monitorias realizadas.`
    );
  }

  const obsPositivasSemErro = cronologia.filter((c) => c.hasData && c.observacao && !c.erros.length);
  if (obsPositivasSemErro.length >= 2 && !temasPositivos.length) {
    partes.push(
      'Foi observada constância positiva na condução dos atendimentos, com monitorias sem apontamentos de desvio nas observações registradas.'
    );
  }

  if (!partes.length) {
    return 'Os avaliadores ainda não consolidaram destaques recorrentes no período; o acompanhamento das próximas monitorias permitirá identificar pontos fortes com maior clareza.';
  }

  return partes.join(' ');
}

function describePrincipaisOportunidades(metricStats, temasOportunidade) {
  const metricasErro = getTopMetricsByErros(metricStats, 2);
  const partes = [];

  if (metricasErro.length) {
    const principal = metricasErro[0].metric;
    const secundarias = metricasErro.slice(1).map((m) => m.metric);
    const comportamentos = {
      'Escuta Ativa': 'investigação insuficiente do cenário apresentado pelo cliente antes da orientação',
      'Empatia/Cordialidade': 'reforço na cordialidade e humanização do contato',
      'Clareza/Objetividade': 'maior clareza e estruturação das orientações prestadas',
      'Resolução Questão': 'condução mais assertiva até o fechamento da demanda',
      'Procedimento Incorreto': 'aderência aos fluxos e procedimentos operacionais',
      'Registro do Atendimento': 'consistência no registro e documentação dos atendimentos',
      'Encerramento Brusco': 'validação final e encerramento cordial do contato',
    };
    const descPrincipal = comportamentos[principal] || `conduta esperada em ${principal}`;
    let texto = `As oportunidades identificadas concentraram-se principalmente em ${principal}, sendo recorrentes observações relacionadas a ${descPrincipal}.`;
    if (secundarias.length) {
      texto += ` Complementarmente, surgiram ressalvas em ${joinNaturalList(secundarias)}.`;
    }
    partes.push(texto);
  }

  const temasRecorrentes = temasOportunidade.filter((t) => t.recorrente).slice(0, 2);
  const temasPontuais = temasOportunidade.filter((t) => !t.recorrente).slice(0, 1);

  for (const tema of temasRecorrentes) {
    const metricaRef = tema.metrics.length ? ` (${joinNaturalList(tema.metrics)})` : '';
    partes.push(
      `Padrão recorrente nas observações${metricaRef}: ${tema.tema.charAt(0).toLowerCase() + tema.tema.slice(1)}`
    );
  }

  if (!temasRecorrentes.length && temasPontuais.length) {
    partes.push(
      `Foi identificado como ponto de atenção: ${temasPontuais[0].tema.charAt(0).toLowerCase() + temasPontuais[0].tema.slice(1)}`
    );
  }

  if (!partes.length) {
    return 'Não foram identificadas oportunidades recorrentes nas observações dos avaliadores; o colaborador manteve condução alinhada aos critérios monitorados no período.';
  }

  return partes.join(' ');
}

function analyzeBehavioralEvolution(cronologia, evolucaoMetricas, temasOportunidade) {
  const items = cronologia.filter((c) => c.hasData);
  const early = items.filter((c) => c.semana <= 2);
  const late = items.filter((c) => c.semana >= 3);

  const countThemesIn = (subset, tipo = 'oportunidade') => {
    const counts = new Map();
    for (const item of subset) {
      if (!item.observacao?.trim()) continue;
      for (const themeDef of GROUPED_OBSERVATION_THEMES) {
        if (themeDef.tipo !== tipo) continue;
        if (!themeDef.patterns.some((p) => p.test(item.observacao))) continue;
        counts.set(themeDef.tema, (counts.get(themeDef.tema) || 0) + 1);
      }
    }
    return counts;
  };

  const earlyOpp = countThemesIn(early);
  const lateOpp = countThemesIn(late);
  const melhorias = [];
  const pioras = [];
  const estaveis = [];

  for (const tema of temasOportunidade) {
    const e = earlyOpp.get(tema.tema) || 0;
    const l = lateOpp.get(tema.tema) || 0;
    if (e > 0 && l < e) {
      melhorias.push({ tema: tema.tema, metrics: tema.metrics });
    } else if (l > e && l > 0) {
      pioras.push({ tema: tema.tema, metrics: tema.metrics });
    } else if (e > 0 && l > 0 && e === l) {
      estaveis.push({ tema: tema.tema, metrics: tema.metrics });
    }
  }

  for (const m of evolucaoMetricas.melhorias || []) {
    melhorias.push({
      tema: null,
      metrics: [m.metric],
      narrativa: `foi observada evolução em ${m.metric}, com recuperação de acertos após apontamentos nas primeiras monitorias`,
    });
  }

  for (const r of evolucaoMetricas.regressoes || []) {
    pioras.push({
      tema: null,
      metrics: [r.metric],
      narrativa: `os apontamentos relacionados a ${r.metric} passaram a ocorrer nas monitorias mais recentes do período`,
    });
  }

  for (const d of (evolucaoMetricas.desvios || []).filter((x) => x.recorrente)) {
    if (!pioras.some((p) => p.metrics?.includes(d.metric))) {
      estaveis.push({
        tema: null,
        metrics: [d.metric],
        narrativa: `permaneceu recorrente o padrão de desvios em ${d.metric} ao longo do mês`,
      });
    }
  }

  return { melhorias, pioras, estaveis };
}

function describeEvolucaoPeriodo(cronologia, evolucaoMetricas, temasOportunidade) {
  const { melhorias, pioras, estaveis } = analyzeBehavioralEvolution(
    cronologia,
    evolucaoMetricas,
    temasOportunidade
  );
  const partes = [];

  if (melhorias.length) {
    const textos = melhorias.map((m) => {
      if (m.narrativa) return m.narrativa.charAt(0).toUpperCase() + m.narrativa.slice(1);
      const metrica = m.metrics?.[0];
      const temaLower = m.tema?.replace(/\.$/, '').toLowerCase();
      if (metrica && temaLower) {
        return `Foi observada redução dos apontamentos relacionados a ${metrica} ao longo do período, indicando evolução em ${temaLower}`;
      }
      if (metrica) {
        return `Foi observada evolução gradual em ${metrica}, com redução dos desvios registrados nas monitorias finais`;
      }
      return `Foi observada redução de apontamentos relacionados a ${temaLower} ao longo do período`;
    });
    partes.push(`${joinNaturalList(textos)}.`);
  }

  if (pioras.length) {
    const textos = pioras.map((p) => {
      if (p.narrativa) return p.narrativa.charAt(0).toUpperCase() + p.narrativa.slice(1);
      const metrica = p.metrics?.[0] || 'condutas monitoradas';
      return `Os apontamentos relacionados a ${metrica} passaram a ocorrer com maior frequência nas últimas monitorias realizadas`;
    });
    partes.push(`${joinNaturalList(textos)}.`);
  }

  if (estaveis.length && !melhorias.length && !pioras.length) {
    const textos = estaveis.map((e) =>
      e.narrativa
        ? e.narrativa.charAt(0).toUpperCase() + e.narrativa.slice(1)
        : `Permaneceu estável o padrão observado em ${e.metrics?.[0] || 'parte das métricas'}`
    );
    partes.push(`${joinNaturalList(textos)}.`);
  }

  if (!melhorias.length && !pioras.length && !estaveis.length) {
    const temMonitorias = cronologia.filter((c) => c.hasData).length;
    if (temMonitorias < 2) {
      return 'O período possui monitorias insuficientes para avaliar evolução comportamental; novas avaliações permitirão comparar tendências entre as semanas.';
    }
    return 'A condução do atendimento manteve-se estável entre as monitorias do período, sem variações significativas nos padrões identificados nas observações dos avaliadores.';
  }

  if (melhorias.length && !pioras.length) {
    partes.push(
      'Não foram identificadas regressões relevantes nos comportamentos monitorados nas semanas finais.'
    );
  }

  return partes.join(' ');
}

function describeConclusaoExecutiva(metricStats, temasDestaque, temasOportunidade, evolucao) {
  const fortes = getTopMetricsByConformidade(metricStats, 88, 'desc', 2).map((m) => m.metric);
  const oportunidades = getTopMetricsByErros(metricStats, 1).map((m) => m.metric);
  const principalOportunidade = oportunidades[0] || temasOportunidade[0]?.metrics?.[0];
  const principalDestaque = fortes[0];
  const linhas = [];

  const conf = Object.values(metricStats || {}).some((m) => m.erros > 0);
  linhas.push(
    conf
      ? 'O colaborador apresentou desempenho consistente ao longo do período, com ressalvas pontuais concentradas em comportamentos específicos.'
      : 'O colaborador apresentou desempenho consistente ao longo do período, com aderência satisfatória aos critérios avaliados.'
  );

  if (principalDestaque) {
    linhas.push(`O principal ponto forte observado foi ${principalDestaque}.`);
  }

  if (principalOportunidade) {
    const comp =
      principalOportunidade === 'Escuta Ativa'
        ? 'especialmente na investigação do cenário do cliente'
        : `com foco em ${principalOportunidade}`;
    linhas.push(`As principais oportunidades permaneceram concentradas em ${principalOportunidade}, ${comp}.`);
  } else if (temasOportunidade.length) {
    linhas.push(
      `As principais oportunidades relacionam-se a ${temasOportunidade[0].tema.replace(/\.$/, '').toLowerCase()}.`
    );
  } else {
    linhas.push('Não foram identificadas oportunidades recorrentes relevantes no período.');
  }

  if (evolucao.melhorias.length && !evolucao.pioras.length) {
    linhas.push(
      'Foi observada evolução gradual nos comportamentos monitorados, indicando assimilação dos feedbacks aplicados durante o mês.'
    );
  } else if (evolucao.pioras.length) {
    linhas.push(
      'Houve regressão em parte dos comportamentos nas monitorias finais, recomendando reforço direcionado da liderança.'
    );
  } else {
    linhas.push('A evolução comportamental no período manteve-se estável, sem ganhos ou perdas expressivas.');
  }

  return linhas.slice(0, 5).join(' ');
}

/** Gera relatório narrativo — explica resultados, não repete indicadores do dashboard */
function buildNarrativeIndividualReport(resumo, cronologia, evolucaoMetricas) {
  const temasOportunidade = extractGroupedThemes(cronologia, { apenasComErro: true, tipo: 'oportunidade' });
  const temasDestaque = extractGroupedThemes(cronologia, { tipo: 'destaque' });
  const evolucao = analyzeBehavioralEvolution(cronologia, evolucaoMetricas, temasOportunidade);

  return {
    desempenhoGeral: describeDesempenhoGeral(resumo, temasOportunidade, temasDestaque),
    principaisDestaques: describePrincipaisDestaques(resumo.metricStats, temasDestaque, cronologia),
    principaisOportunidades: describePrincipaisOportunidades(resumo.metricStats, temasOportunidade),
    evolucaoPeriodo: describeEvolucaoPeriodo(cronologia, evolucaoMetricas, temasOportunidade),
    conclusaoExecutiva: describeConclusaoExecutiva(
      resumo.metricStats,
      temasDestaque,
      temasOportunidade,
      evolucao
    ),
    temasAgrupados: {
      oportunidades: temasOportunidade,
      destaques: temasDestaque,
    },
  };
}

/** Relatório mensal individual — narrativo, baseado em observações e padrões */
function generateIndividualMonthlyReport(resumo, periodoLabel = 'Fechamento do mês') {
  const cronologia = buildCronologiaSemanal(resumo);
  const evolucaoMetricas = buildIndividualMetricEvolution(resumo);
  const narrativa = buildNarrativeIndividualReport(resumo, cronologia, evolucaoMetricas);

  const gapEntries = cronologia
    .filter((c) => c.hasData)
    .map((c) => ({ observacao: c.observacao || '', erros: c.erros }));

  const { insightsMelhoria } = buildConsolidatedImprovementGaps(gapEntries, {
    periodoLabel,
    metricStats: resumo.metricStats,
    limit: 8,
  });

  const notas = cronologia.map((c) => c.nota).filter((n) => n != null);
  const { tendencia, delta } = computeTendenciaNotas(notas);

  return {
    cronologia,
    evolucaoMetricas,
    narrativa,
    insightsMelhoria,
    tendencia,
    delta,
    resumoExecutivo: narrativa.conclusaoExecutiva,
  };
}

function computeLinearTrend(values) {
  const points = values
    .map((y, x) => (y != null ? { x, y } : null))
    .filter(Boolean);
  if (points.length < 2) {
    return values.map((y) => (y != null ? y : null));
  }

  const n = points.length;
  const sumX = points.reduce((s, p) => s + p.x, 0);
  const sumY = points.reduce((s, p) => s + p.y, 0);
  const sumXY = points.reduce((s, p) => s + p.x * p.y, 0);
  const sumX2 = points.reduce((s, p) => s + p.x * p.x, 0);
  const denom = n * sumX2 - sumX * sumX;
  if (denom === 0) return values.map((y) => y);

  const slope = (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;

  return values.map((_, i) => Math.round((slope * i + intercept) * 10) / 10);
}

function buildTrimestralCronologia(mesesComDados) {
  const cronologia = [];
  let seq = 1;
  for (const mes of mesesComDados) {
    for (const obs of mes.observacoes || []) {
      cronologia.push({
        semana: seq++,
        hasData: true,
        observacao: obs.observacao || '',
        erros: obs.erros || [],
        mesLabel: mes.labelShort,
      });
    }
  }
  return cronologia;
}

function getTopMetricsAcrossTrimester(mesesComDados, minAvgConf = 88, limit = 3) {
  const agg = new Map();
  for (const mes of mesesComDados) {
    for (const stat of Object.values(mes.metricStats || {})) {
      if (!stat.total) continue;
      if (!agg.has(stat.metric)) {
        agg.set(stat.metric, { confSum: 0, months: 0, errosMeses: 0 });
      }
      const entry = agg.get(stat.metric);
      entry.confSum += stat.conformidade;
      entry.months += 1;
      if (stat.erros > 0) entry.errosMeses += 1;
    }
  }
  return [...agg.entries()]
    .map(([metric, d]) => ({
      metric,
      avgConf: d.confSum / d.months,
      errosMeses: d.errosMeses,
    }))
    .filter((m) => m.avgConf >= minAvgConf)
    .sort((a, b) => b.avgConf - a.avgConf || a.errosMeses - b.errosMeses)
    .slice(0, limit)
    .map((m) => m.metric);
}

function analyzeTrimestralMetricEvolution(mesesComDados) {
  const metricSeries = new Map();

  for (const mes of mesesComDados) {
    for (const stat of Object.values(mes.metricStats || {})) {
      if (!stat.total) continue;
      if (!metricSeries.has(stat.metric)) {
        metricSeries.set(stat.metric, { conformidades: [], erros: [] });
      }
      const s = metricSeries.get(stat.metric);
      s.conformidades.push(stat.conformidade);
      s.erros.push(stat.erros);
    }
  }

  const fortalecidas = [];
  const oportunidadesPersistentes = [];
  const superadas = [];

  for (const [metric, series] of metricSeries.entries()) {
    const { conformidades, erros } = series;
    if (conformidades.length >= 2) {
      const first = conformidades[0];
      const last = conformidades[conformidades.length - 1];
      if (last >= first && last >= 88 && last - first >= 3) {
        fortalecidas.push(metric);
      }
    }

    const mesesComErro = erros.filter((e) => e > 0).length;
    if (mesesComErro >= 2) {
      oportunidadesPersistentes.push(metric);
    }

    if (erros.length >= 2 && erros[erros.length - 1] === 0 && erros.slice(0, -1).some((e) => e > 0)) {
      superadas.push(metric);
    }
  }

  return { fortalecidas, oportunidadesPersistentes, superadas };
}

function analyzeTrimestralThemeEvolution(cronologia, mesesComDados) {
  if (mesesComDados.length < 2 || !cronologia.length) {
    return { reducaoApontamentos: false, temasRecorrentes: [], temasSuperados: [] };
  }

  const mid = Math.max(1, Math.floor(mesesComDados.length / 2));
  const earlyLabels = new Set(mesesComDados.slice(0, mid).map((m) => m.labelShort));
  const lateLabels = new Set(mesesComDados.slice(mid).map((m) => m.labelShort));

  const early = cronologia.filter((c) => earlyLabels.has(c.mesLabel));
  const late = cronologia.filter((c) => lateLabels.has(c.mesLabel));

  const earlyThemes = extractGroupedThemes(early, { apenasComErro: true, tipo: 'oportunidade' });
  const lateThemes = extractGroupedThemes(late, { apenasComErro: true, tipo: 'oportunidade' });

  const temasSuperados = earlyThemes
    .filter((et) => {
      const lt = lateThemes.find((t) => t.tema === et.tema);
      return !lt || lt.count < et.count;
    })
    .map((t) => t.tema);

  const reducaoApontamentos =
    earlyThemes.length > lateThemes.length ||
    earlyThemes.some((et) => {
      const lt = lateThemes.find((t) => t.tema === et.tema);
      return lt && lt.count < et.count;
    });

  const temasRecorrentes = extractGroupedThemes(cronologia, {
    apenasComErro: true,
    tipo: 'oportunidade',
  }).filter((t) => t.recorrente);

  return { reducaoApontamentos, temasRecorrentes, temasSuperados };
}

/** Resumo trimestral executivo — trajetória narrativa, sem contagens técnicas */
function buildTrimestralExecutiveSummary(mesesData, colaboradorNome) {
  const mesesComDados = mesesData.filter((m) => m.hasData);

  if (!mesesComDados.length) {
    return 'Não há monitorias suficientes no trimestre analisado para consolidar a visão da evolução do colaborador.';
  }

  const notas = mesesComDados.map((m) => m.notaMedia).filter((n) => n != null);
  const { tendencia } = computeTendenciaNotas(notas);

  const cronologia = buildTrimestralCronologia(mesesComDados);
  const metricEvo = analyzeTrimestralMetricEvolution(mesesComDados);
  const themeEvo = analyzeTrimestralThemeEvolution(cronologia, mesesComDados);
  const temasOportunidade = extractGroupedThemes(cronologia, { apenasComErro: true, tipo: 'oportunidade' });
  const temasDestaque = extractGroupedThemes(cronologia, { tipo: 'destaque' });

  const partes = [];

  if (tendencia === 'melhoria') {
    partes.push(
      `Durante o trimestre, ${colaboradorNome} apresentou evolução consistente na condução dos atendimentos`
    );
  } else if (tendencia === 'queda') {
    partes.push(
      `Durante o trimestre, ${colaboradorNome} apresentou retração na condução dos atendimentos, indicando necessidade de acompanhamento mais próximo da liderança`
    );
  } else {
    partes.push(
      `Durante o trimestre, ${colaboradorNome} manteve desempenho estável na condução dos atendimentos`
    );
  }

  const fortes =
    metricEvo.fortalecidas.length > 0
      ? metricEvo.fortalecidas.slice(0, 3)
      : getTopMetricsAcrossTrimester(mesesComDados, 85, 3);

  if (fortes.length) {
    partes.push(`com fortalecimento das métricas relacionadas a ${joinNaturalList(fortes)}`);
  } else if (temasDestaque.length) {
    const tema = temasDestaque[0].tema.replace(/\.$/, '').toLowerCase();
    partes.push(`com consolidação de comportamentos positivos relacionados a ${tema}`);
  }

  const oppMetrics = [
    ...new Set([
      ...metricEvo.oportunidadesPersistentes,
      ...temasOportunidade.flatMap((t) => t.metrics),
      ...Object.values(mesesComDados[mesesComDados.length - 1]?.metricStats || {})
        .filter((s) => s.erros > 0)
        .map((s) => s.metric),
    ]),
  ]
    .filter((m) => m && !metricEvo.superadas.includes(m) && !fortes.includes(m))
    .slice(0, 2);

  const temaRecorrente = themeEvo.temasRecorrentes[0] || temasOportunidade.find((t) => t.recorrente);

  if (oppMetrics.length || temaRecorrente) {
    let oppParte = 'As oportunidades identificadas permaneceram concentradas';

    if (oppMetrics.length) {
      oppParte += ` em aspectos ligados a ${joinNaturalList(oppMetrics)}`;
    }

    if (temaRecorrente) {
      const temaTexto = temaRecorrente.tema.replace(/\.$/, '').toLowerCase();
      oppParte += oppMetrics.length
        ? `, especialmente em ${temaTexto}`
        : ` em ${temaTexto}`;
    }

    if (themeEvo.reducaoApontamentos || metricEvo.superadas.length) {
      oppParte += ', porém com redução gradual dos apontamentos ao longo do período';
    }

    partes.push(oppParte);
  } else if (!fortes.length) {
    partes.push(
      'As observações dos avaliadores indicam desempenho alinhado aos critérios monitorados, sem oportunidades recorrentes relevantes no período'
    );
  }

  if (metricEvo.superadas.length && !partes.some((p) => p.includes('redução gradual'))) {
    partes.push(
      `Observou-se superação de oportunidades anteriormente identificadas em ${joinNaturalList(metricEvo.superadas.slice(0, 2))}`
    );
  }

  if (tendencia === 'melhoria' || metricEvo.superadas.length || themeEvo.reducaoApontamentos) {
    partes.push(
      'De forma geral, observa-se uma trajetória positiva de desenvolvimento e maior consistência na aplicação dos procedimentos operacionais'
    );
  } else if (tendencia === 'queda') {
    partes.push(
      'De forma geral, a trajetória do trimestre demanda reforço direcionado nos comportamentos sinalizados nas observações mais recentes'
    );
  } else {
    partes.push(
      'De forma geral, observa-se consistência no desempenho, com espaço para consolidar ganhos nas oportunidades ainda presentes nas avaliações'
    );
  }

  return partes.join(', ') + '.';
}

/** Cronologia de fechamento mensal — equipe ou colaborador filtrado no dashboard mensal */
function generateMonthlyChronology(
  allRows,
  mes,
  ano,
  weekMode,
  manualWeekMap,
  colaborador = null,
  periodoLabel = 'Fechamento do mês'
) {
  const { buildColaboradoresResumo, findColaboradorResumo, buildTeamCronologiaSemanal } =
    window.VelotaxAnalytics;

  if (colaborador) {
    const resumo = findColaboradorResumo(
      buildColaboradoresResumo(allRows, mes, ano, weekMode, manualWeekMap),
      colaborador
    );
    if (!resumo) return null;
    const report = generateIndividualMonthlyReport(resumo, periodoLabel);
    return {
      scope: 'colaborador',
      nome: resumo.nome,
      cronologia: report.cronologia,
      evolucaoMetricas: report.evolucaoMetricas,
      tendencia: report.tendencia,
    };
  }

  const cronologia = buildTeamCronologiaSemanal(allRows, mes, ano, weekMode, manualWeekMap);
  const evolucaoMetricas = buildMetricEvolutionFromCronologia(cronologia);
  const notas = cronologia.map((c) => c.nota).filter((n) => n != null);
  const { tendencia } = computeTendenciaNotas(notas);

  return {
    scope: 'equipe',
    nome: 'Equipe',
    cronologia,
    evolucaoMetricas,
    tendencia,
  };
}

/** Resumo trimestral executivo da equipe */
function buildTeamTrimestralExecutiveSummary(mesesData) {
  const mesesComDados = mesesData.filter((m) => m.hasData);

  if (!mesesComDados.length) {
    return 'Não há monitorias suficientes no trimestre analisado para consolidar a visão da equipe.';
  }

  const notas = mesesComDados.map((m) => m.notaMedia).filter((n) => n != null);
  const { tendencia } = computeTendenciaNotas(notas);

  const cronologia = buildTrimestralCronologia(mesesComDados);
  const metricEvo = analyzeTrimestralMetricEvolution(mesesComDados);
  const themeEvo = analyzeTrimestralThemeEvolution(cronologia, mesesComDados);
  const temasOportunidade = extractGroupedThemes(cronologia, { apenasComErro: true, tipo: 'oportunidade' });
  const temasDestaque = extractGroupedThemes(cronologia, { tipo: 'destaque' });

  const partes = [];

  if (tendencia === 'melhoria') {
    partes.push('Durante o trimestre, a equipe apresentou evolução consistente na condução dos atendimentos');
  } else if (tendencia === 'queda') {
    partes.push(
      'Durante o trimestre, a equipe apresentou retração na condução dos atendimentos, indicando necessidade de reforço coletivo nos comportamentos monitorados'
    );
  } else {
    partes.push('Durante o trimestre, a equipe manteve desempenho estável na condução dos atendimentos');
  }

  const fortes =
    metricEvo.fortalecidas.length > 0
      ? metricEvo.fortalecidas.slice(0, 3)
      : getTopMetricsAcrossTrimester(mesesComDados, 85, 3);

  if (fortes.length) {
    partes.push(`com fortalecimento das métricas relacionadas a ${joinNaturalList(fortes)}`);
  } else if (temasDestaque.length) {
    const tema = temasDestaque[0].tema.replace(/\.$/, '').toLowerCase();
    partes.push(`com consolidação de comportamentos positivos relacionados a ${tema}`);
  }

  const oppMetrics = [
    ...new Set([
      ...metricEvo.oportunidadesPersistentes,
      ...temasOportunidade.flatMap((t) => t.metrics),
      ...Object.values(mesesComDados[mesesComDados.length - 1]?.metricStats || {})
        .filter((s) => s.erros > 0)
        .map((s) => s.metric),
    ]),
  ]
    .filter((m) => m && !metricEvo.superadas.includes(m) && !fortes.includes(m))
    .slice(0, 2);

  const temaRecorrente = themeEvo.temasRecorrentes[0] || temasOportunidade.find((t) => t.recorrente);

  if (oppMetrics.length || temaRecorrente) {
    let oppParte = 'As oportunidades identificadas permaneceram concentradas';

    if (oppMetrics.length) {
      oppParte += ` em aspectos ligados a ${joinNaturalList(oppMetrics)}`;
    }

    if (temaRecorrente) {
      const temaTexto = temaRecorrente.tema.replace(/\.$/, '').toLowerCase();
      oppParte += oppMetrics.length ? `, especialmente em ${temaTexto}` : ` em ${temaTexto}`;
    }

    if (themeEvo.reducaoApontamentos || metricEvo.superadas.length) {
      oppParte += ', porém com redução gradual dos apontamentos ao longo do período';
    }

    partes.push(oppParte);
  } else if (!fortes.length) {
    partes.push(
      'As observações dos avaliadores indicam desempenho alinhado aos critérios monitorados, sem oportunidades recorrentes relevantes no período'
    );
  }

  if (metricEvo.superadas.length && !partes.some((p) => p.includes('redução gradual'))) {
    partes.push(
      `Observou-se superação de oportunidades anteriormente identificadas em ${joinNaturalList(metricEvo.superadas.slice(0, 2))}`
    );
  }

  if (tendencia === 'melhoria' || metricEvo.superadas.length || themeEvo.reducaoApontamentos) {
    partes.push(
      'De forma geral, observa-se uma trajetória positiva de desenvolvimento e maior consistência na aplicação dos procedimentos operacionais pela equipe'
    );
  } else if (tendencia === 'queda') {
    partes.push(
      'De forma geral, a trajetória do trimestre demanda reforço direcionado nos comportamentos sinalizados nas observações mais recentes'
    );
  } else {
    partes.push(
      'De forma geral, observa-se consistência no desempenho coletivo, com espaço para consolidar ganhos nas oportunidades ainda presentes nas avaliações'
    );
  }

  return partes.join(', ') + '.';
}

/** Análise trimestral — equipe ou colaborador (via filtro do dashboard mensal) */
function generateMonthlyTrimestralAnalysis(
  allRows,
  mesRef,
  anoRef,
  weekMode,
  manualWeekMap,
  colaborador = null
) {
  const mesesData = window.VelotaxAnalytics.getTeamEvolucaoMeses(
    allRows,
    mesRef,
    anoRef,
    3,
    weekMode,
    manualWeekMap,
    colaborador
  );

  if (colaborador) {
    const resumo = window.VelotaxAnalytics.findColaboradorResumo(
      window.VelotaxAnalytics.buildColaboradoresResumo(allRows, mesRef, anoRef, weekMode, manualWeekMap),
      colaborador
    );
    const analysis = generateIndividualTrimestralAnalysis(mesesData, resumo?.nome || colaborador);
    return { ...analysis, scope: 'colaborador', showEquipeRef: true };
  }

  const mesesComDados = mesesData.filter((m) => m.hasData);
  const notas = mesesData.map((m) => m.notaMedia);
  const { tendencia, delta } = computeTendenciaNotas(notas.filter((n) => n != null));

  const comparativo = mesesData.map((m, idx) => {
    const prev = idx > 0 ? mesesData[idx - 1].notaMedia : null;
    const deltaMes =
      m.notaMedia != null && prev != null ? Math.round((m.notaMedia - prev) * 10) / 10 : null;
    return { ...m, deltaMes, deltaEquipe: null };
  });

  return {
    scope: 'equipe',
    showEquipeRef: false,
    meses: comparativo,
    trendLine: computeLinearTrend(notas),
    tendenciaTrimestral: tendencia,
    deltaTrimestral: delta,
    resumoTrimestral: buildTeamTrimestralExecutiveSummary(mesesData),
    mesesComDados: mesesComDados.length,
  };
}

/** Análise dos últimos 3 meses — comparativo para gráficos + resumo executivo narrativo */
function generateIndividualTrimestralAnalysis(mesesData, colaboradorNome) {
  const mesesComDados = mesesData.filter((m) => m.hasData);
  const notas = mesesData.map((m) => m.notaMedia);
  const { tendencia, delta } = computeTendenciaNotas(notas.filter((n) => n != null));

  const comparativo = mesesData.map((m, idx) => {
    const prev = idx > 0 ? mesesData[idx - 1].notaMedia : null;
    const deltaMes =
      m.notaMedia != null && prev != null ? Math.round((m.notaMedia - prev) * 10) / 10 : null;
    const deltaEquipe =
      m.notaMedia != null && m.notaEquipe != null
        ? Math.round((m.notaMedia - m.notaEquipe) * 10) / 10
        : null;
    return { ...m, deltaMes, deltaEquipe };
  });

  const trendLine = computeLinearTrend(notas);
  const resumoTrimestral = buildTrimestralExecutiveSummary(mesesData, colaboradorNome);

  return {
    scope: 'colaborador',
    showEquipeRef: true,
    meses: comparativo,
    trendLine,
    tendenciaTrimestral: tendencia,
    deltaTrimestral: delta,
    resumoTrimestral,
    mesesComDados: mesesComDados.length,
  };
}

window.VelotaxAI = {
  analyzeByMetric,
  analyzeRootCauses,
  generateWeeklyConclusion,
  generateMonthlyConclusion,
  generateExecutiveInsights,
  generateIndividualMonthlyReport,
  generateIndividualTrimestralAnalysis,
  generateMonthlyChronology,
  generateMonthlyTrimestralAnalysis,
  buildCronologiaSemanal,
  buildConsolidatedImprovementGaps,
  buildIndividualMetricEvolution,
  buildTeamMetricEvolution,
  buildMetricEvolutionFromCronologia,
  buildNarrativeIndividualReport,
  buildTrimestralExecutiveSummary,
  buildTeamTrimestralExecutiveSummary,
};
