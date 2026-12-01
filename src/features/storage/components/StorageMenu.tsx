'use client'

import type { ReactNode } from 'react'
import { Calculator, Folder, LayoutDashboard, MapIcon } from 'lucide-react'
import { cn } from '@/utilities/ui'
import { useFiloActions } from '@/stores/filoStore'
import { useDashboardActions } from '@/stores/dashboardStore'
import { useMistralActions } from '@/stores/mistralStore'
import { useDictionaryActions } from '@/stores/dictionaryStore'
import { AiIcon } from '@/features/mistral/components/AiIcon'
import { DictionaryIcon } from '@/components/site-icons'

type StorageItem = {
  label: string
  icon: ReactNode
  color: string
  onClick?: () => void
}

export function StorageMenu() {
  const { setOpen: setFiloOpen } = useFiloActions()
  const { setOpen: setDashboardOpen } = useDashboardActions()
  const { setOpen: setMistralOpen } = useMistralActions()
  const { setOpen: setDictionaryOpen } = useDictionaryActions()

  const items: StorageItem[] = [
    {
      label: 'AI',
      icon: <AiIcon className="size-7" />,
      color: 'bg-secondary-blue',
      onClick: () => setMistralOpen(true),
    },
    {
      label: 'Filo',
      icon: <Folder className="size-7" />,
      color: 'bg-[#c9a227]',
      onClick: () => setFiloOpen(true),
    },
    {
      label: 'Dashboard',
      icon: <LayoutDashboard className="size-7" />,
      color: 'bg-[#0a7ea4]',
      onClick: () => setDashboardOpen(true),
    },
    {
      label: 'Calculator',
      icon: <Calculator className="size-7" />,
      color: 'bg-[#006c00]',
    },
    {
      label: 'RoadMap',
      icon: <MapIcon className="size-7" />,
      color: 'bg-[#8a1384]',
    },
    {
      label: 'Dictionary',
      icon: <DictionaryIcon className="size-7" />,
      color: 'bg-menu-red',
      onClick: () => setDictionaryOpen(true),
    },
  ]

  return (
    <ul className="flex w-full flex-col gap-3">
      {items.map(({ label, icon, color, onClick }) => (
        <li key={label}>
          <button
            type="button"
            onClick={onClick}
            disabled={!onClick}
            title={onClick ? label : 'Em breve'}
            className="flex w-full items-center gap-3 rounded-full pr-4 text-left hover:text-secondary-blue disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:text-inherit"
          >
            <span
              className={cn(
                'flex size-14 shrink-0 items-center justify-center rounded-full border-2 border-black text-white',
                color,
              )}
            >
              {icon}
            </span>

            <span className="font-serif text-2xl">{label}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
