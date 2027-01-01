export default function Flower({ className }: { className?: string }) {
  return <g className={className} fill="#f3a5bf" stroke="#833455" strokeWidth="2.4">
    <path d="M0 -7C-12 -26 12 -27 5 -8C22 -20 27 4 9 2C26 14 4 27 2 10C-6 28 -23 10 -8 4C-28 1 -14 -19 0 -7Z" />
    <circle cx="1" cy="1" r="5.5" fill="#ffda85" />
  </g>
}
