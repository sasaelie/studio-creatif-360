import styles from './Bento.module.css'

export function Patron() {
  return <svg className={styles.illustration} aria-hidden="true" focusable="false" viewBox="0 0 130 87">
    <g transform="rotate(-9 64 46)">
      <path d="M22 13H78L94 28V73H22Z" fill="#ed99ae" />
      <path d="M23 10H78L94 26V69H23Z" />
      <path d="M78 10V26H94" fill="#e1d7f0" />
      <path d="M32 20H68V59H32Z" strokeDasharray="3 3" fill="#fbe8ed" strokeWidth="1.2" />
      <path d="M50 28V51M47 31L50 28L53 31M47 48L50 51L53 48" fill="none" strokeWidth="1.2" />
      <g data-decoupe="">
        <path d="M99 19L69 63L90 46Z" fill="#d1cde3" />
        <path d="M111 41L69 63L87 43Z" fill="#e7e4f1" />
        <circle cx="87" cy="45" r="2" fill="#f0c66c" />
        <path d="M92 36C86 28 92 14 100 15C114 17 102 37 92 36ZM97 41C108 28 121 34 117 43C113 50 99 48 97 41Z" fill="#ed93ac" />
        <ellipse cx="97.5" cy="25" rx="4" ry="6" transform="rotate(28 98 25)" />
        <ellipse cx="108" cy="41" rx="6" ry="3.5" transform="rotate(-12 108 41)" />
      </g>
    </g>
    <path d="M12 26L7 24M16 19L13 14M104 64L108 68" stroke="#a84467" />
  </svg>
}

export function Puzzle() {
  return <svg className={styles.illustration} aria-hidden="true" focusable="false" viewBox="0 0 130 87">
    <g transform="rotate(6 65 43)">
      <path d="M27 40V18Q27 12 33 12H56V22A7 7 0 1 1 56 33V43H47A7 7 0 1 0 36 43H27Z" fill="#dccce8" />
      <path d="M27 43H36A7 7 0 1 1 47 43H56V53A7 7 0 1 0 56 64V74H33Q27 74 27 68Z" fill="#f6e1d4" />
      <path d="M56 43H66A7 7 0 1 0 77 43H87V68Q87 74 81 74H56V64A7 7 0 1 1 56 53Z" fill="#badbd2" />
    </g>
    <path d="M83 5H108Q113 5 113 10V35H104A7 7 0 1 1 93 35H83V26A7 7 0 1 0 83 15Z" transform="rotate(18 96 24)" fill="#e6afc6" />
    <path d="M63 7L67 12M69 4L71 9M113 56L119 55" strokeWidth="1.35" />
  </svg>
}
