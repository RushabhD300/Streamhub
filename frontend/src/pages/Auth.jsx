import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Camera, ImagePlus } from 'lucide-react'
import { authApi } from '../api'
import { errorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { Avatar, Button, Field, Logo } from '../components/ui'
import { useObjectUrl } from '../components/UploadModal'

// Decorative tiles for the brand panel — pure CSS, no stock imagery.
const TILES = [
  { t: 'Building a design system', m: '12K views', h: 'from-[#ff6a3d] to-[#ffb547]' },
  { t: 'Night drive · lo-fi set', m: '48K views', h: 'from-[#6d5dfc] to-[#22d3ee]' },
  { t: 'Sourdough, start to finish', m: '3.1K views', h: 'from-[#10b981] to-[#a3e635]' },
  { t: 'Mongo aggregations, visually', m: '9.4K views', h: 'from-[#f43f5e] to-[#fb923c]' },
]

function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-full lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden border-r border-line bg-surface lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="brand-gradient absolute -left-32 -top-32 size-[28rem] rounded-full opacity-20 blur-3xl" />
        <div className="absolute -bottom-40 right-0 size-[24rem] rounded-full bg-[#6d5dfc] opacity-15 blur-3xl" />
        <Logo className="relative" />
        <div className="relative grid grid-cols-2 gap-4 [transform:perspective(1200px)_rotateX(8deg)_rotateZ(-4deg)]">
          {TILES.map((tile, i) => (
            <div
              key={tile.t}
              className="animate-fade-up rounded-2xl border border-line bg-bg/70 p-2.5 shadow-2xl backdrop-blur"
              style={{ animationDelay: `${i * 90}ms`, marginTop: i % 2 ? 28 : 0 }}
            >
              <div className={`aspect-video rounded-xl bg-gradient-to-br ${tile.h} opacity-90`} />
              <p className="mt-2.5 truncate px-1 text-[13px] font-semibold">{tile.t}</p>
              <p className="px-1 pb-1 text-[11px] text-muted">{tile.m}</p>
            </div>
          ))}
        </div>
        <div className="relative">
          <p className="font-display text-3xl font-bold leading-tight tracking-tight">
            Your stage.<br />
            <span className="text-gradient">Your audience.</span>
          </p>
          <p className="mt-3 max-w-sm text-sm leading-6 text-muted">
            Upload videos, post updates, curate playlists, and watch your channel grow, all in one place.
          </p>
        </div>
      </aside>

      <section className="flex flex-col justify-center px-5 py-10 sm:px-12">
        <div className="mx-auto w-full max-w-sm animate-fade-up">
          <Logo className="mb-10 lg:hidden" />
          <h1 className="font-display text-3xl font-bold tracking-tight">{title}</h1>
          <p className="mt-2 text-sm text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-8 text-center text-sm text-muted">{footer}</p>
        </div>
      </section>
    </div>
  )
}

function PasswordInput(props) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input {...props} type={show ? 'text' : 'password'} className="input pr-11" />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-fg"
        aria-label={show ? 'Hide password' : 'Show password'}
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  )
}

export function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [id, setId] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const isEmail = id.includes('@')
      await login({ [isEmail ? 'email' : 'username']: id.trim().toLowerCase(), password })
      navigate(location.state?.from || '/', { replace: true })
    } catch (err) {
      setError(errorMessage(err, 'Invalid credentials'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to pick up where you left off."
      footer={
        <>
          New to Streamhub?{' '}
          <Link to="/register" className="font-semibold text-accent hover:underline">Create an account</Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email or username">
          <input className="input" value={id} onChange={(e) => setId(e.target.value)} autoComplete="username" required autoFocus />
        </Field>
        <Field label="Password">
          <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </Field>
        {error && <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
        <Button type="submit" size="lg" loading={busy} className="w-full">Sign in</Button>
      </form>
    </AuthLayout>
  )
}

export function Register() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [f, setF] = useState({ fullName: '', username: '', email: '', password: '' })
  const [avatar, setAvatar] = useState(null)
  const [coverImage, setCover] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const avatarUrl = useObjectUrl(avatar)
  const coverUrl = useObjectUrl(coverImage)
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    if (!avatar) return setError('Please add a profile picture.')
    if (f.password.length < 8) return setError('Use at least 8 characters for your password.')
    setBusy(true)
    setError('')
    try {
      await authApi.register({ ...f, username: f.username.toLowerCase(), avatar, coverImage })
      await login({ email: f.email.toLowerCase(), password: f.password })
      navigate('/', { replace: true })
    } catch (err) {
      setError(errorMessage(err, 'Registration failed'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      title="Create your channel"
      subtitle="It takes less than a minute."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-accent hover:underline">Sign in</Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        {/* Live channel header preview: cover + avatar */}
        <div className="relative mb-10">
          <label className="group relative block h-24 cursor-pointer overflow-hidden rounded-2xl border border-dashed border-line bg-raised">
            {coverUrl ? (
              <img src={coverUrl} alt="" className="size-full object-cover" />
            ) : (
              <span className="flex size-full items-center justify-center gap-2 text-xs font-semibold text-muted">
                <ImagePlus className="size-4" /> Cover image (optional)
              </span>
            )}
            <input type="file" accept="image/*" hidden onChange={(e) => setCover(e.target.files?.[0] || null)} />
          </label>
          <label className="absolute -bottom-8 left-4 cursor-pointer">
            <Avatar src={avatarUrl} name={f.fullName} size={72} ring />
            <span className="brand-gradient absolute bottom-0 right-0 grid size-6 place-items-center rounded-full text-accent-fg ring-2 ring-bg">
              <Camera className="size-3.5" />
            </span>
            <input type="file" accept="image/*" hidden onChange={(e) => setAvatar(e.target.files?.[0] || null)} />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Full name">
            <input className="input" value={f.fullName} onChange={set('fullName')} required />
          </Field>
          <Field label="Username">
            <input className="input" value={f.username} onChange={set('username')} pattern="[a-zA-Z0-9_.]+" title="Letters, numbers, _ and ." required />
          </Field>
        </div>
        <Field label="Email">
          <input className="input" type="email" value={f.email} onChange={set('email')} autoComplete="email" required />
        </Field>
        <Field label="Password" hint="At least 8 characters">
          <PasswordInput value={f.password} onChange={set('password')} autoComplete="new-password" required />
        </Field>
        {error && <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
        <Button type="submit" size="lg" loading={busy} className="w-full">Create account</Button>
        <p className="text-center text-xs text-muted">
          By signing up you agree to our <Link to="/terms" className="underline">Terms</Link> and{' '}
          <Link to="/privacy" className="underline">Privacy Policy</Link>.
        </p>
      </form>
    </AuthLayout>
  )
}
