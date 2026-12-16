// =====================================================================
// Formulário de cadastro/edição de aluno (usado em Alunos e Financeiro)
// =====================================================================
import { useState } from 'react'
import { Eye, EyeOff, RefreshCw } from 'lucide-react'
import { Button, Input, Label, Select } from './ui'
import { paraInputDate } from '../utils/format'

const STATUS_PAGAMENTO_VALIDOS = ['em_dia', 'vencendo', 'inadimplente']

const ALUNO_VAZIO = {
  nome: '',
  telefone: '',
  cpf: '',
  pin: '',
  plano_valor: '',
  data_vencimento: '',
  status_pagamento: 'em_dia'
}

export default function FormAluno({
  inicial = null,
  salvando,
  erroApi = '',
  onSalvar,
  onCancelar
}) {
  const [form, setForm] = useState(
    inicial
      ? {
          nome: inicial.nome || '',
          telefone: inicial.telefone || '',
          cpf: inicial.cpf || '',
          pin: inicial.pin || '',
          plano_valor: inicial.plano_valor != null ? String(inicial.plano_valor) : '',
          data_vencimento: paraInputDate(inicial.data_vencimento),
          status_pagamento: STATUS_PAGAMENTO_VALIDOS.includes(inicial.status_pagamento)
            ? inicial.status_pagamento
            : 'em_dia'
        }
      : ALUNO_VAZIO
  )
  const [erros, setErros] = useState({})
  const [mostrarPin, setMostrarPin] = useState(false)

  const set = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }))

  const gerarPinAleatorio = () => {
    const novo = String(Math.floor(100000 + Math.random() * 900000))
    set('pin', novo)
    setMostrarPin(true)
  }

  const validar = () => {
    const e = {}
    if (!form.nome.trim()) e.nome = 'Informe o nome do aluno'
    if (form.pin.trim() && !/^\d{4,6}$/.test(form.pin.trim()))
      e.pin = 'O PIN deve ter de 4 a 6 dígitos numéricos'
    const valorNum = Number(String(form.plano_valor || 0).replace(',', '.'))
    if (form.plano_valor === '' || !Number.isFinite(valorNum) || valorNum < 0)
      e.plano_valor = 'Valor inválido'
    setErros(e)
    return Object.keys(e).length === 0
  }

  const enviar = (ev) => {
    ev.preventDefault()
    if (!validar()) return
    const valorNum = Number(String(form.plano_valor || 0).replace(',', '.'))
    const statusLimpo = STATUS_PAGAMENTO_VALIDOS.includes(form.status_pagamento)
      ? form.status_pagamento
      : 'em_dia'
    onSalvar({
      nome: form.nome.trim(),
      telefone: form.telefone.trim() || null,
      cpf: form.cpf.trim() || null,
      pin: form.pin.trim() || null,
      plano_valor: Number.isFinite(valorNum) && valorNum >= 0 ? valorNum : 0,
      data_vencimento: form.data_vencimento || null,
      status_pagamento: statusLimpo
    })
  }

  const campoErro = (nome) =>
    erros[nome] ? (
      <p className="mt-1 text-xs font-medium text-red-600">{erros[nome]}</p>
    ) : null

  return (
    <form onSubmit={enviar} className="space-y-4">
      <div>
        <Label>Nome completo *</Label>
        <Input
          value={form.nome}
          onChange={(e) => set('nome', e.target.value)}
          placeholder="Ex.: João da Silva"
          autoFocus
        />
        {campoErro('nome')}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label>Telefone / WhatsApp</Label>
          <Input
            value={form.telefone}
            onChange={(e) => set('telefone', e.target.value)}
            placeholder="(11) 99999-9999"
            inputMode="tel"
          />
        </div>
        <div>
          <Label>CPF (acesso do aluno)</Label>
          <Input
            value={form.cpf}
            onChange={(e) => set('cpf', e.target.value)}
            placeholder="123.456.789-00"
            inputMode="numeric"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label>Valor da mensalidade (R$)</Label>
          <Input
            type="number"
            step="0.01"
            min="0"
            value={form.plano_valor}
            onChange={(e) => set('plano_valor', e.target.value)}
            placeholder="0,00"
          />
          {campoErro('plano_valor')}
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between gap-2">
            <Label className="mb-0">PIN do Portal do Aluno (4 a 6 dígitos)</Label>
            <button
              type="button"
              onClick={gerarPinAleatorio}
              className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold text-primary-600 transition hover:bg-primary-50 dark:text-primary-400 dark:hover:bg-primary-950"
              title="Gerar PIN aleatório de 6 dígitos"
            >
              <RefreshCw className="h-3 w-3" />
              Gerar PIN
            </button>
          </div>
          <div className="relative">
            <Input
              type={mostrarPin ? 'text' : 'password'}
              value={form.pin}
              onChange={(e) => set('pin', e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="Opcional (padrão: 4 primeiros do CPF)"
              inputMode="numeric"
              maxLength={6}
              className="pr-9"
            />
            <button
              type="button"
              onClick={() => setMostrarPin(!mostrarPin)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 transition hover:text-zinc-600 dark:hover:text-zinc-300"
              tabIndex={-1}
            >
              {mostrarPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {campoErro('pin')}
          <p className="mt-1 text-[11px] text-zinc-400">
            Se vazio, o aluno entra com os 4 primeiros dígitos do CPF.
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label>Data de vencimento</Label>
          <Input
            type="date"
            value={form.data_vencimento}
            onChange={(e) => set('data_vencimento', e.target.value)}
          />
        </div>
        <div>
          <Label>Status de pagamento</Label>
          <Select
            value={form.status_pagamento}
            onChange={(e) => set('status_pagamento', e.target.value)}
          >
            <option value="em_dia">Em dia</option>
            <option value="vencendo">Vencendo</option>
            <option value="inadimplente">Inadimplente</option>
          </Select>
        </div>
      </div>

      {erroApi && (
        <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {erroApi}
        </div>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variante="secundario" onClick={onCancelar}>
          Cancelar
        </Button>
        <Button type="submit" carregando={salvando}>
          {inicial ? 'Salvar alterações' : 'Cadastrar aluno'}
        </Button>
      </div>
    </form>
  )
}
