// =====================================================================
// Dashboard do Gestor — métricas reais calculadas do Supabase
// =====================================================================
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Banknote,
  Users,
  AlertTriangle,
  UserX,
  CalendarCheck,
  MessageCircle,
  ChevronRight,
  ChevronDown,
  Dumbbell
} from 'lucide-react'
import { useAlunos } from '../hooks/useAlunos'
import { useCheckins } from '../hooks/useCheckins'
import { useApp } from '../context/AppContext'
import { useToast } from '../components/Toast'
import { MetricCard } from '../components/MetricCard'
import { Card, Spinner, EstadoVazio, Button } from '../components/ui'
import { computarMetricas, checkinsPorDia } from '../utils/metrics'
import { formatarMoeda, formatarData, diasDesde, iniciais } from '../utils/format'
import { abrirWhatsApp, mensagemCobranca } from '../utils/whatsapp'

const DIAS_SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

function ItemAusente({ aluno, detalhe, corDetalhe = 'text-amber-600 dark:text-amber-400', onCobrar }) {
  return (
    <li className="flex items-center gap-3 rounded-xl border border-zinc-200 p-2.5 dark:border-zinc-800">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-xs font-bold text-zinc-600 dark:bg-zinc-700 dark:text-zinc-200">
        {iniciais(aluno.nome)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-zinc-800 dark:text-zinc-100">
          {aluno.nome}
        </p>
        <p className={`text-xs ${corDetalhe}`}>
          {aluno.telefone ? detalhe : `${detalhe} · Sem contato`}
        </p>
      </div>
      {aluno.telefone && (
        <button
          onClick={() => onCobrar(aluno)}
          className="rounded-lg bg-emerald-500 p-2 text-white transition hover:bg-emerald-600"
          title="Chamar via WhatsApp"
        >
          <MessageCircle className="h-4 w-4" />
        </button>
      )}
    </li>
  )
}

export default function Dashboard() {
  const { config } = useApp()
  const { toast } = useToast()
  const { alunos, carregando: carregandoAlunos } = useAlunos()
  const { checkins, carregarCheckins } = useCheckins()

  const [carregando, setCarregando] = useState(true)
  const [mostrarInativos, setMostrarInativos] = useState(false)
  useEffect(() => {
    carregarCheckins().finally(() => setCarregando(false))
  }, [carregarCheckins])

  const metricas = useMemo(
    () => computarMetricas(alunos, checkins),
    [alunos, checkins]
  )

  const checkinsHoje = useMemo(
    () =>
      checkins.filter((c) => diasDesde(c.data_hora) === 0).length,
    [checkins]
  )

  const grafico = useMemo(() => checkinsPorDia(checkins, 7), [checkins])

  const maximoGrafico = Math.max(...grafico.map((g) => g.total), 1)

  const cobrarAusente = (aluno) => {
    const ok = abrirWhatsApp(
      aluno.telefone,
      mensagemCobranca({
        nome: aluno.nome,
        academia: config.nome_academia,
        valor: formatarMoeda(aluno.plano_valor),
        vencimento: formatarData(aluno.data_vencimento)
      })
    )
    if (!ok) toast('Aluno sem número de WhatsApp cadastrado.', 'erro')
  }

  if (carregando || carregandoAlunos) return <Spinner />

  return (
    <div className="space-y-6">
      {/* ---------- Boas-vindas ---------- */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100">
          Olá, gestor(a) 👋
        </h1>
        <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
          Visão geral de hoje em {config.nome_academia}.
        </p>
      </div>

      {/* ---------- Cards de métricas (clicáveis) ---------- */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          titulo="Faturamento Mensal"
          valor={formatarMoeda(metricas.faturamento)}
          sub="Ver financeiro"
          icone={Banknote}
          cor="primary"
          to="/app/financeiro"
        />
        <MetricCard
          titulo="Alunos Ativos"
          valor={metricas.total}
          sub={`${metricas.inadimplentes} inadimplente(s) · ver alunos`}
          icone={Users}
          cor="azul"
          to="/app/alunos"
        />
        <MetricCard
          titulo="Inadimplência"
          valor={`${String(metricas.taxaInadimplencia).replace('.', ',')}%`}
          sub={`${metricas.inadimplentes} atrasado(s) · cobrar`}
          icone={AlertTriangle}
          cor="vermelho"
          to="/app/financeiro"
        />
        <MetricCard
          titulo="Risco de Evasão"
          valor={metricas.riscoEvasao.length}
          sub="7 a 45 dias sem treinar · ver check-ins"
          icone={UserX}
          cor="ambar"
          to="/app/checkins"
        />
      </div>

      {/* ---------- Gráfico de check-ins (7 dias) + Check-ins hoje ---------- */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-zinc-900 dark:text-zinc-100">
                Frequência da semana
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Check-ins registrados nos últimos 7 dias
              </p>
            </div>
            <div className="flex items-center gap-1.5 rounded-full bg-primary-50 px-3 py-1.5 text-sm font-bold text-primary-700 dark:bg-primary-950 dark:text-primary-300">
              <CalendarCheck className="h-4 w-4" />
              {checkinsHoje} hoje
            </div>
          </div>
          <div className="flex h-36 items-end gap-2">
            {grafico.map((g, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
                <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                  {g.total > 0 ? g.total : ''}
                </span>
                <div
                  className="w-full rounded-t-lg bg-gradient-to-t from-primary-600 to-primary-400 transition-all"
                  style={{
                    height: `${g.total ? Math.max(8, Math.round((g.total / maximoGrafico) * 110)) : 4}px`
                  }}
                  title={`${formatarData(g.data)}: ${g.total} check-in(s)`}
                />
                <span className="text-[10px] font-medium text-zinc-400 dark:text-zinc-500">
                  {DIAS_SEMANA[g.data.getDay()]}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* ---------- Fila prioritária de evasão + grupos ---------- */}
        <Card className="flex flex-col p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-bold text-zinc-900 dark:text-zinc-100">
              Risco de evasão (7 a 45 dias)
            </h2>
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-700 dark:bg-amber-950 dark:text-amber-300">
              {metricas.riscoEvasao.length}
            </span>
          </div>
          <p className="mb-3 text-xs text-zinc-500 dark:text-zinc-400">
            Fila prioritária de recuperação
          </p>
          {metricas.riscoEvasao.length === 0 ? (
            <EstadoVazio
              titulo="Nenhum aluno na fila prioritária"
              descricao="Ninguém ausente entre 7 e 45 dias."
              icone={CalendarCheck}
            />
          ) : (
            <ul className="max-h-48 space-y-2 overflow-y-auto pr-1">
              {metricas.riscoEvasao.slice(0, 8).map(({ aluno, diasSemTreinar }) => (
                <ItemAusente
                  key={aluno.id}
                  aluno={aluno}
                  detalhe={`Sem treinar há ${diasSemTreinar} dias`}
                  onCobrar={cobrarAusente}
                />
              ))}
            </ul>
          )}

          {/* Grupo próprio: Sem 1º check-in (baseado na data de matrícula) */}
          {metricas.semPrimeiroCheckin.length > 0 && (
            <div className="mt-4 border-t border-zinc-200 pt-3 dark:border-zinc-800">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wide text-sky-600 dark:text-sky-400">
                  Sem 1º check-in
                </p>
                <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-sky-700 dark:bg-sky-950 dark:text-sky-300">
                  {metricas.semPrimeiroCheckin.length}
                </span>
              </div>
              <ul className="max-h-36 space-y-2 overflow-y-auto pr-1">
                {metricas.semPrimeiroCheckin.slice(0, 5).map(({ aluno, diasMatricula }) => (
                  <ItemAusente
                    key={aluno.id}
                    aluno={aluno}
                    detalhe={
                      diasMatricula === 0
                        ? 'Sem 1º check-in · matrícula hoje'
                        : `Sem 1º check-in · matrícula há ${diasMatricula} dia(s)`
                    }
                    corDetalhe="text-sky-600 dark:text-sky-400"
                    onCobrar={cobrarAusente}
                  />
                ))}
              </ul>
            </div>
          )}

          {/* Seção recolhida: Inativos antigos (46+ dias) */}
          {metricas.inativosAntigos.length > 0 && (
            <div className="mt-3 border-t border-zinc-200 pt-3 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setMostrarInativos((v) => !v)}
                className="flex w-full items-center justify-between rounded-lg px-1 py-1 text-left text-xs font-semibold text-zinc-500 transition hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
              >
                <span>
                  Inativos antigos (46+ dias) ({metricas.inativosAntigos.length})
                </span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${mostrarInativos ? 'rotate-180' : ''}`}
                />
              </button>
              {mostrarInativos && (
                <ul className="mt-2 max-h-40 space-y-2 overflow-y-auto pr-1">
                  {metricas.inativosAntigos.map(({ aluno, diasSemTreinar }) => (
                    <ItemAusente
                      key={aluno.id}
                      aluno={aluno}
                      detalhe={`Inativo há ${diasSemTreinar} dias`}
                      corDetalhe="text-zinc-500 dark:text-zinc-400"
                      onCobrar={cobrarAusente}
                    />
                  ))}
                </ul>
              )}
            </div>
          )}
        </Card>
      </div>

      {/* ---------- Atalhos rápidos ---------- */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { to: '/app/financeiro', label: 'Cobrar alunos', icone: MessageCircle, cor: 'from-emerald-500 to-emerald-600' },
          { to: '/app/checkins', label: 'Fazer check-in', icone: CalendarCheck, cor: 'from-primary-500 to-primary-600' },
          { to: '/app/alunos', label: 'Novo aluno', icone: Users, cor: 'from-sky-500 to-sky-600' },
          { to: '/app/treinos', label: 'Montar treino', icone: Dumbbell, cor: 'from-amber-500 to-amber-600' }
        ].map(({ to, label, icone: Icone, cor }) => (
          <Link
            key={to}
            to={to}
            className="group flex items-center justify-between gap-2 rounded-2xl bg-white p-4 shadow-card ring-1 ring-zinc-200/70 transition hover:shadow-md dark:bg-zinc-900 dark:ring-zinc-800"
          >
            <div className="flex items-center gap-3">
              <span
                className={`rounded-xl bg-gradient-to-br ${cor} p-2.5 text-white shadow`}
              >
                <Icone className="h-5 w-5" />
              </span>
              <span className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">
                {label}
              </span>
            </div>
            <ChevronRight className="h-4 w-4 text-zinc-300 transition group-hover:translate-x-0.5 group-hover:text-zinc-500 dark:text-zinc-600" />
          </Link>
        ))}
      </div>

      {alunos.length === 0 && (
        <Card className="p-6">
          <EstadoVazio
            icone={Users}
            titulo="Nenhum aluno cadastrado ainda"
            descricao="Comece cadastrando o primeiro aluno para liberar o dashboard."
            acao={
              <Link to="/app/alunos">
                <Button variante="primario">Cadastrar aluno</Button>
              </Link>
            }
          />
        </Card>
      )}
    </div>
  )
}