// =====================================================================
// Configurações — Identidade Visual White-Label
// Nome da academia, logotipo (URL) e cor primária aplicados em tempo real
// =====================================================================
import { useState } from 'react'
import {
  Building2,
  Image as ImageIcon,
  Palette,
  Save,
  Rocket,
  CalendarClock,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  Users
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useAgendaSite, turnoPorHora } from '../hooks/useAgendaSite'
import { useToast } from '../components/Toast'
import { Button, Card, Input, Label, Select, Spinner } from '../components/ui'
import { TURNOS } from '../utils/leads'

export default function Configuracoes() {
  const { config, atualizarConfig } = useApp()
  const { toast } = useToast()
  const {
    horarios,
    carregando: carregandoHorarios,
    tabelaIndisponivel,
    criarHorario,
    atualizarHorario,
    removerHorario
  } = useAgendaSite()

  const [form, setForm] = useState({
    nome_academia: config.nome_academia,
    logo_url: config.logo_url || '',
    cor_primaria: config.cor_primaria
  })
  const [salvando, setSalvando] = useState(false)

  // ---------- Agenda do Site & Capacidade ----------
  const [novoHorario, setNovoHorario] = useState({
    turno: 'Manhã',
    hora: '08:00',
    max_vagas: 1
  })
  const [criandoHorario, setCriandoHorario] = useState(false)
  const [editandoId, setEditandoId] = useState(null)
  const [edicaoHorario, setEdicaoHorario] = useState({
    turno: 'Manhã',
    hora: '08:00',
    max_vagas: 1
  })

  const adicionarHorario = async (ev) => {
    ev.preventDefault()
    if (!novoHorario.hora) {
      toast('Informe o horário (HH:MM).', 'aviso')
      return
    }
    setCriandoHorario(true)
    try {
      await criarHorario({
        turno: novoHorario.turno,
        hora: novoHorario.hora,
        max_vagas: Math.max(1, Number(novoHorario.max_vagas) || 1),
        ativo: true
      })
      toast('Horário adicionado à agenda do site!')
    } catch (e) {
      toast(e.message || 'Erro ao adicionar horário.', 'erro')
    } finally {
      setCriandoHorario(false)
    }
  }

  const iniciarEdicao = (item) => {
    setEditandoId(item.id)
    setEdicaoHorario({
      turno: item.turno,
      hora: item.hora,
      max_vagas: item.max_vagas
    })
  }

  const salvarEdicaoHorario = async (id) => {
    try {
      await atualizarHorario(id, {
        turno: edicaoHorario.turno,
        hora: edicaoHorario.hora,
        max_vagas: Math.max(1, Number(edicaoHorario.max_vagas) || 1)
      })
      setEditandoId(null)
      toast('Horário atualizado!')
    } catch (e) {
      toast(e.message || 'Erro ao atualizar horário.', 'erro')
    }
  }

  const alternarAtivoHorario = async (item) => {
    try {
      await atualizarHorario(item.id, { ativo: !item.ativo })
      toast(!item.ativo ? `Horário ${item.hora} ativado.` : `Horário ${item.hora} desativado.`)
    } catch (e) {
      toast(e.message || 'Erro ao alterar status do horário.', 'erro')
    }
  }

  const excluirHorario = async (item) => {
    if (!window.confirm(`Remover o horário ${item.hora} (${item.turno})?`)) return
    try {
      await removerHorario(item.id)
      toast('Horário removido.')
    } catch (e) {
      toast(e.message || 'Erro ao remover horário.', 'erro')
    }
  }

  const set = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }))

  const salvar = async (ev) => {
    ev.preventDefault()
    if (!form.nome_academia.trim()) {
      toast('Informe o nome da academia.', 'aviso')
      return
    }
    setSalvando(true)
    try {
      await atualizarConfig({
        nome_academia: form.nome_academia.trim(),
        logo_url: form.logo_url.trim(),
        cor_primaria: form.cor_primaria
      })
      toast('Identidade visual atualizada!')
    } catch (e) {
      toast(e.message || 'Erro ao salvar configurações.', 'erro')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100">
          Configurações
        </h1>
        <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
          Personalize a identidade visual da sua academia (white-label).
        </p>
      </div>

      {/* ---------- Pré-visualização em tempo real ---------- */}
      <Card className="overflow-hidden">
        <div
          className="flex items-center gap-3 px-5 py-4 text-white"
          style={{ backgroundColor: form.cor_primaria }}
        >
          {form.logo_url ? (
            <img
              src={form.logo_url}
              alt="Logo"
              className="h-11 w-11 rounded-xl bg-white/20 object-cover ring-2 ring-white/40"
            />
          ) : (
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/25 text-xl font-extrabold ring-2 ring-white/40">
              {(form.nome_academia || 'A')[0].toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-lg font-extrabold">
              {form.nome_academia || 'Nome da Academia'}
            </p>
            <p className="text-xs opacity-90">
              Pré-visualização — alterações aplicadas em tempo real
            </p>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <form onSubmit={salvar} className="space-y-5">
          <div>
            <Label className="flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5" /> Nome da Academia
            </Label>
            <Input
              value={form.nome_academia}
              onChange={(e) => set('nome_academia', e.target.value)}
              placeholder="Ex.: Academia Fitness Center"
            />
          </div>

          <div>
            <Label className="flex items-center gap-1.5">
              <ImageIcon className="h-3.5 w-3.5" /> Logotipo (URL da imagem)
            </Label>
            <Input
              value={form.logo_url}
              onChange={(e) => set('logo_url', e.target.value)}
              placeholder="https://sua-imagem.com/logo.png"
              inputMode="url"
            />
            <p className="mt-1.5 text-xs text-zinc-400">
              Deixe em branco para usar a letra inicial como marca.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label className="flex items-center gap-1.5">
                <Palette className="h-3.5 w-3.5" /> Cor Primária
              </Label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={form.cor_primaria}
                  onChange={(e) => set('cor_primaria', e.target.value)}
                  className="h-10 w-14 cursor-pointer rounded-lg border border-zinc-300 bg-white p-1 dark:border-zinc-700 dark:bg-zinc-800"
                />
                <Input
                  value={form.cor_primaria}
                  onChange={(e) =>
                    set('cor_primaria', /^#[0-9a-fA-F]{3}$|^#[0-9a-fA-F]{6}$/.test(e.target.value) ? e.target.value : form.cor_primaria)
                  }
                  className="font-mono uppercase"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end border-t border-zinc-200 pt-4 dark:border-zinc-800">
            <Button type="submit" carregando={salvando}>
              <Save className="h-4 w-4" />
              Salvar configurações
            </Button>
          </div>
        </form>
      </Card>

      {/* ---------- Agenda do Site & Capacidade ---------- */}
      <Card className="p-5 space-y-5">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-zinc-900 dark:text-zinc-100">
            <CalendarClock className="h-5 w-5 text-primary-600" />
            Agenda do Site & Capacidade
          </h2>
          <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
            Configure os horários exibidos no site por turno e o limite de vagas por horário
            (padrão 1 vaga trava o horário após a primeira solicitação).
          </p>
        </div>

        {tabelaIndisponivel && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-700 dark:text-amber-300">
            A tabela <code>horarios_agendamento</code> ainda não foi criada no Supabase.
            Execute o arquivo <code>supabase/schema.sql</code> no SQL Editor para salvar
            alterações personalizadas.
          </div>
        )}

        <form
          onSubmit={adicionarHorario}
          className="grid gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 sm:grid-cols-4 dark:border-zinc-800 dark:bg-zinc-900/50"
        >
          <div>
            <Label>Turno</Label>
            <Select
              value={novoHorario.turno}
              onChange={(e) => setNovoHorario((p) => ({ ...p, turno: e.target.value }))}
            >
              {TURNOS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Horário (HH:MM)</Label>
            <Input
              type="time"
              value={novoHorario.hora}
              onChange={(e) => {
                const hora = e.target.value
                setNovoHorario((p) => ({
                  ...p,
                  hora,
                  turno: hora ? turnoPorHora(hora) : p.turno
                }))
              }}
              required
            />
          </div>
          <div>
            <Label>Máx. vagas</Label>
            <Input
              type="number"
              min={1}
              value={novoHorario.max_vagas}
              onChange={(e) =>
                setNovoHorario((p) => ({
                  ...p,
                  max_vagas: Math.max(1, Number(e.target.value) || 1)
                }))
              }
            />
          </div>
          <div className="flex items-end">
            <Button
              type="submit"
              className="w-full"
              carregando={criandoHorario}
              disabled={tabelaIndisponivel}
            >
              <Plus className="h-4 w-4" /> Adicionar
            </Button>
          </div>
        </form>

        {carregandoHorarios ? (
          <Spinner />
        ) : (
          <div className="space-y-4">
            {TURNOS.map((turno) => {
              const lista = horarios.filter((h) => h.turno === turno)
              return (
                <div key={turno} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      {turno}
                    </h3>
                    <span className="text-xs text-zinc-400">
                      {lista.filter((i) => i.ativo).length}/{lista.length} ativo(s)
                    </span>
                  </div>
                  {lista.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-zinc-200 px-4 py-3 text-xs text-zinc-400 dark:border-zinc-800">
                      Nenhum horário cadastrado para {turno.toLowerCase()}.
                    </p>
                  ) : (
                    <div className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
                      {lista.map((item) => {
                        const emEdicao = editandoId === item.id
                        return (
                          <div
                            key={item.id}
                            className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-2.5 dark:bg-zinc-900"
                          >
                            {emEdicao ? (
                              <div className="flex flex-1 flex-wrap items-center gap-2">
                                <Select
                                  value={edicaoHorario.turno}
                                  onChange={(e) =>
                                    setEdicaoHorario((p) => ({ ...p, turno: e.target.value }))
                                  }
                                  className="w-28 py-1.5 text-xs"
                                >
                                  {TURNOS.map((t) => (
                                    <option key={t} value={t}>
                                      {t}
                                    </option>
                                  ))}
                                </Select>
                                <Input
                                  type="time"
                                  value={edicaoHorario.hora}
                                  onChange={(e) =>
                                    setEdicaoHorario((p) => ({ ...p, hora: e.target.value }))
                                  }
                                  className="w-28 py-1.5 text-xs"
                                />
                                <Input
                                  type="number"
                                  min={1}
                                  value={edicaoHorario.max_vagas}
                                  onChange={(e) =>
                                    setEdicaoHorario((p) => ({
                                      ...p,
                                      max_vagas: Math.max(1, Number(e.target.value) || 1)
                                    }))
                                  }
                                  className="w-20 py-1.5 text-xs"
                                  title="Máximo de vagas"
                                />
                                <button
                                  type="button"
                                  onClick={() => salvarEdicaoHorario(item.id)}
                                  className="rounded-lg bg-emerald-600 p-1.5 text-white hover:bg-emerald-700"
                                  title="Salvar"
                                >
                                  <Check className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditandoId(null)}
                                  className="rounded-lg bg-zinc-200 p-1.5 text-zinc-700 hover:bg-zinc-300 dark:bg-zinc-800 dark:text-zinc-300"
                                  title="Cancelar"
                                >
                                  <X className="h-4 w-4" />
                                </button>
                              </div>
                            ) : (
                              <>
                                <div className="flex items-center gap-3">
                                  <span
                                    className={`font-mono text-sm font-bold ${
                                      item.ativo
                                        ? 'text-zinc-900 dark:text-zinc-100'
                                        : 'text-zinc-400 line-through'
                                    }`}
                                  >
                                    {item.hora}
                                  </span>
                                  <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                                    <Users className="h-3 w-3" />
                                    {item.max_vagas}{' '}
                                    {item.max_vagas === 1 ? 'vaga' : 'vagas'}
                                  </span>
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                      item.ativo
                                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                        : 'bg-zinc-200 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                                    }`}
                                  >
                                    {item.ativo ? 'Ativo' : 'Inativo'}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={tabelaIndisponivel}
                                    onClick={() => alternarAtivoHorario(item)}
                                    className="rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-semibold text-zinc-600 transition hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                                  >
                                    {item.ativo ? 'Desativar' : 'Ativar'}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={tabelaIndisponivel}
                                    onClick={() => iniciarEdicao(item)}
                                    className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-100 disabled:opacity-40 dark:text-zinc-400 dark:hover:bg-zinc-800"
                                    title="Editar horário"
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={tabelaIndisponivel}
                                    onClick={() => excluirHorario(item)}
                                    className="rounded-lg p-1.5 text-red-500 transition hover:bg-red-50 disabled:opacity-40 dark:hover:bg-red-950"
                                    title="Remover horário"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </Card>

      {/* ---------- Dicas de publicação ---------- */}
      <Card className="border-dashed bg-zinc-50 p-5 dark:bg-zinc-900">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-primary-100 p-2 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
            <Rocket className="h-5 w-5" />
          </div>
          <div className="text-sm text-zinc-600 dark:text-zinc-300">
            <p className="font-bold text-zinc-900 dark:text-zinc-100">
              Publicando sua marca
            </p>
            <ul className="mt-1.5 list-inside list-disc space-y-1">
              <li>A cor é gerada em uma paleta completa (tom + contraste) automaticamente.</li>
              <li>O tema claro/escuro segue o dispositivo ou a preferência manual (ícone no topo).</li>
              <li>As configurações são salvas no Supabase e reutilizadas em todos os dispositivos.</li>
            </ul>
          </div>
        </div>
      </Card>
    </div>
  )
}