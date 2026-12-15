import Hero from '@/components/Hero'
import Mission from '@/components/Mission'
import Programs from '@/components/Programs'
import DiscoveryRail from '@/components/DiscoveryRail'
import Faq from '@/components/Faq'

export const metadata = {
  title: { absolute: 'Cours de couture débutants à Seraing | StudioCreatif360' },
  description: 'Apprenez à coudre à Seraing, près de Liège, avec Alyssia Wilkins. Consultez les tarifs enfants et adultes, posez vos questions et choisissez votre séance en petit groupe.',
  alternates: { canonical: '/' },
}

export default function Home() {
  return (
    <div className="studio-home">
      <Hero />
      <DiscoveryRail />
      <Programs />
      <Mission />
      <Faq />
    </div>
  )
}
