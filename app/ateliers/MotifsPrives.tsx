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
      <path d="M46 21Q48 13 61 5q16 9 17 16l18 10 12 29-16 7-10-19 6 41q-26 8-53 0l7-41-10 19-16-7 12-29Z" fill="#a9dacc" />
      <path d="M46 21q16 2 16 15 1-12 16-15-5-7-16-7t-16 7Z" fill="#609d95" />
      <path d="m46 20 13 16v22l3 4 3-4V36l13-16m-60 36 15 7m58 0 15-7M38 85q24 7 48 0" stroke="#fef0bf" strokeWidth="3.3" />
      <path d="M62 36v20m-16-2-3 11m35-11 3 11" strokeWidth="1.4" />
      <path d="M62 37v18" strokeDasharray=".6 5" strokeWidth="3.3" />
      <path d="M62 68v17m-5-9 5-6 5 6-5 6Z" fill="#ffe1a0" strokeWidth="1.2" />
    </g>
  </Motif>
}

export function Corset() {
  return <Motif>
    <g transform="rotate(-6 62 53)">
      <path d="M24 24Q43 8 62 27q19-19 38-3c2 19-19 29-3 51q-20 0-35 15-15-15-35-15 14-20-3-51Z" fill="#efb193" />
      <path d="M39 18q18 33 4 57m42-57Q68 51 81 75M54 23q5 32 0 57m16-57q-5 32 0 57" stroke="#79465d" strokeWidth="1.6" />
      <path d="M24 24Q43 8 62 27q19-19 38-3l-1 6q-18-12-37 3-19-15-37-3Z" fill="#fff5df" strokeWidth="1.5" />
      <path d="M28 70q17 0 34 13 17-13 34-13" stroke="#fff5df" strokeDasharray="2 4" strokeWidth="2.2" />
      <path d="m57 38 10 8-10 9 10 9-10 9m10-35-10 8 10 9-10 9 10 9" strokeWidth="1.6" />
      <path d="M36 43q7 3 14-4m24 0q7 7 14 4" stroke="#aa604b" strokeWidth="1.5" />
    </g>
  </Motif>
}
