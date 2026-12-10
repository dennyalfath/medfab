'use client'

import Link from 'next/link'
import {
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import type { IconName, TagColor } from '@/lib/types'

/* ------------------------------------------------------------------ icons */

const ICONS: Record<IconName, string> = {
  menu: 'M4 6h16M4 12h16M4 18h16',
  search: 'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z',
  question:
    'M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  bell: 'M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9',
  plus: 'M12 4v16m8-8H4',
  'chevron-down': 'M19 9l-7 7-7-7',
  'chevron-up': 'M5 15l7-7 7 7',
  'chevron-left': 'M15 19l-7-7 7-7',
  'chevron-right': 'M9 5l7 7-7 7',
  filter:
    'M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z',
  layers: 'M12 3l9 5-9 5-9-5 9-5zM3 12.5l9 5 9-5M3 16.5l9 5 9-5',
  check: 'M5 13l4 4L19 7',
  minus: 'M6 12h12',
  clipboard:
    'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2',
  x: 'M6 18L18 6M6 6l12 12',
  'arrow-left': 'M10 19l-7-7m0 0l7-7m-7 7h18',
  save: 'M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4',
  'dots-vertical':
    'M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z',
  'pencil-alt':
    'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z',
  trash:
    'M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16',
  'external-link': 'M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14',
  'check-circle': 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
  history: 'M3 4v5h5M3.51 15a9 9 0 102.13-9.36L3 9M12 8v4l3 2',
  'x-circle': 'M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z',
  'document-text':
    'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
  'information-circle': 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  archive: 'M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4',
  cog: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065zM15 12a3 3 0 11-6 0 3 3 0 016 0z',
  'badge-check':
    'M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z',
  users:
    'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z',
  user: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
  home: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
  cube: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4',
  beaker:
    'M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z',
  truck: 'M3 6h11v10H3V6zM14 9h4l3 3v4h-7V9zM7 20a2 2 0 100-4 2 2 0 000 4zM17 20a2 2 0 100-4 2 2 0 000 4z',
  'arrow-right': 'M14 5l7 7m0 0l-7 7m7-7H3',
  logout: 'M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1',
  refresh:
    'M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15',
}

export function Icon({ name, size = 20, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      className={'lm-icon' + (className ? ' ' + className : '')}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={ICONS[name]} />
    </svg>
  )
}

/* ---------------------------------------------------------------- button */

export type ButtonVariant =
  | 'primary'
  | 'danger'
  | 'secondary-color'
  | 'secondary-gray'
  | 'secondary-danger'
  | 'text-color'
  | 'text-gray'

interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
  variant?: ButtonVariant
  icon?: IconName
  big?: boolean
  /** hover tooltip (used for icon-only buttons) */
  tip?: string
  iconSize?: number
}

export function Button({ variant = 'secondary-gray', icon, big, tip, children, iconSize, type = 'button', ...rest }: ButtonProps) {
  const iconOnly = !children
  const cls = [
    'lm-btn',
    `lm-btn--${variant}`,
    big ? 'lm-btn--big' : 'lm-btn--normal',
    iconOnly ? 'lm-btn--icon-only' : '',
  ]
    .filter(Boolean)
    .join(' ')
  const btn = (
    <button type={type} className={cls} aria-label={iconOnly ? tip : undefined} {...rest}>
      {icon && <Icon name={icon} size={iconSize ?? 20} />}
      {children}
    </button>
  )
  if (!tip) return btn
  return (
    <span className="lm-tooltip-host">
      {btn}
      <span className="lm-tooltip" role="tooltip">
        {tip}
      </span>
    </span>
  )
}

/* ------------------------------------------------------------------ misc */

export function Tag({ color = 'neutral', children }: { color?: TagColor; children: ReactNode }) {
  return <span className={`lm-tag lm-tag--small lm-tag--${color}`}>{children}</span>
}

export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')
  const style: CSSProperties = { width: size, height: size, fontSize: size <= 32 ? 12 : 14, lineHeight: size <= 32 ? '18px' : '20px' }
  return (
    <span className="lm-avatar" style={style}>
      {initials}
    </span>
  )
}

export function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav className="lm-breadcrumb" aria-label="Breadcrumb">
      {items.map((it, i) => {
        const last = i === items.length - 1
        return (
          <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            {it.href && !last ? (
              <Link href={it.href} className="lm-crumb" style={{ color: 'inherit', textDecoration: 'none' }}>
                {it.label}
              </Link>
            ) : (
              <span className={'lm-crumb' + (last ? ' is-current' : '')}>{it.label}</span>
            )}
            {!last && <span className="lm-crumb-sep">/</span>}
          </span>
        )
      })}
    </nav>
  )
}

export function EmptyState({ title, text, icon = 'clipboard', action }: { title?: string; text: string; icon?: IconName; action?: ReactNode }) {
  return (
    <div className="lm-empty">
      <span className="lm-empty-circle">
        <Icon name={icon} size={24} />
      </span>
      {title && <div style={{ font: '600 16px/24px var(--font-sans)', color: 'var(--neutral-100)' }}>{title}</div>}
      <div>{text}</div>
      {action}
    </div>
  )
}

export function Alert({ kind = 'primary', children }: { kind?: 'primary' | 'secondary' | 'success' | 'danger' | 'warning'; children: ReactNode }) {
  return (
    <div className={`lm-alert lm-alert--${kind}`} role="status">
      <Icon name="information-circle" size={20} />
      <span className="lm-alert-text">{children}</span>
    </div>
  )
}

/* ---------------------------------------------------------------- inputs */

export function Label({ children, required, htmlFor }: { children: ReactNode; required?: boolean; htmlFor?: string }) {
  return (
    <label className="lm-label" htmlFor={htmlFor}>
      {children}
      {required && <span className="lm-req">*</span>}
    </label>
  )
}

interface TextInputProps {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  invalid?: boolean
  inputMode?: 'text' | 'numeric' | 'decimal' | 'email'
  autoFocus?: boolean
  type?: 'text' | 'password'
  id?: string
  disabled?: boolean
  icon?: IconName
  width?: number | string
  onEnter?: () => void
  ariaLabel?: string
  name?: string
}

export function TextInput({ value, onChange, placeholder, invalid, inputMode, autoFocus, type = 'text', id, disabled, icon, width, onEnter, ariaLabel, name }: TextInputProps) {
  return (
    <div className={'lm-field' + (invalid ? ' is-danger' : '') + (disabled ? ' is-disabled' : '')} style={width ? { width } : undefined}>
      {icon && <Icon name={icon} size={16} />}
      <input
        id={id}
        name={name}
        type={type}
        value={value}
        placeholder={placeholder}
        inputMode={inputMode}
        autoFocus={autoFocus}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        autoComplete="off"
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && onEnter) onEnter()
        }}
      />
    </div>
  )
}

export function TextArea({ value, onChange, placeholder, invalid, id }: { value: string; onChange: (v: string) => void; placeholder?: string; invalid?: boolean; id?: string }) {
  return (
    <div className={'lm-field lm-textarea' + (invalid ? ' is-danger' : '')} style={{ height: 'auto' }}>
      <textarea id={id} rows={3} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} style={{ resize: 'vertical', minHeight: 52, width: '100%' }} />
    </div>
  )
}

export interface SelectOption {
  value: string
  label: string
}

interface SelectProps {
  value: string
  options: SelectOption[]
  onChange: (v: string) => void
  placeholder?: string
  /** adds an empty option at the top (used for optional fields and "All" filters) */
  emptyLabel?: string
  invalid?: boolean
  width?: number | string
  id?: string
  ariaLabel?: string
  disabled?: boolean
}

/** Lumina dropdown: a custom popover, never a native <select>. */
export function Select({ value, options, onChange, placeholder = 'Select', emptyLabel, invalid, width, id, ariaLabel, disabled }: SelectProps) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<{ left: number; width: number; top?: number; bottom?: number }>({ left: 0, width: 0 })
  const trigger = useRef<HTMLDivElement>(null)
  const pop = useRef<HTMLDivElement>(null)

  const place = useCallback(() => {
    const el = trigger.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const popH = Math.min(280, (options.length + (emptyLabel ? 1 : 0)) * 32 + 8)
    const below = window.innerHeight - r.bottom
    const flip = below < popH + 8 && r.top > below
    setPos({ left: r.left, width: r.width, ...(flip ? { bottom: window.innerHeight - r.top + 4 } : { top: r.bottom + 4 }) })
  }, [options.length, emptyLabel])

  useLayoutEffect(() => {
    if (open) place()
  }, [open, place])

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (trigger.current?.contains(t) || pop.current?.contains(t)) return
      setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    const onScroll = (e: Event) => {
      if (pop.current && e.target instanceof Node && pop.current.contains(e.target)) return
      setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', onScroll, true)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', onScroll, true)
    }
  }, [open, place])

  const current = options.find((o) => o.value === value)
  const choose = (v: string) => {
    onChange(v)
    setOpen(false)
  }

  return (
    <>
      <div
        ref={trigger}
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        tabIndex={disabled ? -1 : 0}
        className={'lm-field lm-select fv-dd' + (invalid ? ' is-danger' : '') + (disabled ? ' is-disabled' : '')}
        style={width ? { width } : undefined}
        onClick={() => !disabled && setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (disabled) return
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            setOpen((o) => !o)
          }
        }}
      >
        <span className={'fv-dd-text' + (current ? '' : ' fv-ph')}>{current ? current.label : placeholder}</span>
        <Icon name="chevron-down" size={16} />
      </div>
      {open &&
        createPortal(
          <div ref={pop} className="fv-pop" style={{ left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom }}>
            <div className="lm-menu fv-dd-pop" role="listbox">
              {emptyLabel && (
                <div className={'lm-menu-item' + (value === '' ? ' is-selected' : '')} role="option" aria-selected={value === ''} onClick={() => choose('')}>
                  <span className="lm-menu-label">{emptyLabel}</span>
                  {value === '' && <Icon name="check" size={16} />}
                </div>
              )}
              {options.length === 0 && !emptyLabel && (
                <div className="lm-menu-item is-disabled">
                  <span className="lm-menu-label">No options available</span>
                </div>
              )}
              {options.map((o) => (
                <div key={o.value} className={'lm-menu-item' + (o.value === value ? ' is-selected' : '')} role="option" aria-selected={o.value === value} onClick={() => choose(o.value)}>
                  <span className="lm-menu-label">{o.label}</span>
                  {o.value === value && <Icon name="check" size={16} />}
                </div>
              ))}
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}

/* ----------------------------------------------------------------- modal */

interface ModalProps {
  title: string
  onClose: () => void
  children: ReactNode
  footer: ReactNode
  width?: number
}

export function Modal({ title, onClose, children, footer, width = 480 }: ModalProps) {
  const titleId = useId()
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  return createPortal(
    <div className="fv-overlay">
      <div className="lm-modal" role="dialog" aria-modal="true" aria-labelledby={titleId} style={{ width }}>
        <div className="lm-modal-head">
          <div className="lm-modal-title" id={titleId}>
            {title}
          </div>
        </div>
        <div className="lm-modal-body">{children}</div>
        <div className="lm-modal-foot">{footer}</div>
      </div>
    </div>,
    document.body,
  )
}

/* ------------------------------------------------------------ pagination */

export function Pagination({ page, pageSize, total, onPage, onPageSize }: { page: number; pageSize: number; total: number; onPage: (p: number) => void; onPageSize: (s: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1
  const to = Math.min(total, page * pageSize)
  const nums: number[] = []
  for (let p = Math.max(1, page - 2); p <= Math.min(pages, page + 2); p++) nums.push(p)
  return (
    <div className="lm-pagination" style={{ padding: '0 var(--space-16) var(--space-12)' }}>
      <span>{total === 0 ? 'Showing 0 of 0' : `Showing ${from}-${to} of ${total}`}</span>
      <div className="lm-row" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Select
          value={String(pageSize)}
          options={[10, 20, 50].map((n) => ({ value: String(n), label: `${n}/page` }))}
          onChange={(v) => onPageSize(Number(v))}
          width={104}
          ariaLabel="Rows per page"
        />
        <button type="button" className={'lm-pg-item' + (page <= 1 ? ' is-disabled' : '')} disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <Icon name="chevron-left" size={16} />
          Prev
        </button>
        {nums.map((n) => (
          <button type="button" key={n} className={'lm-pg-num' + (n === page ? ' is-selected' : '')} onClick={() => onPage(n)}>
            {n}
          </button>
        ))}
        <button type="button" className={'lm-pg-item' + (page >= pages ? ' is-disabled' : '')} disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Next
          <Icon name="chevron-right" size={16} />
        </button>
      </div>
    </div>
  )
}
