'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { menuProps, track } from '@/lib/analytics'
import { GROUP_LABEL, MENU_BY_KEY, ROLE_LABEL } from '@/lib/menus'
import {
  actionsFor,
  applyAction,
  canDeleteStatus,
  canEdit,
  cellText,
  changedCount,
  emptyValues,
  formatDateTime,
  getRecord,
  makeId,
  nextNumber,
  recordTitle,
  refOptions,
  usageOf,
  validate,
  valuesOf,
} from '@/lib/store'
import type { AppRecord, FieldDef, MenuDef, WorkflowAction } from '@/lib/types'
import { useAuth, useData, useToast } from './providers'
import { Shell } from './shell'
import { Alert, Breadcrumb, Button, EmptyState, Icon, Label, Modal, Select, Tag, TextArea, TextInput } from './ui'

type Pending =
  | null
  | { kind: 'save' }
  | { kind: 'discard'; then: 'list' | 'view' }
  | { kind: 'delete' }
  | { kind: 'action'; action: WorkflowAction; answer: string; error: string }

export function RecordView({ menu, id }: { menu: MenuDef; id?: string }) {
  const router = useRouter()
  const { account } = useAuth()
  const { store, commit, getStore } = useData()
  const toast = useToast()
  const isCreate = id === undefined
  const rec: AppRecord | undefined = isCreate ? undefined : getRecord(store, menu.key, id)

  const [editing, setEditing] = useState(isCreate)
  const [values, setValues] = useState<Record<string, string>>(() => (rec ? valuesOf(menu, rec) : emptyValues(menu)))
  const [initial, setInitial] = useState<Record<string, string>>(() => (rec ? valuesOf(menu, rec) : emptyValues(menu)))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, setPending] = useState<Pending>(null)
  const [moreOpen, setMoreOpen] = useState(false)
  const attempts = useRef(0)
  const startedAt = useRef(Date.now())
  const guard = useRef<string>('')
  const moreRef = useRef<HTMLDivElement>(null)

  // one event when a form or record is opened (guarded against the double effect in dev)
  useEffect(() => {
    const key = isCreate ? 'create' : `open:${id}:${rec ? 'y' : 'n'}`
    if (guard.current === key) return
    if (!isCreate && !rec) return
    guard.current = key
    if (isCreate) track('create_started', menuProps(menu))
    else if (rec) track('record_opened', { ...menuProps(menu), status: rec.data.status })
  }, [isCreate, id, rec, menu])

  useEffect(() => {
    if (!moreOpen) return
    const onDown = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) setMoreOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [moreOpen])

  const dirty = useMemo(() => changedCount(menu, initial, values) > 0, [menu, initial, values])
  const role = account?.role ?? 'planner'
  const listHref = `/m/${menu.key}`
  const crumbs = [
    { label: 'Back Office', href: '/' },
    { label: GROUP_LABEL[menu.group] },
    { label: menu.label, href: listHref },
    { label: isCreate ? 'New' : rec ? recordTitle(menu, rec) : '–' },
  ]

  if (!isCreate && !rec) {
    return (
      <Shell currentMenu={menu.key}>
        <div className="lm-panel panel-fill">
          <EmptyState icon="x-circle" title="Record not found" text="This record does not exist or was deleted." action={<Button variant="secondary-gray" onClick={() => router.push(listHref)}>Back to {menu.label.toLowerCase()}</Button>} />
        </div>
      </Shell>
    )
  }

  /* ----------------------------------------------------------- handlers */

  const setField = (key: string, v: string) => {
    setValues((s) => ({ ...s, [key]: v }))
    if (errors[key]) setErrors((e) => { const n = { ...e }; delete n[key]; return n })
  }

  const leave = (to: 'list' | 'view') => {
    if (isCreate) {
      track('create_cancelled', { ...menuProps(menu), had_changes: dirty, duration_ms: Date.now() - startedAt.current })
      router.push(listHref)
    } else {
      track('edit_cancelled', { ...menuProps(menu), had_changes: dirty })
      setValues(initial)
      setErrors({})
      setEditing(false)
      if (to === 'list') router.push(listHref)
    }
  }

  const requestLeave = (to: 'list' | 'view') => {
    if (editing && dirty) setPending({ kind: 'discard', then: to })
    else if (editing) leave(to)
    else router.push(listHref)
  }

  const startEdit = () => {
    if (!rec) return
    const v = valuesOf(menu, rec)
    setValues(v)
    setInitial(v)
    setErrors({})
    attempts.current = 0
    startedAt.current = Date.now()
    setEditing(true)
    track('edit_started', menuProps(menu))
  }

  const trimmed = () => Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim()]))

  const trySave = () => {
    attempts.current += 1
    const errs = validate(menu, values, getStore(), rec?.id)
    if (errs.length > 0) {
      setErrors(Object.fromEntries(errs.map((e) => [e.field, e.message])))
      track('record_save_failed', {
        ...menuProps(menu),
        mode: isCreate ? 'create' : 'update',
        reason: errs[0].reason,
        field: errs[0].field,
        error_count: errs.length,
        attempt: attempts.current,
      })
      toast({ kind: 'danger', title: 'Cannot save yet', desc: errs.length === 1 ? errs[0].message : `${errs.length} fields need your attention.` })
      return
    }
    setErrors({})
    if (isCreate) doSave()
    else if (!dirty) leave('view')
    else setPending({ kind: 'save' })
  }

  const doSave = () => {
    const now = new Date().toISOString()
    const data = trimmed()
    const by = account?.name ?? 'Unknown'
    const s = getStore()
    if (isCreate) {
      const full: Record<string, string> = { ...data }
      if (menu.group === 'transaction') {
        full.number = nextNumber(menu, s)
        full.status = menu.defaultStatus
      }
      const created: AppRecord = { id: makeId(), createdAt: now, createdBy: by, updatedAt: now, data: full, history: [{ at: now, by, text: 'Created' }] }
      commit({ ...s, [menu.key]: [created, ...s[menu.key]] })
      track('record_created', { ...menuProps(menu), duration_ms: Date.now() - startedAt.current, attempts: attempts.current })
      toast({ title: `${menu.singular} created`, desc: `${recordTitle(menu, created)} was added to ${menu.label.toLowerCase()}.` })
      router.replace(`/m/${menu.key}/${created.id}`)
      return
    }
    if (!rec) return
    const changed = menu.fields.filter((f) => !f.readOnly && (initial[f.key] ?? '').trim() !== (data[f.key] ?? ''))
    const updated: AppRecord = {
      ...rec,
      data: { ...rec.data, ...data },
      updatedAt: now,
      history: [...rec.history, { at: now, by, text: `Updated: ${changed.map((f) => f.label).join(', ')}` }],
    }
    commit({ ...s, [menu.key]: s[menu.key].map((r) => (r.id === rec.id ? updated : r)) })
    track('record_updated', { ...menuProps(menu), duration_ms: Date.now() - startedAt.current, attempts: attempts.current, changed_fields: changed.length })
    toast({ title: `${menu.singular} updated` })
    setInitial(valuesOf(menu, updated))
    setValues(valuesOf(menu, updated))
    setEditing(false)
    setPending(null)
  }

  const tryDelete = () => {
    if (!rec) return
    setMoreOpen(false)
    const s = getStore()
    const block = (reason: 'in_use' | 'status_locked' | 'role_not_allowed', desc: string) => {
      track('delete_blocked', { ...menuProps(menu), reason })
      toast({ kind: 'danger', title: 'Cannot delete', desc })
    }
    if (!canDeleteStatus(menu, rec)) return block('status_locked', `A ${menu.singular.toLowerCase()} with status ${rec.data.status} cannot be deleted.`)
    if (menu.group === 'master' && role !== 'manager') return block('role_not_allowed', 'Only a manager can delete master data.')
    const used = usageOf(menu.key, rec.id, s)
    if (used.length > 0) return block('in_use', `Still used in ${used.map((u) => `${u.menu.toLowerCase()} (${u.count})`).join(', ')}.`)
    setPending({ kind: 'delete' })
  }

  const doDelete = () => {
    if (!rec) return
    const s = getStore()
    commit({ ...s, [menu.key]: s[menu.key].filter((r) => r.id !== rec.id) })
    track('record_deleted', menuProps(menu))
    toast({ title: `${menu.singular} deleted` })
    setPending(null)
    router.replace(listHref)
  }

  const runAction = (action: WorkflowAction, answer?: string) => {
    if (!rec) return
    const s = getStore()
    const cur = getRecord(s, menu.key, rec.id)
    if (!cur) return
    const now = new Date().toISOString()
    const next = applyAction(cur, action, answer, account?.name ?? 'Unknown', now)
    commit({ ...s, [menu.key]: s[menu.key].map((r) => (r.id === cur.id ? next : r)) })
    track('status_changed', { ...menuProps(menu), action: action.key, from: cur.data.status, to: action.to, wait_ms: Math.max(0, Date.now() - Date.parse(cur.updatedAt)) })
    toast({ title: action.toastTitle })
    setPending(null)
  }

  const clickAction = (action: WorkflowAction) => {
    if (action.confirm || action.prompt) setPending({ kind: 'action', action, answer: '', error: '' })
    else runAction(action)
  }

  const confirmAction = (p: Extract<Pending, { kind: 'action' }>) => {
    const { action, answer } = p
    const a = answer.trim()
    if (action.prompt) {
      if (action.prompt.required && !a) {
        track('action_failed', { ...menuProps(menu), action: action.key, reason: 'required_field' })
        setPending({ ...p, error: `${action.prompt.label} is required` })
        return
      }
      if (action.prompt.type === 'number') {
        const n = Number(a)
        if (!Number.isFinite(n) || n < (action.prompt.min ?? 0)) {
          track('action_failed', { ...menuProps(menu), action: action.key, reason: 'invalid_value' })
          setPending({ ...p, error: `${action.prompt.label} must be a number of at least ${action.prompt.min ?? 0}` })
          return
        }
      }
    }
    runAction(action, a || undefined)
  }

  /* -------------------------------------------------------------- render */

  const showFields = menu.fields.filter((f) => {
    if (f.isCode) return false
    if (editing) return !f.readOnly
    return f.key !== 'status'
  })

  const renderControl = (f: FieldDef) => {
    const invalid = Boolean(errors[f.key])
    const lower = f.label.toLowerCase()
    let control
    if (!editing) {
      if (f.type === 'ref' && f.ref && rec?.data[f.key]) {
        const target = MENU_BY_KEY[f.ref]
        const hit = getRecord(store, f.ref, rec.data[f.key])
        control = hit ? (
          <Link href={`/m/${f.ref}/${hit.id}`} className="inline-link">
            {cellText(menu, rec, f.key, store, true)}
            <Icon name="external-link" size={14} />
          </Link>
        ) : (
          <span className="fv-val">(deleted)</span>
        )
        void target
      } else {
        control = <span className="fv-val">{rec ? cellText(menu, rec, f.key, store, true) || '–' : '–'}</span>
      }
      return control
    }
    if (f.type === 'select') {
      control = (
        <Select
          value={values[f.key] ?? ''}
          options={(f.options ?? []).map((o) => ({ value: o, label: o }))}
          emptyLabel={f.required ? undefined : 'None'}
          placeholder={`Select ${lower}`}
          invalid={invalid}
          ariaLabel={f.label}
          onChange={(v) => setField(f.key, v)}
        />
      )
    } else if (f.type === 'ref') {
      control = (
        <Select
          value={values[f.key] ?? ''}
          options={refOptions(f, store, values[f.key])}
          emptyLabel={f.required ? undefined : 'None'}
          placeholder={`Select ${lower}`}
          invalid={invalid}
          ariaLabel={f.label}
          onChange={(v) => setField(f.key, v)}
        />
      )
    } else if (f.type === 'textarea') {
      control = <TextArea value={values[f.key] ?? ''} placeholder={f.placeholder ?? `Enter ${lower}`} invalid={invalid} onChange={(v) => setField(f.key, v)} />
    } else {
      control = (
        <TextInput
          value={values[f.key] ?? ''}
          placeholder={f.placeholder ?? `Enter ${lower}`}
          invalid={invalid}
          inputMode={f.type === 'number' ? 'decimal' : f.type === 'email' ? 'email' : 'text'}
          ariaLabel={f.label}
          onChange={(v) => setField(f.key, v)}
        />
      )
    }
    return (
      <>
        {control}
        {errors[f.key] && <div className="lm-helper is-danger" style={{ marginTop: 4 }}>{errors[f.key]}</div>}
      </>
    )
  }

  const codeField = menu.fields.find((f) => f.isCode)
  const acts = rec ? actionsFor(menu, rec, role) : { visible: [], blocked: [], blockedRoles: [] }
  const waiting = rec && acts.visible.length === 0 && acts.blockedRoles.length > 0
  const history = rec ? [...rec.history].reverse() : []

  const actionModal = pending?.kind === 'action' ? pending : null

  return (
    <Shell currentMenu={menu.key}>
      <div className="fv-bar">
        <div className="fv-bar-left">
          <Button variant="text-gray" icon="arrow-left" tip="Back" onClick={() => requestLeave('list')} />
          <Breadcrumb items={crumbs} />
          {!isCreate && (
            <div ref={moreRef} style={{ position: 'relative' }}>
              <Button variant="secondary-gray" icon="dots-vertical" tip="More" onClick={() => setMoreOpen((o) => !o)} aria-expanded={moreOpen} />
              {moreOpen && (
                <div className="lm-menu fv-more" role="menu">
                  <button type="button" className="lm-menu-item menu-btn-reset" onClick={() => { setMoreOpen(false); document.getElementById('activity')?.scrollIntoView({ behavior: 'smooth' }) }}>
                    <Icon name="document-text" size={16} />
                    <span className="lm-menu-label">View Logs</span>
                  </button>
                  <div className="lm-menu-sep" />
                  <button type="button" className="lm-menu-item menu-btn-reset is-danger" onClick={tryDelete}>
                    <Icon name="trash" size={16} />
                    <span className="lm-menu-label">Delete</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
        <div className="fv-bar-right">
          {editing ? (
            <>
              <Button variant="secondary-gray" onClick={() => requestLeave('view')}>Cancel</Button>
              <Button variant="primary" icon="save" onClick={trySave}>Save</Button>
            </>
          ) : (
            <>
              {acts.visible.map((a) => (
                <Button key={a.key} variant={a.variant === 'secondary' ? 'secondary-gray' : a.variant} icon={a.icon} onClick={() => clickAction(a)}>
                  {a.label}
                </Button>
              ))}
              {rec && canEdit(menu, rec) && (
                <Button variant="secondary-gray" icon="pencil-alt" onClick={startEdit}>Edit</Button>
              )}
            </>
          )}
        </div>
      </div>

      <div className="record-body">
        {rec?.data.reject_reason && rec.data.status === 'Rejected' && <Alert kind="danger">Rejection reason: {rec.data.reject_reason}</Alert>}
        {rec?.data.return_reason && rec.data.status === 'Returned' && <Alert kind="danger">Return reason: {rec.data.return_reason}</Alert>}
        {waiting && !editing && (
          <Alert kind="primary">
            Waiting for {acts.blockedRoles.map((r) => ROLE_LABEL[r].toLowerCase()).join(' or ')} to take the next step on this {menu.singular.toLowerCase()}.
          </Alert>
        )}

        <div className="lm-headerdata" style={{ padding: 0 }}>
          <div className={'fv-hgrid cols-2' + (editing ? ' is-edit' : '')}>
            <span className="lm-label fv-title-label">
              {codeField ? codeField.label : 'Number'}
              {editing && codeField && (isCreate || !codeField.lockedOnEdit) && <span className="lm-req">*</span>}
            </span>
            <div className="fv-codecell span-rest">
              {codeField && editing && (isCreate || !codeField.lockedOnEdit) ? (
                <div className="fv-code-input">
                  <TextInput
                    value={values[codeField.key] ?? ''}
                    placeholder={codeField.placeholder}
                    invalid={Boolean(errors[codeField.key])}
                    ariaLabel={codeField.label}
                    onChange={(v) => setField(codeField.key, v.toUpperCase())}
                  />
                  {errors[codeField.key] && <div className="lm-helper is-danger" style={{ marginTop: 4 }}>{errors[codeField.key]}</div>}
                </div>
              ) : isCreate ? (
                <span className="muted">Generated automatically when you save</span>
              ) : (
                <>
                  <span className="fv-code">{rec ? recordTitle(menu, rec) : ''}</span>
                  {rec && <Tag color={menu.statusTags[rec.data.status] ?? 'neutral'}>{rec.data.status}</Tag>}
                </>
              )}
            </div>
            <div className="fv-hdiv" />
            {showFields.map((f) => {
              const wide = f.wide
              return (
                <div className="fv-field" key={f.key}>
                  <span className={'lm-label' + (wide ? ' is-wide-label' : '')}>
                    {f.label}
                    {editing && f.required && <span className="lm-req">*</span>}
                  </span>
                  <div className={wide ? 'span-rest' : ''} style={{ minWidth: 0 }}>{renderControl(f)}</div>
                </div>
              )
            })}
          </div>
        </div>

        {!isCreate && rec && (
          <div className="lm-panel card-pad" id="activity">
            <div className="fv-card-title" style={{ font: '700 16px/19px var(--font-sans)', letterSpacing: '-.01em' }}>Activity</div>
            <ul className="activity-list">
              {history.map((h, i) => (
                <li key={i} className="activity-item">
                  <span className="activity-time">{formatDateTime(h.at)}</span>
                  <span className="activity-by">{h.by}</span>
                  <span>{h.text}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {pending?.kind === 'save' && (
        <Modal
          title="Save changes"
          onClose={() => setPending(null)}
          footer={
            <>
              <span />
              <div className="toolbar-left">
                <Button onClick={() => setPending(null)}>Cancel</Button>
                <Button variant="primary" onClick={doSave}>Save</Button>
              </div>
            </>
          }
        >
          Make sure all data is correct before saving. After confirmation, the {menu.singular.toLowerCase()} will be updated.
        </Modal>
      )}

      {pending?.kind === 'discard' && (
        <Modal
          title="Discard changes"
          onClose={() => setPending(null)}
          footer={
            <>
              <span />
              <div className="toolbar-left">
                <Button onClick={() => setPending(null)}>Keep editing</Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    const then = pending.then
                    setPending(null)
                    leave(then)
                  }}
                >
                  Discard
                </Button>
              </div>
            </>
          }
        >
          You have changes that are not saved. If you cancel now, they are lost. Do you want to discard them?
        </Modal>
      )}

      {pending?.kind === 'delete' && (
        <Modal
          title={`Delete ${menu.singular.toLowerCase()}`}
          onClose={() => setPending(null)}
          footer={
            <>
              <span />
              <div className="toolbar-left">
                <Button onClick={() => setPending(null)}>Cancel</Button>
                <Button variant="danger" onClick={doDelete}>Delete</Button>
              </div>
            </>
          }
        >
          Are you sure you want to delete this {menu.singular.toLowerCase()}? This action cannot be undone.
        </Modal>
      )}

      {actionModal && (
        <Modal
          title={actionModal.action.confirm?.title ?? actionModal.action.label}
          onClose={() => setPending(null)}
          footer={
            <>
              <span />
              <div className="toolbar-left">
                <Button onClick={() => setPending(null)}>Cancel</Button>
                <Button variant="primary" onClick={() => confirmAction(actionModal)}>{actionModal.action.confirm?.confirmLabel ?? actionModal.action.label}</Button>
              </div>
            </>
          }
        >
          <div className="modal-fields">
            {actionModal.action.confirm?.body && <div>{actionModal.action.confirm.body}</div>}
            {actionModal.action.prompt && (
              <div className="lm-formitem">
                <Label required={actionModal.action.prompt.required}>{actionModal.action.prompt.label}</Label>
                <TextInput
                  value={actionModal.answer}
                  placeholder={actionModal.action.prompt.placeholder}
                  invalid={Boolean(actionModal.error)}
                  inputMode={actionModal.action.prompt.type === 'number' ? 'decimal' : 'text'}
                  autoFocus
                  ariaLabel={actionModal.action.prompt.label}
                  onChange={(v) => setPending({ ...actionModal, answer: v, error: '' })}
                  onEnter={() => confirmAction(actionModal)}
                />
                {actionModal.error && <div className="lm-helper is-danger">{actionModal.error}</div>}
              </div>
            )}
          </div>
        </Modal>
      )}
    </Shell>
  )
}
