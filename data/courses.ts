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
  {
    id: 'machine', title: 'Connaître sa machine',
    description: 'Quel chemin prend le fil de la bobine à l’aiguille ? Suivez-le pour enfiler votre machine, puis faites vos premiers essais au point droit.',
    seoTitle: 'Apprendre à utiliser une machine à coudre',
    seoDescription: 'Apprenez à enfiler votre machine à coudre, à préparer la canette et à faire les premiers réglages. Cours en ligne bientôt disponible.',
    image: '/cours-machine.jpg', imageAlt: 'Machine à coudre sur la table de l’atelier. La fiche détaille les gestes de l’enfilage à la marche arrière.', price: 29, href: '/cours/machine',
    topics: [
      'Repérer les commandes, l’aiguille et le pied-de-biche.',
      'Remplir et installer la canette, puis enfiler la machine.',
      'Changer l’aiguille et le pied-de-biche.',
      'Régler la longueur et la largeur du point, puis consolider la couture en marche arrière.',
    ],
    exercise: {
      title: 'Un premier essai au point droit',
      instructions: 'Pliez une chute de coton en deux. Suivez la notice pour enfiler votre machine et choisir le point droit. Gardez les yeux sur le bord du tissu et guidez-le le long du repère de la plaque. Piquez ainsi sur dix centimètres, à petite vitesse. Retournez la chute. Les points sont-ils réguliers sur les deux faces ? Le tissu doit rester bien plat.',
    },
    reading: [
      { href: '/blog/materiel', label: 'Préparer sa trousse de couture', detail: 'Repérez les outils utiles pour vos premiers essais.' },
      { href: '/blog/chouchou', label: 'Coudre un chouchou', detail: 'Exercez-vous à garder une marge régulière sur une bande de coton.' },
    ],
  },
  {
    id: 'tissu', title: 'Choisir son tissu',
    description: 'Un coton reste raide, un autre forme des plis souples au creux de la main. Apprenez à reconnaître celui qui se prêtera à votre projet.',
    seoTitle: 'Quel tissu choisir pour débuter en couture ?',
    seoDescription: 'Choisissez le bon tissu pour votre premier projet selon son épaisseur et son tombé. Ce cours de couture en ligne sera bientôt disponible.',
    image: '/cours-tissu.jpg', imageAlt: 'Une main soulève un coupon fleuri pour observer son tombé. La fiche rappelle de laver et de repasser le tissu avant la coupe.', price: 19, href: '/cours/tissu',
    topics: [
      'Comparer l’épaisseur et le tombé de plusieurs cotons.',
      'Repérer le sens du tissu et choisir un coton facile à coudre pour votre projet.',
      'Prévoir le lavage et le repassage avant la coupe, car certains tissus rétrécissent au premier lavage.',
    ],
    exercise: {
      title: 'Le test du tombé',
      instructions: 'Posez deux chutes de même taille sur votre main ouverte, l’une après l’autre. Regardez les bords retomber de chaque côté. Quel tissu se plie au moindre mouvement des doigts ? Pour un premier chouchou, choisissez un coton tissé souple qui se fronce facilement et qui glisse peu quand vous superposez les bords.',
    },
    reading: [
      { href: '/blog/chouchou', label: 'Les dimensions du chouchou en tissu', detail: 'Vérifiez que votre chute suffit pour réaliser le projet.' },
      { href: 'https://clevercare.info/fr/care-symbols-index/', label: 'Les symboles d’entretien expliqués par Clevercare', detail: 'Lisez les consignes de lavage et de repassage avant de couper.' },
    ],
  },
  {
    id: 'patron', title: 'Lire son patron',
    description: 'Les marges sont-elles comprises ? Dans quel sens poser les pièces ? Apprenez à lire les repères du patron avant le premier coup de ciseaux.',
    seoTitle: 'Comment lire un patron de couture ?',
    seoDescription: 'Apprenez à lire un patron, à repérer le droit-fil et à prévoir les marges de couture avant la coupe. Cours en ligne bientôt disponible.',
    image: '/cours-patron.jpg', imageAlt: 'Coupons blanc, rose et bordeaux. La fiche indique les repères à vérifier avant la coupe, du droit-fil aux marges de couture.', price: 24, href: '/cours/patron',
    topics: [
      'Repérer la flèche du droit-fil et les crans qui aident à assembler les pièces.',
      'Vérifier si les marges de couture sont comprises ou si vous devez les ajouter.',
      'Disposer les pièces sur le tissu et vérifier leur sens avant de couper.',
    ],
    exercise: {
      title: 'Vérifier le droit-fil sans couper',
      instructions: 'Repérez la lisière, le bord fini du tissu qui court sur toute sa longueur. Posez le patron sur le tissu et mesurez la distance entre chaque extrémité de la flèche du droit-fil et cette même lisière. Faites pivoter le papier jusqu’à obtenir deux mesures identiques. La flèche est alors parallèle à la lisière.',
    },
    reading: [
      { href: '/cours/tissu', label: 'Choisir son tissu', detail: 'Comparez le tombé de vos chutes avant de reporter les pièces.' },
      { href: 'https://www.petitcitron.com/articles/patrons-de-couture-avec-marges-de-couture-ou-sans/', label: 'Les marges de couture chez Petit Citron', detail: 'Comparez les patrons avec et sans marges pour éviter de les ajouter deux fois.' },
    ],
  },
]
