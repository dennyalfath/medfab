'use client'

import Link from 'next/link'
import { setNavSource } from '@/lib/analytics'
import { GROUP_LABEL, MASTER_MENUS, ROLE_LABEL, TRANSACTION_MENUS } from '@/lib/menus'
import { useAuth } from '@/components/providers'
import { Shell } from '@/components/shell'
import { Icon } from '@/components/ui'
import type { MenuDef } from '@/lib/types'

function Card({ m }: { m: MenuDef }) {
  return (
    <Link href={`/m/${m.key}`} className="lm-modulecard" onClick={() => setNavSource('home_card')}>
      <span className="lm-modulecard-icon">
        <Icon name={m.icon} size={24} />
      </span>
      <span className="lm-modulecard-code">{m.code}</span>
      <span style={{ font: '600 16px/24px var(--font-sans)', color: 'var(--neutral-100)' }}>{m.label}</span>
      <span style={{ font: '400 14px/20px var(--font-sans)', color: 'var(--neutral-70)' }}>{m.description}</span>
    </Link>
  )
}

export default function HomePage() {
  const { account } = useAuth()
  const tasks =
    account?.role === 'manager'
      ? ['Open Purchase orders and approve or reject the ones that are submitted.', 'Check Quality checks for failed batches.', 'Open Shipments and review what is on its way.']
      : account?.role === 'quality'
        ? ['Open Goods receipts and accept or return the pending ones.', 'Open Quality checks, create a check for a completed batch and pass or fail it.', 'Add a new Supplier in Master Data.']
        : ['Create a Purchase order and submit it for approval.', 'Plan a Production batch and start it.', 'Create a Shipment for a completed batch.']
  return (
    <Shell scroll>
      <div className="page-stack">
        <div>
          <h1 style={{ margin: 0, font: '700 24px/28px var(--font-sans)', letterSpacing: '-.011em', color: 'var(--neutral-100)' }}>Welcome, {account?.name.split(' ')[0]}</h1>
          <div className="muted">Signed in as {ROLE_LABEL[account?.role ?? 'planner'].toLowerCase()}</div>
        </div>

        <div className="lm-panel">
          <h2 className="section-title heading-h6" style={{ font: '700 16px/19px var(--font-sans)' }}>Suggested tasks</h2>
          <ol className="task-list">
            {tasks.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ol>
        </div>

        <div>
          <h2 className="section-title" style={{ font: '700 20px/24px var(--font-sans)' }}>{GROUP_LABEL.master}</h2>
          <div className="card-grid">
            {MASTER_MENUS.map((m) => (
              <Card key={m.key} m={m} />
            ))}
          </div>
        </div>
        <div>
          <h2 className="section-title" style={{ font: '700 20px/24px var(--font-sans)' }}>{GROUP_LABEL.transaction}</h2>
          <div className="card-grid">
            {TRANSACTION_MENUS.map((m) => (
              <Card key={m.key} m={m} />
            ))}
          </div>
        </div>
      </div>
    </Shell>
  )
}
