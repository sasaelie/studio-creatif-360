export interface Article {
  id: string
  title: string
  lead: string
  emphasis: string
  carouselTitle: string
  seoDescription: string
  excerpt: string
  introduction: string
  category: string
  image: string
  imageAlt: string
  sections: readonly {
    title: string
    paragraphs?: readonly string[]
    steps?: readonly string[]
    pattern?: { href: string; label: string }
  }[]
  reading: readonly { label: string; href: string; detail: string }[]
}

function articleTitle(lead: string, emphasis: string) {
  return { lead, emphasis, title: `${lead} ${emphasis}` }
}

export const articles: readonly Article[] = [
  {
    id: 'chouchou',
    ...articleTitle('Comment coudre', 'un chouchou en tissu ?'),
    carouselTitle: 'Coudre un chouchou',
    seoDescription: 'Couds ton premier chouchou avec une chute de coton de 50 × 10 cm. Apprends à ajuster l’élastique et à fermer le tube à petits points invisibles.',
    excerpt: 'Matériel : chute de tissu, élastique et fil. Gestes travaillés : couture droite, retournement et fermeture.',
    introduction: 'Une bande de coton de 50 × 10 cm suffit pour coudre ton premier chouchou. Garde ton élastique à cheveux préféré sous la main, il te servira de modèle.',
    category: 'Premier projet',
    image: '/blog-chouchou.jpg',
    imageAlt: 'Un chouchou en velours rouge, un des petits accessoires proposés par le studio pour un premier projet.',
    sections: [
      {
        title: 'Coupe une bande de 50 × 10 cm',
        paragraphs: [
          'Prépare tes ciseaux, du fil assorti, une aiguille à main, des épingles et une pince. Prends aussi un élastique plat de 5 à 8 mm de large et une épingle à nourrice pour le glisser dans le tissu.',
          'Lave et repasse ta chute de coton souple. Tu peux tracer le rectangle à la règle et à la craie, puis le découper. Les marges sont comprises. Avec une couture à 1 cm du bord, ton chouchou fera environ 4 cm de large.',
          'Si tu utilises le patron à imprimer, plie le tissu en deux. Pose le petit côté fléché du gabarit de 25 × 10 cm sur le pli. Coupe les trois autres côtés, puis déplie ta bande.',
        ],
        pattern: { href: '/patron-gratuit', label: 'Voir le patron gratuit du chouchou (A4)' },
      },
      {
        title: 'Ajuste l’élastique avant de le couper',
        paragraphs: [
          'Mesure 18,5 cm sur l’élastique plat. Ramène le bout de l’élastique sur ce repère pour former une boucle. Pince la jonction entre deux doigts et compare cette boucle à ton élastique à cheveux.',
          'Étire les deux boucles ensemble. Si la tienne résiste trop, agrandis-la un peu. Si elle est trop lâche, raccourcis-la. Marque le point de rencontre et coupe 1,5 cm plus loin pour pouvoir superposer les deux bouts. Pour une boucle de 18,5 cm, coupe donc 20 cm d’élastique.',
        ],
      },
      {
        title: 'Couds le tube et passe l’élastique',
        steps: [
          'Plie le rectangle dans la longueur, les faces imprimées l’une contre l’autre. Aligne et épingle les deux bords de 50 cm.',
          'Couds au point droit à 1 cm du bord en laissant les deux petits côtés ouverts. À la machine, guide le bord du tissu le long du repère de la plaque et retire chaque épingle avant le passage de l’aiguille.',
          'Fixe l’épingle à nourrice près d’une ouverture, sur une seule épaisseur. Referme-la et pousse-la dans le tube. Fronce le tissu sur l’épingle, puis fais glisser les plis derrière elle. Continue jusqu’à ce que le tube soit retourné sur l’endroit.',
          'Accroche maintenant l’épingle à un bout de l’élastique. Maintiens l’autre bout à l’entrée du tube avec une pince et fais passer l’épingle jusqu’à l’autre ouverture.',
          'Retire l’épingle et la pince en tenant les deux bouts. Vérifie que l’élastique reste à plat, superpose les extrémités sur 1,5 cm et assemble-les à la main avec plusieurs rangées de petits points arrière.',
        ],
      },
      {
        title: 'Ferme le chouchou à petits points invisibles',
        paragraphs: [
          'Repousse les fronces de l’autre côté du chouchou. Rentre 1 cm de tissu à l’intérieur d’une ouverture et glisse l’autre extrémité du tube dans ce revers sur environ 1,5 cm. Aligne les coutures pour éviter de vriller le chouchou.',
          'Avec ton aiguille, prends quelques fils dans le pli, puis juste en face sur le tissu glissé dessous. Fais le tour complet de la jonction en tournant le tube entre tes doigts. Laisse l’élastique libre et vérifie aussi le dessous avant de nouer le fil.',
          'Étire doucement le chouchou. Si un petit espace s’ouvre près de la couture, rapproche les deux bords avec quelques points supplémentaires, puis répartis les fronces.',
        ],
      },
    ],
    reading: [
      { label: 'Le matériel de couture pour débuter', href: '/blog/materiel', detail: 'Fais le tri dans ta boîte à couture avant tes premiers achats.' },
      { label: 'Choisir son tissu', href: '/cours/tissu', detail: 'Le cours en ligne en préparation explique comment évaluer l’épaisseur et le tombé d’un tissu.' },
      { label: 'La couture invisible à la main avec Les Lubies de Louise', href: 'https://leslubiesdelouise.com/2020/05/24/couture-invisible-a-la-main-technique-pour-les-doublures/', detail: 'Louise montre sur une doublure le geste que tu peux reprendre pour fermer ton chouchou.' },
    ],
  },
  {
    id: 'materiel',
    ...articleTitle('Quel matériel de couture', 'pour débuter ?'),
    carouselTitle: 'Les indispensables pour débuter',
    seoDescription: 'Prépare ta première trousse de couture. Découvre quels outils acheter, quels tissus réutiliser et comment tester le marquage avant de couper.',
    excerpt: 'Une règle d’écolier peut encore servir. Et les ciseaux de bureau ? Garde-les pour le papier. Fais le tour des tiroirs avant de compléter ta trousse.',
    introduction: 'Pour coudre un petit accessoire en coton chez toi, commence par réunir des ciseaux à tissu, du fil, une aiguille et quelques épingles. Un coup d’œil dans les tiroirs peut t’éviter bien des achats.',
    category: 'Conseils de l’atelier',
    image: '/blog-materiel.jpg',
    imageAlt: 'Ciseaux, mètre ruban, pinces et découd-vite sur la table de coupe. Le studio conseille de compléter sa trousse au fil des projets.',
    sections: [
      {
        title: 'Ce que tu peux réutiliser chez toi',
        paragraphs: [
          'Une vieille taie d’oreiller en coton peut te donner de quoi coudre plusieurs chouchous. Regarde le tissu à la lumière et garde les parties où le tissage est encore régulier. Évite les zones amincies près des coutures.',
          'Une règle d’écolier suffit pour tracer un rectangle. Garde tes ciseaux de bureau pour les patrons en papier et une petite boîte à couvercle pour les épingles.',
        ],
      },
      {
        title: 'Les premiers achats pour ta trousse de couture',
        paragraphs: ['Garde la liste des fournitures de ton projet sous les yeux et complète seulement ce qui te manque.'],
        steps: [
          'Pour couper, cherche des ciseaux confortables qui tranchent le tissu jusqu’à la pointe. Noue un ruban à la poignée pour que toute la famille reconnaisse la paire réservée au tissu.',
          'Pour maintenir les pièces, quelques épingles fines suffisent. Si elles accrochent les fils de ta chute, mets-les de côté. Les pinces sont pratiques sur les épaisseurs.',
          'Pour assembler, prends une bobine de fil assorti et une aiguille à main pour les finitions. À la machine, vérifie dans la notice le type d’aiguille compatible, puis choisis sa taille selon l’épaisseur du tissu.',
          'Pour tracer et corriger, prévois une craie de tailleur ou un feutre effaçable et un découd-vite. Ce petit outil te permet de défaire quelques points en gardant le tissu intact.',
        ],
      },
      {
        title: 'Le test à faire sur une chute',
        steps: [
          'Trace un trait sur l’envers du tissu. Efface-le selon les indications du fabricant avant de repasser, car la chaleur peut fixer certaines marques.',
          'Laisse sécher si tu as utilisé de l’eau. Examine les deux faces à la lumière du jour. Si une auréole subsiste, change d’outil de marquage.',
          'Plie la chute pour reproduire le nombre d’épaisseurs de ton projet et couds une ligne droite. Si des boucles apparaissent sous le tissu, vérifie d’abord l’enfilage du fil supérieur, pied-de-biche relevé, avant de modifier la tension.',
        ],
      },
      {
        title: 'Les achats qui peuvent attendre',
        paragraphs: [
          'Un cutter rotatif et son tapis deviennent utiles quand tu découpes beaucoup de pièces identiques. Pour quelques rectangles, commence avec tes ciseaux. Le mètre ruban te servira surtout pour prendre des mesures sur le corps ou suivre un arrondi.',
          'Tu débutes en couture ? Pour ton premier cours au Studio, tu n’as rien à apporter. On met tout le matériel à ta disposition, même une machine à coudre.',
        ],
      },
    ],
    reading: [
      { label: 'Coudre un chouchou en tissu', href: '/blog/chouchou', detail: 'Mets ta trousse à l’essai sur une bande de coton de 50 × 10 cm.' },
      { label: 'Connaître sa machine à coudre', href: '/cours/machine', detail: 'Le cours en ligne en préparation aborde la canette, l’enfilage et les premiers réglages.' },
      { label: 'Le guide du matériel de L’Atelier des Gourdes', href: 'https://latelierdesgourdes.fr/quel-materiel-pour-se-mettre-a-la-couture/', detail: 'Compare en images les outils de coupe et leurs usages.' },
      { label: 'Le sac en jean de Zoé chez Intradel (PDF)', href: 'https://www.intradel.be/files/library/ZD/Textile/Tutos-totebag/Tutoriel-totebag-Victoria.pdf', detail: 'Pour un projet de réemploi plus avancé, assemble des carrés de jean usé et des chutes de tissu.' },
    ],
  },
]
