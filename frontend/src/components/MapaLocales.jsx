import { CONTORNO, LOCALES, x, y } from './mapaDatos.js'

export default function MapaLocales({ className = '' }) {
  return (
    <svg viewBox="-95 0 1310 960" role="img" aria-label={`Mapa de España con ${LOCALES.length} locales repartidos por todas las comunidades`} className={`marron-fijo ${className}`}>
      <path d={CONTORNO} strokeWidth="10" strokeLinejoin="round" className="fill-tinta stroke-tinta" />
      <path d="M-95 725H210L300 800V955" fill="none" strokeWidth="2" className="stroke-control" />
      {LOCALES.map(([lon, lat], i) => (
        <circle key={i} cx={x(lon)} cy={y(lat)} r="6.5" className="punto-mapa fill-sol" style={{ '--retraso': `${(i * 37) % 1200}ms` }} />
      ))}
    </svg>
  )
}
