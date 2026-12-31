import type { StaticImageData } from 'next/image'
import mission from '@/public/mission-image.jpg'
import machine from '@/public/cours-machine.jpg'
import tissu from '@/public/cours-tissu.jpg'
import patron from '@/public/cours-patron.jpg'
import chouchou from '@/public/blog-chouchou.jpg'
import materiel from '@/public/blog-materiel.jpg'
import signature from '@/public/hero-image.jpg'

// Les imports fournissent les proportions réelles et réservent la place avant chargement.
export const illustrationAssets: Readonly<Record<string, StaticImageData | undefined>> = {
  '/atelier/atelier.svg': { src: '/atelier/atelier.svg', width: 800, height: 1000 },
  '/atelier/machine.svg': { src: '/atelier/machine.svg', width: 800, height: 960 },
  '/atelier/chouchou.svg': { src: '/atelier/chouchou.svg', width: 800, height: 1000 },
  '/atelier/tissu.svg': { src: '/atelier/tissu.svg', width: 800, height: 1000 },
  '/atelier/materiel.svg': { src: '/atelier/materiel.svg', width: 800, height: 1000 },
  '/mission-image.jpg': mission,
  '/cours-machine.jpg': machine,
  '/cours-tissu.jpg': tissu,
  '/cours-patron.jpg': patron,
  '/blog-chouchou.jpg': chouchou,
  '/blog-materiel.jpg': materiel,
  '/hero-image.jpg': signature,
}
