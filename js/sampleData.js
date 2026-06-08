/** Gera planilha de exemplo para testes */

function generateSampleSpreadsheet() {
  const metrics = window.VelotaxMetrics.ALL_METRICS;
  const colaboradores = ['Adriana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Fabio', 'Gisele', 'Henrique'];
  const avaliadores = ['Monitor 1', 'Monitor 2', 'Monitor 3'];
  const dayByWeek = [2, 9, 16, 23];

  const monthsConfig = [
    { mes: 2, ano: 2026, label: '02/2026' },
    { mes: 3, ano: 2026, label: '03/2026' },
    { mes: 4, ano: 2026, label: '04/2026' },
    { mes: 5, ano: 2026, label: '05/2026' },
  ];

  const brunoNotasPorMes = { '2-2026': 74, '3-2026': 81, '4-2026': 86, '5-2026': 90 };

  const rows = [];

  for (const { mes, ano, label } of monthsConfig) {
    for (const colaborador of colaboradores) {
      for (let semana = 1; semana <= 4; semana++) {
        const date = new Date(ano, mes - 1, dayByWeek[semana - 1]);
        const mesKey = `${mes}-${ano}`;
        const brunoBase = brunoNotasPorMes[mesKey] || 85;
        const notaBase =
          colaborador === 'Adriana'
            ? 98
            : colaborador === 'Bruno'
              ? brunoBase + (semana - 2)
              : 85 + Math.round(Math.random() * 12);

        const row = {
          'Data da Ligação': date.toLocaleDateString('pt-BR'),
          'Data da Monitoria': date.toLocaleDateString('pt-BR'),
          'Colaborador Avaliado': colaborador,
          Avaliador: avaliadores[semana % avaliadores.length],
          'Mês/Ano': label,
          Semana: semana,
          Média: Math.min(100, Math.max(0, notaBase)),
          Observações: '',
        };

        for (const metric of metrics) {
          const inverted = window.VelotaxMetrics.INVERTED_METRICS.includes(metric);
          row[metric] = inverted ? 'Não' : 'Sim';
        }

        if (colaborador === 'Bruno') {
          if (mes <= 3 && semana <= 2) {
            row['Empatia/Cordialidade'] = 'Não';
            row['Escuta Ativa'] = semana === 1 ? 'Não' : 'Sim';
            row.Observações =
              semana === 1
                ? 'Baixa demonstração de acolhimento durante o atendimento. Oportunidade de reforçar cordialidade.'
                : 'Melhora perceptível na escuta ativa, mas ainda há oportunidade de personalização e empatia.';
          } else if (mes === 4) {
            row.Observações =
              semana <= 2
                ? 'Evolução consistente em empatia. Reforçar validação das informações recebidas.'
                : 'Atendimento com boa clareza e registro conforme procedimento.';
          } else if (mes === 5) {
            row.Observações =
              semana === 4
                ? 'Atendimento exemplar, cordial e com resolução eficaz. Sem ressalvas operacionais.'
                : 'Boa condução e aderência ao procedimento. Manter constância.';
          }
        } else if (colaborador === 'Carla') {
          row.Observações =
            semana === 4
              ? 'Atendimento exemplar, cordial e com resolução eficaz. Sem ressalvas operacionais.'
              : 'Boa clareza nas orientações e registro conforme procedimento.';
        } else if (colaborador === 'Adriana') {
          row.Observações = 'Monitoria conforme padrão, excelente condução e aderência ao procedimento.';
        }

        rows.push(row);
      }
    }
  }

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Monitorias');
  XLSX.writeFile(wb, 'Exemplo_Monitorias_Velotax.xlsx');
}

document.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('sampleBtn');
  if (btn) btn.addEventListener('click', generateSampleSpreadsheet);
});

window.VelotaxSample = { generateSampleSpreadsheet };
