export interface Course {
  id: string
  title: string
  description: string
  seoDescription: string
  image: string
  imageAlt: string
  price: number
  href: string
  topics: readonly string[]
}

export const courses: readonly Course[] = [
  { id: 'machine', title: 'Connaître sa machine', description: 'Enfiler le fil, canette, réglages de base.', seoDescription: 'Apprenez à enfiler votre machine à coudre, à préparer la canette et à faire les premiers réglages. Cours en ligne bientôt disponible.', image: '/cours-machine.jpg', imageAlt: 'Affiche : connaître sa machine à coudre', price: 29, href: '/cours/machine', topics: ['Repérer les principales parties de la machine', 'Préparer la canette et enfiler le fil', 'Comprendre les réglages de base'] },
  { id: 'tissu', title: 'Choisir son tissu', description: 'Coton, épaisseur, tombé et préparation.', seoDescription: 'Choisissez le bon tissu pour votre premier projet selon son épaisseur et son tombé. Ce cours de couture en ligne sera bientôt disponible.', image: '/cours-tissu.jpg', imageAlt: 'Affiche : choisir son tissu', price: 19, href: '/cours/tissu', topics: ['Identifier un tissu adapté à son projet', 'Observer son épaisseur et son tombé', 'Préparer le tissu avant la coupe'] },
  { id: 'patron', title: 'Lire son patron', description: 'Droit-fil, crans, marges de couture.', seoDescription: 'Apprenez à lire un patron, à repérer le droit-fil et à prévoir les marges de couture avant la coupe. Cours en ligne bientôt disponible.', image: '/cours-patron.jpg', imageAlt: 'Affiche : lire et couper son patron', price: 24, href: '/cours/patron', topics: ['Repérer le droit-fil et les crans', 'Comprendre les marges de couture', 'Préparer la découpe des pièces'] },
]
