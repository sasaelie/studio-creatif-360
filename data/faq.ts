import { site } from './site'

export const frequentlyAskedQuestions = [
  { question: 'Faut-il savoir coudre pour s’inscrire ?', answer: 'Non. Nos cours de couture sont conçus pour les débutants, enfants et adultes.' },
  { question: 'Combien de personnes par cours ?', answer: `${site.groupCapacity} participants maximum par séance, pour un accompagnement de près.` },
  { question: 'Où ont lieu les cours ?', answer: `${site.address[0]}, à ${site.address[1]}, en Belgique.` },
  { question: 'Combien coûte un cours de couture ?', answer: `Le tarif habituel est de ${site.workshopFee.child} € pour ${site.workshopHours.child} h pour les enfants et de ${site.workshopFee.adult} € pour ${site.workshopHours.adult} h pour les adultes. Chaque séance précise sa durée et son prix. Consultez les séances disponibles pour choisir une date.` },
  { question: 'Peut-on suivre les cours en ligne ?', answer: 'Les cours en ligne seront bientôt disponibles. Vous pouvez déjà consulter le programme de chaque cours.' },
] as const
