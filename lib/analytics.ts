import posthog from 'posthog-js'
import type { Account, FieldError, MenuDef, MenuGroup, MenuKey } from './types'

/**
 * One place for every event the app sends.
 *
 * - Event names are generic (`record_created`) and the menu is a property
 *   (`menu: 'products'`). Ten menus therefore need ~20 events, not 100+,
 *   and any insight can be filtered or broken down by `menu`.
 * - `role`, `app_name` and `app_version` are registered as super properties,
 *   so they are attached to every event automatically.
 * - Without a PostHog token the events are printed to the browser console.
 */

const enabled = Boolean(process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN)
const BASE_PROPS = { app_name: 'medfab-backoffice', app_version: 'v1' }

export type NavSource = 'home_card' | 'nav_menu' | 'direct'

interface MenuProps {
  menu: MenuKey
  menu_type: MenuGroup
}

export interface EventMap {
  login_succeeded: { role: string }
  login_failed: { reason: 'empty_field' | 'unknown_user' | 'wrong_password' }
  logout: Record<string, never>
  menu_opened: MenuProps & { source: NavSource }
  record_searched: MenuProps & { query_length: number; results_count: number }
  filter_applied: MenuProps & { filter_value: string }
  create_started: MenuProps
  record_created: MenuProps & { duration_ms: number; attempts: number }
  create_cancelled: MenuProps & { had_changes: boolean; duration_ms: number }
  record_opened: MenuProps & { status: string }
  edit_started: MenuProps
  record_updated: MenuProps & { duration_ms: number; attempts: number; changed_fields: number }
  edit_cancelled: MenuProps & { had_changes: boolean }
  record_save_failed: MenuProps & {
    mode: 'create' | 'update'
    reason: FieldError['reason']
    field: string
    error_count: number
    attempt: number
  }
  delete_blocked: MenuProps & { reason: 'in_use' | 'status_locked' | 'role_not_allowed' }
  record_deleted: MenuProps
  status_changed: MenuProps & { action: string; from: string; to: string; wait_ms: number }
  action_failed: MenuProps & { action: string; reason: 'required_field' | 'invalid_value' }
  unavailable_clicked: { target: string }
  sample_data_reset: Record<string, never>
}

export function track<E extends keyof EventMap>(event: E, props: EventMap[E]): void {
  if (enabled) {
    posthog.capture(event, props)
  } else if (typeof window !== 'undefined') {
    console.debug('[analytics]', event, JSON.stringify(props))
  }
}

export function menuProps(menu: MenuDef): MenuProps {
  return { menu: menu.key, menu_type: menu.group }
}

/** Links the browser to a named person. Safe to call again on every page load. */
export function identifyUser(account: Account): void {
  if (enabled) {
    posthog.identify(account.email, { name: account.name, email: account.email, role: account.role })
    posthog.register({ ...BASE_PROPS, role: account.role })
  } else if (typeof window !== 'undefined') {
    console.debug('[analytics]', 'identify', JSON.stringify({ id: account.email, role: account.role }))
  }
}

/** Called on logout so the next person on this browser is not merged into the same profile. */
export function resetIdentity(): void {
  if (enabled) {
    posthog.reset()
    posthog.register(BASE_PROPS)
  }
}

// Remembers how the user reached a list (home card or navigation menu) until the list reports it.
let navSource: NavSource = 'direct'
export function setNavSource(source: NavSource): void {
  navSource = source
}
export function takeNavSource(): NavSource {
  const s = navSource
  navSource = 'direct'
  return s
}
