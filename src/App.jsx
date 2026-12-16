// =====================================================================
// Raiz da aplicação — providers + rotas limpas (BrowserRouter) + Auth
// "/"         -> Site Institucional (isolado, sem layout/sidebar admin)
// "/app/*"    -> Painel de Gestão protegido (Layout + módulos admin)
// "/aluno/*"  -> Portal do Aluno (isolado, layout mobile-first)
// =====================================================================
import { Suspense, lazy, useEffect } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate
} from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { AppProvider } from './context/AppContext'
import { ToastProvider } from './components/Toast'
import { useAuth } from './hooks/useAuth'
import SiteInstitucional from './pages/SiteInstitucional'
import PortalAluno from './pages/PortalAluno'

const LoginPage = lazy(() => import('./pages/LoginPage'))
const Layout = lazy(() => import('./components/Layout'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Alunos = lazy(() => import('./pages/Alunos'))
const Financeiro = lazy(() => import('./pages/Financeiro'))
const Treinos = lazy(() => import('./pages/Treinos'))
const Checkins = lazy(() => import('./pages/Checkins'))
const Configuracoes = lazy(() => import('./pages/Configuracoes'))
const Crm = lazy(() => import('./pages/Crm'))
const CrmAgenda = lazy(() => import('./pages/CrmAgenda'))

function CarregandoRota() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-primary-500">
      <Loader2 className="h-6 w-6 animate-spin" />
    </div>
  )
}

// Wrapper que protege rotas do painel — redireciona para login do painel se não autenticado
function RotaProtegida({ autenticado, carregando, children }) {
  if (carregando) return <CarregandoRota />
  if (!autenticado) return <Navigate to="/app/login" replace />
  return children
}

// Redireciona URLs legadas com hash (#/aluno, #/app) caso algum cache antigo abra com hash
function CompatHashRedirect() {
  const navigate = useNavigate()
  useEffect(() => {
    const hash = window.location.hash || ''
    if (hash.startsWith('#/aluno')) {
      navigate(hash.slice(1), { replace: true })
    } else if (hash.startsWith('#/app')) {
      navigate(hash.slice(1), { replace: true })
    }
  }, [navigate])
  return null
}

function RoteadorPrincipal({ auth }) {
  const location = useLocation()
  const caminho = location.pathname || window.location.pathname || '/'

  // Garante renderização imediata e incondicional do Portal do Aluno em /aluno*
  // sem depender de auth.carregando, config.carregando ou fallback para "/"
  if (caminho === '/aluno' || caminho.startsWith('/aluno/')) {
    return <PortalAluno />
  }

  return (
    <Suspense fallback={<CarregandoRota />}>
      <Routes>
        {/* Rota pública — Portal do Aluno isolado (mobile-first) no topo */}
        <Route path="/aluno/*" element={<PortalAluno />} />
        <Route path="/aluno" element={<PortalAluno />} />

        {/* Rota pública raiz — Site Institucional em tela cheia, sem sidebar/layout admin */}
        <Route path="/" element={<SiteInstitucional />} />

        {/* Login do gestor */}
        <Route
          path="/app/login"
          element={
            auth.carregando ? (
              <CarregandoRota />
            ) : auth.autenticado ? (
              <Navigate to="/app" replace />
            ) : (
              <LoginPage auth={auth} />
            )
          }
        />
        <Route path="/login" element={<Navigate to="/app/login" replace />} />

        {/* Painel de Gestão protegido (/app/*) */}
        <Route
          path="/app"
          element={
            <RotaProtegida autenticado={auth.autenticado} carregando={auth.carregando}>
              <Layout auth={auth} />
            </RotaProtegida>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="alunos" element={<Alunos />} />
          <Route path="financeiro" element={<Financeiro />} />
          <Route path="treinos" element={<Treinos />} />
          <Route path="checkins" element={<Checkins />} />
          <Route path="crm" element={<Navigate to="/app/crm/leads" replace />} />
          <Route path="crm/leads" element={<Crm />} />
          <Route path="crm/agenda" element={<CrmAgenda />} />
          <Route path="configuracoes" element={<Configuracoes />} />
          <Route path="*" element={<Navigate to="/app" replace />} />
        </Route>

        {/* Fallback global */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}

export default function App() {
  const auth = useAuth()

  return (
    <AppProvider>
      <ToastProvider>
        <BrowserRouter>
          <CompatHashRedirect />
          <RoteadorPrincipal auth={auth} />
        </BrowserRouter>
      </ToastProvider>
    </AppProvider>
  )
}
