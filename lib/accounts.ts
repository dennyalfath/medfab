import type { Account } from './types'

/**
 * Demo accounts (client-side only, NOT secure: passwords are visible in the browser bundle).
 *
 * To make PostHog profiles recognisable, rename `name` and `email` to the testers
 * (the email is used as the PostHog distinct id) and keep the role.
 */
export const ACCOUNTS: Account[] = [
  { username: 'planner1', password: '123', name: 'Son Iya', email: 'son@medfab.test', role: 'planner' },
  { username: 'planner2', password: '123', name: 'An Nando', email: 'nan@medfab.test', role: 'planner' },
  { username: 'quality1', password: '123', name: 'Afri Doru', email: 'doru@medfab.test', role: 'quality' },
  { username: 'quality2', password: '123', name: 'Jun Naedi', email: 'jun@medfab.test', role: 'quality' },
  { username: 'manager1', password: '123', name: 'Dominic Toretto', email: 'dom@medfab.test', role: 'manager' },
  { username: 'manager2', password: '123', name: 'Dave Vid', email: 'dave@medfab.test', role: 'manager' },
]

export function findAccount(login: string): Account | undefined {
  const key = login.trim().toLowerCase()
  return ACCOUNTS.find((a) => a.username.toLowerCase() === key || a.email.toLowerCase() === key)
}
