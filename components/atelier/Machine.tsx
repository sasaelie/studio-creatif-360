import styles from './Machine.module.css'

function Fleur({ position, fill }: { position: string; fill: string }) {
  return <g transform={position} fill={fill} stroke="none">
    <path d="M-3.4-4C-9-17 9-17 3.4-4C14-13 18 2 5 1C19 7 3 19 0 6C-4 19-17 7-5 1C-18 2-14-13-3.4-4Z" />
    <circle r="3.6" fill="#ffd385" />
  </g>
}

function Pochette() {
  return <g className={styles.pouch} data-pouch="">
    <rect x="69" y="302" width="172" height="115" rx="14" fill="#a896cc" />
    <path d="M77 326V401Q77 409 85 409H225Q233 409 233 401V326"
      stroke="#fff9f0" strokeDasharray="4.3 6" />
    <Fleur position="translate(103 375) rotate(-23) scale(1.13)" fill="#fff5ea" />
    <Fleur position="translate(206 379) rotate(25) scale(1.3)" fill="#fbe8ee" />
    <Fleur position="translate(143 398) scale(.71)" fill="#f8c3d1" />
    <path d="M69 317Q69 302 84 302H226Q241 302 241 317V322L169 366Q155 375 141 366L69 322Z"
      fill="#f1abc0" />
    <path d="M78 318L144 358Q155 366 166 358L232 318" stroke="#fff7ec" strokeDasharray="4.3 6" />
    <circle cx="155" cy="356" r="13" fill="#ffdb88" />
    <path d="M151 354L159 358M159 354L151 358" stroke="#ad6b63" />
  </g>
}

export default function Machine() {
  return <svg data-machine="" className={styles.machine} aria-hidden="true" focusable="false"
    viewBox="0 0 400 480" width="400" height="480" stroke="#302a4e" strokeWidth="2.4"
    strokeLinejoin="round" strokeLinecap="round" fill="none">
    <path transform="translate(91 114) rotate(-17) scale(1.35)" stroke="#b65c7d" d="M-3-7L-8-16M3-9L4-21M10-6L17-13" />
    <circle cx="337" cy="96" r="9" stroke="none" fill="#edb8c2" />
    <path d="M66 247L46 251L53 266Z" fill="#bdc3e3" stroke="#bdc3e3" />
    <path d="M31 377H370" strokeWidth="2.1" />
    <path fill="#f3b2bd" d="M308 162H337Q349 162 349 175V208Q349 222 337 222H308Z" />
    <path d="M341 163V220M335 163V220" stroke="#b65c7d" strokeWidth="1.5" />
    <path d="M121 135V106M274 131V78" />
    <path d="M254 81H294V123H254Z" fill="#dd608a" />
    <path d="M254 86L294 96L254 101L294 114L254 118M254 91L294 103M254 111L294 107M254 94L294 88" stroke="#993b62" strokeWidth="1.65" />
    <path fill="#fff5e0" d="M252 78H296Q302 78 302 82Q302 86 296 86H252Q246 86 246 82Q246 78 252 78Z" />
    <path d="M254 94L121 111Q91 115 94 138L99 311Q98 326 77 342" stroke="#cb5279" strokeWidth="1.7" />
    <path d="M73 212L88 266Q90 270 95 270H113Q117 270 117 264V212Z" fill="#cad0e2" />
    <path d="M109 269V310H93" strokeWidth="2.5" />
    <path d="M54 364V341H251L257 219Q258 208 246 208H156Q147 208 146 219L144 237Q143 247 133 247H82Q71 247 70 237L65 148Q64 129 83 126L297 120Q324 120 326 148L347 349Q349 364 334 364Z" fill="#fffaf0" />
    <path d="M151 125L145 225M70 230H144M254 269Q276 270 338 268M62 348H338" strokeWidth="1.8" />
    <path fill="#f6b8bf" d="M151 126L297 120Q323 119 326 148L329 175L148 180Z" />
    <path d="M167 145H187M167 153H185M167 161H183" strokeWidth="2.1" stroke="#773855" />
    <path d="M78 178Q78 161 84 150M133 143L130 205" stroke="#c69795" strokeWidth="1.75" />
    <circle cx="105" cy="180" r="19" fill="#f4b0ba" />
    <circle cx="105" cy="180" r="10" strokeWidth="1.7" fill="#fff4e8" />
    <path d="M105 170V178M94 150L92 144M105 147V140M116 149L119 143" strokeWidth="1.8" />
    <g transform="translate(292 220)">
      <circle r="26" fill="#b9dacb" />
      <circle r="18" fill="#fffaf0" strokeWidth="1.65" />
      <path d="M-23 0H-19M-16-16L-13-13M0-23V-19M16-16L13-13M23 0H19" />
      <path className={styles.wheel} d="M0 0L10-10" strokeWidth="3.2" />
      <circle r="2" fill="#302a4e" stroke="none" />
    </g>
    <Fleur position="translate(303 303) scale(1.7)" fill="#ce4f7c" />
    <path d="M202 151l7-9l7 16l7-16l7 16l7-16l7 16l7-16l7 16l7-9M273 149H301" strokeWidth="1.85" stroke="#853a5c" />
    <path d="M49 312Q48 305 58 305H225Q234 305 233 316L232 341H49Z" fill="#fffaf0" />
    <path d="M48 342H347V363Q347 371 339 371H56Q48 371 48 363Z" fill="#f6b8bf" />
    <path d="M67 372V377H99V372M289 372V377H322V372" fill="#302a4e" />
    <path d="M340 375C318 436 257 422 262 406C271 386 295 435 405 409" stroke="#c9567b" strokeWidth="1.7" />
    <g className={styles.cloth}>
      <path d="M98 301L207 301C189 305 220 378 188 397Q155 416 99 393Q71 383 39 400C81 364 43 314 98 301Z" fill="#beaede" />
      <path d="M74 379Q99 368 99 335Q103 311 111 306M151 319Q141 340 145 367M157 382C197 367 169 342 190 319" stroke="#735c91" strokeWidth="1.8" />
      <path className={styles.stitches} d="M66 382Q93 376 119 390T193 387M104 305Q84 315 83 338C82 361 73 370 65 384" stroke="#fff9f0" strokeWidth="2.3" strokeDasharray="4.3 5.3" />
    </g>
    <path d="M102 283V304Q66 308 61 343C55 389-21 398 0 442" stroke="#c9567b" strokeWidth="1.7" />
    <Pochette />
    <path d="M109 269V303H91" strokeWidth="4" />
    <g className={styles.needle} data-needle="">
      <path d="M99 270V292" strokeWidth="6" stroke="#726589" />
      <path d="M99 292V305" strokeWidth="2.9" />
    </g>
    <path d="M89 249H112V268Q112 269 110 269H96Q91 269 89 265Z" fill="#cad0e2" stroke="none" />
  </svg>
}
