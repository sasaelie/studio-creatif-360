import styles from './Bento.module.css'

export default function AppareilPhoto() {
  return <svg className={styles.illustration} data-photo="" aria-hidden="true" focusable="false" viewBox="0 0 130 87">
    <g transform="rotate(6 65 46)">
      <path d="M32 26V18H45V27M47 29L54 13H80L87 29Z" fill="#c8b8e3" />
      <rect x="20" y="24" width="92" height="52" rx="10" />
      <path d="M20 39H112V63H20Z" fill="#c8b8e3" />
      <circle cx="66" cy="50" r="21" />
      <circle cx="66" cy="50" r="16" fill="#acd1c2" />
      <circle cx="60" cy="44" r="4" />
      <circle cx="98" cy="32" r="3" fill="#ec91a9" />
    </g>
  </svg>
}
