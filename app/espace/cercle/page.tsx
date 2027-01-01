import type { Metadata } from 'next'
import Cercle, { type Query } from '@/components/cercle/Cercle'

export const metadata: Metadata = {
  title: 'Le Cercle du Studio',
  robots: { index: false, follow: false },
}

export default async function CerclePage({ searchParams }: { searchParams: Promise<Query> }) {
  return <Cercle team={false} query={await searchParams} />
}
