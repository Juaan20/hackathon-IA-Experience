// Ilustración del cocinero que acompaña al asistente. Tres poses en SVG (sin imágenes externas):
// reposo, pensando mientras consulta y responde. Es decorativa: el texto de la respuesta manda.

const POSES = ['reposo', 'pensando', 'responde']

export default function AvatarCocinero({ estado = 'reposo' }) {
  return (
    <div
      aria-hidden="true"
      data-estado={estado}
      className="avatar-cocinero relative size-22 shrink-0 overflow-hidden rounded-full border-2 border-control bg-boli-claro shadow-sm sm:size-28"
    >
      {POSES.map((pose) => (
        <span
          key={pose}
          data-pose={pose}
          className={`absolute inset-0 block motion-safe:transition-opacity motion-safe:duration-300 ${
            estado === pose ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <Cocinero pose={pose} />
        </span>
      ))}
    </div>
  )
}

function Cocinero({ pose }) {
  const id = `avatar-${pose}`
  const pensando = pose === 'pensando'
  const responde = pose === 'responde'

  const cabeza =
    pose === 'pensando' ? 'rotate(-4 60 64)' : pose === 'responde' ? 'rotate(2 60 64)' : undefined

  return (
    <svg viewBox="0 0 120 120" className="size-full" focusable="false" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-fondo`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff3b8" />
          <stop offset="1" stopColor="#ffe664" />
        </linearGradient>
        <radialGradient id={`${id}-piel`} cx="0.35" cy="0.3" r="0.85">
          <stop offset="0" stopColor="#fad7b8" />
          <stop offset="1" stopColor="#e3a97d" />
        </radialGradient>
        <linearGradient id={`${id}-chaqueta`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#efe4d8" />
        </linearGradient>
        <linearGradient id={`${id}-delantal`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#75483f" />
          <stop offset="1" stopColor="#462c29" />
        </linearGradient>
        <radialGradient id={`${id}-gorro`} cx="0.4" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#efe4d8" />
        </radialGradient>
      </defs>

      <circle cx="60" cy="60" r="60" fill={`url(#${id}-fondo)`} />

      <g className="avatar-cuerpo">
        {/* chaqueta y delantal */}
        <path d="M18 124 C18 101 34 87 60 87 C86 87 102 101 102 124 Z" fill={`url(#${id}-chaqueta)`} stroke="#d9c8b8" strokeWidth="1.5" />
        <path d="M41 124 C41 108 45 99 51 96 L69 96 C75 99 79 108 79 124 Z" fill={`url(#${id}-delantal)`} />
        <path d="M51 96 C52 91 55 88 60 88 C65 88 68 91 69 96" fill="none" stroke="#462c29" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M60 104 L60 124" stroke="#462c29" strokeOpacity="0.35" strokeWidth="1.5" />

        {/* cuello */}
        <rect x="53" y="78" width="14" height="12" rx="6" fill="#e3a97d" />

        <g transform={cabeza}>
          {/* orejas y cara */}
          <circle cx="37" cy="61" r="5" fill="#eab38a" />
          <circle cx="83" cy="61" r="5" fill="#eab38a" />
          <path d="M39 54 C36 64 39 74 46 79 L43 56 Z" fill="#4a3324" />
          <path d="M81 54 C84 64 81 74 74 79 L77 56 Z" fill="#4a3324" />
          <ellipse cx="60" cy="59" rx="22" ry="23" fill={`url(#${id}-piel)`} />

          {/* gorro de cocina */}
          <circle cx="60" cy="23" r="13" fill={`url(#${id}-gorro)`} />
          <circle cx="46" cy="27" r="10" fill={`url(#${id}-gorro)`} />
          <circle cx="74" cy="27" r="10" fill={`url(#${id}-gorro)`} />
          <rect x="42" y="31" width="36" height="9" rx="4" fill="#ffffff" stroke="#d9c8b8" strokeWidth="1.5" />
          <path d="M48 34 H72" stroke="#e4eaf5" strokeWidth="2" strokeLinecap="round" />

          {/* cejas */}
          {pensando ? (
            <>
              <path d="M48 51 Q52 48 56 50" fill="none" stroke="#4a3324" strokeWidth="2" strokeLinecap="round" />
              <path d="M64 49 Q68 45 72 49" fill="none" stroke="#4a3324" strokeWidth="2" strokeLinecap="round" />
            </>
          ) : responde ? (
            <>
              <path d="M48 50 Q52 46 56 49" fill="none" stroke="#4a3324" strokeWidth="2" strokeLinecap="round" />
              <path d="M64 49 Q68 46 72 50" fill="none" stroke="#4a3324" strokeWidth="2" strokeLinecap="round" />
            </>
          ) : (
            <>
              <path d="M48 50 Q52 48 56 50" fill="none" stroke="#4a3324" strokeWidth="2" strokeLinecap="round" />
              <path d="M64 50 Q68 48 72 50" fill="none" stroke="#4a3324" strokeWidth="2" strokeLinecap="round" />
            </>
          )}

          {/* ojos */}
          <g className="avatar-ojo">
            {responde ? (
              <>
                <path d="M48 59 Q52 54 56 59" fill="none" stroke="#2d241d" strokeWidth="2.4" strokeLinecap="round" />
                <path d="M64 59 Q68 54 72 59" fill="none" stroke="#2d241d" strokeWidth="2.4" strokeLinecap="round" />
              </>
            ) : (
              <>
                <ellipse cx="52" cy="59" rx="4" ry="4.7" fill="#ffffff" />
                <ellipse cx="68" cy="59" rx="4" ry="4.7" fill="#ffffff" />
                <circle cx={pensando ? 50.8 : 52} cy={pensando ? 57.4 : 59.4} r="2.2" fill="#2d241d" />
                <circle cx={pensando ? 66.8 : 68} cy={pensando ? 57.4 : 59.4} r="2.2" fill="#2d241d" />
                <circle cx={pensando ? 51.6 : 52.8} cy={pensando ? 56.6 : 58.4} r="0.7" fill="#ffffff" />
                <circle cx={pensando ? 67.6 : 68.8} cy={pensando ? 56.6 : 58.4} r="0.7" fill="#ffffff" />
              </>
            )}
          </g>

          {/* nariz, mejillas y boca */}
          <path d="M60 62 Q58.5 65 61 65.5" fill="none" stroke="#c98a62" strokeWidth="1.6" strokeLinecap="round" />
          <ellipse cx="46" cy="67" rx="4" ry="2" fill="#e89f7b" opacity="0.4" />
          <ellipse cx="74" cy="67" rx="4" ry="2" fill="#e89f7b" opacity="0.4" />
          {pensando ? (
            <ellipse cx="60" cy="71" rx="2.4" ry="2" fill="#8c4a2f" />
          ) : responde ? (
            <>
              <path d="M51 68 Q60 79 69 68 Z" fill="#8c4a2f" />
              <path d="M55 73 Q60 76 65 73" fill="none" stroke="#c76a55" strokeWidth="1.6" strokeLinecap="round" />
            </>
          ) : (
            <path d="M53 69 Q60 74.5 67 69" fill="none" stroke="#8c4a2f" strokeWidth="2.2" strokeLinecap="round" />
          )}
        </g>

        {/* brazos y atrezzo según la pose */}
        {pensando ? (
          <>
            <path d="M34 112 C28 100 32 88 44 81" fill="none" stroke="#ffffff" strokeWidth="10" strokeLinecap="round" />
            <path d="M34 112 C28 100 32 88 44 81" fill="none" stroke="#d9c8b8" strokeWidth="1.2" strokeLinecap="round" />
            <circle cx="47" cy="79" r="5.2" fill={`url(#${id}-piel)`} />
            <g className="avatar-puntos">
              <circle cx="88" cy="31" r="2.6" fill="#ffffff" stroke="#1f3fbf" strokeWidth="1.2" />
              <circle cx="94" cy="24" r="3.4" fill="#ffffff" stroke="#1f3fbf" strokeWidth="1.2" />
              <circle cx="102" cy="16" r="4.4" fill="#ffffff" stroke="#1f3fbf" strokeWidth="1.2" />
            </g>
          </>
        ) : responde ? (
          <>
            <path d="M84 104 C96 100 102 94 106 85" fill="none" stroke="#ffffff" strokeWidth="10" strokeLinecap="round" />
            <path d="M84 104 C96 100 102 94 106 85" fill="none" stroke="#d9c8b8" strokeWidth="1.2" strokeLinecap="round" />
            <circle cx="106" cy="83" r="5.2" fill={`url(#${id}-piel)`} />
            <path d="M105 84 L110 71" stroke="#a9713f" strokeWidth="3" strokeLinecap="round" />
            <ellipse cx="111" cy="68" rx="4" ry="5.2" transform="rotate(22 111 68)" fill="#c58b55" stroke="#a9713f" strokeWidth="1.2" />
            <g className="avatar-brillo" fill="none" stroke="#1f3fbf" strokeWidth="1.8" strokeLinecap="round">
              <path d="M99 51 L101 47" />
              <path d="M106 56 L110 54" />
              <path d="M92 55 L90 51" />
            </g>
          </>
        ) : (
          <>
            <path d="M88 105 C95 103 99 99 101 93" fill="none" stroke="#ffffff" strokeWidth="10" strokeLinecap="round" />
            <path d="M88 105 C95 103 99 99 101 93" fill="none" stroke="#d9c8b8" strokeWidth="1.2" strokeLinecap="round" />
            <circle cx="101" cy="91" r="5.2" fill={`url(#${id}-piel)`} />
            <path d="M101 92 L102 72" stroke="#a9713f" strokeWidth="3" strokeLinecap="round" />
            <ellipse cx="102" cy="68" rx="4" ry="5.5" fill="#c58b55" stroke="#a9713f" strokeWidth="1.2" />
          </>
        )}
      </g>
    </svg>
  )
}
