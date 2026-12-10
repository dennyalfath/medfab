'use client'

import { usePathname, useRouter } from 'next/navigation'
import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { findAccount, ACCOUNTS } from '@/lib/accounts'
import { identifyUser, resetIdentity, track } from '@/lib/analytics'
import { seedStore } from '@/lib/seed'
import { STORAGE_KEY } from '@/lib/store'
import type { Account, DataStore, MenuKey } from '@/lib/types'
import { Icon } from './ui'

/* ------------------------------------------------------------------ toast */

type ToastKind = 'success' | 'danger' | 'info'
interface ToastItem {
  id: number
  kind: ToastKind
  title: string
  desc?: string
  shown: boolean
}
type ToastFn = (t: { kind?: ToastKind; title: string; desc?: string }) => void
const ToastCtx = createContext<ToastFn>(() => {})
export const useToast = () => useContext(ToastCtx)

function ToastHost({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const idRef = useRef(0)
  const itemsRef = useRef<ToastItem[]>([])
  itemsRef.current = items

  const toast = useCallback<ToastFn>((t) => {
    // de-duplicate: one identical toast at a time
    if (itemsRef.current.some((x) => x.title === t.title && x.desc === t.desc)) return
    const id = ++idRef.current
    const item: ToastItem = { id, kind: t.kind ?? 'success', title: t.title, desc: t.desc, shown: false }
    setItems((l) => [...l, item])
    window.setTimeout(() => setItems((l) => l.map((x) => (x.id === id ? { ...x, shown: true } : x))), 20)
    window.setTimeout(() => setItems((l) => l.map((x) => (x.id === id ? { ...x, shown: false } : x))), 3000)
    window.setTimeout(() => setItems((l) => l.filter((x) => x.id !== id)), 3320)
  }, [])

  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div className="lm-toast-host" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`lm-toast${t.kind === 'info' ? '' : ' lm-toast--' + t.kind}${t.shown ? ' is-in' : ''}`} role="status">
            <Icon name={t.kind === 'danger' ? 'x-circle' : t.kind === 'success' ? 'check-circle' : 'information-circle'} size={24} />
            <div className="lm-toast-body">
              <div className="lm-toast-title">{t.title}</div>
              {t.desc && <div className="lm-toast-desc">{t.desc}</div>}
            </div>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

/* ------------------------------------------------------------------- auth */

const SESSION_KEY = 'medfab.session.v1'

interface AuthState {
  account: Account | null
  login: (login: string, password: string) => { ok: true } | { ok: false; reason: 'empty_field' | 'unknown_user' | 'wrong_password'; message: string }
  logout: () => void
}
const AuthCtx = createContext<AuthState>({ account: null, login: () => ({ ok: false, reason: 'empty_field', message: '' }), logout: () => {} })
export const useAuth = () => useContext(AuthCtx)

/* ------------------------------------------------------------------- data */

interface DataState {
  store: DataStore
  commit: (next: DataStore) => void
  getStore: () => DataStore
  resetSample: () => void
}
const DataCtx = createContext<DataState | null>(null)
export function useData(): DataState {
  const v = useContext(DataCtx)
  if (!v) throw new Error('DataProvider missing')
  return v
}

function emptyStore(): DataStore {
  const keys: MenuKey[] = ['products', 'materials', 'suppliers', 'customers', 'storage_locations', 'purchase_orders', 'goods_receipts', 'production_batches', 'quality_checks', 'shipments']
  return Object.fromEntries(keys.map((k) => [k, []])) as unknown as DataStore
}

function loadStore(): DataStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as DataStore
      const base = emptyStore()
      for (const k of Object.keys(base) as MenuKey[]) if (!Array.isArray(parsed[k])) parsed[k] = []
      return parsed
    }
  } catch {
    /* corrupt or blocked storage: fall through to sample data */
  }
  const seeded = seedStore()
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded))
  } catch {
    /* ignore */
  }
  return seeded
}

/* -------------------------------------------------------------- tooltips */

function useTooltipPlacement() {
  useEffect(() => {
    const place = (e: Event) => {
      const t = e.target as HTMLElement | null
      const host = t?.closest?.('.lm-tooltip-host') as HTMLElement | null
      const tip = host?.querySelector('.lm-tooltip') as HTMLElement | null
      if (!host || !tip) return
      const r = host.getBoundingClientRect()
      const w = tip.offsetWidth
      const left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), window.innerWidth - w - 8)
      tip.style.left = left + 'px'
      tip.style.top = r.bottom + 8 + 'px'
    }
    document.addEventListener('mouseover', place)
    document.addEventListener('focusin', place)
    return () => {
      document.removeEventListener('mouseover', place)
      document.removeEventListener('focusin', place)
    }
  }, [])
}

/* --------------------------------------------------------------- providers */

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ToastHost>
      <Inner>{children}</Inner>
    </ToastHost>
  )
}

function Inner({ children }: { children: ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const toast = useToast()
  const [ready, setReady] = useState(false)
  const [account, setAccount] = useState<Account | null>(null)
  const [store, setStore] = useState<DataStore>(emptyStore)
  const storeRef = useRef<DataStore>(store)
  useTooltipPlacement()

  useEffect(() => {
    const s = loadStore()
    storeRef.current = s
    setStore(s)
    try {
      const email = localStorage.getItem(SESSION_KEY)
      const acc = email ? ACCOUNTS.find((a) => a.email === email) : undefined
      if (acc) {
        setAccount(acc)
        identifyUser(acc) // restore the identity after a page reload
      }
    } catch {
      /* ignore */
    }
    setReady(true)
  }, [])

  const commit = useCallback((next: DataStore) => {
    storeRef.current = next
    setStore(next)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      /* storage full or blocked: keep working in memory */
    }
  }, [])

  const resetSample = useCallback(() => {
    commit(seedStore())
    track('sample_data_reset', {})
    toast({ title: 'Sample data restored', desc: 'All records are back to the original sample data.' })
  }, [commit, toast])

  const login = useCallback<AuthState['login']>((loginName, password) => {
    if (!loginName.trim() || !password) {
      track('login_failed', { reason: 'empty_field' })
      return { ok: false, reason: 'empty_field', message: 'Enter your username and password' }
    }
    const acc = findAccount(loginName)
    if (!acc) {
      track('login_failed', { reason: 'unknown_user' })
      return { ok: false, reason: 'unknown_user', message: 'Username not found' }
    }
    if (acc.password !== password) {
      track('login_failed', { reason: 'wrong_password' })
      return { ok: false, reason: 'wrong_password', message: 'Incorrect password' }
    }
    identifyUser(acc)
    track('login_succeeded', { role: acc.role })
    try {
      localStorage.setItem(SESSION_KEY, acc.email)
    } catch {
      /* ignore */
    }
    setAccount(acc)
    return { ok: true }
  }, [])

  const logout = useCallback(() => {
    track('logout', {})
    resetIdentity()
    try {
      localStorage.removeItem(SESSION_KEY)
    } catch {
      /* ignore */
    }
    setAccount(null)
  }, [])

  // route guard
  const onLogin = pathname === '/login'
  useEffect(() => {
    if (!ready) return
    if (!account && !onLogin) router.replace('/login')
    if (account && onLogin) router.replace('/')
  }, [ready, account, onLogin, router])

  const allowed = ready && (onLogin ? !account : !!account)

  return (
    <AuthCtx.Provider value={{ account, login, logout }}>
      <DataCtx.Provider value={{ store, commit, getStore: () => storeRef.current, resetSample }}>{allowed ? children : null}</DataCtx.Provider>
    </AuthCtx.Provider>
  )
}
