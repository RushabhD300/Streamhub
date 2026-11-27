import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { UIProvider } from './context/UIContext'
import AppShell from './components/AppShell'
import { Logo, Spinner } from './components/ui'
import { Login, Register } from './pages/Auth'
import { Home, Search } from './pages/Home'
import Watch from './pages/Watch'
import Channel from './pages/Channel'
import { History, Library, Liked, PlaylistDetail, Subscriptions } from './pages/Library'
import Studio from './pages/Studio'
import Settings from './pages/Settings'
import { NotFound, Privacy, Terms } from './pages/Misc'

function Splash() {
  return (
    <div className="grid h-full place-items-center">
      <div className="flex flex-col items-center gap-6">
        <Logo />
        <Spinner />
      </div>
    </div>
  )
}

// Every API route except auth is behind verifyJWT, so the whole app is gated.
function RequireAuth() {
  const { status } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <Splash />
  if (status === 'guest') return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  return <Outlet />
}

function GuestOnly() {
  const { status } = useAuth()
  if (status === 'loading') return <Splash />
  if (status === 'authed') return <Navigate to="/" replace />
  return <Outlet />
}

export default function App() {
  return (
    <BrowserRouter>
      <UIProvider>
        <AuthProvider>
          <Routes>
            <Route element={<GuestOnly />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
            </Route>
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route element={<RequireAuth />}>
              <Route element={<AppShell />}>
                <Route index element={<Home />} />
                <Route path="search" element={<Search />} />
                <Route path="watch/:videoId" element={<Watch />} />
                <Route path="c/:username" element={<Channel />} />
                <Route path="playlist/:playlistId" element={<PlaylistDetail />} />
                <Route path="subscriptions" element={<Subscriptions />} />
                <Route path="library" element={<Library />} />
                <Route path="history" element={<History />} />
                <Route path="liked" element={<Liked />} />
                <Route path="studio" element={<Studio />} />
                <Route path="settings" element={<Settings />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Route>
          </Routes>
        </AuthProvider>
      </UIProvider>
    </BrowserRouter>
  )
}
