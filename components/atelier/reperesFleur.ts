export type Repere = { x: number; y: number; echelle: number }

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
  const agenda = boite('#reserver')
  const carnet = boite('#blog')
  const bento = boite('#activites')
  const dates = boite('#programme')
  const seances = boite('#programme [data-seances]')
  const dessin = boite('#dessin [data-scene]')
  const flocage = boite('#flocage [data-scene]')
  const tissu = boite('#mission [data-scene]')
  const largeur = cadre.width
  const marge = Math.min(largeur * .035, taille * .72)
  const droite = largeur - marge
  const mobile = dessin.w > largeur * .5
  const points: Repere[] = []
  function poser(x: number, y: number, echelle = 1) {
    points.push({ x, y, echelle })
  }

  poser(depart.x + depart.w / 2, depart.y + depart.h / 2, depart.w / taille)
  if (table.x < largeur * .5) {
    // Contourner les visages puis longer le texte dans la marge.
    poser(table.x * .58, table.y + table.h * .92, .86)
    poser(droite, table.y + table.h + 9, .62)
    poser(droite, couture.y - 6, .62)
  } else {
    poser(table.x + table.w * .06, table.y + table.h * .9, .85)
    poser(couture.x + couture.w * .81, couture.y, .8)
  }
  const uneColonne = agenda.w > bento.w * .8
  if (uneColonne) {
    poser(droite, bento.y + bento.h, .55)
  } else {
    poser(couture.x + couture.w * .86, couture.y + couture.h * .57, .7)
    poser(couture.x + couture.w * .72, couture.y + couture.h, 1)
    if (carnet.y > agenda.y + agenda.h) {
      poser(agenda.x + agenda.w * .77, agenda.y + agenda.h * .22, .82)
      poser(largeur / 2, agenda.y + agenda.h * .52, .57)
      poser(largeur / 2, carnet.y, .57)
    }
    poser(carnet.x + carnet.w * .52, carnet.y + carnet.h * .26, .76)
    poser(largeur / 2, carnet.y + carnet.h * .53, .58)
    poser(largeur / 2, bento.y + bento.h + 2, .58)
  }
  // Le calendrier peut grandir quand on ouvre un formulaire de réservation.
  const cote = mobile ? marge : largeur - seances.x * .55
  poser(cote, dates.y + 24, mobile ? .56 : .84)
  poser(cote, dates.y + dates.h - 10, mobile ? .56 : .84)

  // Les coordonnées suivent les pétales dans chaque illustration d’origine.
  if (!mobile) poser(dessin.x + dessin.w * .08, dessin.y + dessin.h * .06, .84)
  poser(dessin.x + dessin.w * .075, dessin.y + dessin.h * .62, 1.05)
  poser(dessin.x + dessin.w * .585, dessin.y + dessin.h * .845, .77)
  poser(mobile ? droite : largeur / 2, dessin.y + dessin.h, mobile ? .6 : .88)
  poser(mobile ? droite : largeur / 2, flocage.y + flocage.h * .46, mobile ? .6 : 1)
  poser(flocage.x + flocage.w * .5, flocage.y + flocage.h * .69, .79)
  poser(mobile ? marge : flocage.x + flocage.w * .16, flocage.y + flocage.h * .88, mobile ? .57 : 1)
  poser(mobile ? marge : tissu.x + tissu.w * .04, tissu.y + tissu.h * .42, mobile ? .57 : 1)
  poser(tissu.x + tissu.w * .505, tissu.y + tissu.h * .74, .92)
  return points
}
