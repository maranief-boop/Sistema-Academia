// =====================================================================
// Configurações — Identidade & Site Institucional + Agenda do Site & Capacidade
// Conectado à tabela `configuracoes` (id = 1), bucket `site-assets` e
// tabela `horarios_agendamento` no Supabase.
// =====================================================================
import { useEffect, useState } from 'react'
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
  CheckCircle2,
  X,
  Users,
  Upload,
  MapPin,
  Phone,
  Clock,
  Type,
  ArrowUp,
  ArrowDown,
  Globe,
  Loader2,
  Images,
  Dumbbell,
  RotateCcw
} from 'lucide-react'
import { MODALIDADES_PADRAO, useApp } from '../context/AppContext'
import { useAgendaSite, turnoPorHora } from '../hooks/useAgendaSite'
import { supabase } from '../lib/supabase'
import { useToast } from '../components/Toast'
import { Button, Card, Input, Label, Select, Spinner } from '../components/ui'
import { TURNOS } from '../utils/leads'
import { ICONES_MODALIDADE, obterIconeModalidade } from '../utils/modalidades'

const HEX_VALIDO = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/
const MAX_TAMANHO_IMAGEM_BYTES = 5 * 1024 * 1024 // 5 MB
const TIPOS_IMAGEM_ACEITOS = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp']
const EXTENSOES_IMAGEM_ACEITAS = ['png', 'jpg', 'jpeg', 'webp']

function mapearConfigParaForm(config) {
  return {
    nome_academia: config.nome_academia || '',
    subtitulo_hero: config.subtitulo_hero || '',
    whatsapp: config.whatsapp || '',
    endereco: config.endereco || '',
    horarios_funcionamento: config.horarios_funcionamento || '',
    logo_url: config.logo_url || '',
    hero_bg_url: config.hero_bg_url || '',
    cor_primaria: config.cor_primaria || '#16a34a',
    cor_secundaria: config.cor_secundaria || '#0f0f0f',
    galeria_fotos: Array.isArray(config.galeria_fotos) ? config.galeria_fotos : [],
    modalidades:
      Array.isArray(config.modalidades) && config.modalidades.length > 0
        ? config.modalidades.map((m) => ({
            titulo: m.titulo || '',
            descricao: m.descricao || '',
            icone: m.icone || 'halter',
            itens: Array.isArray(m.itens) ? m.itens.slice(0, 4) : []
          }))
        : MODALIDADES_PADRAO.map((m) => ({ ...m, itens: [...m.itens] }))
  }
}

async function enviarArquivoStorage(arquivo, pasta) {
  if (!arquivo) throw new Error('Nenhum arquivo selecionado.')
  const extBruta = (arquivo.name.split('.').pop() || '').toLowerCase()
  const tipoValido = TIPOS_IMAGEM_ACEITOS.includes((arquivo.type || '').toLowerCase())
  const extValida = EXTENSOES_IMAGEM_ACEITAS.includes(extBruta)
  if (!tipoValido && !extValida) {
    throw new Error('Formato inválido. Envie apenas PNG, JPG, JPEG ou WEBP.')
  }
  if (arquivo.size > MAX_TAMANHO_IMAGEM_BYTES) {
    const tamanhoMb = (arquivo.size / (1024 * 1024)).toFixed(1)
    throw new Error(
      `Imagem muito grande (${tamanhoMb} MB). O limite permitido é 5 MB.`
    )
  }

  const ext = (extValida ? extBruta : 'png').replace(/[^a-zA-Z0-9]/g, '')
  const slug = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const caminho = `${pasta}/${slug}.${ext || 'png'}`

  const { error } = await supabase.storage
    .from('site-assets')
    .upload(caminho, arquivo, {
      cacheControl: '3600',
      upsert: true,
      contentType: arquivo.type || undefined
    })

  if (error) {
    const detalhe = error.message || 'Falha desconhecida no Supabase Storage.'
    throw new Error(
      detalhe.includes('Bucket not found')
        ? `${detalhe} — crie o bucket "site-assets" executando o supabase/schema.sql.`
        : detalhe
    )
  }

  const { data } = supabase.storage.from('site-assets').getPublicUrl(caminho)
  if (!data?.publicUrl) throw new Error('Não foi possível obter a URL pública da imagem.')
  return data.publicUrl
}

export default function Configuracoes() {
  const { config, carregando: carregandoConfig, atualizarConfig } = useApp()
  const { toast } = useToast()
  const {
    horarios,
    carregando: carregandoHorarios,
    tabelaIndisponivel,
    criarHorario,
    atualizarHorario,
    removerHorario
  } = useAgendaSite()

  const [form, setForm] = useState(() => mapearConfigParaForm(config))
  const [formSincronizado, setFormSincronizado] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [enviandoLogo, setEnviandoLogo] = useState(false)
  const [enviandoHero, setEnviandoHero] = useState(false)
  const [enviandoGaleria, setEnviandoGaleria] = useState(false)
  const [novaFotoUrl, setNovaFotoUrl] = useState('')
  const [novaFotoLegenda, setNovaFotoLegenda] = useState('')
  const [erroUpload, setErroUpload] = useState('')
  const [abaAtiva, setAbaAtiva] = useState('identidade')

  // Sincroniza formulário quando as configurações do Supabase terminam de carregar
  useEffect(() => {
    if (!carregandoConfig && !formSincronizado) {
      setForm(mapearConfigParaForm(config))
      setFormSincronizado(true)
    }
  }, [carregandoConfig, config, formSincronizado])

  const set = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }))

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

  const uploadLogo = async (ev) => {
    const file = ev.target.files?.[0]
    ev.target.value = ''
    if (!file) return
    setErroUpload('')
    setEnviandoLogo(true)
    try {
      const url = await enviarArquivoStorage(file, 'logo')
      set('logo_url', url)
      toast('Logo enviada! Prévia atualizada — clique em "Salvar Identidade & Site" para publicar.')
    } catch (e) {
      const msg = e?.message || 'Erro ao enviar logo.'
      setErroUpload(`Logo: ${msg}`)
      toast(msg, 'erro')
    } finally {
      setEnviandoLogo(false)
    }
  }

  const uploadHero = async (ev) => {
    const file = ev.target.files?.[0]
    ev.target.value = ''
    if (!file) return
    setErroUpload('')
    setEnviandoHero(true)
    try {
      const url = await enviarArquivoStorage(file, 'hero')
      set('hero_bg_url', url)
      toast('Imagem de fundo enviada! Prévia atualizada — clique em "Salvar Identidade & Site" para publicar.')
    } catch (e) {
      const msg = e?.message || 'Erro ao enviar imagem de fundo.'
      setErroUpload(`Imagem de fundo (Hero): ${msg}`)
      toast(msg, 'erro')
    } finally {
      setEnviandoHero(false)
    }
  }

  const uploadFotosGaleria = async (ev) => {
    const arquivos = Array.from(ev.target.files || [])
    ev.target.value = ''
    if (arquivos.length === 0) return
    setErroUpload('')
    setEnviandoGaleria(true)
    try {
      const enviadas = []
      for (const arq of arquivos) {
        const url = await enviarArquivoStorage(arq, 'galeria')
        enviadas.push({
          url,
          legenda: arq.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ')
        })
      }
      set('galeria_fotos', [...form.galeria_fotos, ...enviadas])
      toast(`${enviadas.length} foto(s) adicionada(s) à galeria! Clique em salvar para publicar.`)
    } catch (e) {
      const msg = e?.message || 'Erro ao enviar fotos da galeria.'
      setErroUpload(`Galeria: ${msg}`)
      toast(msg, 'erro')
    } finally {
      setEnviandoGaleria(false)
    }
  }

  const adicionarFotoPorUrl = () => {
    const url = novaFotoUrl.trim()
    if (!url) return toast('Informe a URL da foto.', 'aviso')
    set('galeria_fotos', [
      ...form.galeria_fotos,
      { url, legenda: novaFotoLegenda.trim() }
    ])
    setNovaFotoUrl('')
    setNovaFotoLegenda('')
  }

  const atualizarLegendaFoto = (idx, legenda) => {
    set(
      'galeria_fotos',
      form.galeria_fotos.map((item, i) => (i === idx ? { ...item, legenda } : item))
    )
  }

  const moverFoto = (idx, direcao) => {
    const destino = idx + direcao
    if (destino < 0 || destino >= form.galeria_fotos.length) return
    const copia = [...form.galeria_fotos]
    const [removido] = copia.splice(idx, 1)
    copia.splice(destino, 0, removido)
    set('galeria_fotos', copia)
  }

  const removerFoto = (idx) => {
    set(
      'galeria_fotos',
      form.galeria_fotos.filter((_, i) => i !== idx)
    )
  }

  // ---------- Modalidades Ofertadas ----------
  const adicionarModalidade = () => {
    set('modalidades', [
      ...form.modalidades,
      { titulo: '', descricao: '', icone: 'halter', itens: [''] }
    ])
  }

  const atualizarModalidade = (idx, patch) => {
    set(
      'modalidades',
      form.modalidades.map((m, i) => (i === idx ? { ...m, ...patch } : m))
    )
  }

  const moverModalidade = (idx, direcao) => {
    const destino = idx + direcao
    if (destino < 0 || destino >= form.modalidades.length) return
    const copia = [...form.modalidades]
    const [removida] = copia.splice(idx, 1)
    copia.splice(destino, 0, removida)
    set('modalidades', copia)
  }

  const removerModalidade = (idx) => {
    set(
      'modalidades',
      form.modalidades.filter((_, i) => i !== idx)
    )
  }

  const adicionarItemModalidade = (idxMod) => {
    set(
      'modalidades',
      form.modalidades.map((m, i) => {
        if (i !== idxMod) return m
        const atuais = Array.isArray(m.itens) ? m.itens : []
        if (atuais.length >= 4) return m
        return { ...m, itens: [...atuais, ''] }
      })
    )
  }

  const atualizarItemModalidade = (idxMod, idxItem, valor) => {
    set(
      'modalidades',
      form.modalidades.map((m, i) => {
        if (i !== idxMod) return m
        const itens = (Array.isArray(m.itens) ? m.itens : []).map((it, j) =>
          j === idxItem ? valor : it
        )
        return { ...m, itens }
      })
    )
  }

  const removerItemModalidade = (idxMod, idxItem) => {
    set(
      'modalidades',
      form.modalidades.map((m, i) => {
        if (i !== idxMod) return m
        return {
          ...m,
          itens: (Array.isArray(m.itens) ? m.itens : []).filter((_, j) => j !== idxItem)
        }
      })
    )
  }

  const restaurarModalidadesPadrao = () => {
    set(
      'modalidades',
      MODALIDADES_PADRAO.map((m) => ({ ...m, itens: [...m.itens] }))
    )
    toast('Modalidades padrão restauradas. Clique em salvar para aplicar.')
  }

  const salvar = async (ev) => {
    ev.preventDefault()
    if (!form.nome_academia.trim()) {
      toast('Informe o nome da academia.', 'aviso')
      return
    }
    const temTituloVazio = form.modalidades.some((m) => !String(m.titulo || '').trim())
    if (temTituloVazio) {
      toast('Preencha o título de todas as modalidades ou remova os cards vazios.', 'aviso')
      return
    }
    const modalidadesLimpas = form.modalidades.map((m) => ({
      titulo: String(m.titulo || '').trim(),
      descricao: String(m.descricao || '').trim(),
      icone: m.icone || 'halter',
      itens: (Array.isArray(m.itens) ? m.itens : [])
        .map((it) => String(it || '').trim())
        .filter(Boolean)
        .slice(0, 4)
    }))

    setSalvando(true)
    try {
      await atualizarConfig({
        nome_academia: form.nome_academia.trim(),
        subtitulo_hero: form.subtitulo_hero.trim(),
        whatsapp: form.whatsapp.trim(),
        endereco: form.endereco.trim(),
        horarios_funcionamento: form.horarios_funcionamento.trim(),
        logo_url: form.logo_url.trim(),
        hero_bg_url: form.hero_bg_url.trim(),
        cor_primaria: form.cor_primaria,
        cor_secundaria: form.cor_secundaria,
        galeria_fotos: form.galeria_fotos.map((f) => ({
          url: String(f.url || '').trim(),
          legenda: String(f.legenda || '').trim()
        })),
        modalidades: modalidadesLimpas
      })
      toast('Identidade & Site Institucional atualizados!')
    } catch (e) {
      toast(e.message || 'Erro ao salvar configurações.', 'erro')
    } finally {
      setSalvando(false)
    }
  }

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

  const selecionarAba = (aba, idSecao) => {
    setAbaAtiva(aba)
    window.requestAnimationFrame(() => {
      document.getElementById(idSecao)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100">
            Configurações
          </h1>
          <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
            Personalize o Site Institucional, identidade visual e a agenda de horários.
          </p>
        </div>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Seções de configurações">
          <button
            type="button"
            role="tab"
            aria-selected={abaAtiva === 'identidade'}
            onClick={() => selecionarAba('identidade', 'sec-identidade-site')}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
              abaAtiva === 'identidade'
                ? 'border-primary-600 bg-primary-600 text-white shadow'
                : 'border-zinc-200 bg-white text-zinc-700 hover:border-primary-500 hover:text-primary-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            Identidade & Site
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={abaAtiva === 'agenda'}
            onClick={() => selecionarAba('agenda', 'sec-agenda-capacidade')}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
              abaAtiva === 'agenda'
                ? 'border-primary-600 bg-primary-600 text-white shadow'
                : 'border-zinc-200 bg-white text-zinc-700 hover:border-primary-500 hover:text-primary-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
            }`}
          >
            <CalendarClock className="h-3.5 w-3.5" />
            Agenda & Capacidade
          </button>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:border-primary-500 hover:text-primary-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
          >
            <Globe className="h-3.5 w-3.5" />
            Ver Site
          </a>
        </div>
      </div>

      {abaAtiva === 'identidade' && (
        <>
          {/* ---------- Pré-visualização em tempo real (Capa + Marca) ---------- */}
      <Card className="overflow-hidden border-0">
        <div
          className="relative overflow-hidden px-6 py-7 text-white"
          style={{
            backgroundColor: form.cor_secundaria,
            backgroundImage: form.hero_bg_url ? `url(${form.hero_bg_url})` : undefined,
            backgroundSize: 'cover',
            backgroundPosition: 'center'
          }}
        >
          <div className="absolute inset-0 bg-black/70" />
          <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              {form.logo_url ? (
                <img
                  src={form.logo_url}
                  alt="Logo"
                  className="h-14 w-14 shrink-0 rounded-2xl bg-white/95 object-cover p-1 ring-2 ring-white/40"
                />
              ) : (
                <div
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-2xl font-extrabold text-white ring-2 ring-white/40"
                  style={{ backgroundColor: form.cor_primaria }}
                >
                  {(form.nome_academia || 'A')[0].toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-xl font-extrabold">
                  {form.nome_academia || 'Nome da Academia'}
                </p>
                <p className="mt-0.5 line-clamp-2 max-w-xl text-xs text-zinc-200">
                  {form.subtitulo_hero || 'Subtítulo do banner principal do site...'}
                </p>
              </div>
            </div>
            <span
              className="w-fit shrink-0 rounded-xl px-4 py-2 text-xs font-bold text-white shadow"
              style={{ backgroundColor: form.cor_primaria }}
            >
              Agendar Aula
            </span>
          </div>
        </div>
      </Card>

      {/* ---------- Seção 1: Identidade & Site Institucional ---------- */}
      <Card id="sec-identidade-site" className="p-5">
        <div className="mb-5">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-zinc-900 dark:text-zinc-100">
            <Globe className="h-5 w-5 text-primary-600" />
            Identidade & Site Institucional
          </h2>
          <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
            Textos, cores, imagens (bucket <code>site-assets</code>) e galeria de fotos
            exibidos na página inicial <code>/</code>.
          </p>
        </div>

        <form onSubmit={salvar} className="space-y-6">
          {/* Dados textuais */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label className="flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5" /> Nome da Academia *
              </Label>
              <Input
                value={form.nome_academia}
                onChange={(e) => set('nome_academia', e.target.value)}
                placeholder="Ex.: Academia Corpo e Ação"
              />
            </div>

            <div>
              <Label className="flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5" /> WhatsApp do Site
              </Label>
              <Input
                value={form.whatsapp}
                onChange={(e) => set('whatsapp', e.target.value)}
                placeholder="(18) 98109-3334"
                inputMode="tel"
              />
            </div>
          </div>

          <div>
            <Label className="flex items-center gap-1.5">
              <Type className="h-3.5 w-3.5" /> Subtítulo do Banner Principal (Hero)
            </Label>
            <textarea
              rows={2}
              value={form.subtitulo_hero}
              onChange={(e) => set('subtitulo_hero', e.target.value)}
              placeholder="Descreva os diferenciais da academia no banner inicial..."
              className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" /> Endereço
              </Label>
              <Input
                value={form.endereco}
                onChange={(e) => set('endereco', e.target.value)}
                placeholder="Rua, nº, Bairro, Cidade - UF, CEP"
              />
            </div>
            <div>
              <Label className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" /> Horários de Funcionamento
              </Label>
              <Input
                value={form.horarios_funcionamento}
                onChange={(e) => set('horarios_funcionamento', e.target.value)}
                placeholder="Seg a Sex: 07h às 20h · Sáb e Dom: Fechado"
              />
            </div>
          </div>

          {/* Cores */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label className="flex items-center gap-1.5">
                <Palette className="h-3.5 w-3.5" /> Cor Primária (botões e destaques)
              </Label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={HEX_VALIDO.test(form.cor_primaria) ? form.cor_primaria : '#16a34a'}
                  onChange={(e) => set('cor_primaria', e.target.value)}
                  className="h-10 w-14 cursor-pointer rounded-lg border border-zinc-300 bg-white p-1 dark:border-zinc-700 dark:bg-zinc-800"
                />
                <Input
                  value={form.cor_primaria}
                  onChange={(e) =>
                    set(
                      'cor_primaria',
                      HEX_VALIDO.test(e.target.value) ? e.target.value : form.cor_primaria
                    )
                  }
                  className="font-mono uppercase"
                />
              </div>
            </div>

            <div>
              <Label className="flex items-center gap-1.5">
                <Palette className="h-3.5 w-3.5" /> Cor de Fundo Secundária
              </Label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={
                    HEX_VALIDO.test(form.cor_secundaria) ? form.cor_secundaria : '#0f0f0f'
                  }
                  onChange={(e) => set('cor_secundaria', e.target.value)}
                  className="h-10 w-14 cursor-pointer rounded-lg border border-zinc-300 bg-white p-1 dark:border-zinc-700 dark:bg-zinc-800"
                />
                <Input
                  value={form.cor_secundaria}
                  onChange={(e) =>
                    set(
                      'cor_secundaria',
                      HEX_VALIDO.test(e.target.value)
                        ? e.target.value
                        : form.cor_secundaria
                    )
                  }
                  className="font-mono uppercase"
                />
              </div>
            </div>
          </div>

          {/* Logo + Imagem de Fundo da Capa */}
          <div className="grid gap-5 border-t border-zinc-200 pt-5 sm:grid-cols-2 dark:border-zinc-800">
            <div className="space-y-2.5">
              <Label className="flex items-center gap-1.5">
                <ImageIcon className="h-3.5 w-3.5" /> Logotipo (Upload ou URL)
              </Label>
              <div className="flex items-center gap-3">
                {form.logo_url ? (
                  <img
                    src={form.logo_url}
                    alt="Prévia logo"
                    className="h-14 w-14 shrink-0 rounded-xl border border-zinc-200 bg-white object-cover p-0.5 dark:border-zinc-700"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-dashed border-zinc-300 text-xs text-zinc-400 dark:border-zinc-700">
                    Sem logo
                  </div>
                )}
                <div className="flex flex-1 flex-col gap-1.5">
                  <label className="inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700">
                    {enviandoLogo ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    {enviandoLogo ? 'Enviando...' : 'Enviar arquivo'}
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                      onChange={uploadLogo}
                      disabled={enviandoLogo}
                      className="hidden"
                    />
                  </label>
                  {form.logo_url && (
                    <button
                      type="button"
                      onClick={() => set('logo_url', '')}
                      className="w-fit text-[11px] font-medium text-red-500 hover:underline"
                    >
                      Remover logo
                    </button>
                  )}
                </div>
              </div>
              <Input
                value={form.logo_url}
                onChange={(e) => set('logo_url', e.target.value)}
                placeholder="https://.../logo.png"
                inputMode="url"
              />
            </div>

            <div className="space-y-2.5">
              <Label className="flex items-center gap-1.5">
                <ImageIcon className="h-3.5 w-3.5" /> Imagem de Fundo da Capa / Hero
              </Label>
              <div className="flex items-center gap-3">
                {form.hero_bg_url ? (
                  <img
                    src={form.hero_bg_url}
                    alt="Prévia capa"
                    className="h-14 w-24 shrink-0 rounded-xl border border-zinc-200 object-cover dark:border-zinc-700"
                  />
                ) : (
                  <div className="flex h-14 w-24 shrink-0 items-center justify-center rounded-xl border border-dashed border-zinc-300 text-[11px] text-zinc-400 dark:border-zinc-700">
                    Padrão
                  </div>
                )}
                <div className="flex flex-1 flex-col gap-1.5">
                  <label className="inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700">
                    {enviandoHero ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    {enviandoHero ? 'Enviando...' : 'Enviar fundo'}
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                      onChange={uploadHero}
                      disabled={enviandoHero}
                      className="hidden"
                    />
                  </label>
                  {form.hero_bg_url && (
                    <button
                      type="button"
                      onClick={() => set('hero_bg_url', '')}
                      className="w-fit text-[11px] font-medium text-red-500 hover:underline"
                    >
                      Usar imagem padrão
                    </button>
                  )}
                </div>
              </div>
              <Input
                value={form.hero_bg_url}
                onChange={(e) => set('hero_bg_url', e.target.value)}
                placeholder="https://.../capa-academia.jpg"
                inputMode="url"
              />
            </div>
          </div>

          {/* Galeria de Fotos da Estrutura */}
          <div className="space-y-3 border-t border-zinc-200 pt-5 dark:border-zinc-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <Label className="mb-0 flex items-center gap-1.5">
                  <Images className="h-3.5 w-3.5" /> Galeria de Fotos da Estrutura
                </Label>
                <p className="text-xs text-zinc-400">
                  Envie múltiplas fotos, adicione legendas e reordene como aparecerão no site.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-primary-600 px-3.5 py-2 text-xs font-bold text-white shadow transition hover:bg-primary-700">
                {enviandoGaleria ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                {enviandoGaleria ? 'Enviando fotos...' : 'Enviar fotos (múltiplas)'}
                <input
                  type="file"
                  multiple
                  accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                  onChange={uploadFotosGaleria}
                  disabled={enviandoGaleria}
                  className="hidden"
                />
              </label>
            </div>

            {erroUpload && (
              <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                {erroUpload}
              </div>
            )}

            {/* Adicionar foto por URL */}
            <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
              <Input
                value={novaFotoUrl}
                onChange={(e) => setNovaFotoUrl(e.target.value)}
                placeholder="Ou cole a URL da foto (https://...)"
                inputMode="url"
              />
              <Input
                value={novaFotoLegenda}
                onChange={(e) => setNovaFotoLegenda(e.target.value)}
                placeholder="Legenda opcional (ex.: Sala de musculação)"
              />
              <Button
                type="button"
                variante="secundario"
                onClick={adicionarFotoPorUrl}
              >
                <Plus className="h-4 w-4" /> Adicionar URL
              </Button>
            </div>

            {form.galeria_fotos.length === 0 ? (
              <p className="rounded-xl border border-dashed border-zinc-200 px-4 py-4 text-center text-xs text-zinc-400 dark:border-zinc-800">
                Nenhuma foto adicionada à galeria da estrutura ainda.
              </p>
            ) : (
              <div className="space-y-2">
                {form.galeria_fotos.map((foto, idx) => (
                  <div
                    key={`${foto.url}-${idx}`}
                    className="flex flex-wrap items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 dark:border-zinc-800 dark:bg-zinc-900/60"
                  >
                    <img
                      src={foto.url}
                      alt={foto.legenda || `Foto ${idx + 1}`}
                      className="h-14 w-20 shrink-0 rounded-lg object-cover ring-1 ring-zinc-200 dark:ring-zinc-700"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <Input
                        value={foto.legenda || ''}
                        onChange={(e) => atualizarLegendaFoto(idx, e.target.value)}
                        placeholder={`Legenda da foto ${idx + 1}`}
                        className="py-1.5 text-xs"
                      />
                      <p className="truncate text-[10px] text-zinc-400">{foto.url}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moverFoto(idx, -1)}
                        className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-200 disabled:opacity-30 dark:text-zinc-400 dark:hover:bg-zinc-800"
                        title="Mover para cima"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === form.galeria_fotos.length - 1}
                        onClick={() => moverFoto(idx, 1)}
                        className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-200 disabled:opacity-30 dark:text-zinc-400 dark:hover:bg-zinc-800"
                        title="Mover para baixo"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removerFoto(idx)}
                        className="rounded-lg p-1.5 text-red-500 transition hover:bg-red-50 dark:hover:bg-red-950"
                        title="Remover foto"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Modalidades Ofertadas */}
          <div className="space-y-4 border-t border-zinc-200 pt-5 dark:border-zinc-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <Label className="mb-0 flex items-center gap-1.5">
                  <Dumbbell className="h-3.5 w-3.5" /> Modalidades Ofertadas
                </Label>
                <p className="text-xs text-zinc-400">
                  Cards exibidos na seção &quot;Nossas Modalidades&quot; e nos metadados SEO do site.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {form.modalidades.length === 0 && (
                  <Button
                    type="button"
                    variante="secundario"
                    onClick={restaurarModalidadesPadrao}
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Restaurar padrão
                  </Button>
                )}
                <Button type="button" onClick={adicionarModalidade}>
                  <Plus className="h-4 w-4" /> Nova modalidade
                </Button>
              </div>
            </div>

            {form.modalidades.length === 0 ? (
              <p className="rounded-xl border border-dashed border-zinc-200 px-4 py-4 text-center text-xs text-zinc-400 dark:border-zinc-800">
                Nenhuma modalidade cadastrada. O site exibirá o conjunto padrão até você
                adicionar suas modalidades.
              </p>
            ) : (
              <div className="space-y-4">
                {form.modalidades.map((mod, idx) => {
                  const IconeSelecionado = obterIconeModalidade(mod.icone)
                  const itens = Array.isArray(mod.itens) ? mod.itens : []
                  return (
                    <div
                      key={idx}
                      className="space-y-3 rounded-2xl border border-zinc-200 bg-zinc-50/80 p-4 dark:border-zinc-800 dark:bg-zinc-900/60"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-sm"
                            style={{ backgroundColor: form.cor_primaria }}
                          >
                            <IconeSelecionado className="h-4 w-4" />
                          </span>
                          <span className="text-sm font-bold text-zinc-800 dark:text-zinc-100">
                            Modalidade {idx + 1}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moverModalidade(idx, -1)}
                            className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-200 disabled:opacity-30 dark:text-zinc-400 dark:hover:bg-zinc-800"
                            title="Mover para cima"
                          >
                            <ArrowUp className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === form.modalidades.length - 1}
                            onClick={() => moverModalidade(idx, 1)}
                            className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-200 disabled:opacity-30 dark:text-zinc-400 dark:hover:bg-zinc-800"
                            title="Mover para baixo"
                          >
                            <ArrowDown className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removerModalidade(idx)}
                            className="rounded-lg p-1.5 text-red-500 transition hover:bg-red-50 dark:hover:bg-red-950"
                            title="Excluir modalidade"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <Label>Título *</Label>
                          <Input
                            value={mod.titulo}
                            onChange={(e) =>
                              atualizarModalidade(idx, { titulo: e.target.value })
                            }
                            placeholder="Ex.: Musculação e Hipertrofia"
                          />
                        </div>
                        <div>
                          <Label>Ícone</Label>
                          <div className="flex flex-wrap gap-1.5">
                            {ICONES_MODALIDADE.map(({ id, rotulo, icone: OpIcone }) => {
                              const ativo = (mod.icone || 'halter') === id
                              return (
                                <button
                                  key={id}
                                  type="button"
                                  onClick={() => atualizarModalidade(idx, { icone: id })}
                                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                                    ativo
                                      ? 'border-primary-600 bg-primary-600 text-white shadow-sm'
                                      : 'border-zinc-200 bg-white text-zinc-600 hover:border-primary-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
                                  }`}
                                >
                                  <OpIcone className="h-3.5 w-3.5" />
                                  {rotulo}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      </div>

                      <div>
                        <Label>Descrição curta</Label>
                        <textarea
                          rows={2}
                          value={mod.descricao}
                          onChange={(e) =>
                            atualizarModalidade(idx, { descricao: e.target.value })
                          }
                          placeholder="Resumo atrativo dos benefícios desta modalidade..."
                          className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                        />
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="mb-0">
                            Diferenciais / itens com check ({itens.length}/4)
                          </Label>
                          {itens.length < 4 && (
                            <button
                              type="button"
                              onClick={() => adicionarItemModalidade(idx)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 hover:underline dark:text-primary-400"
                            >
                              <Plus className="h-3.5 w-3.5" /> Adicionar item
                            </button>
                          )}
                        </div>
                        {itens.length === 0 ? (
                          <p className="text-xs text-zinc-400">
                            Nenhum diferencial adicionado neste card.
                          </p>
                        ) : (
                          <div className="grid gap-2 sm:grid-cols-2">
                            {itens.map((item, j) => (
                              <div key={j} className="flex items-center gap-1.5">
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                                <Input
                                  value={item}
                                  onChange={(e) =>
                                    atualizarItemModalidade(idx, j, e.target.value)
                                  }
                                  placeholder={`Diferencial ${j + 1} (ex.: Anilhas olímpicas)`}
                                  className="py-1.5 text-xs"
                                />
                                <button
                                  type="button"
                                  onClick={() => removerItemModalidade(idx, j)}
                                  className="rounded-lg p-1 text-zinc-400 transition hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950"
                                  title="Remover item"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="flex justify-end border-t border-zinc-200 pt-4 dark:border-zinc-800">
            <Button type="submit" carregando={salvando}>
              <Save className="h-4 w-4" />
              Salvar Identidade & Site
            </Button>
          </div>
        </form>
      </Card>
        </>
      )}

      {abaAtiva === 'agenda' && (
      /* ---------- Seção 2: Agenda do Site & Capacidade ---------- */
      <Card id="sec-agenda-capacidade" className="space-y-5 p-5">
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
                  max_vagas: e.target.value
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
                                      max_vagas: e.target.value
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
      )}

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
              <li>A cor primária é aplicada automaticamente no painel, portal e site institucional.</li>
              <li>As imagens enviadas ficam hospedadas no bucket público <code>site-assets</code> do Supabase.</li>
              <li>As configurações são sincronizadas em tempo real em todos os dispositivos.</li>
            </ul>
          </div>
        </div>
      </Card>
    </div>
  )
}
