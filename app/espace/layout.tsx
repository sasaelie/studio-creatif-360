import type { Metadata } from 'next'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Mon espace', robots: { index: false, follow: false }, referrer: 'no-referrer',
}
export default function SpaceLayout({ children }: { children: React.ReactNode }) {
  return children
}
