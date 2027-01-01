const carre = { width: 1254, height: 1254 }
const portrait = { width: 1024, height: 1536 }

export const coupes = [
  {
    titre: 'La veste nouée',
    src: '/atelier/kimono/silhouette.webp',
    ...carre,
    alt: 'Veste kimono rose à motifs cachemire, à larges manches et longue ceinture nouée.',
    detail: 'La ceinture se fond dans le motif et retient les deux pans croisés.',
  },
  {
    titre: 'Le kimono long',
    src: '/atelier/kimono/longue.webp',
    ...portrait,
    alt: 'Kimono long ouvert à grands motifs indigo, ocre et rouges.',
    detail: 'Une bande rayée de noir et de blanc souligne l’ouverture jusqu’à l’ourlet.',
  },
  {
    titre: 'La veste droite',
    src: '/atelier/kimono/palmiers.webp',
    ...carre,
    alt: 'Veste à mi-cuisse, vue de dos, avec des palmiers dans un cadre rose et vert sauge.',
    detail: 'La coupe laisse tout le dos libre pour centrer le dessin des palmiers.',
  },
  {
    titre: 'Le manteau',
    src: '/atelier/kimono/manteau.webp',
    ...carre,
    alt: 'Deux manteaux kimono aux manches évasées, l’un à chevrons, l’autre à carreaux.',
    detail: 'Deux étoffes pour une même coupe. Chevrons serrés ou grands carreaux ?',
  },
  {
    titre: 'La robe drapée',
    src: '/atelier/kimono/robe.webp',
    ...portrait,
    alt: 'Robe longue bleu glacier, froncée à la taille, aux manches kimono très amples.',
    detail: 'Le satin se resserre à la taille et retombe en longs plis de chaque côté.',
  },
]
