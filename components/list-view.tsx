'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { menuProps, takeNavSource, track } from '@/lib/analytics'
import { GROUP_LABEL } from '@/lib/menus'
import { cellText, columnLabel, fieldOf, recordTitle } from '@/lib/store'
import type { MenuDef } from '@/lib/types'
import { useData } from './providers'
import { Shell } from './shell'
import { Breadcrumb, Button, EmptyState, Icon, Pagination, Select, Tag, TextInput } from './ui'

export function ListView({ menu }: { menu: MenuDef }) {
  const router = useRouter()
  const { store } = useData()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const opened = useRef(false)

  useEffect(() => {
    if (opened.current) return
    opened.current = true
    track('menu_opened', { ...menuProps(menu), source: takeNavSource() })
  }, [menu])

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return [...store[menu.key]]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((r) => (status ? r.data.status === status : true))
      .filter((r) => {
        if (!q) return true
        const keys = ['number', ...menu.fields.map((f) => f.key)]
        return keys.some((k) => cellText(menu, r, k, store).toLowerCase().includes(q))
      })
  }, [store, menu, query, status])

  // search is reported once the user pauses typing, not on every keystroke
  const lastReported = useRef('')
  useEffect(() => {
    const q = query.trim()
    if (!q || q === lastReported.current) return
    const t = window.setTimeout(() => {
      lastReported.current = q
      track('record_searched', { ...menuProps(menu), query_length: q.length, results_count: rows.length })
    }, 800)
    return () => window.clearTimeout(t)
  }, [query, rows.length, menu])

  const pages = Math.max(1, Math.ceil(rows.length / pageSize))
  const current = Math.min(page, pages)
  const visible = rows.slice((current - 1) * pageSize, current * pageSize)
  const statusOptions = Object.keys(menu.statusTags).map((s) => ({ value: s, label: s }))
  const total = store[menu.key].length
  const open = (id: string) => router.push(`/m/${menu.key}/${id}`)

  return (
    <Shell currentMenu={menu.key}>
      <div className="listhead">
        <div>
          <h1 className="heading-h4 listhead-title" style={{ font: '700 24px/28px var(--font-sans)', letterSpacing: '-.011em' }}>
            {menu.label}
          </h1>
          <Breadcrumb items={[{ label: 'Back Office', href: '/' }, { label: GROUP_LABEL[menu.group] }, { label: menu.label }]} />
        </div>
        <Button variant="primary" icon="plus" onClick={() => router.push(`/m/${menu.key}/new`)}>
          Create {menu.singular}
        </Button>
      </div>

      <div className="lm-panel panel-fill">
        <div className="lm-card-inner is-table">
          <div className="lm-toolbar">
            <div className="toolbar-left">
              <div className="lm-field lm-search-field">
                <Icon name="search" size={16} />
                <input
                  value={query}
                  placeholder="Search"
                  aria-label={`Search ${menu.label.toLowerCase()}`}
                  onChange={(e) => {
                    setQuery(e.target.value)
                    setPage(1)
                  }}
                />
              </div>
              <div className="filter-select">
                <Select
                  value={status}
                  options={statusOptions}
                  emptyLabel="All statuses"
                  placeholder="All statuses"
                  ariaLabel="Filter by status"
                  onChange={(v) => {
                    setStatus(v)
                    setPage(1)
                    track('filter_applied', { ...menuProps(menu), filter_value: v || 'all' })
                  }}
                />
              </div>
            </div>
            <span className="muted">{total} {total === 1 ? 'record' : 'records'} in total</span>
          </div>

          <div className="lm-table-wrap">
            {visible.length > 0 && (
              <table className="lm-table is-zebra">
                <thead>
                  <tr>
                    {menu.columns.map((c) => (
                      <th key={c} className={(c === 'status' ? 'col-active' : '') + (fieldOf(menu, c)?.type === 'number' ? ' th-num' : '')}>
                        {columnLabel(menu, c)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visible.map((r) => (
                    <tr key={r.id} className="row-link" onClick={() => open(r.id)}>
                      {menu.columns.map((c, i) => {
                        if (c === 'status') {
                          return (
                            <td key={c}>
                              <Tag color={menu.statusTags[r.data.status] ?? 'neutral'}>{r.data.status}</Tag>
                            </td>
                          )
                        }
                        const isNum = fieldOf(menu, c)?.type === 'number'
                        const text = cellText(menu, r, c, store) || '–'
                        return (
                          <td key={c} className={isNum ? 'td-num' : ''}>
                            {i === 0 ? (
                              <Link href={`/m/${menu.key}/${r.id}`} className="inline-link" onClick={(e) => e.stopPropagation()}>
                                {recordTitle(menu, r)}
                              </Link>
                            ) : (
                              text
                            )}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {visible.length === 0 && (
              <EmptyState
                icon="clipboard"
                text={total === 0 ? `No ${menu.label.toLowerCase()} yet.` : 'No records match your search or filter.'}
                action={
                  total === 0 ? (
                    <Button variant="secondary-color" icon="plus" onClick={() => router.push(`/m/${menu.key}/new`)}>
                      Create {menu.singular}
                    </Button>
                  ) : undefined
                }
              />
            )}
          </div>
        </div>
        <div className="divider" />
        <div style={{ paddingTop: 'var(--space-12)' }}>
          <Pagination page={current} pageSize={pageSize} total={rows.length} onPage={setPage} onPageSize={(s) => { setPageSize(s); setPage(1) }} />
        </div>
      </div>
    </Shell>
  )
}
