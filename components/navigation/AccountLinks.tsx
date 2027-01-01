import Link from 'next/link'
import { KeyRound } from 'lucide-react'
import styles from './AccountLinks.module.css'

function Portrait() {
  return <svg className={styles.portrait} viewBox="0 0 40 40" width="36" height="36" fill="none"
    stroke="#433858" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="20" cy="20" r="17" fill="#fff9ee" />
    <circle cx="20" cy="15" r="6" fill="#f3b4c6" />
    <path d="M8 32a12.5 10 0 0 1 24 0q-12 11-24 0Z" fill="#b9ddcf" />
    <path d="M12 32q8 6 16 0" strokeDasharray="1 3" />
    <g className={styles.flower} strokeWidth="1.3">
      <path d="M31 6c-3-7-10 0-5 3-7 2-2 10 2 6 1 7 9 4 7-1 7 2 7-7 1-6 2-6-5-7-5-2Z" fill="#f49eb9" />
      <circle cx="31" cy="10.5" r="2.4" fill="#ffda85" />
    </g>
  </svg>
}

export default function AccountLinks({ path, onNavigate }: { path: string; onNavigate?: () => void }) {
  return <div className={styles.access}>
    <Link href="/espace" prefetch={false} className={styles.member} onClick={onNavigate}
      aria-current={path === '/espace' ? 'page' : undefined}>
      <Portrait /> Mon espace
    </Link>
    <Link href="/admin" prefetch={false} className={styles.admin} onClick={onNavigate}
      aria-current={path === '/admin' ? 'page' : undefined} aria-label="Organisateur" title="Organisateur">
      <KeyRound size={18} aria-hidden="true" />
      <span>Organisateur</span>
    </Link>
  </div>
}
