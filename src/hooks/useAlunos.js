// =====================================================================
// Hook de alunos — CRUD real via Supabase (tabela `alunos`)
// =====================================================================
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const STATUS_PAGAMENTO_VALIDOS = new Set(['em_dia', 'vencendo', 'inadimplente'])

function textoOpcionalOuNull(valor) {
  if (valor == null) return null
  const limpo = String(valor).trim()
  return limpo ? limpo : null
}

function dataOuNull(valor) {
  const limpo = textoOpcionalOuNull(valor)
  if (!limpo) return null
  const iso = limpo.slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso : null
}

function numeroPlanoValido(valor) {
  if (valor === '' || valor == null) return 0
  const n = Number(String(valor).replace(',', '.'))
  return Number.isFinite(n) && n >= 0 ? n : 0
}

function normalizarStatusPagamento(valor) {
  return STATUS_PAGAMENTO_VALIDOS.has(valor) ? valor : 'em_dia'
}

// Higieniza estritamente as colunas reais de `public.alunos` antes de INSERT/PATCH,
// removendo id/created_at/campos auxiliares de UI e convertendo "" em null.
export function higienizarPayloadAluno(payload, { isCreate = false } = {}) {
  const origem = payload || {}
  const body = {}

  if (isCreate || 'nome' in origem) {
    body.nome = String(origem.nome || '').trim()
  }
  if (isCreate || 'telefone' in origem) {
    body.telefone = textoOpcionalOuNull(origem.telefone)
  }
  if (isCreate || 'cpf' in origem) {
    body.cpf = textoOpcionalOuNull(origem.cpf)
  }
  if (isCreate || 'pin' in origem) {
    body.pin = textoOpcionalOuNull(origem.pin)
  }
  if (isCreate || 'plano_valor' in origem) {
    body.plano_valor = numeroPlanoValido(origem.plano_valor)
  }
  if (isCreate || 'status_pagamento' in origem) {
    body.status_pagamento = normalizarStatusPagamento(origem.status_pagamento)
  }
  if (isCreate || 'data_vencimento' in origem) {
    body.data_vencimento = dataOuNull(origem.data_vencimento)
  }
  if ('data_ultimo_pagamento' in origem) {
    body.data_ultimo_pagamento = dataOuNull(origem.data_ultimo_pagamento)
  }
  if ('forma_pagamento' in origem) {
    body.forma_pagamento = textoOpcionalOuNull(origem.forma_pagamento)
  }

  return body
}

function criarErroSupabase(error, fallback) {
  const mensagem = error?.message || fallback
  const detalhes = error?.details ? ` (${error.details})` : ''
  const dica = error?.hint ? ` — ${error.hint}` : ''
  const err = new Error(`${mensagem}${detalhes}${dica}`)
  err.details = error?.details || ''
  err.hint = error?.hint || ''
  err.code = error?.code || ''
  return err
}

export function useAlunos() {
  const [alunos, setAlunos] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState(null)

  const carregar = useCallback(async () => {
    setCarregando(true)
    let { data, error } = await supabase
      .from('alunos')
      .select('*')
      .order('nome')
    // Fallback resiliente: se o PostgREST ainda não conhece as colunas novas
    // (data_ultimo_pagamento / forma_pagamento) no cache de schema, o select('*')
    // falha com 400. Buscamos então apenas as colunas base para garantir que os
    // alunos antigos apareçam na listagem.
    if (error) {
      const { data: d2, error: e2 } = await supabase
        .from('alunos')
        .select('id, nome, telefone, cpf, pin, plano_valor, status_pagamento, data_vencimento, data_ultimo_pagamento, forma_pagamento, created_at')
        .order('nome')
      if (!e2) {
        data = d2
        error = null
      } else {
        const { data: d3, error: e3 } = await supabase
          .from('alunos')
          .select('id, nome, telefone, cpf, plano_valor, status_pagamento, data_vencimento, data_ultimo_pagamento, forma_pagamento, created_at')
          .order('nome')
        if (!e3) {
          data = d3
          error = null
        }
      }
    }
    if (error) setErro(error.message)
    else setAlunos(data || [])
    setCarregando(false)
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  // INSERT
  const criar = useCallback(async (payload) => {
    const body = higienizarPayloadAluno(payload, { isCreate: true })
    let { data, error } = await supabase
      .from('alunos')
      .insert(body)
      .select()
      .single()
    if (error && !body.pin && String(error.message || '').includes('pin')) {
      const { pin: _omit, ...semPin } = body
      const res = await supabase.from('alunos').insert(semPin).select().single()
      data = res.data
      error = res.error
    }
    if (error) throw criarErroSupabase(error, 'Erro ao cadastrar aluno.')
    setAlunos((prev) => [...prev, data].sort((a, b) => a.nome.localeCompare(b.nome)))
    return data
  }, [])

  // UPDATE
  const atualizar = useCallback(async (id, payload) => {
    const body = higienizarPayloadAluno(payload, { isCreate: false })
    let { data, error } = await supabase
      .from('alunos')
      .update(body)
      .eq('id', id)
      .select()
      .single()
    if (error && !body.pin && String(error.message || '').includes('pin')) {
      const { pin: _omit, ...semPin } = body
      const res = await supabase.from('alunos').update(semPin).eq('id', id).select().single()
      data = res.data
      error = res.error
    }
    if (error) throw criarErroSupabase(error, 'Erro ao atualizar aluno.')
    setAlunos((prev) => prev.map((a) => (a.id === id ? data : a)))
    return data
  }, [])

  // DELETE
  const remover = useCallback(async (id) => {
    const { error } = await supabase.from('alunos').delete().eq('id', id)
    if (error) throw criarErroSupabase(error, 'Erro ao excluir aluno.')
    setAlunos((prev) => prev.filter((a) => a.id !== id))
  }, [])

  return { alunos, carregando, erro, carregar, criar, atualizar, remover }
}
