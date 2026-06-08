# Relatório de Qualidade — Velotax

Aplicação web para leitura de planilhas Excel (.xlsx) de monitorias, com geração automática de análises semanais e mensais.

## Como usar

1. Abra o arquivo `index.html` no navegador (Chrome ou Edge recomendados).
2. Clique em **Baixar planilha de exemplo** para testar, ou carregue sua planilha **Dados Qualidade.xlsx**.
3. Selecione mês/ano, semana e navegue pelas abas:
   - **Dashboard Semanal**
   - **Dashboard Mensal**
   - **Insights da Qualidade**

> **Privacidade:** Todo o processamento ocorre localmente no navegador. Nenhum dado é enviado a servidores externos.

## Estrutura esperada da planilha

Colunas reconhecidas automaticamente (nomes flexíveis):

| Campo | Exemplos de coluna |
|-------|-------------------|
| Data da Ligação | Data da Ligação, DT Ligação |
| Mês/Ano | Mês/Ano, Competência, Período *(define o mês do filtro)* |
| Data da Monitoria | Data da Monitoria, Data |
| Colaborador | Colaborador Avaliado *(contagem agregada apenas)* |
| Avaliador | Avaliador, Monitor |
| Observações | Observações Detalhadas, Comentários |
| Métricas | Saudação Adequada, Escuta Ativa, etc. |

### Métricas positivas (Sim = acerto, Não = erro)

- Saudação Adequada, Escuta Ativa, Clareza/Objetividade, Resolução Questão, Registro do Atendimento, Empatia/Cordialidade, Direcionou Pesquisa

### Métricas invertidas (Não = acerto, Sim = erro)

- Não Consultou Bot, Inconformidade no Ticket, Procedimento Incorreto, Encerramento Brusco

## Mês da Ligação (filtro)

- Prioriza a coluna **Mês/Ano** (ou Competência, Período) quando existir na planilha
- Se não houver, usa o mês/ano da coluna **Data da Ligação**

## Configuração de semanas

- **Por ordem cronológica (padrão):** por colaborador no mês, a 1ª monitoria = S1, a 2ª = S2, etc. (não usa faixas fixas de dias do calendário)
- **Coluna Semana:** usa o valor da coluna Semana da planilha
- **Manual:** atribuição individual por monitoria

## Regras de privacidade

- Sem ranking individual de colaboradores
- Sem nomes de atendentes nos relatórios
- Sem feedback individual ou monitorias específicas
- Indicadores consolidados de qualidade

## Estrutura do projeto

```
velotax-dashboard-qualidade/
├── index.html
├── css/styles.css
├── js/
│   ├── metrics.js      # Regras de métricas
│   ├── parser.js       # Leitura Excel
│   ├── analytics.js    # Cálculos e dashboards
│   ├── aiAnalysis.js   # Análise de observações
│   ├── charts.js       # Gráficos Chart.js
│   ├── sampleData.js   # Planilha de exemplo
│   └── app.js          # Interface principal
└── README.md
```

## Requisitos

- Navegador moderno (Chrome, Edge, Firefox)
- Conexão com internet apenas para CDN (Chart.js e SheetJS) na primeira carga
