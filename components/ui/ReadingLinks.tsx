import Link from 'next/link'

type Reading = { href: string; label: string; detail: string }

export default function ReadingLinks({ links }: { links: readonly Reading[] }) {
  if (!links.length) return null
  return <section>
    <h2>Pour aller plus loin</h2>
    <ul>{links.map(({ href, label, detail }) => (
      <li key={href}>
        {href.startsWith('https://')
          ? <a href={href}>{label}</a>
          : <Link href={href}>{label}</Link>}
        <p>{detail}</p>
      </li>
    ))}</ul>
  </section>
}
