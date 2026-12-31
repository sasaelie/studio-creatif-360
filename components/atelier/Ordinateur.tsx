import styles from './Papeterie.module.css'

export default function Ordinateur() {
  return <span data-ordinateur="" className={styles.art} aria-hidden="true">
    <svg viewBox="0 0 174 114">
      <path d="M28 89V27q0-8 8-8h100q8 0 8 8v62z" fill="#afa9dc" />
      <rect x="35" y="26" width="102" height="56" rx="3" fill="#fffbf7" />
      <path d="M16 88h140q-2 11-13 11H29Q18 99 16 88Z" fill="#d3cdf0" />
      <path d="M71 88q0 5 4 5h22q4 0 4-5" fill="#aba5ce" />
      <path className={styles.thread} d="M127 53C125 68 107 52 109 45S126 52 108 55Q95 58 83 54" stroke="#a84568" />
      <g className={styles.spool}>
        <g transform="translate(83 54)">
          <g className={styles.rock}>
            <rect x="-15" y="-17" width="30" height="34" fill="#f2a4bb" />
            <rect x="-20" y="-21" width="40" height="6" rx="2" fill="#f8d08a" />
            <rect x="-20" y="16" width="40" height="6" rx="2" fill="#f8d08a" />
            <path d="M-14-10 14-7-14-3 14 1-14 3 14 8-14 12" stroke="#a84568" />
          </g>
        </g>
      </g>
      <path d="m150 39 5-6m0 14 8-2M147 27l1-8" stroke="#b26995" strokeWidth="2.2" />
      <path d="M11 68q5 0 6-7 0 7 6 7-6 0-6 6-1-6-6-6Z" fill="#fac976" stroke="#b47b23" />
      <circle cx="22" cy="23" r="3.3" stroke="none" fill="#9ccbbd" />
    </svg>
  </span>
}
