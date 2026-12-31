import styles from './Bento.module.css'

export default function Calendrier() {
  return <svg className={styles.illustration} data-calendrier="" aria-hidden="true" focusable="false" viewBox="0 0 130 87">
    <g transform="rotate(-7 63 48)">
      <rect x="25" y="15" rx="7" width="79" height="62" fill="#ec91a9" />
      <path d="M25 33H104V68Q104 74 97 74H32Q25 74 25 68Z" />
      <rect x="40" y="9" width="6" height="16" rx="3" />
      <rect x="83" y="9" width="6" height="16" rx="3" />
      <path d="M36 44H42M50 44H56M64 44H70M36 55H42M50 55H56M64 55H70M36 65H42M50 65H56M64 65H70"
        stroke="#857593" strokeWidth="1.15" />
      <g transform="translate(86 53) scale(.77)">
        <g className={styles.fleur}>
          <path d="M-5 -6C-13 -21 11 -22 5 -6C17 -17 24 6 8 3C22 14 0 22 1 8C-5 24 -22 9 -7 2C-26 7 -14 -16 -5 -6Z" fill="#ec91a9" />
          <circle r="4.3" fill="#f2bf6e" />
        </g>
      </g>
    </g>
    <path d="M110 10L115 5M115 18L121 17M13 46L9 42" stroke="#973657" strokeWidth="1.35" />
  </svg>
}
