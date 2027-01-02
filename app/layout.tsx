import './globals.css'
import { Fragment } from 'react'
import { DM_Sans, Caveat, Fraunces } from 'next/font/google'
import Header from '@/components/Header'
import StudioNavigation, { SkipLink } from '@/components/navigation/StudioNavigation'
import Footer from '@/components/Footer'
import StudioMotion from '@/components/motion/StudioMotion'
import { getWorkshopContact, site } from '@/data/site'
import { getPublicContact } from '@/lib/contact-store'
import OrganizationJsonLd from '@/components/seo/OrganizationJsonLd'

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
})

const caveat = Caveat({
  subsets: ['latin'],
  variable: '--font-caveat',
})

const fraunces = Fraunces({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--font-fraunces',
  preload: false,
})

export const metadata = {
  metadataBase: new URL(site.origin),
  title: { default: 'StudioCreatif360 | Ateliers créatifs près de Liège', template: '%s | StudioCreatif360' },
  description: 'Ateliers créatifs près de Liège. Cours de couture pour débutants en groupes distincts pour enfants et adultes, avec cinq places par séance.',
  openGraph: { siteName: site.legalName, locale: 'fr_BE', type: 'website' },
  icons: { icon: '/logo-noir.jpg' },
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="fr" className={[dmSans.variable, caveat.variable, fraunces.variable].join(' ')}>
      <body className="font-sans">
        <OrganizationJsonLd />
        <div className="site-atmosphere" aria-hidden="true" />
        <SkipLink />
        <StudioNavigation>
          <Header contact={getWorkshopContact(await getPublicContact())} />
          <StudioMotion />
        </StudioNavigation>
        <main id="contenu" tabIndex={-1} className="site-main">
          {/* La clé permet à React de reprendre la route sans monter une seconde fois le document. */}
          <Fragment key="contenu-route">{children}</Fragment>
        </main>
        <StudioNavigation><Footer /></StudioNavigation>
      </body>
    </html>
  )
}
