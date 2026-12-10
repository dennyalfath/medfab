'use client'

import { useParams } from 'next/navigation'
import { ListView } from '@/components/list-view'
import { Shell } from '@/components/shell'
import { EmptyState } from '@/components/ui'
import { getMenu } from '@/lib/menus'

export default function Page() {
  const { menu } = useParams<{ menu: string }>()
  const def = getMenu(menu)
  if (!def) {
    return (
      <Shell>
        <div className="lm-panel panel-fill">
          <EmptyState icon="x-circle" title="Page not found" text="This menu does not exist." />
        </div>
      </Shell>
    )
  }
  return <ListView key={def.key} menu={def} />
}
