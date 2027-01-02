'use client'

import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

function usePrivateWorkshopIndex() {
  return usePathname() === '/ateliers/prives'
}

export function SkipLink() {
  const target = usePrivateWorkshopIndex() ? '#titre-projets' : '#contenu'
  return <a href={target} className="skip-link">Aller au contenu</a>
}

// Le sommaire des ateliers privés possède sa propre navigation dans le flux.
export default function StudioNavigation({ children }: { children: ReactNode }) {
  return usePrivateWorkshopIndex() ? null : children
}
