// =====================================================================
// Hook da Agenda do Site & Capacidade (`horarios_agendamento` + RPCs)
// - Gestor: listar, adicionar, editar, ativar/desativar e remover horários
// - Site público: consultar vagas disponíveis por data e agendar com trava
// =====================================================================
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import {
  formatarHorario,
  dataAgendamentoLead,
  horarioAgendamentoLead,
  isAgendamentoAtivo
} from '../utils/leads'

export const HORARIOS_PADRAO = [
  { id: 'padrao-0700', turno: 'Manhã', hora: '07:00', ativo: true, max_vagas: 1 },
  { id: 'padrao-0800', turno: 'Manhã', hora: '08:00', ativo: true, max_vagas: 1 },
  { id: 'padrao-0900', turno: 'Manhã', hora: '09:00', ativo: true, max_vagas: 1 },
  { id: 'padrao-1000', turno: 'Manhã', hora: '10:00', ativo: true, max_vagas: 1 },
  { id: 'padrao-1100', turno: 'Manhã', hora: '11:00', ativo: true, max_vagas: 1 },
  { id: 'padrao-1200', turno: 'Tarde', hora: '12:00', ativo: true, max_vagas: 1 },
  { id: 'padrao-1300', turno: 'Tarde', hora: '13:00', ativo: true, max_vagas: 1 },
  { id: 'padrao-1400', turno: 'Tarde', hora: '14:00', ativo: true, max_vagas: 1 },
  { id: 'padrao-1500', turno: 'Tarde', hora: '15:00', ativo: true, max_vagas: 1 },
  { id: 'padrao-1600', turno: 'Tarde', hora: '16:00', ativo: true, max_vagas: 1 },
  { id: 'padrao-1700', turno: 'Tarde', hora: '17:00', ativo: true, max_vagas: 1 },
  { id: 'padrao-1800', turno: 'Noite', hora: '18:00', ativo: true, max_vagas: 1 },
  { id: 'padrao-1900', turno: 'Noite', hora: '19:00', ativo: true, max_vagas: 1 },
  { id: 'padrao-2000', turno: 'Noite', hora: '20:00', ativo: true, max_vagas: 1 }
]

export function turnoPorHora(hora) {
  const [h] = formatarHorario(hora).split(':').map(Number)
  if (Number.isNaN(h)) return 'Manhã'
  if (h < 12) return 'Manhã'
  if (h < 18) return 'Tarde'
  return 'Noite'
}

export function useAgendaSite({ carregarAoIniciar = true } = {}) {
  const [horarios, setHorarios] = useState([])
  const [carregando, setCarregando] = useState(carregarAoIniciar)
  const [tabelaIndisponivel, setTabelaIndisponivel] = useState(false)

  const carregar = useCallback(async () => {
    setCarregando(true)
    const { data, error } = await supabase
      .from('horarios_agendamento')
      .select('*')
      .order('hora')
    if (error) {
      setTabelaIndisponivel(true)
      setHorarios(HORARIOS_PADRAO)
    } else {
      setTabelaIndisponivel(false)
      setHorarios(
        (data || []).map((h) => ({
          ...h,
          hora: formatarHorario(h.hora) || h.hora,
          max_vagas: Math.max(1, Number(h.max_vagas) || 1)
        }))
      )
    }
    setCarregando(false)
  }, [])

  useEffect(() => {
    if (carregarAoIniciar) carregar()
  }, [carregarAoIniciar, carregar])

  const criarHorario = useCallback(async ({ turno, hora, max_vagas = 1, ativo = true }) => {
    const horaLimpa = formatarHorario(hora)
    if (!horaLimpa) throw new Error('Informe um horário válido no formato HH:MM.')
    const vagas = Math.max(1, parseInt(max_vagas, 10) || 1)
    const { data, error } = await supabase
      .from('horarios_agendamento')
      .insert({ turno, hora: horaLimpa, max_vagas: vagas, ativo: Boolean(ativo) })
      .select()
      .single()
    if (error) throw error
    setHorarios((prev) =>
      [...prev, data].sort((a, b) => a.hora.localeCompare(b.hora))
    )
    return data
  }, [])

  const atualizarHorario = useCallback(async (id, patch) => {
    const payload = { ...patch }
    if (payload.hora !== undefined) {
      const horaLimpa = formatarHorario(payload.hora)
      if (!horaLimpa) throw new Error('Horário inválido (use HH:MM).')
      payload.hora = horaLimpa
    }
    if (payload.max_vagas !== undefined) {
      payload.max_vagas = Math.max(1, parseInt(payload.max_vagas, 10) || 1)
    }
    const { data, error } = await supabase
      .from('horarios_agendamento')
      .update(payload)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    setHorarios((prev) =>
      prev
        .map((h) => (h.id === id ? data : h))
        .sort((a, b) => a.hora.localeCompare(b.hora))
    )
    return data
  }, [])

  const removerHorario = useCallback(async (id) => {
    const { error } = await supabase
      .from('horarios_agendamento')
      .delete()
      .eq('id', id)
    if (error) throw error
    setHorarios((prev) => prev.filter((h) => h.id !== id))
  }, [])

  // Consulta disponibilidade para uma data via RPC segura (fallback se RPC não existir)
  const carregarDisponibilidade = useCallback(async (dataSelecionada) => {
    if (!dataSelecionada) return []
    const { data, error } = await supabase.rpc('get_disponibilidade_agendamento', {
      p_data: dataSelecionada
    })
    if (!error && Array.isArray(data)) {
      return data.map((s) => ({
        ...s,
        hora: formatarHorario(s.hora) || s.hora,
        max_vagas: Math.max(1, Number(s.max_vagas) || 1),
        ocupados: Number(s.ocupados) || 0,
        vagas_restantes: Math.max(0, Number(s.vagas_restantes) || 0)
      }))
    }

    // Fallback se a função RPC ainda não tiver sido aplicada no banco
    const { data: slotsData, error: slotsErr } = await supabase
      .from('horarios_agendamento')
      .select('*')
      .eq('ativo', true)
      .order('hora')
    const baseSlots = !slotsErr && slotsData?.length
      ? slotsData
      : HORARIOS_PADRAO

    const { data: leadsData } = await supabase
      .from('leads')
      .select('stage, status, data_preferida, data_agendada, horario_preferido, horario')

    const contagem = {}
    ;(leadsData || []).forEach((l) => {
      if (!isAgendamentoAtivo(l)) return
      if (dataAgendamentoLead(l) !== dataSelecionada) return
      const h = horarioAgendamentoLead(l)
      if (h) contagem[h] = (contagem[h] || 0) + 1
    })

    return baseSlots
      .filter((s) => s.ativo !== false)
      .map((s) => {
        const hora = formatarHorario(s.hora) || s.hora
        const max = Math.max(1, Number(s.max_vagas) || 1)
        const ocupados = contagem[hora] || 0
        return {
          id: s.id,
          turno: s.turno,
          hora,
          max_vagas: max,
          ocupados,
          vagas_restantes: Math.max(0, max - ocupados)
        }
      })
  }, [])

  // Insere agendamento no banco com trava anti-duplicidade via RPC
  const agendarAula = useCallback(async (dados) => {
    const horaLimpa = formatarHorario(dados.horario)
    const { data, error } = await supabase.rpc('agendar_aula_experimental', {
      p_nome: dados.nome,
      p_telefone: dados.telefone,
      p_objetivo: dados.objetivo || null,
      p_data_agendada: dados.data_agendada,
      p_horario: horaLimpa,
      p_observacao_saude: dados.observacao_saude || null,
      p_consentimento_lgpd: Boolean(dados.consentimento_lgpd)
    })

    if (!error) return { dados: data }

    const msg = String(error.message || '')
    const rpcAusente =
      error.code === 'PGRST202' ||
      error.code === '42883' ||
      msg.includes('agendar_aula_experimental')

    if (!rpcAusente) {
      return {
        erro: msg || 'Não foi possível concluir o agendamento.',
        lotado: msg.toLowerCase().includes('preenchido')
      }
    }

    // Fallback caso a RPC ainda não exista no Supabase
    const { error: insertErr } = await supabase.from('leads').insert({
      nome: dados.nome,
      telefone: dados.telefone,
      origem: 'Site Institucional',
      stage: 'agendamento',
      status: 'experimental',
      objetivo: dados.objetivo || null,
      observacao_saude: dados.observacao_saude || null,
      consentimento_lgpd: Boolean(dados.consentimento_lgpd),
      data_preferida: dados.data_agendada,
      data_agendada: dados.data_agendada,
      horario_preferido: horaLimpa,
      horario: horaLimpa
    })
    if (insertErr) {
      return { erro: insertErr.message || 'Erro ao salvar agendamento.' }
    }
    return {
      dados: {
        nome: dados.nome,
        data_agendada: dados.data_agendada,
        horario: horaLimpa
      }
    }
  }, [])

  return {
    horarios,
    carregando,
    tabelaIndisponivel,
    carregar,
    criarHorario,
    atualizarHorario,
    removerHorario,
    carregarDisponibilidade,
    agendarAula
  }
}
