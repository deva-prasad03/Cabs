import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { api, getToken, setToken } from '../lib/api'
import type { User } from '../types'

type AuthResponse = { token: string; user: User }

type SetupInput = {
  name: string
  email: string
  phone?: string
  password: string
}

type AuthContextValue = {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  setup: (input: SetupInput) => Promise<void>
  logout: () => void
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    if (!getToken()) {
      setLoading(false)
      return
    }

    api<{ user: User }>('/auth/me')
      .then((response) => {
        if (active) setUser(response.user)
      })
      .catch(() => {
        setToken(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const handleUnauthorized = () => setUser(null)
    window.addEventListener('cab:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('cab:unauthorized', handleUnauthorized)
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const response = await api<AuthResponse>('/auth/login', {
      method: 'POST',
      body: { email, password },
    })
    setToken(response.token)
    setUser(response.user)
  }, [])

  const setup = useCallback(async (input: SetupInput) => {
    const response = await api<AuthResponse>('/auth/setup', {
      method: 'POST',
      body: input,
    })
    setToken(response.token)
    setUser(response.user)
  }, [])

  const logout = useCallback(() => {
    setToken(null)
    setUser(null)
  }, [])

  const refresh = useCallback(async () => {
    const response = await api<{ user: User }>('/auth/me')
    setUser(response.user)
  }, [])

  const value = useMemo(
    () => ({ user, loading, login, setup, logout, refresh }),
    [user, loading, login, setup, logout, refresh],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
