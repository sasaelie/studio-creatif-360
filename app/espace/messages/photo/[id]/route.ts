import { messagePhoto } from '@/lib/member-messages'

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return messagePhoto(false, (await params).id)
}
