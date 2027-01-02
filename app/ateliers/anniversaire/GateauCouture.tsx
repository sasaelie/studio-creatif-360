import Flower from '@/components/navigation/Flower'
import styles from './GateauCouture.module.css'

function Bougie() {
  return <g>
    <ellipse cx="169" cy="85" rx="14" ry="3" fill="#e6ced4" stroke="none" />
    <path d="M162 85V42Q169 39 176 42V85Q169 88 162 85Z" fill="#fffdf7" />
    <path d="M163 48L175 42V49L163 55ZM163 62L175 56V63L163 69ZM163 76L175 70V77L163 83Z" fill="#96d7c6" stroke="none" />
    <path d="M169 42Q167 37 169 34" />
    <g className={styles.flame}>
      <path d="M169 36C154 32 163 19 171 8C170 19 181 20 178 29Q176 35 169 36Z" fill="#ffb965" />
      <path d="M169 34Q163 31 170 22Q178 31 169 34Z" fill="#fff7b2" stroke="none" />
    </g>
    <path d="M146 32L139 30M151 20L146 14M192 30L199 27M186 18L190 12" stroke="#ad526e" />
  </g>
}

function MetreRuban() {
  return <g>
    <path d="M32 174C32 158 85 155 94 171L94 195L32 197Z" fill="#e4a957" />
    <ellipse cx="63" cy="174" rx="31" ry="12" fill="#fff2cd" />
    <g strokeWidth="1.25" stroke="#ae7444">
      <ellipse cx="63" cy="174" rx="23" ry="8" />
      <ellipse cx="63" cy="174" rx="14" ry="4.5" />
    </g>
    <ellipse cx="63" cy="174" rx="6" ry="2" fill="#69435f" stroke="none" />
    <path d="M32 174C32 187 70 188 85 183C113 174 130 183 147 193L139 212C119 201 107 198 88 204C70 210 32 207 32 195Z" fill="#ffdc8c" />
    <path d="M38 182V188M44 185V196M51 186V192M58 187V193M65 187V198M72 186V192M79 186V191M86 184L88 195M93 182L94 188M100 181V187M107 181V192M114 182L113 188M121 183L120 189M128 185L124 196M135 188L133 194" strokeWidth="1.35" />
    <path d="M142 190L147 193L139 212L133 209Z" fill="#fff5bf" />
  </g>
}

function Ciseaux() {
  return <g transform="translate(249 196) rotate(-17)">
    <path d="M-76 -8L1 -5L22 5L19 12L-7 4Q-50 1 -76 -8Z" fill="#b0a7c7" />
    <path d="M-73 13L-3 -5L21 -13L22 -6L4 5Q-58 14 -73 13Z" fill="#eae7f5" />
    <path d="M-48 10L-7 3" stroke="#9490aa" strokeWidth="1.5" />
    <path fillRule="evenodd" fill="#b8a1d9" d="M13 -10C25 -15 32 -33 48 -30C67 -27 65 -9 50 -5Q39 -2 23 -6L15 -4Z
      M28 -12Q39 -24 47 -23C57 -21 56 -12 47 -11Q41 -9 28 -12Z
      M12 9L15 2Q35 6 46 3C70 -2 77 17 61 25C46 34 31 28 24 20Q19 13 12 9Z
      M28 11Q43 10 51 9C67 8 65 21 47 22Q35 23 28 11Z" />
    <circle r="5" fill="#ffdb83" />
    <path d="M-1.6 1.4L1.6 -1.4" strokeWidth="1.4" />
  </g>
}

export default function GateauCouture() {
  return <svg className={styles.drawing} viewBox="0 0 340 240" width="340" height="240"
    fill="none" stroke="#433858" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    aria-hidden="true" focusable="false">
    <g stroke="none" fill="#55345f">
      <ellipse cx="167" cy="192" rx="134" ry="18" opacity=".09" />
      <ellipse cx="59" cy="204" rx="38" ry="6" opacity=".09" />
      <ellipse cx="253" cy="212" rx="59" ry="5" opacity=".07" transform="rotate(-13 253 212)" />
    </g>
    <path d="M61 79Q72 78 73 65Q74 78 85 79Q74 81 73 93Q72 81 61 79Z" fill="#ffdc8c" />
    <path d="M259 61Q267 60 268 50Q270 60 277 61Q269 62 268 71Q267 62 259 61Z" fill="#f3a5bf" />
    <path d="M65 176V181C65 215 273 215 273 181V176Z" fill="#b7a4d3" />
    <ellipse cx="169" cy="176" rx="104" ry="25" fill="#eee8f8" />
    <ellipse cx="169" cy="176" rx="84" ry="19" fill="#d3c4e6" stroke="none" />
    <path d="M90 164C90 137 248 137 248 164V172C248 201 90 201 90 172Z" fill="#f9d1c7" />
    <ellipse cx="169" cy="164" rx="79" ry="21" fill="#fff8e9" />

    <path d="M100 91H238V164C238 186 100 186 100 164Z" fill="#f49bb5" />
    <path d="M216 109Q229 107 237 100V164Q234 171 215 174Z" fill="#dc668d" opacity=".54" stroke="none" />
    <g stroke="#c2537b" strokeWidth="1.2">
      <path d="M101 119C132 136 208 132 237 114M101 128C136 142 201 144 237 123M101 136C135 146 205 152 237 132M101 145C127 161 211 154 237 140M101 153C131 168 209 164 237 148M101 160C132 179 215 171 237 157" />
      <path d="M101 134Q152 154 237 157M101 157Q174 156 237 125" />
    </g>
    <path d="M109 133L124 136M109 150L121 153M109 159L119 162" stroke="#ffc7d0" />

    <path d="M90 89C90 59 248 59 248 89V104C248 116 234 110 230 114C224 118 232 129 222 130C209 131 221 112 204 117C190 121 190 116 181 118C168 120 174 125 163 124C151 123 160 114 142 117C121 121 132 131 121 130C112 130 118 114 109 113C94 112 90 109 90 101Z" fill="#fff8e9" />
    <ellipse cx="169" cy="89" rx="79" ry="23" fill="#fff9ed" />
    <ellipse cx="169" cy="88" rx="67" ry="16.5" stroke="#e9b6b5" strokeWidth="1.6" strokeDasharray="3 5" />
    <Bougie />
    <g transform="translate(169 151)">
      <path d="M-12 0Q-31 -18 -39 -9Q-36 6 -12 0ZM11 3Q19 -14 36 -11Q34 6 11 3Z" fill="#acd8ca" strokeWidth="1.65" />
      <g transform="rotate(-11) scale(.96)"><Flower /></g>
    </g>
    <MetreRuban />
    <Ciseaux />
  </svg>
}
