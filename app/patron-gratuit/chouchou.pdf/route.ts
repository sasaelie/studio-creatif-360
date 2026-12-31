import { site } from '@/data/site'
import { patronChouchou } from '@/lib/patron-chouchou'

export const dynamic = 'force-static'

export function GET() {
  return new Response(patronChouchou(site.origin), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="chouchou.pdf"',
    },
  })
}
