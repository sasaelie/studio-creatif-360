import ContentPage from '@/components/ui/ContentPage'
import Conversation, { Inbox } from '@/components/messages/Conversation'
import { cursor, validMember } from '@/lib/member-messages'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Messagerie du Studio', robots: { index: false, follow: false }, referrer: 'no-referrer' as const }

export default async function AdminMessages({ searchParams }: {
  searchParams: Promise<{ fil?: string | string[]; avant?: string | string[] }>
}) {
  const { avant, fil } = await searchParams
  const member = validMember(fil) ? fil : null
  return <ContentPage title={<>Les messages <em>du Studio</em></>} backHref={member ? '/admin/messages' : '/admin'}
    backLabel={member ? 'Toutes les conversations' : 'Administration'}
    description={member ? undefined : 'Chaque conversation est privée. Toute l’équipe peut lire les messages et y répondre.'}>
    {member ? <Conversation member={member} before={cursor(avant)} /> : <Inbox before={cursor(avant)} />}
  </ContentPage>
}
