// =====================================================================
// Site Institucional (port para React do index.html do módulo Site/CRM)
// O formulário de captura de leads agora grava no SUPABASE (tabela
// "leads") — mesma instância do sistema — em vez do Firestore.
// =====================================================================
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Dumbbell,
  Flame,
  Users,
  GraduationCap,
  Snowflake,
  Settings,
  HeartPulse,
  Star,
  MapPin,
  Phone,
  Calculator,
  CheckCircle2,
  ArrowDown,
  Menu,
  X,
  MessageCircle,
  Instagram,
  Facebook,
  Youtube,
  Clapperboard,
  CalendarDays,
  Clock,
  Loader2,
  Activity,
  Lock
} from 'lucide-react'
import { useAgendaSite } from '../hooks/useAgendaSite'
import { useToast } from '../components/Toast'
import { useApp } from '../context/AppContext'
import { OBJETIVOS_AGENDAMENTO, TURNOS } from '../utils/leads'
import { abrirWhatsApp, linkWhatsApp } from '../utils/whatsapp'
import { dataParaInput } from '../utils/format'
import fundoAcademia from '../assets/fundo.png'
import logoAcademia from '../assets/logo.png'

const ICONES_OBJETIVO = {
  Emagrecimento: Flame,
  Hipertrofia: Dumbbell,
  'Saúde & Postura': HeartPulse,
  Condicionamento: Activity
}

const NAV = [
  { id: 'modalidades', rotulo: 'Modalidades' },
  { id: 'estrutura', rotulo: 'Estrutura' },
  { id: 'depoimentos', rotulo: 'Depoimentos' },
  { id: 'calculadora', rotulo: 'IMC' }
]

function rolarPara(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
}

function Estrelas() {
  return (
    <div className="mb-3 flex gap-1 text-yellow-400">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className="h-4 w-4 fill-current" />
      ))}
    </div>
  )
}

export default function SiteInstitucional() {
  const { carregarDisponibilidade, agendarAula } = useAgendaSite({
    carregarAoIniciar: false
  })
  const { toast } = useToast()
  const { config } = useApp()
  const nomeAcademia = config.nome_academia || 'Academia Corpo e Ação'

  useEffect(() => {
    const origem = window.location.origin
    const urlSite = `${origem}/`
    const imagemOg = `${origem}/fundo.png`
    const titulo = `${nomeAcademia} | Academia em Mirandópolis-SP — Musculação, HIIT e Aulas Coletivas`
    const descricao = `Transforme seu corpo e sua saúde na ${nomeAcademia}, academia em Mirandópolis-SP. Musculação e hipertrofia, treinamento HIIT, Jump, Spinning e aulas coletivas em ambiente climatizado. Agende sua aula experimental.`

    document.title = titulo

    const definirMeta = (attr, chave, conteudo) => {
      let el = document.head.querySelector(`meta[${attr}="${chave}"]`)
      if (!el) {
        el = document.createElement('meta')
        el.setAttribute(attr, chave)
        document.head.appendChild(el)
      }
      el.setAttribute('content', conteudo)
    }

    definirMeta('name', 'robots', 'index, follow')
    definirMeta('name', 'description', descricao)
    definirMeta('property', 'og:type', 'website')
    definirMeta('property', 'og:locale', 'pt_BR')
    definirMeta('property', 'og:site_name', nomeAcademia)
    definirMeta('property', 'og:title', titulo)
    definirMeta('property', 'og:description', descricao)
    definirMeta('property', 'og:url', urlSite)
    definirMeta('property', 'og:image', imagemOg)
    definirMeta('name', 'twitter:card', 'summary_large_image')
    definirMeta('name', 'twitter:title', `${nomeAcademia} | Academia em Mirandópolis-SP`)
    definirMeta('name', 'twitter:description', descricao)
    definirMeta('name', 'twitter:image', imagemOg)

    let canonical = document.head.querySelector('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.setAttribute('rel', 'canonical')
      document.head.appendChild(canonical)
    }
    canonical.setAttribute('href', urlSite)

    let ldScript = document.getElementById('schema-exercise-gym')
    if (!ldScript) {
      ldScript = document.createElement('script')
      ldScript.id = 'schema-exercise-gym'
      ldScript.type = 'application/ld+json'
      document.head.appendChild(ldScript)
    }
    ldScript.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'ExerciseGym',
      name: nomeAcademia,
      description:
        'Academia em Mirandópolis-SP com musculação e hipertrofia, treinamento HIIT e aulas coletivas (Jump, Spinning, Ginástica Localizada e Alongamento), equipamentos modernos e ambiente climatizado.',
      url: urlSite,
      image: imagemOg,
      telephone: '+55 18 98109-3334',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'R. Rui Barbosa, 603 - Centro',
        addressLocality: 'Mirandópolis',
        addressRegion: 'SP',
        postalCode: '16800-000',
        addressCountry: 'BR'
      },
      openingHours: ['Mo-Fr 07:00-20:00'],
      openingHoursSpecification: [
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
          opens: '07:00',
          closes: '20:00'
        }
      ],
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Modalidades',
        itemListElement: [
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Musculação e Hipertrofia',
              description:
                'Anilhas olímpicas, máquinas articuladas e treino personalizado com acompanhamento profissional.'
            }
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Treinamento HIIT',
              description:
                'Treinos intervalados de alta intensidade de 30 minutos para queima calórica acelerada.'
            }
          },
          {
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: 'Aulas Coletivas',
              description: 'Jump, Spinning, Ginástica Localizada e Alongamento.'
            }
          }
        ]
      }
    })
  }, [nomeAcademia])

  const hoje = dataParaInput(new Date())

  const [menuAberto, setMenuAberto] = useState(false)
  const [modalLead, setModalLead] = useState(false)
  const [confirmacaoLead, setConfirmacaoLead] = useState(null)
  const [salvando, setSalvando] = useState(false)
  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')
  const [objetivo, setObjetivo] = useState('')
  const [data, setData] = useState(hoje)
  const [turno, setTurno] = useState('Manhã')
  const [horario, setHorario] = useState('')
  const [observacaoSaude, setObservacaoSaude] = useState('')
  const [consentimentoLgpd, setConsentimentoLgpd] = useState(false)
  const [disponibilidade, setDisponibilidade] = useState([])
  const [carregandoVagas, setCarregandoVagas] = useState(false)
  const [erroAgendamento, setErroAgendamento] = useState('')

  const [altura, setAltura] = useState(175)
  const [peso, setPeso] = useState(80)
  const [idade, setIdade] = useState(30)
  const [resultadoImc, setResultadoImc] = useState(null)

  const atualizarVagas = useCallback(
    async (dataAlvo) => {
      if (!dataAlvo) {
        setDisponibilidade([])
        return
      }
      setCarregandoVagas(true)
      try {
        const lista = await carregarDisponibilidade(dataAlvo)
        setDisponibilidade(lista)
        setTurno((atual) => {
          if (lista.some((s) => s.turno === atual)) return atual
          const primeiro = TURNOS.find((t) => lista.some((s) => s.turno === t))
          return primeiro || atual
        })
      } finally {
        setCarregandoVagas(false)
      }
    },
    [carregarDisponibilidade]
  )

  useEffect(() => {
    if (modalLead && !confirmacaoLead && data) {
      atualizarVagas(data)
    }
  }, [modalLead, confirmacaoLead, data, atualizarVagas])

  const horariosDoTurno = useMemo(
    () => disponibilidade.filter((s) => s.turno === turno),
    [disponibilidade, turno]
  )

  const abrirLead = () => {
    setMenuAberto(false)
    setConfirmacaoLead(null)
    setErroAgendamento('')
    setData((prev) => prev || hoje)
    setModalLead(true)
  }

  const fecharModalLead = () => {
    if (salvando) return
    setModalLead(false)
    setConfirmacaoLead(null)
    setErroAgendamento('')
  }

  const enviarLead = async (evento) => {
    evento.preventDefault()
    const nomeLimpo = nome.trim()
    const telefoneLimpo = telefone.trim()
    const obsLimpa = observacaoSaude.trim()

    if (!nomeLimpo) return toast('Informe seu nome completo', 'aviso')
    if (!telefoneLimpo) return toast('Informe seu WhatsApp com DDD', 'aviso')
    if (!objetivo) return toast('Selecione seu principal objetivo', 'aviso')
    if (!data) return toast('Selecione a data de preferência', 'aviso')
    if (!horario) return toast('Escolha um horário disponível no turno', 'aviso')
    if (!consentimentoLgpd) {
      return toast('Aceite o consentimento de privacidade (LGPD) para continuar', 'aviso')
    }

    setErroAgendamento('')
    setSalvando(true)
    const r = await agendarAula({
      nome: nomeLimpo,
      telefone: telefoneLimpo,
      objetivo,
      data_agendada: data,
      horario,
      observacao_saude: obsLimpa || null,
      consentimento_lgpd: true
    })
    setSalvando(false)

    if (r.erro) {
      setErroAgendamento(r.erro)
      toast(r.erro, 'erro')
      setHorario('')
      await atualizarVagas(data)
      return
    }

    const dataBr = data.split('-').reverse().join('/')
    const partes = [
      `Olá! Vim pelo site da *${nomeAcademia}* e agendei minha aula/avaliação para *${dataBr}* às *${horario}*.`,
      `• Objetivo: *${objetivo}*`,
      obsLimpa ? `• Observação/Saúde: ${obsLimpa}` : null
    ].filter(Boolean)
    const mensagem = `${partes.join('\n')}\n💪`
    const linkWa = linkWhatsApp(telefoneLimpo, mensagem)

    setConfirmacaoLead({
      nome: nomeLimpo,
      objetivo,
      data,
      horario,
      observacaoSaude: obsLimpa,
      linkWa
    })
    setNome('')
    setTelefone('')
    setObjetivo('')
    setHorario('')
    setObservacaoSaude('')
    setConsentimentoLgpd(false)
    toast('Aula / avaliação agendada com sucesso!')
    await atualizarVagas(data)

    abrirWhatsApp(telefoneLimpo, mensagem)
  }

  const calcularImc = () => {
    const h = altura / 100
    const imc = peso / (h * h)
    let classificacao = ''
    let recomendacao = ''
    if (imc < 18.5) {
      classificacao = 'Abaixo do peso'
      recomendacao = 'Ideal para ganho de massa muscular. Nossos treinos de força e a orientação nutricional podem ajudar!'
    } else if (imc < 25) {
      classificacao = 'Peso normal'
      recomendacao = 'Perfeito! Continue mantendo o ritmo com treinos equilibrados de força e condicionamento.'
    } else if (imc < 30) {
      classificacao = 'Sobrepeso'
      recomendacao = 'O HIIT e a musculação são excelentes para acelerar a queima de gordura. Vem treinar com a gente!'
    } else {
      classificacao = 'Obesidade'
      recomendacao = 'Comece com acompanhamento personalizado. Nossos profissionais vão montar um plano sob medida para você.'
    }
    setResultadoImc({ imc: imc.toFixed(1), classificacao, recomendacao })
  }

  return (
    <div className="bg-[#0f0f0f] font-sans text-white">
      {/* ---------- Header ---------- */}
      <header className="fixed inset-x-0 top-0 z-40 border-b border-gray-800 bg-[#0a0a0a]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-3 text-lg font-extrabold tracking-tight"
          >
            <img
              src={logoAcademia}
              alt={nomeAcademia}
              className="h-14 w-14 rounded-2xl bg-white object-cover p-1 ring-2 ring-white/30 shadow-lg"
            />
            <span className="text-white">{nomeAcademia}</span>
          </button>

          <nav className="hidden items-center gap-6 text-sm md:flex">
            {NAV.map((n) => (
              <button
                key={n.id}
                onClick={() => rolarPara(n.id)}
                className="text-gray-300 transition-colors hover:text-emerald-300"
              >
                {n.rotulo}
              </button>
            ))}
            <button
              onClick={abrirLead}
              className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-bold text-white shadow-lg shadow-emerald-500/30 transition hover:bg-emerald-600"
            >
              Agende sua Aula
            </button>
          </nav>

          <button
            onClick={() => setMenuAberto((v) => !v)}
            className="text-gray-300 md:hidden"
            aria-label="Abrir menu"
          >
            {menuAberto ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {menuAberto && (
          <div className="flex flex-col gap-3 border-t border-gray-800 bg-[#111] px-4 py-4 text-sm md:hidden">
            {NAV.map((n) => (
              <button
                key={n.id}
                onClick={() => {
                  setMenuAberto(false)
                  rolarPara(n.id)
                }}
                className="py-1 text-left text-gray-300 hover:text-emerald-300"
              >
                {n.rotulo}
              </button>
            ))}
            <button
              onClick={abrirLead}
              className="mt-1 rounded-lg bg-emerald-500 py-2.5 font-bold text-white transition hover:bg-emerald-600"
            >
              Agende sua Aula Experimental
            </button>
          </div>
        )}
      </header>

      {/* ---------- Hero ---------- */}
      <section
        id="hero"
        className="relative flex min-h-screen items-center overflow-hidden pt-16"
        style={{ background: `url(${fundoAcademia}) center center / cover no-repeat` }}
      >
        <div className="absolute inset-0 bg-black/70" />
        <div className="absolute inset-0 opacity-5">
          <div className="absolute left-10 top-20 h-72 w-72 rounded-full bg-emerald-500 blur-[120px]" />
          <div className="absolute bottom-20 right-10 h-96 w-96 rounded-full bg-emerald-600 blur-[150px]" />
        </div>
        <div className="relative z-10 mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="mb-6 inline-block rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-semibold text-emerald-300">
              <MapPin className="mr-1 inline h-3 w-3" /> Mirandópolis-SP
            </span>
            <h1 className="mb-6 text-4xl font-extrabold leading-tight text-white sm:text-5xl lg:text-6xl">
              Transforme seu corpo e sua saúde
              <br />
              <span className="bg-gradient-to-r from-emerald-400 to-lime-400 bg-clip-text text-transparent">
                no coração de Mirandópolis
              </span>
            </h1>
            <p className="mb-8 max-w-2xl text-lg leading-relaxed text-gray-400 sm:text-xl">
              Metodologia comprovada para resultados reais. Equipamentos modernos,
              ambiente climatizado e profissionais qualificados prontos para te
              acompanhar do início ao fim.
            </p>
            <div className="flex flex-col gap-4 sm:flex-row">
              <button
                onClick={abrirLead}
                className="inline-flex items-center justify-center gap-3 rounded-xl bg-emerald-500 px-8 py-4 text-lg font-bold text-white shadow-xl shadow-emerald-500/30 transition hover:bg-emerald-600 hover:shadow-emerald-500/50"
              >
                <MessageCircle className="h-5 w-5" /> Agende sua Aula Experimental
              </button>
              <button
                onClick={() => rolarPara('modalidades')}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-600 px-8 py-4 text-lg font-medium text-gray-300 transition hover:border-emerald-400 hover:text-emerald-300"
              >
                Ver Modalidades <ArrowDown className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-12 flex flex-wrap gap-6 text-sm text-gray-500">
              <span>
                <CheckCircle2 className="mr-1 inline h-4 w-4 text-emerald-400" /> Seg a
                Sex · 07h às 20h
              </span>
              <span>
                <CheckCircle2 className="mr-1 inline h-4 w-4 text-emerald-400" /> Aula
                experimental gratuita
              </span>
              <span>
                <CheckCircle2 className="mr-1 inline h-4 w-4 text-emerald-400" /> Ambiente
                climatizado
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Modalidades ---------- */}
      <section id="modalidades" className="bg-[#0f0f0f] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-14 text-center">
            <span className="text-sm font-semibold uppercase tracking-widest text-emerald-400">
              Nossas Modalidades
            </span>
            <h2 className="mt-2 text-3xl font-bold text-white sm:text-4xl">
              Escolha o treino ideal para você
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-gray-400">
              Do clássico ao moderno, temos a modalidade certa para seu objetivo.
            </p>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {[
              {
                icone: Dumbbell,
                titulo: 'Musculação e Hipertrofia',
                texto:
                  'Equipamentos modernos e acompanhamento profissional para ganho de massa muscular, definição e força.',
                itens: ['Anilhas olímpicas', 'Máquinas articuladas', 'Treino personalizado']
              },
              {
                icone: Flame,
                titulo: 'Treinamento HIIT',
                texto:
                  'Queima de gordura rápida com treinos intervalados de alta intensidade. Resultados visíveis em poucas semanas.',
                itens: ['Queima calórica acelerada', 'Treinos de 30 min', 'Metabolismo elevado']
              },
              {
                icone: Users,
                titulo: 'Aulas Coletivas',
                texto:
                  'Jump, Spinning, Ginástica Localizada e muito mais. Energia coletiva que motiva e transforma.',
                itens: ['Jump', 'Spinning', 'Localizada + Alongamento']
              }
            ].map((m) => (
              <div
                key={m.titulo}
                className="rounded-2xl border border-gray-800 bg-[#1a1a1a] p-8 text-center transition hover:-translate-y-1 hover:border-emerald-500/40"
              >
                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 text-3xl text-emerald-400">
                  <m.icone className="h-7 w-7" />
                </div>
                <h3 className="mb-3 text-xl font-bold text-white">{m.titulo}</h3>
                <p className="mb-5 text-sm leading-relaxed text-gray-400">{m.texto}</p>
                <ul className="space-y-1.5 text-xs text-gray-500">
                  {m.itens.map((i) => (
                    <li key={i}>
                      <CheckCircle2 className="mr-1.5 inline h-3.5 w-3.5 text-emerald-400" />
                      {i}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Estrutura ---------- */}
      <section id="estrutura" className="bg-[#0a0a0a] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-14 text-center">
            <span className="text-sm font-semibold uppercase tracking-widest text-emerald-400">
              Nossa Estrutura
            </span>
            <h2 className="mt-2 text-3xl font-bold text-white sm:text-4xl">
              Diferenciais que fazem a diferença
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {[
              { icone: GraduationCap, titulo: 'Prof. Qualificados', texto: 'Educação física especializada e acompanhamento individual' },
              { icone: Snowflake, titulo: 'Ambiente Climatizado', texto: 'Conforto térmico em todos os ambientes da academia' },
              { icone: Settings, titulo: 'Equipamentos de Ponta', texto: 'Máquinas modernas e manutenção preventiva constante' },
              { icone: HeartPulse, titulo: 'Acompanhamento Personalizado', texto: 'Plano de treino sob medida para seu objetivo' }
            ].map((e) => (
              <div
                key={e.titulo}
                className="rounded-xl border border-gray-800 bg-[#1a1a1a] p-6 text-center transition hover:-translate-y-1 hover:border-emerald-500/40"
              >
                <e.icone className="mb-3 h-8 w-8 text-emerald-400" />
                <h3 className="mb-1 text-sm font-bold text-white">{e.titulo}</h3>
                <p className="text-xs text-gray-500">{e.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Depoimentos ---------- */}
      <section id="depoimentos" className="bg-[#0f0f0f] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-14 text-center">
            <span className="text-sm font-semibold uppercase tracking-widest text-emerald-400">
              Depoimentos
            </span>
            <h2 className="mt-2 text-3xl font-bold text-white sm:text-4xl">
              Quem treina aqui recomenda
            </h2>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {[
              {
                texto:
                  '"Melhor academia de Mirandópolis! Em 3 meses já vi resultados incríveis. Os professores são muito atenciosos."',
                iniciais: 'CL',
                nome: 'Carlos Lima',
                periodo: 'Aluno há 8 meses'
              },
              {
                texto:
                  '"As aulas de Jump e Spinning são demais! Ambiente climatizado e equipamentos novos fazem toda diferença."',
                iniciais: 'AM',
                nome: 'Ana Martins',
                periodo: 'Aluna há 1 ano'
              },
              {
                texto:
                  '"Treino há 5 anos e nunca vi acompanhamento tão personalizado. O HIIT mudou meu condicionamento físico!"',
                iniciais: 'RF',
                nome: 'Rafael Fernandes',
                periodo: 'Aluno há 2 anos'
              }
            ].map((d) => (
              <div
                key={d.nome}
                className="rounded-2xl border border-gray-800 bg-[#1a1a1a] p-6 transition hover:-translate-y-1 hover:border-emerald-500/40"
              >
                <Estrelas />
                <p className="mb-4 text-sm leading-relaxed text-gray-300">{d.texto}</p>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/20 text-sm font-bold text-emerald-400">
                    {d.iniciais}
                  </div>
                  <div>
                    <strong className="text-sm text-white">{d.nome}</strong>
                    <span className="block text-xs text-gray-500">{d.periodo}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Calculadora de IMC ---------- */}
      <section id="calculadora" className="bg-[#0a0a0a] py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center">
            <span className="text-sm font-semibold uppercase tracking-widest text-emerald-400">
              Ferramenta Interativa
            </span>
            <h2 className="mt-2 text-3xl font-bold text-white sm:text-4xl">
              Calculadora de IMC
            </h2>
            <p className="mt-3 text-gray-400">
              Descubra seu Índice de Massa Corporal e receba uma recomendação de treino.
            </p>
          </div>
          <div className="rounded-2xl border border-gray-800 bg-[#161616] p-8 sm:p-10">
            <div className="mb-6 grid gap-6 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-400">
                  Altura (cm)
                </label>
                <input
                  type="number"
                  value={altura}
                  min={100}
                  max={250}
                  onChange={(e) => setAltura(Number(e.target.value))}
                  className="w-full rounded-xl border border-gray-700 bg-[#1f2937] px-4 py-3 text-white outline-none transition focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-400">
                  Peso (kg)
                </label>
                <input
                  type="number"
                  value={peso}
                  min={30}
                  max={250}
                  onChange={(e) => setPeso(Number(e.target.value))}
                  className="w-full rounded-xl border border-gray-700 bg-[#1f2937] px-4 py-3 text-white outline-none transition focus:border-emerald-500"
                />
              </div>
            </div>
            <div className="mb-8">
              <label className="mb-2 block text-sm font-medium text-gray-400">
                Idade: <span className="font-bold text-white">{idade}</span> anos
              </label>
              <input
                type="range"
                min={12}
                max={80}
                value={idade}
                onChange={(e) => setIdade(Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
            </div>
            <button
              onClick={calcularImc}
              className="w-full rounded-xl bg-emerald-500 py-3.5 text-lg font-bold text-white shadow-lg shadow-emerald-500/30 transition hover:bg-emerald-600"
            >
              <Calculator className="mr-2 inline h-5 w-5" /> Calcular IMC
            </button>
            {resultadoImc && (
              <div className="mt-6">
                <div className="rounded-xl bg-[#1f2937] p-5 text-center">
                  <p className="text-sm text-gray-400">Seu IMC é</p>
                  <p className="mt-1 text-4xl font-extrabold text-white">
                    {resultadoImc.imc}
                  </p>
                  <p className="mt-1 font-semibold text-emerald-300">
                    {resultadoImc.classificacao}
                  </p>
                  <p className="mt-3 text-sm text-gray-400">
                    {resultadoImc.recomendacao}
                  </p>
                </div>
                <button
                  onClick={abrirLead}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-lime-500 py-3.5 text-lg font-bold text-white shadow-lg shadow-emerald-500/30 transition hover:from-emerald-600 hover:to-lime-600"
                >
                  <MessageCircle className="h-5 w-5" /> Quero minha Aula Experimental
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ---------- Mapa ---------- */}
      <section className="bg-[#0f0f0f] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 text-center">
            <span className="text-sm font-semibold uppercase tracking-widest text-emerald-400">
              Onde Estamos
            </span>
            <h2 className="mt-2 text-3xl font-bold text-white sm:text-4xl">
              Venha nos conhecer
            </h2>
          </div>
          <div className="overflow-hidden rounded-2xl border border-gray-800 shadow-xl">
            <iframe
              title="Mapa - Academia Corpo e Ação, Mirandópolis SP"
              src="https://maps.google.com/maps?q=R.%20Rui%20Barbosa%2C%20603%20-%20Centro%2C%20Mirand%C3%B3polis%20-%20SP%2C%2016800-000&t=&z=17&ie=UTF8&iwloc=&output=embed"
              width="100%"
              height="380"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </section>

      {/* ---------- Footer ---------- */}
      <footer className="border-t border-gray-800 bg-[#0a0a0a] pb-8 pt-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 grid gap-10 md:grid-cols-4">
            <div>
              <div className="mb-4 flex items-center gap-3 text-lg font-extrabold tracking-tight">
                <img
                  src={logoAcademia}
                  alt={nomeAcademia}
                  className="h-14 w-14 rounded-2xl bg-white object-cover p-1 ring-2 ring-white/30 shadow-lg"
                />
                <span className="text-white">{nomeAcademia}</span>
              </div>
              <p className="text-sm leading-relaxed text-gray-500">
                Sua academia de referência em Mirandópolis-SP. Transformando vidas
                através do movimento.
              </p>
              <div className="mt-5 flex gap-3">
                {[
                  { icone: Instagram, rotulo: 'Instagram' },
                  { icone: Facebook, rotulo: 'Facebook' },
                  { icone: Youtube, rotulo: 'YouTube' },
                  { icone: Clapperboard, rotulo: 'TikTok' }
                ].map((s) => (
                  <a
                    key={s.rotulo}
                    href="#"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-800 text-gray-400 transition hover:bg-emerald-500 hover:text-white"
                    aria-label={s.rotulo}
                  >
                    <s.icone className="h-4 w-4" />
                  </a>
                ))}
              </div>
            </div>
            <div>
              <h4 className="mb-4 font-bold text-white">Modalidades</h4>
              <ul className="space-y-2.5 text-sm text-gray-500">
                {['Musculação', 'HIIT', 'Jump', 'Spinning', 'Localizada'].map((m) => (
                  <li key={m}>
                    <button
                      onClick={() => rolarPara('modalidades')}
                      className="transition-colors hover:text-emerald-300"
                    >
                      {m}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="mb-4 font-bold text-white">Horários</h4>
              <ul className="space-y-2.5 text-sm text-gray-500">
                <li>
                  <Clock className="mr-1 inline h-3.5 w-3.5 text-emerald-400" />
                  <span className="text-gray-400">Seg a Sex:</span> 07h - 20h
                </li>
                <li>
                  <Clock className="mr-1 inline h-3.5 w-3.5 text-emerald-400" />
                  <span className="text-gray-400">Sábado:</span> Fechado
                </li>
                <li>
                  <Clock className="mr-1 inline h-3.5 w-3.5 text-emerald-400" />
                  <span className="text-gray-400">Domingo:</span> Fechado
                </li>
                <li className="pt-2 text-xs text-gray-600">
                  * Feriados com horário especial
                </li>
              </ul>
            </div>
            <div>
              <h4 className="mb-4 font-bold text-white">Endereço</h4>
              <address className="text-sm leading-relaxed text-gray-500 not-italic">
                <MapPin className="mr-1 inline h-3.5 w-3.5 text-emerald-400" />
                R. Rui Barbosa, 603
                <br />
                Centro, Mirandópolis - SP
                <br />
                CEP 16800-000
              </address>
              <p className="mt-3 text-sm text-gray-500">
                <Phone className="mr-1 inline h-3.5 w-3.5 text-emerald-400" /> (18)
                98109-3334
              </p>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-6 text-center text-xs text-gray-600">
            <p>
              © {new Date().getFullYear()} {nomeAcademia}. Todos os direitos
              reservados.
            </p>
          </div>
        </div>
      </footer>

      {/* ---------- WhatsApp float ---------- */}
      <button
        onClick={abrirLead}
        className="fixed bottom-24 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-green-500 text-white shadow-xl shadow-green-500/30 transition hover:scale-105 hover:bg-green-600 md:bottom-6"
        aria-label="Fale conosco pelo WhatsApp"
      >
        <MessageCircle className="h-7 w-7" />
      </button>

      {/* ---------- Modal Agendar Aula / Avaliação ---------- */}
      {modalLead && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={fecharModalLead}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-gray-800 bg-[#111]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-gray-800 px-6 py-4">
              <h3 className="text-lg font-bold text-white">
                <CalendarDays className="mr-2 inline h-5 w-5 text-emerald-400" />
                {confirmacaoLead ? 'Agendamento Registrado' : 'Agendar Aula / Avaliação'}
              </h3>
              <button
                onClick={fecharModalLead}
                disabled={salvando}
                className="text-gray-500 transition hover:text-white"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {confirmacaoLead ? (
              <div className="space-y-4 overflow-y-auto px-6 py-6 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <div>
                  <h4 className="text-lg font-extrabold text-white">
                    Aula / avaliação agendada!
                  </h4>
                  <p className="mt-1.5 text-sm text-gray-300">
                    Obrigado, <strong>{confirmacaoLead.nome}</strong>! Sua vaga já está
                    reservada no sistema da academia.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2">
                  {confirmacaoLead.data && (
                    <span className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm font-semibold text-emerald-300">
                      <CalendarDays className="h-4 w-4" />
                      {confirmacaoLead.data.split('-').reverse().join('/')}
                      {confirmacaoLead.horario ? ` às ${confirmacaoLead.horario}` : ''}
                    </span>
                  )}
                  {confirmacaoLead.objetivo && (
                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-gray-700 bg-gray-800/70 px-3 py-2 text-xs font-semibold text-gray-200">
                      {confirmacaoLead.objetivo}
                    </span>
                  )}
                </div>

                <p className="text-xs text-gray-400">
                  Mesmo se você não concluir o envio no WhatsApp, seu cadastro já está
                  garantido na nossa agenda.
                </p>

                <div className="flex flex-col gap-2 pt-2">
                  {confirmacaoLead.linkWa && (
                    <a
                      href={confirmacaoLead.linkWa}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 py-3 text-sm font-bold text-white transition hover:bg-green-700"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Abrir no WhatsApp
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={fecharModalLead}
                    className="w-full rounded-xl border border-gray-700 py-2.5 text-sm font-semibold text-gray-300 transition hover:bg-gray-800"
                  >
                    Concluir
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={enviarLead} className="space-y-4 overflow-y-auto px-6 py-5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-gray-400">
                      Seu Nome Completo *
                    </label>
                    <input
                      type="text"
                      required
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      placeholder="Ex.: Maria Oliveira"
                      className="w-full rounded-xl border border-gray-700 bg-[#1a1a1a] px-3.5 py-2.5 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-gray-400">
                      WhatsApp (com DDD) *
                    </label>
                    <input
                      type="tel"
                      required
                      inputMode="tel"
                      value={telefone}
                      onChange={(e) => setTelefone(e.target.value)}
                      placeholder="(18) 99999-9999"
                      className="w-full rounded-xl border border-gray-700 bg-[#1a1a1a] px-3.5 py-2.5 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-emerald-500"
                    />
                  </div>
                </div>

                {/* Seletor visual 2x2 de objetivo */}
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-gray-400">
                    Qual é o seu principal objetivo? *
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {OBJETIVOS_AGENDAMENTO.map((obj) => {
                      const Icone = ICONES_OBJETIVO[obj.valor] || Dumbbell
                      const ativo = objetivo === obj.valor
                      return (
                        <button
                          key={obj.valor}
                          type="button"
                          onClick={() => setObjetivo(obj.valor)}
                          className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                            ativo
                              ? 'border-emerald-500 bg-emerald-500/15 text-white ring-1 ring-emerald-500/50'
                              : 'border-gray-800 bg-[#1a1a1a] text-gray-300 hover:border-gray-700'
                          }`}
                        >
                          <Icone
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              ativo ? 'text-emerald-400' : 'text-gray-400'
                            }`}
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold leading-tight">{obj.titulo}</p>
                            <p className="mt-0.5 text-[11px] leading-snug text-gray-400">
                              {obj.subtitulo}
                            </p>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Data de preferência + Turno preferido */}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-gray-400">
                      Data de Preferência *
                    </label>
                    <input
                      type="date"
                      required
                      value={data}
                      min={hoje}
                      onChange={(e) => {
                        setData(e.target.value)
                        setHorario('')
                      }}
                      className="w-full rounded-xl border border-gray-700 bg-[#1a1a1a] px-3.5 py-2.5 text-sm text-white outline-none transition [color-scheme:dark] focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-gray-400">
                      Turno Preferido *
                    </label>
                    <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-gray-800 bg-[#1a1a1a] p-1">
                      {TURNOS.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => {
                            setTurno(t)
                            setHorario('')
                          }}
                          className={`rounded-lg py-2 text-xs font-bold transition ${
                            turno === t
                              ? 'bg-emerald-500 text-white shadow'
                              : 'text-gray-400 hover:text-white'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Horários disponíveis no turno */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-xs font-medium text-gray-400">
                      Horários Disponíveis ({turno}) *
                    </label>
                    {carregandoVagas && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
                        <Loader2 className="h-3 w-3 animate-spin" /> Atualizando vagas...
                      </span>
                    )}
                  </div>

                  {horariosDoTurno.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-gray-800 px-4 py-3 text-center text-xs text-gray-400">
                      Nenhum horário ativo neste turno. Selecione outro turno acima.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {horariosDoTurno.map((slot) => {
                        const lotado = slot.vagas_restantes <= 0
                        const selecionado = horario === slot.hora
                        return (
                          <button
                            key={slot.hora}
                            type="button"
                            disabled={lotado}
                            onClick={() => {
                              setHorario(slot.hora)
                              setErroAgendamento('')
                            }}
                            className={`flex flex-col items-center justify-center rounded-xl border px-3 py-2 text-xs transition ${
                              lotado
                                ? 'cursor-not-allowed border-gray-800 bg-zinc-900/70 text-gray-600'
                                : selecionado
                                  ? 'border-emerald-400 bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
                                  : 'border-gray-700 bg-[#1a1a1a] text-gray-200 hover:border-emerald-500/60 hover:text-emerald-300'
                            }`}
                          >
                            <span className="flex items-center gap-1 font-mono text-sm font-bold">
                              {lotado && <Lock className="h-3 w-3" />}
                              {slot.hora}
                            </span>
                            <span
                              className={`mt-0.5 text-[10px] font-semibold ${
                                lotado
                                  ? 'text-red-400/80'
                                  : selecionado
                                    ? 'text-emerald-50'
                                    : 'text-emerald-400'
                              }`}
                            >
                              {lotado
                                ? 'Lotado'
                                : slot.max_vagas > 1
                                  ? `${slot.vagas_restantes} ${
                                      slot.vagas_restantes === 1 ? 'vaga' : 'vagas'
                                    }`
                                  : 'Disponível'}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>

                {/* Observação de saúde */}
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-gray-400">
                    Alguma lesão, condição ou observação? (Opcional)
                  </label>
                  <textarea
                    rows={2}
                    value={observacaoSaude}
                    onChange={(e) => setObservacaoSaude(e.target.value)}
                    placeholder="Ex.: dor no joelho, lombalgia, iniciante..."
                    className="w-full rounded-xl border border-gray-700 bg-[#1a1a1a] px-3.5 py-2 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-emerald-500"
                  />
                </div>

                {/* Consentimento LGPD */}
                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-gray-800 bg-[#161616] p-3 text-xs text-gray-300">
                  <input
                    type="checkbox"
                    checked={consentimentoLgpd}
                    onChange={(e) => setConsentimentoLgpd(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-gray-600 bg-gray-800 accent-emerald-500"
                  />
                  <span>
                    Concordo com o tratamento dos meus dados para agendamento da aula /
                    avaliação e contato pela equipe da academia (LGPD). *
                  </span>
                </label>

                {/* Erro amigável inline (ex.: concorrência de vaga) */}
                {erroAgendamento && (
                  <div className="rounded-xl border border-red-500/40 bg-red-500/15 px-3.5 py-2.5 text-xs font-semibold text-red-200">
                    {erroAgendamento}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={salvando || !consentimentoLgpd}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 font-bold text-white shadow-lg shadow-emerald-500/30 transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {salvando ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <MessageCircle className="h-5 w-5" />
                  )}
                  Confirmar Agendamento
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
