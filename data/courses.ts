export interface Course {
  id: string
  title: string
  description: string
  seoTitle: string
  seoDescription: string
  image: string
  imageAlt: string
  price: number
  href: string
  topics: readonly string[]
  exercise: { title: string; instructions: string }
  reading: readonly { label: string; href: string; detail: string }[]
}

export const courses: readonly Course[] = [
  { id: 'machine', title: 'Connaître sa machine', description: 'Apprendre à enfiler une machine à coudre, préparer la canette et régler le point.',
    seoTitle: 'Apprendre à utiliser une machine à coudre',
    seoDescription: 'Apprenez à enfiler votre machine à coudre, à préparer la canette et à faire les premiers réglages. Cours en ligne bientôt disponible.',
    image: '/cours-machine.jpg', imageAlt: 'Affiche du studio sur les premiers réglages de la machine à coudre', price: 29, href: '/cours/machine',
    topics: ['Repérer les principales parties de la machine', 'Préparer la canette et enfiler le fil', 'Comprendre les réglages de base'],
    exercise: {
      title: 'Un premier essai au point droit',
      instructions: 'Pliez une chute de coton en deux. Suivez la notice de votre machine pour l’enfilage et le choix du point droit. Piquez lentement sur dix centimètres en guidant le bord du tissu le long du repère sur la plaque. Regardez les deux faces. Les points doivent être réguliers et le tissu doit rester plat.',
    },
    reading: [
      { href: '/blog/materiel', label: 'Préparer sa trousse de couture', detail: 'Repérez les outils utiles pour vos premiers essais.' },
      { href: '/blog/chouchou', label: 'Coudre un chouchou', detail: 'Exercez-vous à garder une marge régulière sur une bande de coton.' },
    ],
  },
  { id: 'tissu', title: 'Choisir son tissu', description: 'Comparer les cotons, reconnaître un tissu facile à coudre et le préparer avant la coupe.',
    seoTitle: 'Quel tissu choisir pour débuter en couture ?',
    seoDescription: 'Choisissez le bon tissu pour votre premier projet selon son épaisseur et son tombé. Ce cours de couture en ligne sera bientôt disponible.',
    image: '/cours-tissu.jpg', imageAlt: 'Affiche du studio sur le choix du tissu pour un premier projet', price: 19, href: '/cours/tissu',
    topics: ['Identifier un tissu adapté à son projet', 'Observer son épaisseur et son tombé', 'Préparer le tissu avant la coupe'],
    exercise: {
      title: 'Le test du tombé',
      instructions: 'Posez deux chutes de même taille sur votre main ouverte. Laquelle forme des plis souples ? Laquelle garde sa forme ? Pour un premier chouchou, choisissez un coton tissé souple qui se fronce facilement et qui glisse peu quand vous superposez les bords.',
    },
    reading: [
      { href: '/blog/chouchou', label: 'Les dimensions du chouchou en tissu', detail: 'Vérifiez que votre chute suffit pour réaliser le projet.' },
      { href: 'https://clevercare.info/fr/care-symbols-index/', label: 'Les symboles d’entretien expliqués par Clevercare', detail: 'Lisez les consignes de lavage et de repassage avant de couper.' },
    ],
  },
  { id: 'patron', title: 'Lire son patron', description: 'Comprendre les symboles du patron et placer les pièces sur le tissu avant de couper.',
    seoTitle: 'Comment lire un patron de couture ?',
    seoDescription: 'Apprenez à lire un patron, à repérer le droit-fil et à prévoir les marges de couture avant la coupe. Cours en ligne bientôt disponible.',
    image: '/cours-patron.jpg', imageAlt: 'Affiche du studio sur les repères du patron avant la coupe', price: 24, href: '/cours/patron',
    topics: ['Repérer le droit-fil et les crans', 'Comprendre les marges de couture', 'Préparer la découpe des pièces'],
    exercise: {
      title: 'Vérifier le droit-fil sans couper',
      instructions: 'Repérez sur le patron la flèche du droit-fil. Posez la pièce sur un tissu tissé et mesurez la distance entre chaque extrémité de la flèche et la même lisière. Si les deux mesures diffèrent, pivotez légèrement le papier pour rendre la flèche parallèle à la lisière.',
    },
    reading: [
      { href: '/cours/tissu', label: 'Choisir son tissu', detail: 'Comparez le tombé de vos chutes avant de reporter les pièces.' },
      { href: 'https://www.petitcitron.com/articles/patrons-de-couture-avec-marges-de-couture-ou-sans/', label: 'Les marges de couture chez Petit Citron', detail: 'Comparez les patrons avec et sans marges pour éviter de les ajouter deux fois.' },
    ],
  },
]
