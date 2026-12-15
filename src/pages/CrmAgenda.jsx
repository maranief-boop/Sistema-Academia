// =====================================================================
// CRM — Agenda de Agendamentos
// Agendamentos são leads com data_preferida preenchida (tabela "leads")
// =====================================================================
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Trash2,
  CalendarDays,
  ClipboardList,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Target
} from 'lucide-react'
import { useLeads } from '../hooks/useLeads'
import { useToast } from '../components/Toast'
import { Button, Card, EstadoVazio, Spinner } from '../components/ui'
import {
  STAGES,
  dataAgendamentoLead,
  horarioAgendamentoLead,
  isAgendamentoAtivo
} from '../utils/leads'
import { linkWhatsApp } from '../utils/whatsapp'
import { dataParaInput } from '../utils/format'

const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const MESES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro'
]

export default function CrmAgenda() {
  const { leads, carregando, atualizar, remover } = useLeads()
  const { toast } = useToast()
  const hoje = new Date()
  const [ano, setAno] = useState(hoje.getFullYear())
  const [mes, setMes] = useState(hoje.getMonth())
  const [diaSelecionado, setDiaSelecionado] = useState(dataParaInput(hoje))

  const porData = useMemo(() => {
    const mapa = {}
    leads.filter(Boolean).forEach((l) => {
      if (!isAgendamentoAtivo(l)) return
      const chave = dataAgendamentoLead(l)
      if (!chave) return
      if (!mapa[chave]) mapa[chave] = []
      mapa[chave].push(l)
    })
    return mapa
  }, [leads])

  const totalAgendamentos = useMemo(
    () => Object.values(porData).reduce((a, b) => a + b.length, 0),
    [porData]
  )

  const primeiroDia = new Date(ano, mes, 1)
  const diaInicioSemana = primeiroDia.getDay()
  const ultimoDia = new Date(ano, mes + 1, 0).getDate()
  const hojeStr = dataParaInput(hoje)

  const celulas = [
    ...Array(diaInicioSemana).fill(null),
    ...Array.from({ length: ultimoDia }, (_, i) => {
      const d = new Date(ano, mes, i + 1)
      const str = dataParaInput(d)
      return { dia: i + 1, str, qtd: (porData[str] || []).length }
    })
  ]

  const mudarMes = (delta) => {
    const novaData = new Date(ano, mes + delta, 1)
    setMes(novaData.getMonth())
    setAno(novaData.getFullYear())
  }

  const agendamentosDia = useMemo(() => {
    const lista = porData[diaSelecionado] || []
    return [...lista].sort((a, b) => {
      const ha = horarioAgendamentoLead(a) || '99:99'
      const hb = horarioAgendamentoLead(b) || '99:99'
      return ha.localeCompare(hb)
    })
  }, [porData, diaSelecionado])

  const horariosOcupados = useMemo(() => {
    const contagem = {}
    agendamentosDia.forEach((l) => {
      const chave = horarioAgendamentoLead(l) || 'Sem horário'
      contagem[chave] = (contagem[chave] || 0) + 1
    })
    return Object.entries(contagem).sort(([a], [b]) => {
      if (a === 'Sem horário') return 1
      if (b === 'Sem horário') return -1
      return a.localeCompare(b)
    })
  }, [agendamentosDia])

  const diaFormatado = new Date(`${diaSelecionado}T12:00:00`).toLocaleDateString(
    'pt-BR',
    { day: '2-digit', month: 'long', year: 'numeric' }
  )

  const confirmar = async (lead) => {
    if (!lead) return
    const r = await atualizar(lead.id, { status: 'confirmado', stage: 'agendamento' })
    if (r.erro) toast(`Erro ao confirmar: ${r.erro}`, 'erro')
    else toast(`Agendamento de ${lead.nome} confirmado!`)
  }

  const cancelar = async (lead) => {
    if (!lead) return
    if (!window.confirm(`Cancelar o agendamento de "${lead?.nome}" e liberar a vaga?`)) return
    const r = await atualizar(lead.id, { status: 'cancelado', stage: 'atendimento' })
    if (r.erro) toast(`Erro ao cancelar: ${r.erro}`, 'erro')
    else toast('Agendamento cancelado — vaga liberada!')
  }

  const excluir = async (lead) => {
    if (!lead) return
    if (!window.confirm(`Excluir o agendamento de "${lead?.nome}"?`)) return
    const r = await remover(lead.id)
    if (r.erro) toast(`Erro ao excluir: ${r.erro}`, 'erro')
    else toast('Agendamento excluído — vaga liberada!')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-100">
            Agenda de Agendamentos
          </h1>
          <p className="text-sm text-zinc-500">
            Aulas experimentais marcadas pelo site e pelo atendimento
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/app/crm/leads">
            <Button variante="secundario" tamanho="sm">
              <ClipboardList className="h-4 w-4" /> Voltar ao Kanban
            </Button>
          </Link>
          <span className="rounded-xl bg-zinc-100 px-3 py-2 text-xs font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
            Total: <strong className="text-orange-500">{totalAgendamentos}</strong>{' '}
            agendamentos
          </span>
        </div>
      </div>

      {carregando ? (
        <Spinner />
      ) : (
        <>
          <Card className="p-4 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => mudarMes(-1)}
                  className="rounded-lg bg-zinc-100 p-2 text-zinc-500 transition hover:text-zinc-900 dark:bg-zinc-800 dark:hover:text-zinc-100"
                  aria-label="Mês anterior"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                  {MESES[mes]} {ano}
                </h3>
                <button
                  onClick={() => mudarMes(1)}
                  className="rounded-lg bg-zinc-100 p-2 text-zinc-500 transition hover:text-zinc-900 dark:bg-zinc-800 dark:hover:text-zinc-100"
                  aria-label="Próximo mês"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <span className="text-xs text-zinc-500">
                {new Date().toLocaleDateString('pt-BR')}
              </span>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-zinc-500">
              {DIAS_SEMANA.map((d, i) => (
                <div key={i} className="py-1">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {celulas.map((c, i) =>
                c === null ? (
                  <div key={i} className="min-h-14 rounded-xl" />
                ) : (
                  <button
                    key={i}
                    onClick={() => setDiaSelecionado(c.str)}
                    title={
                      c.qtd > 0
                        ? `${c.qtd} agendamento(s) em ${c.str.split('-').reverse().join('/')}`
                        : undefined
                    }
                    className={`relative flex min-h-14 flex-col items-center justify-center rounded-xl text-sm font-semibold transition ${
                      c.str === diaSelecionado
                        ? 'bg-primary-600 text-white shadow'
                        : c.qtd > 0
                          ? 'bg-orange-500/10 text-zinc-900 ring-1 ring-orange-500/30 hover:bg-orange-500/20 dark:text-zinc-100'
                          : c.str === hojeStr
                            ? 'bg-primary-500/10 text-primary-600 dark:text-primary-400'
                            : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {c.dia}
                    {c.qtd > 0 && (
                      <span
                        className={`mt-0.5 rounded-full px-1.5 text-[10px] font-bold ${
                          c.str === diaSelecionado
                            ? 'bg-white/25 text-white'
                            : 'bg-orange-500 text-white'
                        }`}
                      >
                        {c.qtd}
                      </span>
                    )}
                  </button>
                )
              )}
            </div>
          </Card>

          <Card className="p-5">
            <div className="mb-3 flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-orange-500" />
              <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                {diaFormatado}
              </h4>
              <span className="rounded-full bg-orange-500/10 px-2 py-0.5 text-xs font-bold text-orange-500">
                {agendamentosDia.length}
              </span>
            </div>

            {agendamentosDia.length === 0 ? (
              <EstadoVazio
                icone={ClipboardList}
                titulo="Nenhum agendamento neste dia"
                descricao="Selecione outro dia no calendário acima."
              />
            ) : (
              <div className="space-y-4">
                {/* Horários ocupados do dia selecionado */}
                <div className="rounded-xl border border-orange-500/20 bg-orange-500/5 p-3">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-orange-600 dark:text-orange-400">
                    <Clock className="h-3.5 w-3.5" />
                    Horários ocupados neste dia
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {horariosOcupados.map(([hora, qtd]) => (
                      <span
                        key={hora}
                        className="inline-flex items-center gap-1 rounded-lg bg-orange-500/15 px-2.5 py-1 text-xs font-bold text-orange-700 dark:text-orange-300"
                      >
                        {hora}
                        {qtd > 1 && (
                          <span className="rounded-full bg-orange-500 px-1.5 text-[10px] text-white">
                            {qtd}
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                {agendamentosDia.map((lead) => {
                  const st = STAGES[lead?.stage] || STAGES.agendamento
                  const horaFmt = horarioAgendamentoLead(lead)
                  const wa = linkWhatsApp(
                    lead.telefone,
                    `Olá, ${lead.nome}! Confirmando sua aula experimental ${horaFmt ? `às ${horaFmt} ` : ''}em ${diaFormatado}. 💪`
                  )
                  return (
                    <div
                      key={lead.id}
                      className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3 dark:border-zinc-700 dark:bg-zinc-800"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-bold text-zinc-900 dark:text-zinc-100">
                            {lead?.nome || 'Sem nome'}
                          </p>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              lead?.status === 'confirmado'
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : st.chip
                            }`}
                          >
                            {lead?.status === 'confirmado' ? 'Confirmado' : st.curto}
                          </span>
                          {lead?.objetivo && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                              <Target className="h-2.5 w-2.5" />
                              {lead.objetivo}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-zinc-500">
                          {lead?.telefone || 'Sem telefone'}
                          {horaFmt ? ` · às ${horaFmt}` : ''}
                        </p>
                        {lead?.observacao_saude && (
                          <p className="mt-1 flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                            <span>{lead.observacao_saude}</span>
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {lead?.status !== 'confirmado' && (
                          <button
                            onClick={() => confirmar(lead)}
                            title="Confirmar agendamento"
                            className="rounded-md p-2 text-emerald-500 transition hover:bg-emerald-500/10"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </button>
                        )}
                        {wa && (
                          <a
                            href={wa}
                            target="_blank"
                            rel="noreferrer"
                            title="Chamar no WhatsApp"
                            className="rounded-md p-2 text-green-500 transition hover:bg-green-500/10"
                          >
                            <MessageCircle className="h-4 w-4" />
                          </a>
                        )}
                        <button
                          onClick={() => cancelar(lead)}
                          title="Cancelar agendamento (libera a vaga)"
                          className="rounded-md p-2 text-amber-500 transition hover:bg-amber-500/10"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => excluir(lead)}
                          title="Excluir"
                          className="rounded-md p-2 text-zinc-400 transition hover:bg-red-500/10 hover:text-red-500"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  )
                })}
                </div>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  )
}
