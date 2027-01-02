export default function Croquis() {
  return <svg viewBox="0 0 360 362" fill="none" stroke="currentColor"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <g strokeWidth="1.5" data-outline="">
      <path pathLength="1" d="M92 23Q106 28 122 23L155 34 174 77 145 90 140 74Q143 174 150 318Q111 325 63 318Q72 188 73 74L67 90 38 77 58 34Z" />
      <path pathLength="1" d="M92 23Q104 55 122 23 M85 26Q84 81 107 99Q132 78 129 25 M80 28Q76 73 107 114Q140 73 134 28 M63 302Q111 311 150 302 M64 277Q107 283 149 277" />
      <path pathLength="1" d="M231 39Q247 44 263 39L291 52Q303 87 330 158L302 169 274 98C273 169 296 267 322 330Q237 350 166 330Q215 190 219 98L192 168 165 159Q182 104 202 52Z" />
      <path pathLength="1" d="M231 39Q246 63 263 39M219 98Q221 68 202 52 M291 52Q273 67 274 98M209 329Q241 219 235 146 M266 200Q272 288 297 335" />
    </g>
    <g strokeWidth=".95">
      <path d="M90 26Q92 67 107 90Q122 67 124 26 M45 62 72 75M141 75 168 62 M73 74 77 52M140 74 136 52M79 146 76 274M134 174 138 245" />
      <path d="M250 85Q239 292 248 334M195 310Q211 252 216 234M233 260Q222 321 223 335M286 102 303 154M188 126 197 100" />
      <path d="M65 312Q104 319 149 312M43 69 70 82M143 82 171 69M172 321Q240 340 318 321M168 151 194 160M300 161 327 151" strokeDasharray="3 4" />
      {[75, 91, 107, 123, 139].map(x => <path key={x} transform={'translate(' + x + ' 292)'} d="M-6 0 0-9 6 0 0 9Z M-2 0 0-3 2 0 0 3Z" />)}
    </g>
  </svg>
}
