export type Repere = { x: number; y: number; echelle: number; profondeur: number }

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
  function poser(x: number, y: number, echelle: number, profondeur: number) {
    points.push({ x, y, echelle, profondeur })
  }

  poser(depart.x + depart.w / 2, depart.y + depart.h / 2, depart.w / taille, 0)
  if (table.x < largeur * .5) {
    // L’élan se fait dans le blanc à gauche, puis sous le fil, au-dessus du texte.
    const gauche = Math.max(taille * .68, table.x * .53)
    const droite = largeur - Math.min(largeur * .035, taille * .72)
    poser(gauche, table.y + table.h * .69, 1.24, 1)
    poser(gauche, table.y + table.h * .95, .82, .5)
    poser(droite, table.y + table.h + 7, .61, .15)
    poser(droite, couture.y - 6, .61, .12)
  } else {
    poser(table.x + table.w * .04, table.y + table.h * .76, 1.36, 1)
    poser(table.x + table.w * .53, table.y + table.h, 1.05, .72)
  }
  // Le bord du coupon reste fixe même quand l’illustration bascule en perspective.
  poser(couture.x + couture.w - Math.min(13, couture.w * .036), couture.y + 32, .78, .23)
  return points
}
