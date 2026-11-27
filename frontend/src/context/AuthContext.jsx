import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authApi } from '../api'
import { setSessionExpiredHandler } from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState('loading') // loading | authed | guest

  useEffect(() => {
    setSessionExpiredHandler(() => {
      setUser(null)
      setStatus('guest')
    })
    authApi
      .me()
      .then((u) => {
        setUser(u)
        setStatus('authed')
      })
      .catch(() => setStatus('guest'))
  }, [])

  const login = useCallback(async (body) => {
    const data = await authApi.login(body)
    setUser(data.currentUser)
    setStatus('authed')
    return data.currentUser
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } finally {
      setUser(null)
      setStatus('guest')
    }
  }, [])

  const value = useMemo(
    () => ({ user, status, login, logout, setUser }),
    [user, status, login, logout],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)
