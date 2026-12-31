import ContentPage from '@/components/ui/ContentPage'
import Carnet from '@/components/atelier/Carnet'
import { BookOpen } from 'lucide-react'
import buttons from '@/components/ui/ActionLink.module.css'
import Link from 'next/link'
import Illustration from '@/components/ui/Illustration'
import { articles } from '@/data/articles'
import styles from '@/components/ui/ContentList.module.css'
import { pageMetadata } from '@/lib/page-metadata'

export const metadata = pageMetadata({
  path: '/blog',
  title: 'Blog couture pour débutants et premiers projets',
  description: 'Quel matériel choisir pour débuter en couture ? Comment coudre un chouchou en tissu ? Suis les conseils et les tutoriels de notre atelier à Seraing.',
})

export default function BlogPage() {
  return <ContentPage illustrated backHref="/#blog"
    title={<>Le blog couture <em>pour débutants</em></>}
    description="Une vieille taie d’oreiller peut devenir ton premier chouchou. Ouvre ta boîte à couture et regarde ce que tu as déjà sous la main."
    visual={<span data-playing=""><Carnet /></span>}>
    <div className={styles.list}>
      {articles.map((article, index) => <article key={article.id} className={styles.item}>
        <div className={styles.copy}>
          <p className={styles.category}>{article.category}</p>
          <h2><Link className={styles.titleLink} href={`/blog/${article.id}`}>{article.title}</Link></h2>
          <p>{article.excerpt}</p>
          <Link href={`/blog/${article.id}`} aria-label={`Lire l’article « ${article.title} »`} className={buttons.action}>
            <BookOpen size={18} aria-hidden="true" /> Lire l’article
          </Link>
        </div>
        <div className={styles.illustration}>
          <Illustration src={article.image} alt={article.imageAlt} sizes="(min-width: 768px) 304px, (min-width: 480px) 400px, 85vw" priority={index === 0} />
        </div>
      </article>)}
    </div>
  </ContentPage>
}
