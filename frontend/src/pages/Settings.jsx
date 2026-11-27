import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { User, Palette, KeyRound, Camera, ImagePlus, Moon, Sun } from 'lucide-react'
import { authApi } from '../api'
import { errorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useUI } from '../context/UIContext'
import { Avatar, Button, Field, PageHeader, cx } from '../components/ui'
import { useObjectUrl } from '../components/UploadModal'
import { assetUrl } from '../lib/format'

const SECTIONS = [
  { id: 'profile', label: 'Profile', icon: User, desc: 'Name, email and photo' },
  { id: 'channel', label: 'Channel', icon: Palette, desc: 'Banner and appearance' },
  { id: 'security', label: 'Security', icon: KeyRound, desc: 'Password' },
]

function Section({ title, desc, children, footer }) {
  return (
    <section className="card animate-fade-up overflow-hidden">
      <div className="border-b border-line p-6">
        <h2 className="font-display text-lg font-semibold">{title}</h2>
        <p className="mt-0.5 text-sm text-muted">{desc}</p>
      </div>
      <div className="space-y-5 p-6">{children}</div>
      {footer && <div className="flex justify-end gap-2 border-t border-line bg-raised/30 px-6 py-4">{footer}</div>}
    </section>
  )
}

function ProfileSection() {
  const { user, setUser } = useAuth()
  const { toast } = useUI()
  const [fullName, setFullName] = useState(user.fullName)
  const [email, setEmail] = useState(user.email)
  const [saving, setSaving] = useState(false)
  const [avatarBusy, setAvatarBusy] = useState(false)
  const dirty = fullName !== user.fullName || email !== user.email

  const save = async () => {
    setSaving(true)
    try {
      const u = await authApi.updateAccount({ fullName: fullName.trim(), email: email.trim() })
      setUser(u)
      toast('Profile updated')
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setSaving(false)
    }
  }
  const changeAvatar = async (file) => {
    if (!file) return
    setAvatarBusy(true)
    try {
      const u = await authApi.updateAvatar(file)
      setUser(u)
      toast('Profile photo updated')
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setAvatarBusy(false)
    }
  }

  return (
    <Section
      title="Profile"
      desc="This is how others see you across Streamhub."
      footer={
        <>
          <Button variant="ghost" disabled={!dirty} onClick={() => { setFullName(user.fullName); setEmail(user.email) }}>Reset</Button>
          <Button loading={saving} disabled={!dirty || !fullName.trim() || !email.trim()} onClick={save}>Save changes</Button>
        </>
      }
    >
      <div className="flex items-center gap-5">
        <label className={cx('relative cursor-pointer', avatarBusy && 'pointer-events-none opacity-60')}>
          <Avatar src={user.avatar} name={user.fullName} size={80} />
          <span className="brand-gradient absolute bottom-0 right-0 grid size-7 place-items-center rounded-full text-accent-fg ring-4 ring-surface">
            <Camera className="size-3.5" />
          </span>
          <input type="file" accept="image/*" hidden onChange={(e) => changeAvatar(e.target.files?.[0])} />
        </label>
        <div>
          <p className="text-sm font-semibold">Profile photo</p>
          <p className="text-xs text-muted">{avatarBusy ? 'Uploading…' : 'Click the photo to upload a new one. Square images work best.'}</p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name">
          <input className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </Field>
        <Field label="Email">
          <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
      </div>
      <Field label="Username" hint="Usernames can't be changed.">
        <div className="flex">
          <span className="grid place-items-center rounded-l-xl border border-r-0 border-line bg-raised px-3 text-sm text-muted">streamhub.app/c/</span>
          <input className="input rounded-l-none opacity-70" value={user.username} disabled />
        </div>
      </Field>
    </Section>
  )
}

function ChannelSection() {
  const { user, setUser } = useAuth()
  const { toast, theme, setTheme } = useUI()
  const [file, setFile] = useState(null)
  const [saving, setSaving] = useState(false)
  const preview = useObjectUrl(file)
  const current = preview || assetUrl(user.coverImage)

  const save = async () => {
    setSaving(true)
    try {
      const u = await authApi.updateCover(file)
      setUser(u)
      setFile(null)
      toast('Banner updated')
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <Section
        title="Channel banner"
        desc="Shown across the top of your channel page."
        footer={
          <>
            <Button variant="ghost" disabled={!file} onClick={() => setFile(null)}>Discard</Button>
            <Button loading={saving} disabled={!file} onClick={save}>Save banner</Button>
          </>
        }
      >
        <label className="group relative block h-44 cursor-pointer overflow-hidden rounded-2xl border border-dashed border-line bg-raised">
          {current ? (
            <img src={current} alt="" className="size-full object-cover" />
          ) : (
            <div className="size-full bg-[radial-gradient(ellipse_at_top_left,var(--accent),transparent_55%),radial-gradient(ellipse_at_bottom_right,var(--accent-2),transparent_50%)] opacity-40" />
          )}
          <span className="absolute inset-0 flex items-center justify-center gap-2 bg-black/50 text-sm font-semibold text-white opacity-0 transition group-hover:opacity-100">
            <ImagePlus className="size-4" /> {current ? 'Replace banner' : 'Upload banner'}
          </span>
          <input type="file" accept="image/*" hidden onChange={(e) => setFile(e.target.files?.[0] || null)} />
        </label>
        <p className="text-xs text-muted">Recommended: 2560 × 1440, under 6 MB.</p>
      </Section>

      <Section title="Appearance" desc="Choose how Streamhub looks on this device.">
        <div className="grid grid-cols-2 gap-3">
          {[
            ['dark', 'Ink', Moon, 'bg-[#0b0c10]'],
            ['light', 'Paper', Sun, 'bg-[#f6f5f2]'],
          ].map(([id, label, Icon, swatch]) => (
            <button
              key={id}
              onClick={() => setTheme(id)}
              className={cx('rounded-2xl border-2 p-3 text-left transition', theme === id ? 'border-accent' : 'border-line hover:border-muted')}
            >
              <div className={cx('flex h-20 items-end gap-1.5 rounded-xl border border-black/10 p-2', swatch)}>
                <span className="brand-gradient h-3 w-8 rounded-full" />
                <span className={cx('h-3 w-12 rounded-full', id === 'dark' ? 'bg-white/15' : 'bg-black/10')} />
              </div>
              <p className="mt-2 flex items-center gap-2 text-sm font-semibold"><Icon className="size-4" /> {label}</p>
            </button>
          ))}
        </div>
      </Section>
    </div>
  )
}

function SecuritySection() {
  const { toast } = useUI()
  const [f, setF] = useState({ oldPassword: '', newPassword: '', confirm: '' })
  const [saving, setSaving] = useState(false)
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))
  const mismatch = f.confirm && f.newPassword !== f.confirm
  const tooShort = f.newPassword && f.newPassword.length < 8

  const save = async () => {
    setSaving(true)
    try {
      await authApi.changePassword({ oldPassword: f.oldPassword, newPassword: f.newPassword })
      setF({ oldPassword: '', newPassword: '', confirm: '' })
      toast('Password changed')
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setSaving(false)
    }
  }
  return (
    <Section
      title="Change password"
      desc="Use a strong password you don't use anywhere else."
      footer={<Button loading={saving} disabled={!f.oldPassword || !f.newPassword || mismatch || tooShort} onClick={save}>Update password</Button>}
    >
      <Field label="Current password">
        <input className="input" type="password" value={f.oldPassword} onChange={set('oldPassword')} autoComplete="current-password" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="New password" error={tooShort && 'At least 8 characters'}>
          <input className="input" type="password" value={f.newPassword} onChange={set('newPassword')} autoComplete="new-password" />
        </Field>
        <Field label="Confirm new password" error={mismatch && "Passwords don't match"}>
          <input className="input" type="password" value={f.confirm} onChange={set('confirm')} autoComplete="new-password" />
        </Field>
      </div>
    </Section>
  )
}

export default function Settings() {
  const [params, setParams] = useSearchParams()
  const active = params.get('s') || 'profile'
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader eyebrow="Account" title="Settings" />
      <div className="grid gap-6 md:grid-cols-[220px_1fr]">
        <nav className="no-scrollbar flex gap-1 overflow-x-auto md:flex-col">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => setParams({ s: s.id }, { replace: true })}
              className={cx(
                'flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition',
                active === s.id ? 'bg-accent-soft text-fg' : 'text-muted hover:bg-raised hover:text-fg',
              )}
            >
              <s.icon className={cx('size-4', active === s.id && 'text-accent')} />
              <span>
                <span className="block font-semibold">{s.label}</span>
                <span className="hidden text-xs text-muted md:block">{s.desc}</span>
              </span>
            </button>
          ))}
        </nav>
        <div>
          {active === 'profile' && <ProfileSection />}
          {active === 'channel' && <ChannelSection />}
          {active === 'security' && <SecuritySection />}
        </div>
      </div>
    </div>
  )
}
