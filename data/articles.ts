export interface Article {
  id: string
  title: string
  carouselTitle: string
  seoDescription: string
  excerpt: string
  category: string
  image: string
  imageAlt: string
  sections: readonly { title: string; paragraphs?: readonly string[]; steps?: readonly string[] }[]
  reading: readonly { label: string; href: string; detail: string }[]
}

export const articles: readonly Article[] = [
  {
    id: 'chouchou',
    title: 'Comment coudre un chouchou en tissu ?',
    carouselTitle: 'Coudre un chouchou',
    seoDescription: 'Couds ton premier chouchou avec une chute de coton de 50 × 10 cm. Apprends à ajuster l’élastique et à fermer le tube à petits points invisibles.',
    excerpt: 'Matériel : chute de tissu, élastique et fil. Gestes travaillés : couture droite, retournement et fermeture.',
    category: 'Débutant',
    image: '/blog-chouchou.jpg',
    imageAlt: 'Affiche : réaliser un chouchou en tissu',
    sections: [
      {
        title: 'Quelles dimensions pour un chouchou ?',
        paragraphs: [
          'Découpe un rectangle de 50 × 10 cm dans une chute de coton souple, lavée et repassée. Les marges de couture sont comprises. Une fois la bande pliée en deux et cousue à 1 cm du bord, ton chouchou fera environ 4 cm de large.',
          'Prévois une règle, une craie, du fil assorti, une aiguille à main, des ciseaux, des épingles, une pince et une épingle à nourrice. Pour un premier essai, choisis un élastique plat de 5 à 8 mm de large.',
        ],
      },
      {
        title: 'Ajuste l’élastique avant de le couper',
        paragraphs: [
          'Forme une boucle en ramenant le bout de l’élastique sur la bande, à environ 18,5 cm du départ. Tiens la jonction entre tes doigts et compare la boucle à un élastique à cheveux que tu trouves confortable.',
          'Étire les deux boucles ensemble. Si la tienne résiste trop, agrandis-la un peu. Si elle est trop lâche, raccourcis-la. Marque le point de rencontre et coupe 1,5 cm plus loin pour pouvoir assembler les deux bouts. Avec une boucle de 18,5 cm, tu couperas donc 20 cm d’élastique.',
        ],
      },
      {
        title: 'Du rectangle de coton au chouchou',
        steps: [
          'Plie le rectangle dans la longueur, les faces imprimées l’une contre l’autre. Aligne et épingle les deux bords de 50 cm.',
          'Couds au point droit à 1 cm du bord en laissant les deux petits côtés ouverts. À la machine, guide le bord du tissu le long du repère de la plaque et retire chaque épingle avant le passage de l’aiguille.',
          'Fixe l’épingle à nourrice près d’une ouverture, sur une seule épaisseur. Referme-la et fais-la cheminer dans le tube pour retourner le tissu sur l’endroit.',
          'Accroche maintenant l’épingle à un bout de l’élastique. Maintiens l’autre bout à l’entrée du tube avec une pince et fais passer l’épingle jusqu’à l’autre ouverture.',
          'Retire l’épingle et la pince en tenant les deux bouts. Vérifie que l’élastique reste à plat, superpose les extrémités sur 1,5 cm et assemble-les à la main avec plusieurs rangées de petits points arrière.',
        ],
      },
      {
        title: 'Comment fermer le chouchou sans laisser de trou ?',
        paragraphs: [
          'Repousse les fronces de l’autre côté du chouchou. Rentre 1 cm de tissu à l’intérieur d’une ouverture et glisse l’autre extrémité du tube dans ce revers sur environ 1,5 cm. Aligne les coutures pour éviter de vriller le chouchou.',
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
    title: 'Quel matériel de couture pour débuter ?',
    carouselTitle: 'Les indispensables pour débuter',
    seoDescription: 'Prépare ta première trousse de couture. Découvre quels outils acheter, quels tissus réutiliser et comment tester le marquage avant de couper.',
    excerpt: 'Des ciseaux, du fil et quelques épingles… Que peux-tu récupérer chez toi et quels achats peuvent attendre ton prochain projet ?',
    category: 'Matériel',
    image: '/blog-materiel.jpg',
    imageAlt: 'Affiche : les outils essentiels pour la couture',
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
        paragraphs: ['Pars de la liste de fournitures de ton projet et complète seulement ce qui te manque. Pour un petit accessoire en coton, voici comment choisir.'],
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
          'Tu prépares ta première séance à Seraing ? Demande à l’atelier ce qu’il faut apporter pour le projet choisi avant d’acheter une machine ou un coffret complet.',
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
