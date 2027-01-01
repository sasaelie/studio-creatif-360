import { circlePhoto } from '@/lib/member-circle'

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return circlePhoto(true, (await params).id)
}
