import { firstSewingLesson, site } from './site'

export const frequentlyAskedQuestions = [
  { question: 'Faut-il savoir coudre pour s’inscrire ?', answer: 'Non. Les enfants et les adultes peuvent faire leurs premiers points à la machine dans nos groupes pour débutants.' },
  { question: 'Combien de personnes par cours ?', answer: `${site.groupCapacity} participants maximum par séance, pour un accompagnement de près.` },
  { question: 'Où ont lieu les cours ?', answer: `${site.address[0]}, à ${site.address[1]}, en Belgique.` },
  { question: 'Combien coûte un cours de couture ?', answer: `La séance pour débutants coûte ${site.workshopFee.child} € pour les enfants (${site.workshopHours.child} h) et ${site.workshopFee.adult} € pour les adultes (${site.workshopHours.adult} h). Pour les autres cours, le tarif figure sur la fiche de chaque atelier.` },
  { question: 'Que faut-il apporter au premier cours de couture ?', answer: firstSewingLesson },
  { question: 'Peut-on suivre les cours en ligne ?', answer: 'Les cours en ligne seront bientôt disponibles. Vous pouvez déjà consulter le programme de chaque cours.' },
] as const
