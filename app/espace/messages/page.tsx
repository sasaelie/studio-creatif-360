import ContentPage from '@/components/ui/ContentPage'
import Conversation from '@/components/messages/Conversation'
import { cursor } from '@/lib/member-messages'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Mes messages', robots: { index: false, follow: false }, referrer: 'no-referrer' as const }

export default async function MemberMessages({ searchParams }: {
  searchParams: Promise<{ avant?: string | string[] }>
}) {
  const { avant } = await searchParams
  return <ContentPage title={<>Mes <em>messages</em></>} backHref="/espace" backLabel="Mon espace"
    description="Une question sur le prochain atelier, une photo de votre ouvrage ? Seule l’équipe du Studio peut lire vos messages.">
    <Conversation member={null} before={cursor(avant)} />
  </ContentPage>
}
