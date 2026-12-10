'use client'

import { useParams } from 'next/navigation'
import { RecordView } from '@/components/record-view'
import { Shell } from '@/components/shell'
import { EmptyState } from '@/components/ui'
import { getMenu } from '@/lib/menus'

export default function Page() {
  const { menu, id } = useParams<{ menu: string; id: string }>()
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
  return <RecordView key={`${def.key}:${id}`} menu={def} id={id} />
}
