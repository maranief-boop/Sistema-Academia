// =====================================================================
// Métricas de negócio calculadas a partir dos dados do Supabase
// =====================================================================
import { diasDesde } from './format'

export const LIMITE_EVASAO_MIN = 7 // início da janela prioritária de evasão
export const LIMITE_EVASAO_MAX = 45 // fim da janela prioritária de evasão
export const LIMITE_INATIVO_ANTIGO = 46 // inativos antigos (46+ dias)

// Mapa: aluno_id -> data_hora do último check-in
export function mapaUltimoCheckin(checkins) {
  const mapa = {}
  ;(checkins || []).forEach((c) => {
    const atual = new Date(c.data_hora)
    const anterior = mapa[c.aluno_id] ? new Date(mapa[c.aluno_id]) : null
    if (!anterior || atual > anterior) mapa[c.aluno_id] = c.data_hora
  })
  return mapa
}

// Separa alunos ausentes em três grupos distintos:
// 1. riscoEvasao (7 a 45 dias desde o último check-in) — fila prioritária
// 2. inativosAntigos (46+ dias desde o último check-in) — seção/filtro recolhido
// 3. semPrimeiroCheckin (nenhum check-in registrado) — grupo próprio por data de matrícula
export function classificarAusencias(alunos, checkins) {
  const ultimo = mapaUltimoCheckin(checkins)
  const riscoEvasao = []
  const inativosAntigos = []
  const semPrimeiroCheckin = []

  ;(alunos || []).forEach((aluno) => {
    const ultimoCheck = ultimo[aluno.id]
    if (!ultimoCheck) {
      const diasMatricula = Math.max(0, diasDesde(aluno.created_at) ?? 0)
      semPrimeiroCheckin.push({ aluno, diasMatricula })
      return
    }
    const diasSemTreinar = diasDesde(ultimoCheck)
    if (diasSemTreinar == null) return
    if (diasSemTreinar >= LIMITE_INATIVO_ANTIGO) {
      inativosAntigos.push({ aluno, diasSemTreinar, ultimoCheck })
    } else if (diasSemTreinar >= LIMITE_EVASAO_MIN) {
      riscoEvasao.push({ aluno, diasSemTreinar, ultimoCheck })
    }
  })

  riscoEvasao.sort((a, b) => b.diasSemTreinar - a.diasSemTreinar)
  inativosAntigos.sort((a, b) => b.diasSemTreinar - a.diasSemTreinar)
  semPrimeiroCheckin.sort((a, b) => b.diasMatricula - a.diasMatricula)

  return { riscoEvasao, inativosAntigos, semPrimeiroCheckin }
}

export function computarMetricas(alunos, checkins) {
  const lista = alunos || []
  const { riscoEvasao, inativosAntigos, semPrimeiroCheckin } =
    classificarAusencias(lista, checkins)

  // Faturamento mensal esperado = soma dos planos dos alunos pagantes/vencendo
  const faturamento = lista.reduce((soma, a) => {
    if (a.status_pagamento === 'inadimplente') return soma
    return soma + (Number(a.plano_valor) || 0)
  }, 0)

  const total = lista.length
  const inadimplentes = lista.filter((a) => a.status_pagamento === 'inadimplente')
  const taxaInadimplencia = total
    ? Math.round((inadimplentes.length / total) * 1000) / 10
    : 0

  return {
    total,
    faturamento,
    inadimplentes: inadimplentes.length,
    taxaInadimplencia,
    emRisco: riscoEvasao.map((x) => x.aluno),
    riscoEvasao,
    inativosAntigos,
    semPrimeiroCheckin
  }
}

// Conta check-ins por dia (últimos `dias` dias) — usado no gráfico do dashboard
export function checkinsPorDia(checkins, dias = 7) {
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)
  const resultado = []
  for (let i = dias - 1; i >= 0; i--) {
    const dia = new Date(hoje)
    dia.setDate(hoje.getDate() - i)
    const chave = dia.toDateString()
    const total = (checkins || []).filter((c) => {
      const d = new Date(c.data_hora)
      return d.toDateString() === chave
    }).length
    resultado.push({ data: dia, total })
  }
  return resultado
}
