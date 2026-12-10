export type MenuKey =
  | 'products'
  | 'materials'
  | 'suppliers'
  | 'customers'
  | 'storage_locations'
  | 'purchase_orders'
  | 'goods_receipts'
  | 'production_batches'
  | 'quality_checks'
  | 'shipments'

export type MenuGroup = 'master' | 'transaction'

export type Role = 'planner' | 'quality' | 'manager'

export interface Account {
  username: string
  password: string
  name: string
  email: string
  role: Role
}

export interface HistoryEntry {
  at: string // ISO timestamp
  by: string // person name
  text: string
}

export interface AppRecord {
  id: string
  createdAt: string
  createdBy: string
  updatedAt: string
  /** All values are stored as strings; `status` and `number` live here too. */
  data: Record<string, string>
  history: HistoryEntry[]
}

export type DataStore = Record<MenuKey, AppRecord[]>

export type IconName =
  | 'menu'
  | 'search'
  | 'question'
  | 'bell'
  | 'plus'
  | 'chevron-down'
  | 'chevron-up'
  | 'chevron-left'
  | 'chevron-right'
  | 'filter'
  | 'layers'
  | 'check'
  | 'minus'
  | 'clipboard'
  | 'x'
  | 'arrow-left'
  | 'save'
  | 'dots-vertical'
  | 'pencil-alt'
  | 'trash'
  | 'external-link'
  | 'check-circle'
  | 'history'
  | 'x-circle'
  | 'document-text'
  | 'information-circle'
  | 'archive'
  | 'cog'
  | 'badge-check'
  | 'users'
  | 'user'
  | 'home'
  | 'cube'
  | 'beaker'
  | 'truck'
  | 'arrow-right'
  | 'logout'
  | 'refresh'

export type TagColor = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info'

export type FieldType = 'text' | 'number' | 'email' | 'select' | 'ref' | 'textarea'

export interface FieldDef {
  key: string
  label: string
  type: FieldType
  required?: boolean
  placeholder?: string
  /** select options */
  options?: string[]
  /** ref: pick a record of another menu (stored as that record's id) */
  ref?: MenuKey
  /** ref: only records whose status is one of these can be picked */
  refStatus?: string[]
  /** number: minimum allowed value (default 0) */
  min?: number
  unit?: string
  /** master data code: uppercase pattern + unique */
  isCode?: boolean
  /** cannot be changed after the record is created */
  lockedOnEdit?: boolean
  /** spans the full width of the header grid */
  wide?: boolean
  /** shown in view mode only; the value is set by a workflow action */
  readOnly?: boolean
}

export interface ActionPrompt {
  label: string
  type: 'text' | 'number'
  required: boolean
  placeholder?: string
  /** key in record.data that receives the answer */
  saveTo: string
  min?: number
}

export interface WorkflowAction {
  key: string
  label: string
  from: string[]
  to: string
  /** if set, only these roles see the action */
  roles?: Role[]
  variant: 'primary' | 'secondary' | 'danger'
  icon?: IconName
  toastTitle: string
  confirm?: { title: string; body: string; confirmLabel: string }
  prompt?: ActionPrompt
}

export interface MenuDef {
  key: MenuKey
  group: MenuGroup
  /** short code shown on the home card */
  code: string
  label: string
  singular: string
  description: string
  icon: IconName
  fields: FieldDef[]
  /** field keys shown as list columns (first one is the record code/number) */
  columns: string[]
  /** transactions only: prefix for auto numbers, e.g. PO */
  numberPrefix?: string
  defaultStatus: string
  statusTags: Record<string, TagColor>
  /** transactions only: statuses in which fields can still be edited */
  editableStatuses?: string[]
  /** transactions only: statuses in which the record can be deleted */
  deletableStatuses?: string[]
  actions?: WorkflowAction[]
}

export interface FieldError {
  field: string
  reason: 'required_field' | 'invalid_format' | 'duplicate_code' | 'invalid_value'
  message: string
}
