// Le dessin est coté en millimètres depuis le coin inférieur gauche de la feuille.
const pt = (mm: number) => Number((mm * 72 / 25.4).toFixed(3))
const ink = '0.16 0.15 0.22'
const rose = '0.65 0.20 0.36'

// Les fontes PDF utilisent WinAnsi. Les échappements octaux gardent le fichier
// en ASCII, donc la longueur du flux et les positions de la table xref en octets.
function pdfText(value: string) {
  return value.replace(/[()\\]|[^ -~]/g, char => {
    const byte = char === '’' ? 146 : char.charCodeAt(0)
    if (byte > 255) throw new Error('Caractère non pris en charge dans le patron')
    return '\\' + byte.toString(8).padStart(3, '0')
  })
}

function drawing(host: string) {
  const marks: string[] = []
  function label(x: number, y: number, text: string, size = 10, font = 'Sans', color = ink, vertical = false) {
    const direction = vertical ? '0 1 -1 0' : '1 0 0 1'
    marks.push(`BT ${color} rg /${font} ${size} Tf ${direction} ${pt(x)} ${pt(y)} Tm (${pdfText(text)}) Tj ET`)
  }
  function line(x: number, y: number, endX: number, endY: number) {
    marks.push(`${pt(x)} ${pt(y)} m ${pt(endX)} ${pt(endY)} l S`)
  }
  function rectangle(x: number, y: number, width: number, height: number) {
    marks.push(`${pt(x)} ${pt(y)} ${pt(width)} ${pt(height)} re S`)
  }

  // Le pli est le petit côté gauche. Seuls les deux grands côtés sont piqués.
  marks.push(`${ink} RG 0.85 w`)
  rectangle(23.5, 90, 250, 100)
  marks.push(`${rose} RG 0.7 w [6 4] 0 d`)
  line(23.5, 100, 273.5, 100)
  line(23.5, 180, 273.5, 180)
  marks.push('[] 0 d 2 w')
  line(23.5, 90, 23.5, 190)
  marks.push('1 w')
  line(35, 106, 35, 174)
  for (const y of [106, 174]) {
    line(24, y, 35, y)
    line(24, y, 27, y + 1.5)
    line(24, y, 27, y - 1.5)
  }
  label(32, 113, 'PLI DU TISSU   ·   NE PAS COUPER', 9, 'Bold', rose, true)
  label(130, 164, 'STUDIOCREATIF360', 11, 'Bold', rose)
  label(116, 145, 'Le chouchou', 38, 'Serif')
  label(126, 133, 'Coupe une fois au pli', 12, 'Bold')
  label(102, 122, 'Patron de 25 × 10 cm   ·   Bande dépliée de 50 × 10 cm', 11)
  label(111, 106, 'Lignes de couture à 1 cm du bord   ·   Marges incluses', 9, 'Sans', rose)

  // Les explications restent sur la chute de papier après la découpe.
  marks.push(`${ink} RG 0.8 w`)
  rectangle(23.5, 22, 50, 50)
  label(37, 49, '5 × 5 cm', 17, 'Serif')
  label(33, 41, 'Carré de contrôle', 10, 'Bold')
  label(83, 66, '1. Imprime à 100 %', 17, 'Serif', rose)
  label(145, 66, '2. Coupe au pli', 17, 'Serif', rose)
  label(211, 66, '3. Couds le tube', 17, 'Serif', rose)
  const instructions = [
    { x: 83, lines: [
      'Choisis le format A4 paysage',
      'et la taille réelle. Mesure les',
      'côtés du carré. Si tu ne lis pas',
      '5 cm dans les deux sens,',
      'désactive l’ajustement à la',
      'page et imprime à nouveau.',
    ] },
    { x: 145, lines: [
      'Découpe le rectangle en papier.',
      'Plie le coton en deux pour réunir',
      'les petits côtés. Aligne le bord',
      'fléché du patron sur le pli. Épingle',
      'et coupe les deux épaisseurs sur',
      'les trois autres côtés.',
    ] },
    { x: 211, lines: [
      'Déplie la bande, puis plie-la dans',
      'la longueur, endroit contre endroit.',
      'Couds les longs bords ensemble à',
      '1 cm du bord. Retourne le tube et',
      'glisse l’élastique à l’intérieur avant',
      'd’assembler les extrémités.',
    ] },
  ]
  for (const { x, lines } of instructions) {
    lines.forEach((text, i) => label(x, 56 - i * 5, text))
  }
  label(83, 20, 'StudioCreatif360   /   Atelier couture', 9, 'Bold', rose)
  label(145, 20, `Retrouve le pas à pas sur ${host}/blog/chouchou`, 9)
  return marks.join('\n') + '\n'
}

export function patronChouchou(origin: string) {
  const stream = drawing(new URL(origin).host)
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R /Lang (fr-BE) /ViewerPreferences << /PrintScaling /None >> >>',
    '<< /Type /Pages /Count 1 /Kids [3 0 R] >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pt(297)} ${pt(210)}]
       /Resources << /Font << /Sans 4 0 R /Bold 5 0 R /Serif 6 0 R >> >> /Contents 7 0 R >>`,
    ...['Helvetica', 'Helvetica-Bold', 'Times-Italic'].map(font =>
      `<< /Type /Font /Subtype /Type1 /BaseFont /${font} /Encoding /WinAnsiEncoding >>`),
    `<< /Length ${stream.length} >>\nstream\n${stream}endstream`,
    '<< /Title (Le chouchou - Patron de couture A4) /Author (StudioCreatif360) >>',
  ]
  let pdf = '%PDF-1.6\n'
  const offsets = ['0000000000 65535 f ']
  objects.forEach((object, i) => {
    offsets.push(String(pdf.length).padStart(10, '0') + ' 00000 n ')
    pdf += `${i + 1} 0 obj\n${object}\nendobj\n`
  })
  const start = pdf.length
  pdf += `xref\n0 ${offsets.length}\n${offsets.join('\n')}\n`
  pdf += `trailer\n<< /Size ${offsets.length} /Root 1 0 R /Info 8 0 R >>\nstartxref\n${start}\n%%EOF\n`
  return new TextEncoder().encode(pdf)
}
