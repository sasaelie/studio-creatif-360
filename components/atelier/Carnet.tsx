import styles from './Papeterie.module.css'

function Fleur() {
  return <g fill="#ef97af" stroke="#382944" strokeWidth="1.5">
    <path d="M0 -7C-12 -26 12 -27 5 -8C22 -20 27 4 9 2C26 14 4 27 2 10C-6 28 -23 10 -8 4C-28 1 -14 -19 0 -7Z" />
    <circle cx="1" cy="1" r="5.2" fill="#ffda85" />
  </g>
}

export default function Carnet() {
  return <span data-carnet="" className={styles.art} aria-hidden="true">
    <svg viewBox="0 0 174 114">
      <path d="m15 50-7-2m10-6-5-7m11 1-2-9" stroke="#b75b76" strokeWidth="2.1" />
      <path d="M143 88q5 0 5-6 1 6 6 6-5 0-6 6 0-6-5-6Z" fill="#fac976" stroke="#b47b23" />
      <circle cx="116" cy="9" r="3" stroke="none" fill="#baa7d7" />
    </svg>
    <span className={styles.book}>
      <svg viewBox="0 0 174 114">
        <rect x="36" y="13" width="74" height="88" rx="8" fill="#bf708a" />
        <rect x="37" y="89" width="70" height="10" rx="4" fill="#fffbf6" />
        <path d="M43 96H106M50 93H102" stroke="#a5888d" strokeWidth="1" />
        <path d="M56 96v12l6-3 5 4V96" fill="#98cbbd" />
        <path d="M41 12H101Q108 12 108 19V90H41Z" fill="#fffbf3" />
        <g transform="translate(75 44)"><Fleur /></g>
        <path d="M57 71H93M57 78H85" stroke="#bb7d98" strokeWidth="2.5" />
      </svg>
      <svg className={styles.leaf} viewBox="0 0 174 114">
        <path d="M41 12H101Q108 12 108 19V90H41Z" fill="#fffbf3" />
        <path d="M54 31Q68 28 93 31M54 40H93M54 49H90M54 58H74" stroke="#937f9d" strokeWidth="2.6" />
        <path d="M77 72C66 61 54 75 77 84C100 75 88 61 77 72Z" fill="#ef97af" />
      </svg>
      <span className={styles.cover}>
        <svg viewBox="0 0 174 114">
          <path d="M42 9H105Q110 9 110 15V90H41Q36 90 36 96V16Q36 9 42 9Z" fill="#f1a4b9" />
          <path d="M46 9V90M50 14V85" stroke="#a44971" strokeWidth="1.1" />
          <ellipse cx="78" cy="49" rx="22.5" ry="25.5" fill="#fff7ea" />
          <g transform="translate(78 49) scale(.92)"><g className={styles.flower}><Fleur /></g></g>
        </svg>
        <svg className={styles.lining} viewBox="0 0 174 114">
          <rect x="37" y="9" width="73" height="82" rx="5" fill="#e893ad" />
          <rect x="42" y="14" width="63" height="72" rx="2" fill="#fff6ec" />
        </svg>
      </span>
    </span>
    <svg className={styles.pencil} viewBox="0 0 174 114">
      <g transform="rotate(22 131 57)">
        <path d="M126 18h10v68l-5 13-5-13Z" fill="#ffce76" />
        <path d="M126 86h10l-5 13z" fill="#fff2de" />
        <path d="M129 94h4l-2 5Z" fill="#342e50" />
        <path d="M126 27h10v5h-10z" fill="#bfded9" />
        <path d="M126 27v-6q0-5 5-5t5 5v6Z" fill="#f2a0a9" />
        <path d="M131 33v50" stroke="#ca7e42" />
      </g>
    </svg>
  </span>
}
