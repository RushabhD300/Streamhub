import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { CheckCircle2, AlertCircle, X } from 'lucide-react'

const UIContext = createContext(null)

const readPref = (key, fallback) => {
  try {
    return localStorage.getItem(key) ?? fallback
  } catch {
    return fallback
  }
}
const writePref = (key, value) => {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* storage unavailable — preference just won't persist */
  }
}

export function UIProvider({ children }) {
  const [theme, setThemeState] = useState(() => readPref('sh-theme', 'dark'))
  const [railCollapsed, setRail] = useState(() => readPref('sh-rail', '0') === '1')
  const [uploadOpen, setUploadOpen] = useState(false)
  // Bumped after any mutation that should make lists refetch (upload, delete…).
  const [dataVersion, setDataVersion] = useState(0)
  const [toasts, setToasts] = useState([])
  const idRef = useRef(0)

  const setTheme = useCallback((t) => {
    setThemeState(t)
    document.documentElement.dataset.theme = t
    writePref('sh-theme', t)
  }, [])

  const toggleRail = useCallback(() => {
    setRail((c) => {
      writePref('sh-rail', c ? '0' : '1')
      return !c
    })
  }, [])

  const toast = useCallback((message, tone = 'success') => {
    const id = ++idRef.current
    setToasts((t) => [...t, { id, message, tone }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600)
  }, [])

  const value = useMemo(
    () => ({
      theme,
      setTheme,
      railCollapsed,
      toggleRail,
      uploadOpen,
      openUpload: () => setUploadOpen(true),
      closeUpload: () => setUploadOpen(false),
      dataVersion,
      invalidate: () => setDataVersion((v) => v + 1),
      toast,
    }),
    [theme, setTheme, railCollapsed, toggleRail, uploadOpen, dataVersion, toast],
  )

  return (
    <UIContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[100] flex flex-col items-center gap-2 px-4 md:bottom-6">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className="pointer-events-auto flex animate-fade-up items-center gap-2.5 rounded-xl border border-line bg-raised px-4 py-3 text-sm shadow-2xl shadow-black/40"
          >
            {t.tone === 'error' ? (
              <AlertCircle className="size-4 text-danger" />
            ) : (
              <CheckCircle2 className="size-4 text-success" />
            )}
            <span>{t.message}</span>
            <button
              onClick={() => setToasts((all) => all.filter((x) => x.id !== t.id))}
              className="ml-2 text-muted hover:text-fg"
              aria-label="Dismiss"
            >
              <X className="size-3.5" />
            </button>
          </div>
        ))}
      </div>
    </UIContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useUI = () => useContext(UIContext)
