import type { ReactNode } from 'react'
import Flower from '@/components/navigation/Flower'

// Les silhouettes et le cintre reprennent le trait du carnet de l’atelier.
function Motif({ children }: { children: ReactNode }) {
  return <svg viewBox="0 0 124 100" fill="none" stroke="#41344f" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {children}
  </svg>
}

export function CintreFleuri() {
  return <svg viewBox="0 0 108 70" fill="none" stroke="#493955" strokeWidth="3"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M43 17a10 10 0 1 1 14 9q-5 2-5 9" />
    <path d="M46 34 8 52q-6 7 3 8h85q9-2 2-8L59 34q-6-4-13 0Z" fill="#fff9f1" />
    <path d="m18 54 34-15 35 15" stroke="#c47e96" strokeDasharray="2 5" strokeWidth="1.8" />
    <g transform="translate(79 45) scale(.65)"><Flower /></g>
    <path d="m23 24-5-5m13 1-2-8m-11 20-8-1" stroke="#ac446a" strokeWidth="2.5" />
  </svg>
}

export function Kimono() {
  return <Motif>
    <g transform="rotate(-5 62 50)">
      <path d="m53 13-38 9-6 39 22 4 6-25-3 49q28 4 56 0l-3-49 6 25 22-4-6-39-38-9Z" fill="#f3a5b8" />
      <path d="m53 13 9 20 9-20Z" fill="#d27a99" />
      <path d="m62 44-15-30 6-3 12 23m-14 54 1-40 19-37 6 3-18 37v38" fill="#fff8e9" />
      <path d="m15 25-4 31 20 4m78-35 4 31-20 4M39 84q22 3 46 0" stroke="#9e4968" strokeWidth="1.25" strokeDasharray="2.5 3" />
      <path d="M36 45q26 3 52 0v11q-27 4-52 0Z" fill="#b0d7cd" />
      <path d="m72 51 3 23 5-4-4-18 10 14 3-6-11-10" fill="#91bfb9" />
      <path d="M69 48q4-3 9 0l-1 7-8-1Z" fill="#cfeae5" />
      <g transform="translate(25 37) scale(.35)"><Flower /></g>
      <g transform="translate(97 43) scale(.31)"><Flower /></g>
      <g transform="translate(46 70) scale(.29)"><Flower /></g>
    </g>
  </Motif>
}

export function Training() {
  return <Motif>
    <g transform="rotate(6 82 54)">
      <path d="M64 28h36l13 61-23 3-8-37-4 37-24-2Z" fill="#ad9dce" />
      <path d="m92 32 13 58M69 32l-8 58" stroke="#fff9ed" strokeWidth="4" />
      <path d="m90 88 20-3M56 85l20 2m10-51q1 7 10 11" strokeWidth="1.3" />
    </g>
    <g transform="rotate(-7 45 45)">
      <path d="M30 19q-4-12 15-12t16 12l18 11 8 37-13 5-9-24 2 31H24l2-31-9 24-13-5 9-37Z" fill="#c6b6e2" />
      <path d="m14 34-6 29m69-29 6 29" stroke="#fff8ec" strokeWidth="4" />
      <path d="M30 19q16 4 15 13 4-10 16-13M41 25l-1 15m10-15 1 11M5 64l13 5m55 0 13-5M25 73h41" />
      <path d="m32 66 5-12h16l6 12Z" strokeWidth="1.4" fill="#b4a1d2" />
      <g transform="translate(59 39) scale(.26)"><Flower /></g>
    </g>
  </Motif>
}

export function Djellaba() {
  return <Motif>
    <g transform="rotate(4 62 52)">
      <path d="M50 9Q62 12 74 9L93 15 105 35 89 43 84 34 88 90Q62 96 36 90L40 34 35 43 19 35 31 15Z" fill="#ec7c9f" />
      <path d="M50 9Q62 25 74 9Q62 10 50 9Z" fill="#a9dacc" />
      <path d="M45 11Q46 35 62 42Q78 35 79 11L73 9Q62 26 51 9Z" fill="#ffeecc" strokeWidth="1.5" />
      <path d="M50 14Q51 26 62 35Q73 26 74 14M22 30l15 8m50 0 15-8M37 85q25 5 50 0" stroke="#90d5db" strokeWidth="5" />
      <path d="M54 15q1 10 8 15 7-5 8-15M37 80q25 5 50 0M24 25l15 8m46 0 15-8" strokeWidth="1.4" />
      <path d="M51 47l-3 17m25-17 3 17" stroke="#ab3f68" strokeWidth="1.3" />
      {[45, 62, 79].map(x => <g key={x} transform={'translate(' + x + ' 73) scale(.25)'}><Flower /></g>)}
    </g>
  </Motif>
}
