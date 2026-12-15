// =====================================================================
// CRM — Pipeline de Leads (Kanban + métricas + gráficos + CSV)
// Dados vêm do Supabase (tabela "leads") via src/hooks/useLeads.js
// =====================================================================
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Plus,
  Download,
  MessageCircle,
  Pencil,
  Trash2,
  ArrowRight,
  Inbox,
  UserPlus,
  Headset,
  CheckCircle2,
  CalendarDays,
  Target,
  AlertTriangle
} from 'lucide-react'
import { useLeads } from '../hooks/useLeads'
import { useAlunos } from '../hooks/useAlunos'
import { useToast } from '../components/Toast'
import { Modal } from '../components/Modal'
import {
  Button,
  Input,
  Label,
  Select,
  Card,
  EstadoVazio,
  Spinner
} from '../components/ui'
import {
  STAGES,
  STAGES_ORDER,
  OBJETIVOS_AGENDAMENTO,
  getPeriodStart,
  formatarCaptura,
  construirSerie,
  construirDoughnut,
  dataReferenciaLead,
  dataAgendamentoLead,
  horarioAgendamentoLead,
  baixarCSV
} from '../utils/leads'

function normalizarStageKanban(stage) {
  if (stage === 'em_atendimento') return 'atendimento'
  if (stage === 'experimental' || stage === 'confirmado') return 'agendamento'
  return stage || 'novo'
}
import { linkWhatsApp } from '../utils/whatsapp'

const PERIODOS = [
  { valor: 'hoje', rotulo: 'Hoje' },
  { valor: 'semana', rotulo: 'Semana' },
  { valor: 'mes', rotulo: 'Mês' },
  { valor: 'ano', rotulo: 'Ano' }
]

const CARD = 'bg-zinc-900'

function CardMetrica({ rotulo, valor, cor, icone: Icone, sufixo }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            {rotulo}
          </p>
          <p className={`mt-1 text-2xl font-extrabold ${cor}`}>
            {valor}
            {sufixo && (
              <span className="ml-1 text-sm font-semibold text-zinc-500">
                {sufixo}
              </span>
            )}
          </p>
        </div>
        <div className="rounded-xl bg-zinc-100 p-2.5 dark:bg-zinc-800">
          <Icone className={`h-5 w-5 ${cor}`} />
        </div>
      </div>
    </Card>
  )
}

function CardLead({ lead, arrastando, onDragStart, onEdit, onDelete, onMover }) {
  if (!lead) return null
  const stageKanban = normalizarStageKanban(lead?.stage)
  const st = STAGES[stageKanban] || STAGES.novo
  const dataAg = dataAgendamentoLead(lead)
  const horaAg = horarioAgendamentoLead(lead)
  const cancelado = lead?.status === 'cancelado' || lead?.stage === 'cancelado'
  const wa = linkWhatsApp(
    lead?.telefone,
    `Olá, ${lead?.nome}! Aqui é da academia. Tudo bem? 😄`
  )

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', lead?.id)
        e.dataTransfer.effectAllowed = 'move'
        onDragStart(lead?.id)
      }}
      className={`group cursor-grab rounded-xl border border-zinc-200 bg-white p-3 shadow-sm transition hover:border-zinc-300 active:cursor-grabbing dark:border-zinc-700 dark:bg-zinc-800 ${
        arrastando === lead?.id ? 'opacity-50 ring-2 ring-primary-500' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 flex-1 truncate text-sm font-bold text-zinc-900 dark:text-zinc-100">
          {lead?.nome || 'Sem nome'}
        </p>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
            cancelado ? 'bg-red-500/15 text-red-400' : st.chip
          }`}
        >
          {cancelado ? 'Cancelado' : lead?.status === 'confirmado' ? 'Confirmado' : st.curto}
        </span>
      </div>

      <p className="mt-1 truncate text-xs text-zinc-500 dark:text-zinc-400">
        {lead?.telefone || 'Sem telefone'}
        {dataAg
          ? ` · ${dataAg.split('-').reverse().slice(0, 2).join('/')}${
              horaAg ? ` ${horaAg}` : ''
            }`
          : ''}
      </p>

      {(lead?.objetivo || lead?.observacao_saude) && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {lead?.objetivo && (
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
              <Target className="h-3 w-3 shrink-0" />
              {lead.objetivo}
            </span>
          )}
          {lead?.observacao_saude && (
            <span
              className="inline-flex max-w-full items-center gap-1 rounded-md bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300"
              title={`Lesão / Observação: ${lead.observacao_saude}`}
            >
              <AlertTriangle className="h-3 w-3 shrink-0 text-amber-500" />
              <span className="truncate">{lead.observacao_saude}</span>
            </span>
          )}
        </div>
      )}

      <div className="mt-2 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[10px] text-zinc-400">
          {lead?.origem && (
            <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-medium dark:bg-zinc-700/60">
              {lead.origem}
            </span>
          )}
          <span>{formatarCaptura(dataReferenciaLead(lead))}</span>
        </div>
        <div className="flex items-center gap-1 opacity-100 transition md:opacity-0 md:group-hover:opacity-100">
          {wa && (
            <a
              href={wa}
              target="_blank"
              rel="noreferrer"
              title="Chamar no WhatsApp"
              className="rounded-md p-1.5 text-green-500 transition hover:bg-green-500/10"
            >
              <MessageCircle className="h-3.5 w-3.5" />
            </a>
          )}
          <button
            onClick={() => onEdit(lead)}
            title="Editar"
            className="rounded-md p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-700 dark:hover:text-zinc-200"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => onDelete(lead)}
            title="Excluir"
            className="rounded-md p-1.5 text-zinc-400 transition hover:bg-red-500/10 hover:text-red-500"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap gap-1">
        {STAGES_ORDER.filter((s) => s !== stageKanban).map((s) => (
          <button
            key={s}
            onClick={() => onMover(lead?.id, s)}
            className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold transition ${STAGES[s].chip} hover:brightness-110`}
            title={`Mover para ${STAGES[s].rotulo}`}
          >
            {STAGES[s].curto}
            <ArrowRight className="h-2.5 w-2.5" />
          </button>
        ))}
      </div>
    </div>
  )
}

export default function Crm() {
  const { leads, carregando, erro, criar, atualizar, remover } = useLeads()
  const { alunos: alunosLista, criar: criarAluno } = useAlunos()
  const { toast } = useToast()
  const [periodo, setPeriodo] = useState('semana')
  const [modal, setModal] = useState(null) // null | 'novo' | lead
  const [salvando, setSalvando] = useState(false)
  const [arrastando, setArrastando] = useState(null)

  const filtradas = useMemo(() => {
    const inicio = getPeriodStart(periodo)
    const validos = leads.filter(Boolean)
    if (!inicio) return validos
    return validos.filter((l) => {
      const ref = dataReferenciaLead(l)
      return ref ? new Date(ref) >= inicio : false
    })
  }, [leads, periodo])

  const metricas = useMemo(() => {
    const porStage = STAGES_ORDER.reduce((acc, s) => {
      acc[s] = filtradas.filter((l) => l && normalizarStageKanban(l.stage) === s).length
      return acc
    }, {})
    return { total: filtradas.length, ...porStage }
  }, [filtradas])

  const doughnut = useMemo(
    () => construirDoughnut(STAGES_ORDER.map((s) => metricas[s])),
    [metricas]
  )
  const serie = useMemo(() => construirSerie(filtradas, periodo), [filtradas, periodo])
  const maxSerie = Math.max(1, ...serie.map((b) => b.total))

  // Converte um lead em aluno (aproveita nome e telefone), evitando duplicar
  const converterLeadEmAluno = async (lead) => {
    if (!lead) return
    const tel = (lead.telefone || '').replace(/\D/g, '')
    const jaExiste = alunosLista.some((a) => {
      if (tel) return (a.telefone || '').replace(/\D/g, '') === tel
      return (
        a.nome &&
        lead.nome &&
        a.nome.toLowerCase().trim() === lead.nome.toLowerCase().trim()
      )
    })
    if (jaExiste) {
      toast(`${lead.nome} já consta na lista de alunos.`, 'aviso')
      return
    }
    try {
      await criarAluno({
        nome: lead.nome,
        telefone: lead.telefone,
        status_pagamento: 'em_dia'
      })
      toast(`Lead ${lead.nome} convertido em aluno! 🎉`)
    } catch (e) {
      toast(`Erro ao converter em aluno: ${e.message || e}`, 'erro')
    }
  }

  const moverLead = async (id, stage) => {
    const status =
      stage === 'atendimento'
        ? 'em_atendimento'
        : stage === 'agendamento'
          ? 'experimental'
          : stage
    const r = await atualizar(id, { stage, status })
    if (r.erro) {
      toast(`Erro ao mover lead: ${r.erro}`, 'erro')
      return
    }
    toast(`Lead movido para "${STAGES[stage].curto}"`)
    // Conversão automática: ao virar "Matriculado", cadastra o aluno
    if (stage === 'convertido') {
      const lead = leads.find((l) => l && l.id === id)
      converterLeadEmAluno(lead)
    }
  }

  const abrirEdicao = (lead) => setModal(lead)
  const abrirNovo = () => setModal('novo')

  const excluirLead = async (lead) => {
    if (!lead) return
    if (!window.confirm(`Excluir o lead de "${lead?.nome}"?`)) return
    const r = await remover(lead.id)
    if (r.erro) toast(`Erro ao excluir: ${r.erro}`, 'erro')
    else toast('Lead excluído')
  }

  const salvar = async (evento) => {
    evento.preventDefault()
    const fd = new FormData(evento.currentTarget)
    const stage = fd.get('stage')
    const payload = {
      nome: fd.get('nome'),
      telefone: fd.get('telefone'),
      origem: fd.get('origem'),
      stage,
      status: fd.get('status') || (stage === 'atendimento' ? 'em_atendimento' : stage === 'agendamento' ? 'experimental' : stage),
      objetivo: fd.get('objetivo') || null,
      observacao_saude: fd.get('observacao_saude') || null,
      data_agendada: fd.get('data_preferida') || null,
      horario: fd.get('horario_preferido') || null,
      notas: fd.get('notas')
    }
    if (!payload.nome) return toast('Informe o nome do lead', 'aviso')

    setSalvando(true)
    const r =
      modal === 'novo'
        ? await criar(payload)
        : await atualizar(modal?.id, payload)
    setSalvando(false)
    if (r.erro) return toast(`Erro ao salvar: ${r.erro}`, 'erro')
    setModal(null)
    toast(modal === 'novo' ? 'Lead criado' : 'Lead atualizado')
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho + ações */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-100">
            CRM de Leads
          </h1>
          <p className="text-sm text-zinc-500">
            Pipeline de vendas do Site Institucional
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl bg-zinc-200 p-1 dark:bg-zinc-800">
            {PERIODOS.map((p) => (
              <button
                key={p.valor}
                onClick={() => setPeriodo(p.valor)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  periodo === p.valor
                    ? 'bg-white text-zinc-900 shadow dark:bg-zinc-900 dark:text-zinc-100'
                    : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300'
                }`}
              >
                {p.rotulo}
              </button>
            ))}
          </div>
          <Button variante="secundario" tamanho="sm" onClick={baixarCSV.bind(null, filtradas)}>
            <Download className="h-4 w-4" /> CSV
          </Button>
          <Button tamanho="sm" onClick={abrirNovo}>
            <Plus className="h-4 w-4" /> Novo Lead
          </Button>
        </div>
      </div>

      {/* Link rápido para a agenda */}
      <Link
        to="/app/crm/agenda"
        className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-600 transition hover:border-primary-500/50 hover:text-primary-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
      >
        <CalendarDays className="h-4 w-4" />
        Abrir Agenda de Agendamentos
      </Link>

      {erro && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-600 dark:text-amber-400">
          Não foi possível carregar os leads. Verifique se a tabela{' '}
          <code className="font-mono">leads</code> foi criada no Supabase
          (supabase/schema.sql) e se as credenciais estão no .env.
          <p className="mt-1 break-all text-xs opacity-80">{erro}</p>
        </div>
      )}

      {/* Métricas */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <CardMetrica
          rotulo="Total"
          valor={metricas.total}
          cor="text-zinc-900 dark:text-zinc-100"
          icone={Inbox}
        />
        <CardMetrica
          rotulo="Novos Leads"
          valor={metricas.novo}
          cor="text-blue-500"
          icone={UserPlus}
        />
        <CardMetrica
          rotulo="Em Atendimento"
          valor={metricas.atendimento}
          cor="text-yellow-500"
          icone={Headset}
        />
        <CardMetrica
          rotulo="Aula Experimental"
          valor={metricas.agendamento}
          cor="text-orange-500"
          icone={CalendarDays}
        />
        <CardMetrica
          rotulo="Matriculados"
          valor={metricas.convertido}
          cor="text-green-500"
          icone={CheckCircle2}
        />
      </div>

      {/* Gráficos */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
            Distribuição por Estágio
          </h4>
          <p className="mb-4 text-[11px] text-zinc-500">
            Visão geral do pipeline de vendas
          </p>
          <div className="flex items-center justify-center gap-8">
            <div
              className="relative h-40 w-40 rounded-full"
              style={{ background: doughnut || '#e4e4e7' }}
            >
              <div className="absolute inset-4 flex flex-col items-center justify-center rounded-full bg-white dark:bg-zinc-900">
                <span className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-100">
                  {metricas.total}
                </span>
                <span className="text-[10px] text-zinc-500">leads</span>
              </div>
            </div>
            <div className="space-y-2">
              {STAGES_ORDER.map((s) => (
                <div key={s} className="flex items-center gap-2 text-xs">
                  <span className={`h-2.5 w-2.5 rounded-full ${STAGES[s].dot}`} />
                  <span className="font-medium text-zinc-600 dark:text-zinc-300">
                    {STAGES[s].curto}
                  </span>
                  <span className="font-bold text-zinc-900 dark:text-zinc-100">
                    {metricas[s]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
            Leads ao Longo do Tempo
          </h4>
          <p className="mb-4 text-[11px] text-zinc-500">
            Captações por dia no período
          </p>
          <div className="h-40 w-full">
            {(() => {
              const pontos = serie.map((b, i) => {
                const n = serie.length
                const x = n === 1 ? 50 : (i / (n - 1)) * 100
                const y = 40 - (b.total / maxSerie) * 36
                return `${x.toFixed(2)},${y.toFixed(2)}`
              })
              const linha = pontos.join(' ')
              const area = `0,40 ${linha} 100,40`
              return (
                <svg
                  viewBox="0 0 100 40"
                  preserveAspectRatio="none"
                  className="h-full w-full"
                >
                  <polygon points={area} fill="rgb(var(--p-500))" fillOpacity="0.18" />
                  <polyline
                    points={linha}
                    fill="none"
                    stroke="rgb(var(--p-500))"
                    strokeWidth="2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              )
            })()}
          </div>
          <div className="mt-1 flex justify-between px-1">
            {serie.map((b, i) => (
              <span
                key={i}
                className="text-[8px] text-zinc-400"
                title={`${b.rotulo}: ${b.total} lead(s)`}
              >
                {i % 2 === 0 ? b.rotulo : ''}
              </span>
            ))}
          </div>
        </Card>
      </div>

      {/* Kanban */}
      {carregando ? (
        <Spinner />
      ) : filtradas.length === 0 ? (
        <Card>
          <EstadoVazio
            icone={Inbox}
            titulo="Nenhum lead neste período"
            descricao="Os leads captados pelo Site Institucional aparecem aqui automaticamente."
            acao={
              <Button tamanho="sm" onClick={abrirNovo}>
                <Plus className="h-4 w-4" /> Cadastrar manualmente
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-4">
          {STAGES_ORDER.map((stage) => (
            <div
              key={stage}
              onDragOver={(e) => {
                e.preventDefault()
                e.dataTransfer.dropEffect = 'move'
              }}
              onDrop={(e) => {
                e.preventDefault()
                const id = e.dataTransfer.getData('text/plain')
                if (id) moverLead(id, stage)
                setArrastando(null)
              }}
              className={`flex flex-col rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800 ${CARD}`}
            >
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`h-3 w-3 rounded-full ${STAGES[stage].dot}`} />
                  <h3 className="text-sm font-bold text-white">
                    {STAGES[stage].rotulo}
                  </h3>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${STAGES[stage].chip}`}>
                  {filtradas.filter((l) => l && normalizarStageKanban(l.stage) === stage).length}
                </span>
              </div>
              <div className="min-h-[180px] space-y-3">
                {filtradas
                  .filter((l) => l && normalizarStageKanban(l.stage) === stage)
                  .map((lead) => (
                    <CardLead
                      key={lead.id}
                      lead={lead}
                      arrastando={arrastando}
                      onDragStart={setArrastando}
                      onEdit={abrirEdicao}
                      onDelete={excluirLead}
                      onMover={moverLead}
                    />
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal de criação/edição */}
      <Modal
        aberto={modal !== null}
        titulo={modal === 'novo' ? 'Novo Lead' : 'Editar Lead'}
        onFechar={() => setModal(null)}
        largura="max-w-lg"
      >
        <form onSubmit={salvar} className="space-y-4">
          <div>
            <Label>Nome</Label>
            <Input
              name="nome"
              defaultValue={modal === 'novo' ? '' : modal?.nome}
              placeholder="Nome do interessado"
              required
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Telefone</Label>
              <Input
                name="telefone"
                defaultValue={modal === 'novo' ? '' : modal?.telefone}
                placeholder="(00) 00000-0000"
              />
            </div>
            <div>
              <Label>Origem</Label>
              <Input
                name="origem"
                defaultValue={modal === 'novo' ? '' : modal?.origem}
                placeholder="Site, WhatsApp, Indicação..."
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Estágio</Label>
              <Select
                name="stage"
                defaultValue={modal === 'novo' ? 'novo' : normalizarStageKanban(modal?.stage)}
              >
                {STAGES_ORDER.map((s) => (
                  <option key={s} value={s}>
                    {STAGES[s].rotulo}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Status do agendamento</Label>
              <Select
                name="status"
                defaultValue={modal === 'novo' ? 'novo' : modal?.status || 'novo'}
              >
                <option value="novo">Novo</option>
                <option value="em_atendimento">Em atendimento</option>
                <option value="experimental">Experimental</option>
                <option value="confirmado">Confirmado</option>
                <option value="convertido">Matriculado</option>
                <option value="cancelado">Cancelado (libera vaga)</option>
              </Select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Objetivo</Label>
              <Select
                name="objetivo"
                defaultValue={modal === 'novo' ? '' : modal?.objetivo || ''}
              >
                <option value="">Não informado</option>
                {OBJETIVOS_AGENDAMENTO.map((o) => (
                  <option key={o.valor} value={o.valor}>
                    {o.titulo}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Lesão / observação de saúde</Label>
              <Input
                name="observacao_saude"
                defaultValue={modal === 'novo' ? '' : modal?.observacao_saude || ''}
                placeholder="Ex.: dor no joelho, lombalgia..."
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Data agendada</Label>
              <Input
                type="date"
                name="data_preferida"
                defaultValue={modal === 'novo' ? '' : dataAgendamentoLead(modal)}
              />
            </div>
            <div>
              <Label>Horário (HH:MM)</Label>
              <Input
                type="time"
                name="horario_preferido"
                defaultValue={modal === 'novo' ? '' : horarioAgendamentoLead(modal)}
              />
            </div>
          </div>
          <div>
            <Label>Notas</Label>
            <Input
              name="notas"
              defaultValue={modal === 'novo' ? '' : modal?.notas}
              placeholder="Observações do atendimento..."
            />
          </div>
          <div className="flex items-center justify-between gap-2 pt-2">
            <div>
              {modal !== 'novo' && (
                <Button
                  type="button"
                  variante="secundario"
                  onClick={() => {
                    converterLeadEmAluno(modal)
                    setModal(null)
                  }}
                >
                  <UserPlus className="h-4 w-4" /> Converter em Aluno
                </Button>
              )}
            </div>
            <div className="flex gap-2">
              <Button type="button" variante="fantasma" onClick={() => setModal(null)}>
                Cancelar
              </Button>
              <Button type="submit" carregando={salvando}>
                {modal === 'novo' ? 'Criar lead' : 'Salvar'}
              </Button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  )
}
