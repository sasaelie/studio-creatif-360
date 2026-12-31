export type Repere = { instant: number; x: number; y: number; echelle: number; profondeur: number }

export function reperesFleur(accueil: HTMLElement, taille: number): Repere[] {
  const cadre = accueil.getBoundingClientRect()
  function boite(selecteur: string) {
    const rect = accueil.querySelector(selecteur)?.getBoundingClientRect()
    if (!rect?.width || !rect.height) throw new Error('Repère absent ou sans dimensions : ' + selecteur)
    return { x: rect.left - cadre.left, y: rect.top - cadre.top, w: rect.width, h: rect.height }
  }
  const depart = boite('[data-fleur-depart]')
  const table = boite('[data-table]')
  const couture = boite('#couture')
  const largeur = cadre.width
  const points: Repere[] = []
  function poser(instant: number, x: number, y: number, echelle: number, profondeur: number) {
    points.push({ instant, x, y, echelle, profondeur })
  }

  poser(0, depart.x + depart.w / 2, depart.y + depart.h / 2, depart.w / taille, 0)
  if (table.x < largeur * .5) {
    // Garder le sommet dans le blanc, à gauche du titre et des personnages.
    const gauche = Math.max(taille * .9, table.x * .58)
    const droite = largeur - Math.min(largeur * .035, taille * .72)
    poser(.21, gauche + taille * .3, table.y + table.h * .07, 1.52, 1)
    poser(.49, gauche, table.y + table.h * .94, .84, .43)
    poser(.77, droite, table.y + table.h + 6, .61, .13)
    poser(.91, droite, couture.y - 6, .61, .12)
  } else {
    poser(.17, table.x + table.w * .045, table.y + table.h * .19, 1.55, 1)
    poser(.5, table.x + table.w * .015, table.y + table.h * .8, 1.02, .54)
    poser(.75, table.x + table.w * .49, table.y + table.h, .94, .4)
  }
  // Le bord du coupon reste fixe même quand l’illustration bascule en perspective.
  poser(1, couture.x + couture.w - Math.min(13, couture.w * .036), couture.y + 32, .78, .23)
  return points
}
