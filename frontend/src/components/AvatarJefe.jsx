// El "jefe" que da la cara en el chatbot y en el redactor de correos. Dibujo propio, sin imágenes: se ve nítido a cualquier tamaño.
export default function AvatarJefe({ className = 'size-14' }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={`shrink-0 rounded-full ring-2 ring-control ${className}`}>
      <rect width="64" height="64" fill="#ffe664" />
      <rect x="28" y="38" width="8" height="10" fill="#d9a077" />
      {/* traje, camisa y corbata */}
      <path d="M6 64C6 52 16 46 26 45L32 52L38 45C48 46 58 52 58 64Z" fill="#1b1f33" />
      <path d="M26 45H38L32 58Z" fill="#fff" />
      <path d="M30 48H34L35 52H29ZM29 52H35L33.5 62L32 64L30.5 62Z" fill="#ff8a4c" />
      <circle cx="25" cy="53" r="1.4" fill="#f2c14b" />
      {/* cara */}
      <circle cx="19.5" cy="30" r="2.5" fill="#f1c29b" />
      <circle cx="44.5" cy="30" r="2.5" fill="#f1c29b" />
      <ellipse cx="32" cy="29" rx="12" ry="14" fill="#f1c29b" />
      <path d="M19.5 28C18 12 46 12 44.5 28C41 21 34 19 28 20C24 21 21 24 19.5 28Z" fill="#2b2233" />
      {/* gafas de sol y sonrisa de jefe */}
      <rect x="21" y="26" width="9.5" height="6.5" rx="2.5" fill="#0d0f1a" />
      <rect x="33.5" y="26" width="9.5" height="6.5" rx="2.5" fill="#0d0f1a" />
      <path d="M30.5 28.5H33.5" stroke="#0d0f1a" strokeWidth="1.6" />
      <path d="M23 28.2L25 27.6M35.5 28.2L37.5 27.6" stroke="#fff" strokeWidth="1" strokeLinecap="round" opacity=".55" />
      <path d="M27.5 38.5Q33 40.5 38 36.5" fill="none" stroke="#7a3b2e" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}
