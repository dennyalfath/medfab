import { MENU_BY_KEY, MENUS } from './menus'
import type {
  AppRecord,
  DataStore,
  FieldDef,
  FieldError,
  MenuDef,
  MenuKey,
  Role,
  WorkflowAction,
} from './types'

export const STORAGE_KEY = 'medfab.store.v1'

export function makeId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36)
}

const pad = (n: number) => String(n).padStart(2, '0')
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "05 Oct 2026, 15:49:53" */
export function formatDateTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '–'
  return `${pad(d.getDate())} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

export function getRecord(store: DataStore, menu: MenuKey, id: string | undefined): AppRecord | undefined {
  return store[menu].find((r) => r.id === id)
}

/** The identifying text of a record: its code (master data) or its number (transactions). */
export function recordTitle(menu: MenuDef, rec: AppRecord): string {
  return (menu.group === 'master' ? rec.data.code : rec.data.number) || '–'
}

/** Label used when a record is picked in a dropdown or shown in a form. */
export function refLabel(menu: MenuDef, rec: AppRecord): string {
  return menu.group === 'master' ? `${rec.data.code} - ${rec.data.name}` : recordTitle(menu, rec)
}

/** Short text used in list cells. */
function refShort(menu: MenuDef, rec: AppRecord): string {
  return menu.group === 'master' ? rec.data.name : recordTitle(menu, rec)
}

export function columnLabel(menu: MenuDef, key: string): string {
  if (key === 'number') return 'Number'
  if (key === 'status') return 'Status'
  return menu.fields.find((f) => f.key === key)?.label ?? key
}

export function fieldOf(menu: MenuDef, key: string): FieldDef | undefined {
  return menu.fields.find((f) => f.key === key)
}

/** Text shown for a field in lists and view mode (references resolved, numbers formatted). */
export function cellText(menu: MenuDef, rec: AppRecord, key: string, store: DataStore, long = false): string {
  const raw = rec.data[key] ?? ''
  if (!raw) return ''
  const f = fieldOf(menu, key)
  if (f?.type === 'ref' && f.ref) {
    const target = MENU_BY_KEY[f.ref]
    const hit = getRecord(store, f.ref, raw)
    if (!hit) return '(deleted)'
    return long ? refLabel(target, hit) : refShort(target, hit)
  }
  if (f?.type === 'number') {
    const n = Number(raw)
    return Number.isFinite(n) ? n.toLocaleString('en-US') : raw
  }
  return raw
}

export function refOptions(field: FieldDef, store: DataStore, currentValue?: string): { value: string; label: string }[] {
  if (!field.ref) return []
  const target = MENU_BY_KEY[field.ref]
  return store[field.ref]
    .filter((r) => !field.refStatus || field.refStatus.includes(r.data.status) || r.id === currentValue)
    .map((r) => ({ value: r.id, label: refLabel(target, r) }))
    .sort((a, b) => a.label.localeCompare(b.label))
}

export function nextNumber(menu: MenuDef, store: DataStore): string {
  const prefix = menu.numberPrefix ?? 'NO'
  let max = 0
  for (const r of store[menu.key]) {
    const m = /-(\d+)$/.exec(r.data.number ?? '')
    if (m) max = Math.max(max, Number(m[1]))
  }
  return `${prefix}-${String(max + 1).padStart(4, '0')}`
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const CODE = /^[A-Z0-9]+(-[A-Z0-9]+)*$/

export function validate(menu: MenuDef, values: Record<string, string>, store: DataStore, editingId?: string): FieldError[] {
  const errors: FieldError[] = []
  for (const f of menu.fields) {
    if (f.readOnly) continue
    const v = (values[f.key] ?? '').trim()
    if (f.required && !v) {
      errors.push({ field: f.key, reason: 'required_field', message: `${f.label} is required` })
      continue
    }
    if (!v) continue
    if (f.isCode) {
      if (!CODE.test(v) || v.length < 3 || v.length > 20) {
        errors.push({ field: f.key, reason: 'invalid_format', message: `${f.label}: use 3-20 uppercase letters, digits or hyphens` })
      } else if (store[menu.key].some((r) => r.id !== editingId && r.data.code === v)) {
        errors.push({ field: f.key, reason: 'duplicate_code', message: `${f.label} ${v} already exists` })
      }
    }
    if (f.type === 'number') {
      const n = Number(v)
      const min = f.min ?? 0
      if (!Number.isFinite(n) || n < min) {
        errors.push({ field: f.key, reason: 'invalid_value', message: `${f.label} must be a number of at least ${min}` })
      }
    }
    if (f.type === 'email' && !EMAIL.test(v)) {
      errors.push({ field: f.key, reason: 'invalid_value', message: 'Enter a valid email address' })
    }
    if (f.type === 'ref' && f.ref && !getRecord(store, f.ref, v)) {
      errors.push({ field: f.key, reason: 'invalid_value', message: `${f.label} is not valid` })
    }
  }
  const has = (field: string) => errors.some((e) => e.field === field)
  const num = (k: string) => Number((values[k] ?? '').trim())

  if (menu.key === 'goods_receipts' && !has('received_qty') && values.purchase_order) {
    const po = getRecord(store, 'purchase_orders', values.purchase_order)
    const ordered = po ? Number(po.data.quantity) : NaN
    if (Number.isFinite(ordered) && num('received_qty') > ordered) {
      errors.push({
        field: 'received_qty',
        reason: 'invalid_value',
        message: `Received quantity cannot exceed the ordered quantity (${ordered.toLocaleString('en-US')})`,
      })
    }
  }
  if (menu.key === 'quality_checks' && !has('defects_found') && !has('sample_size')) {
    if ((values.defects_found ?? '').trim() && num('defects_found') > num('sample_size')) {
      errors.push({ field: 'defects_found', reason: 'invalid_value', message: 'Defects found cannot exceed the sample size' })
    }
  }
  if (menu.key === 'shipments' && !has('quantity') && values.batch) {
    const batch = getRecord(store, 'production_batches', values.batch)
    const produced = batch ? Number(batch.data.produced_qty) : NaN
    if (Number.isFinite(produced) && num('quantity') > produced) {
      errors.push({
        field: 'quantity',
        reason: 'invalid_value',
        message: `Quantity cannot exceed the produced quantity of the batch (${produced.toLocaleString('en-US')})`,
      })
    }
  }
  return errors
}

/** Where a record is still referenced (blocks deletion of master data and referenced documents). */
export function usageOf(menuKey: MenuKey, id: string, store: DataStore): { menu: string; count: number }[] {
  const out: { menu: string; count: number }[] = []
  for (const m of MENUS) {
    const refFields = m.fields.filter((f) => f.type === 'ref' && f.ref === menuKey)
    if (refFields.length === 0) continue
    const count = store[m.key].filter((r) => refFields.some((f) => r.data[f.key] === id)).length
    if (count > 0) out.push({ menu: m.label, count })
  }
  return out
}

export function canEdit(menu: MenuDef, rec: AppRecord): boolean {
  if (menu.group === 'master') return true
  return (menu.editableStatuses ?? []).includes(rec.data.status)
}

export function canDeleteStatus(menu: MenuDef, rec: AppRecord): boolean {
  if (menu.group === 'master') return true
  return (menu.deletableStatuses ?? []).includes(rec.data.status)
}

/** Actions the current role can run on a record, and the ones that exist but need another role. */
export function actionsFor(menu: MenuDef, rec: AppRecord, role: Role): { visible: WorkflowAction[]; blockedRoles: Role[]; blocked: WorkflowAction[] } {
  const matching = (menu.actions ?? []).filter((a) => a.from.includes(rec.data.status))
  const visible = matching.filter((a) => !a.roles || a.roles.includes(role))
  const blocked = matching.filter((a) => a.roles && !a.roles.includes(role))
  const blockedRoles = Array.from(new Set(blocked.flatMap((a) => a.roles ?? [])))
  return { visible, blocked, blockedRoles }
}

export function applyAction(rec: AppRecord, action: WorkflowAction, answer: string | undefined, by: string, at: string): AppRecord {
  const data: Record<string, string> = { ...rec.data, status: action.to }
  const text = answer && action.prompt ? `${action.label}: ${answer}` : action.label
  if (action.prompt && answer) data[action.prompt.saveTo] = answer
  return { ...rec, data, updatedAt: at, history: [...rec.history, { at, by, text }] }
}

export function emptyValues(menu: MenuDef): Record<string, string> {
  const v: Record<string, string> = {}
  for (const f of menu.fields) {
    if (f.readOnly) continue
    v[f.key] = f.key === 'status' ? menu.defaultStatus : ''
  }
  return v
}

export function valuesOf(menu: MenuDef, rec: AppRecord): Record<string, string> {
  const v: Record<string, string> = {}
  for (const f of menu.fields) {
    if (f.readOnly) continue
    v[f.key] = rec.data[f.key] ?? ''
  }
  return v
}

export function changedCount(menu: MenuDef, original: Record<string, string>, current: Record<string, string>): number {
  return menu.fields.filter((f) => !f.readOnly && (original[f.key] ?? '').trim() !== (current[f.key] ?? '').trim()).length
}
