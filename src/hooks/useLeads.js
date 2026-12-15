// =====================================================================
// Hook de dados do CRM — usa a MESMA instância do Supabase do sistema
// (src/lib/supabase.js). Substituto do Firestore usado no site/CRM antigo.
// =====================================================================
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { formatarHorario } from '../utils/leads'

function statusPadraoParaStage(stage) {
  if (stage === 'atendimento') return 'em_atendimento'
  if (stage === 'agendamento') return 'experimental'
  return stage || 'novo'
}

export function useLeads() {
  const [leads, setLeads] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState(null)

  const carregar = useCallback(async () => {
    setCarregando(true)
    let { data, error } = await supabase
      .from('leads')
      .select('*')
      .order('data_captura', { ascending: false })
    // Fallback resiliente: se o cache do PostgREST ainda não conhece alguma
    // coluna nova da tabela leads, o select('*') falha. Buscamos as colunas
    // base para que os leads antigos continuem aparecendo.
    if (error) {
      const { data: d2, error: e2 } = await supabase
        .from('leads')
        .select(
          'id, nome, telefone, origem, stage, notas, data_preferida, horario_preferido, data_captura, created_at'
        )
        .order('data_captura', { ascending: false })
      if (!e2) {
        data = d2
        error = null
      }
    }
    if (error) {
      setErro(error.message)
    } else {
      setLeads((data || []).filter(Boolean))
      setErro(null)
    }
    setCarregando(false)
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  const criar = useCallback(
    async (dados) => {
      const dataLimpa = (dados.data_agendada || dados.data_preferida || '').slice(0, 10) || null
      const horaLimpa = formatarHorario(dados.horario || dados.horario_preferido) || null
      const stage = dados.stage || (dataLimpa ? 'agendamento' : 'novo')
      const payload = {
        nome: dados.nome,
        telefone: dados.telefone || null,
        origem: dados.origem || 'Site Institucional',
        stage,
        status: dados.status || statusPadraoParaStage(stage),
        objetivo: dados.objetivo || null,
        observacao_saude: dados.observacao_saude || null,
        notas: dados.notas || null,
        data_preferida: dataLimpa,
        data_agendada: dataLimpa,
        horario_preferido: horaLimpa,
        horario: horaLimpa
      }
      const { data, error } = await supabase
        .from('leads')
        .insert(payload)
        .select()
        .single()
      if (error) return { erro: error.message }
      if (!data) return { erro: 'Nenhum dado retornado' }
      setLeads((prev) => [data, ...prev])
      return { dados: data }
    },
    []
  )

  const atualizar = useCallback(async (id, mudancas) => {
    const payload = { ...mudancas }
    if (payload.data_agendada !== undefined || payload.data_preferida !== undefined) {
      const dataLimpa =
        String(payload.data_agendada ?? payload.data_preferida ?? '').slice(0, 10) || null
      payload.data_agendada = dataLimpa
      payload.data_preferida = dataLimpa
    }
    if (payload.horario !== undefined || payload.horario_preferido !== undefined) {
      const horaLimpa =
        formatarHorario(payload.horario ?? payload.horario_preferido) || null
      payload.horario = horaLimpa
      payload.horario_preferido = horaLimpa
    }
    const { data, error } = await supabase
      .from('leads')
      .update(payload)
      .eq('id', id)
      .select()
      .single()
    if (error) return { erro: error.message }
    if (data) setLeads((prev) => prev.map((l) => (l.id === id ? data : l)))
    return { dados: data }
  }, [])

  const remover = useCallback(async (id) => {
    const { error } = await supabase.from('leads').delete().eq('id', id)
    if (error) return { erro: error.message }
    setLeads((prev) => prev.filter((l) => l.id !== id))
    return {}
  }, [])

  return { leads, carregando, erro, carregar, criar, atualizar, remover }
}
