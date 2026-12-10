import type { Account } from './types'

/**
 * Demo accounts (client-side only, NOT secure: passwords are visible in the browser bundle).
 *
 * To make PostHog profiles recognisable, rename `name` and `email` to the testers
 * (the email is used as the PostHog distinct id) and keep the role.
 */
export const ACCOUNTS: Account[] = [
  { username: 'planner1', password: 'medfab123', name: 'Sari Wulandari', email: 'planner1@medfab.test', role: 'planner' },
  { username: 'planner2', password: 'medfab123', name: 'Budi Santoso', email: 'planner2@medfab.test', role: 'planner' },
  { username: 'quality1', password: 'medfab123', name: 'Dewi Anggraini', email: 'quality1@medfab.test', role: 'quality' },
  { username: 'quality2', password: 'medfab123', name: 'Raka Pratama', email: 'quality2@medfab.test', role: 'quality' },
  { username: 'manager1', password: 'medfab123', name: 'Hana Kusuma', email: 'manager1@medfab.test', role: 'manager' },
  { username: 'manager2', password: 'medfab123', name: 'Joko Susilo', email: 'manager2@medfab.test', role: 'manager' },
]

export function findAccount(login: string): Account | undefined {
  const key = login.trim().toLowerCase()
  return ACCOUNTS.find((a) => a.username.toLowerCase() === key || a.email.toLowerCase() === key)
}
