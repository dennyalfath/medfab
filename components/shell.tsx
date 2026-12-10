'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { track, setNavSource } from '@/lib/analytics'
import { GROUP_LABEL, MASTER_MENUS, ROLE_LABEL, TRANSACTION_MENUS } from '@/lib/menus'
import type { MenuGroup } from '@/lib/types'
import { useAuth, useData, useToast } from './providers'
import { Avatar, Button, Icon, Tag } from './ui'

const GROUPS: { key: MenuGroup; menus: typeof MASTER_MENUS }[] = [
  { key: 'master', menus: MASTER_MENUS },
  { key: 'transaction', menus: TRANSACTION_MENUS },
]

export function Shell({ children, currentMenu, scroll }: { children: ReactNode; currentMenu?: string; scroll?: boolean }) {
  const { account, logout } = useAuth()
  const { resetSample } = useData()
  const toast = useToast()
  const router = useRouter()
  const [navOpen, setNavOpen] = useState(false)
  const [userOpen, setUserOpen] = useState(false)
  const [openGroup, setOpenGroup] = useState<MenuGroup>('master')
  const headerRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setNavOpen(false)
        setUserOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNavOpen(false)
        setUserOpen(false)
      }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  const unavailable = (target: 'help' | 'notifications') => {
    track('unavailable_clicked', { target })
    toast({ kind: 'info', title: 'Prototype only', desc: target === 'help' ? 'Help is not part of this prototype.' : 'Notifications are not part of this prototype.' })
  }

  const group = GROUPS.find((g) => g.key === openGroup)!

  return (
    <>
      <header ref={headerRef} className="lm-navbar app-header">
        <div className="toolbar-left">
          <Button variant="text-gray" icon="menu" tip="Menu" onClick={() => { setNavOpen((o) => !o); setUserOpen(false) }} aria-expanded={navOpen} />
          <Link href="/" className="lm-logo" style={{ textDecoration: 'none' }}>
            <span className="brand-mark">MF</span>
            <span className="brand-text">
              <span className="brand-name">MedFab</span>
              <span className="brand-tag">Medical Device Back Office</span>
            </span>
          </Link>
        </div>
        <span className="lm-navbar-server">
          <span className="lm-navbar-server-mark">PL</span>
          Plant Cikarang
        </span>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
          <Button variant="text-gray" icon="question" tip="Help" onClick={() => unavailable('help')} />
          <Button variant="text-gray" icon="bell" tip="Notifications" onClick={() => unavailable('notifications')} />
          <button type="button" className="avatar-btn" aria-label="User menu" aria-expanded={userOpen} onClick={() => { setUserOpen((o) => !o); setNavOpen(false) }}>
            <Avatar name={account?.name ?? '?'} />
          </button>
        </div>

        {navOpen && (
          <div className="nav-pop" role="dialog" aria-label="Navigation">
            <div className="nav-pop-head">
              <Icon name="home" size={20} />
              <span style={{ flex: 1 }}>Back Office</span>
              <Link href="/" className="inline-link" onClick={() => setNavOpen(false)}>
                Home
              </Link>
            </div>
            <div className="nav-pop-body">
              <div className="nav-pop-groups">
                {GROUPS.map((g) => (
                  <button key={g.key} type="button" className={'nav-pop-group' + (g.key === openGroup ? ' is-open' : '')} onClick={() => setOpenGroup(g.key)}>
                    <Icon name={g.key === 'master' ? 'archive' : 'cog'} size={20} />
                    <span className="grow">{GROUP_LABEL[g.key]}</span>
                    <Icon name="chevron-right" size={16} />
                  </button>
                ))}
              </div>
              <div className="nav-pop-links">
                <h4>{GROUP_LABEL[group.key]}</h4>
                {group.menus.map((m) => (
                  <Link
                    key={m.key}
                    href={`/m/${m.key}`}
                    className={'nav-link' + (m.key === currentMenu ? ' is-current' : '')}
                    onClick={() => {
                      setNavSource('nav_menu')
                      setNavOpen(false)
                    }}
                  >
                    <Icon name={m.icon} size={16} />
                    {m.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}

        {userOpen && account && (
          <div className="user-pop lm-menu" role="menu">
            <div className="user-pop-head">
              <span className="user-pop-name">{account.name}</span>
              <span className="user-pop-mail">{account.email}</span>
              <span>
                <Tag color="primary">{ROLE_LABEL[account.role]}</Tag>
              </span>
            </div>
            <div className="lm-menu-sep" />
            <button type="button" className="lm-menu-item menu-btn-reset" onClick={() => { setUserOpen(false); resetSample() }}>
              <Icon name="refresh" size={16} />
              <span className="lm-menu-label">Reset sample data</span>
            </button>
            <button
              type="button"
              className="lm-menu-item menu-btn-reset"
              onClick={() => {
                setUserOpen(false)
                logout()
                router.replace('/login')
              }}
            >
              <Icon name="logout" size={16} />
              <span className="lm-menu-label">Sign out</span>
            </button>
          </div>
        )}
      </header>
      <main className={'page' + (scroll ? ' is-scroll' : '')}>{children}</main>
    </>
  )
}
