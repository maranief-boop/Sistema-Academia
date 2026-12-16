// =====================================================================
// Contexto global da aplicação
// - White-Label + Site Institucional: marca, cores, textos, imagens e galeria
// - Sincronização inicial e em tempo real via Supabase (tabela `configuracoes`)
// - Tema claro/escuro/sistema (nativo)
// =====================================================================
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from 'react'
import { supabase } from '../lib/supabase'
import { aplicarPaleta } from '../utils/colors'

const AppContext = createContext(null)

export const MODALIDADES_PADRAO = [
  {
    titulo: 'Musculação e Hipertrofia',
    descricao:
      'Equipamentos modernos e acompanhamento profissional para ganho de massa muscular, definição e força.',
    icone: 'halter',
    itens: ['Anilhas olímpicas', 'Máquinas articuladas', 'Treino personalizado']
  },
  {
    titulo: 'Treinamento HIIT',
    descricao:
      'Queima de gordura rápida com treinos intervalados de alta intensidade. Resultados visíveis em poucas semanas.',
    icone: 'fogo',
    itens: ['Queima calórica acelerada', 'Treinos de 30 min', 'Metabolismo elevado']
  },
  {
    titulo: 'Aulas Coletivas',
    descricao:
      'Jump, Spinning, Ginástica Localizada e muito mais. Energia coletiva que motiva e transforma.',
    icone: 'grupo',
    itens: ['Jump', 'Spinning', 'Localizada + Alongamento']
  }
]

export const CONFIG_INICIAL = {
  id: 1,
  nome_academia: 'Academia Corpo e Ação',
  logo_url: '',
  hero_bg_url: '',
  cor_primaria: '#16a34a',
  cor_secundaria: '#0f0f0f',
  subtitulo_hero:
    'Metodologia comprovada para resultados reais. Equipamentos modernos, ambiente climatizado e profissionais qualificados prontos para te acompanhar do início ao fim.',
  whatsapp: '(18) 98109-3334',
  endereco: 'R. Rui Barbosa, 603, Centro, Mirandópolis - SP, CEP 16800-000',
  horarios_funcionamento: 'Seg a Sex: 07h às 20h · Sábado e Domingo: Fechado',
  galeria_fotos: [],
  modalidades: []
}

function normalizarGaleria(valor) {
  if (!Array.isArray(valor)) return []
  return valor
    .map((item) => {
      if (typeof item === 'string') return { url: item, legenda: '' }
      if (item && typeof item === 'object' && item.url) {
        return { url: String(item.url), legenda: String(item.legenda || '') }
      }
      return null
    })
    .filter(Boolean)
}

function normalizarModalidades(valor) {
  if (!Array.isArray(valor)) return []
  return valor
    .map((item) => {
      if (!item || typeof item !== 'object') return null
      const titulo = String(item.titulo || '').trim()
      if (!titulo) return null
      const itens = Array.isArray(item.itens)
        ? item.itens.map((i) => String(i || '').trim()).filter(Boolean).slice(0, 4)
        : []
      return {
        titulo,
        descricao: String(item.descricao || item.texto || '').trim(),
        icone: String(item.icone || 'halter'),
        itens
      }
    })
    .filter(Boolean)
}

function normalizarConfig(raw) {
  const merged = { ...CONFIG_INICIAL, ...(raw || {}) }
  // Evita URL relativa legada "./logo.png" sem arquivo correspondente em public/
  if (merged.logo_url === './logo.png' || merged.logo_url === '/logo.png') {
    merged.logo_url = ''
  }
  merged.cor_primaria = merged.cor_primaria || CONFIG_INICIAL.cor_primaria
  merged.cor_secundaria = merged.cor_secundaria || CONFIG_INICIAL.cor_secundaria
  merged.galeria_fotos = normalizarGaleria(merged.galeria_fotos)
  merged.modalidades = normalizarModalidades(merged.modalidades)
  return merged
}

export function AppProvider({ children }) {
  const [config, setConfig] = useState(CONFIG_INICIAL)
  const [carregando, setCarregando] = useState(true)
  const [tema, setTema] = useState(
    () => localStorage.getItem('tema_academia') || 'auto'
  )

  const aplicarVisual = useCallback((nova) => {
    aplicarPaleta(nova.cor_primaria || CONFIG_INICIAL.cor_primaria)
    const meta = document.getElementById('meta-theme')
    if (meta) meta.setAttribute('content', nova.cor_primaria || CONFIG_INICIAL.cor_primaria)
  }, [])

  // ----- Aplica o tema (claro / escuro / sistema) via classe no <html> -----
  useEffect(() => {
    const root = document.documentElement
    const aplicar = () => {
      const sistemaEscuro = window.matchMedia(
        '(prefers-color-scheme: dark)'
      ).matches
      root.classList.toggle('dark', tema === 'dark' || (tema === 'auto' && sistemaEscuro))
    }
    aplicar()
    localStorage.setItem('tema_academia', tema)
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    if (tema === 'auto') media.addEventListener('change', aplicar)
    return () => media.removeEventListener('change', aplicar)
  }, [tema])

  // ----- Carrega a configuração do Supabase + Realtime (fallback: localStorage) -----
  useEffect(() => {
    let ativo = true
    ;(async () => {
      let local = null
      try {
        local = JSON.parse(localStorage.getItem('config_academia'))
      } catch {
        /* ignore */
      }
      const { data } = await supabase
        .from('configuracoes')
        .select('*')
        .eq('id', 1)
        .maybeSingle()

      if (!ativo) return
      const nova = normalizarConfig(data || local || CONFIG_INICIAL)
      setConfig(nova)
      localStorage.setItem('config_academia', JSON.stringify(nova))
      aplicarVisual(nova)
      setCarregando(false)
    })()

    const channel = supabase
      .channel('configuracoes-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'configuracoes', filter: 'id=eq.1' },
        (payload) => {
          if (!ativo || !payload?.new) return
          const atualizada = normalizarConfig(payload.new)
          setConfig(atualizada)
          localStorage.setItem('config_academia', JSON.stringify(atualizada))
          aplicarVisual(atualizada)
        }
      )
      .subscribe()

    return () => {
      ativo = false
      supabase.removeChannel(channel)
    }
  }, [aplicarVisual])

  // ----- Salva a configuração (Upsert na linha id=1) e aplica em tempo real -----
  const atualizarConfig = useCallback(
    async (patch) => {
      const nova = normalizarConfig({
        ...config,
        ...patch,
        id: 1,
        updated_at: new Date().toISOString()
      })

      const { error } = await supabase
        .from('configuracoes')
        .upsert(nova, { onConflict: 'id' })
      if (error) {
        throw new Error(error.message || 'Erro ao salvar configurações no Supabase.')
      }

      setConfig(nova)
      localStorage.setItem('config_academia', JSON.stringify(nova))
      aplicarVisual(nova)
      return nova
    },
    [config, aplicarVisual]
  )

  const value = useMemo(
    () => ({ config, carregando, tema, setTema, atualizarConfig }),
    [config, carregando, tema, atualizarConfig]
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp deve ser usado dentro de <AppProvider>')
  return ctx
}
