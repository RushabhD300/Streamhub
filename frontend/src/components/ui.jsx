import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, X } from 'lucide-react'
import { assetUrl } from '../lib/format'

export const cx = (...c) => c.filter(Boolean).join(' ')

export function Logo({ compact = false, className = '' }) {
  return (
    <Link to="/" className={cx('flex items-center gap-2.5', className)} aria-label="Streamhub home">
      <span className="brand-gradient grid size-8 shrink-0 place-items-center rounded-[10px] shadow-lg shadow-accent/25">
        <svg viewBox="0 0 24 24" className="size-4 translate-x-[1px]" fill="var(--accent-fg)" aria-hidden>
          <path d="M8 5.8v12.4c0 .9 1 1.4 1.7.9l9.6-6.2c.7-.4.7-1.4 0-1.8L9.7 4.9C9 4.4 8 4.9 8 5.8z" />
        </svg>
      </span>
      {!compact && (
        <span className="font-display text-[19px] font-bold tracking-tight">
          Stream<span className="text-gradient">hub</span>
        </span>
      )}
    </Link>
  )
}

const VARIANTS = {
  primary: 'brand-gradient text-accent-fg shadow-lg shadow-accent/20 hover:brightness-110',
  secondary: 'bg-raised text-fg hover:bg-hover border border-line',
  ghost: 'text-fg hover:bg-raised',
  danger: 'bg-danger text-white hover:brightness-110',
  outline: 'border border-line text-fg hover:bg-raised',
}
const SIZES = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-sm gap-2',
  icon: 'size-10 justify-center',
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className = '',
  children,
  as: Comp = 'button',
  ...props
}) {
  return (
    <Comp
      className={cx(
        'inline-flex shrink-0 items-center justify-center rounded-xl font-semibold transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </Comp>
  )
}

export function Avatar({ src, name = '', size = 40, className = '', ring = false }) {
  const url = assetUrl(src)
  const initials = name
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
  return (
    <span
      className={cx(
        'relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-raised font-semibold text-muted',
        ring && 'ring-4 ring-bg',
        className,
      )}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {url ? <img src={url} alt="" className="size-full object-cover" loading="lazy" /> : initials || '?'}
    </span>
  )
}

export const Spinner = ({ className = '' }) => (
  <Loader2 className={cx('size-6 animate-spin text-accent', className)} />
)

export function EmptyState({ icon: Icon, title, body, action }) {
  return (
    <div className="flex animate-fade-up flex-col items-center px-6 py-20 text-center">
      <div className="relative mb-6">
        <div className="brand-gradient absolute inset-0 rounded-full opacity-25 blur-2xl" />
        <div className="relative grid size-20 place-items-center rounded-3xl border border-line bg-surface">
          <Icon className="size-8 text-accent" strokeWidth={1.6} />
        </div>
      </div>
      <h3 className="font-display text-xl font-semibold">{title}</h3>
      {body && <p className="mt-2 max-w-sm text-sm leading-6 text-muted">{body}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="card mx-auto my-16 max-w-md p-6 text-center">
      <p className="font-display text-lg font-semibold">Couldn't load this</p>
      <p className="mt-1 text-sm text-muted">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}

export function Modal({ open, onClose, title, children, footer, size = 'md', dismissable = true }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && dismissable && onClose?.()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    ref.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose, dismissable])

  if (!open) return null
  const width = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl' }[size]
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={() => dismissable && onClose?.()}
      />
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cx(
          'relative max-h-[92vh] w-full animate-pop overflow-y-auto rounded-t-3xl border border-line bg-surface shadow-2xl outline-none sm:rounded-3xl',
          width,
        )}
      >
        {title && (
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface/95 px-6 py-4 backdrop-blur">
            <h2 className="font-display text-lg font-semibold">{title}</h2>
            {dismissable && (
              <button onClick={onClose} className="rounded-lg p-1.5 text-muted hover:bg-raised hover:text-fg" aria-label="Close">
                <X className="size-5" />
              </button>
            )}
          </div>
        )}
        <div className="p-6">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line px-6 py-4">{footer}</div>}
      </div>
    </div>
  )
}

export function Tabs({ tabs, active, onChange }) {
  return (
    <div className="no-scrollbar -mb-px flex gap-1 overflow-x-auto border-b border-line" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={active === t.id}
          onClick={() => onChange(t.id)}
          className={cx(
            'relative flex shrink-0 items-center gap-2 px-4 py-3 text-sm font-semibold transition',
            active === t.id ? 'text-fg' : 'text-muted hover:text-fg',
          )}
        >
          {t.icon && <t.icon className="size-4" />}
          {t.label}
          {t.count != null && <span className="rounded-full bg-raised px-1.5 text-[11px] text-muted">{t.count}</span>}
          {active === t.id && <span className="brand-gradient absolute inset-x-3 -bottom-px h-0.5 rounded-full" />}
        </button>
      ))}
    </div>
  )
}

export function Switch({ checked, onChange, label, disabled }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={cx(
        'relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-50',
        checked ? 'brand-gradient' : 'bg-hover',
      )}
    >
      <span
        className={cx(
          'absolute top-0.5 size-5 rounded-full bg-white shadow transition-all',
          checked ? 'left-[22px]' : 'left-0.5',
        )}
      />
    </button>
  )
}

export function Field({ label, hint, error, children }) {
  return (
    <label className="block">
      {label && <span className="label">{label}</span>}
      {children}
      {(error || hint) && (
        <span className={cx('mt-1.5 block text-xs', error ? 'text-danger' : 'text-muted')}>{error || hint}</span>
      )}
    </label>
  )
}

export function PageHeader({ eyebrow, title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-1 text-xs font-bold uppercase tracking-[0.18em] text-accent">{eyebrow}</p>}
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  )
}
