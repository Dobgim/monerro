import { useId } from 'react'

// A small Santa cap (red body, white fur trim and pom-pom), drawn as SVG
// so it stays sharp at any size. Positioned by the caller through className.
export default function SantaHat({ className = '', width = 40 }) {
  const id = useId()
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 52"
      width={width}
      height={(width * 52) / 64}
      className={`cb-santa-hat ${className}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e53935" />
          <stop offset="1" stopColor="#b71c1c" />
        </linearGradient>
      </defs>
      {/* cap body, flopping over to the right */}
      <path d="M8 40C12 22 22 8 38 6c8-1 15 3 19 11-5-3-10-3-13 1 3 8 4 15 4 22Z" fill={`url(#${id})`} />
      <path d="M38 6c8-1 15 3 19 11-5-3-10-3-13 1-2-5-4-8-6-12Z" fill="#000" opacity=".12" />
      {/* fur trim */}
      <rect x="4" y="37" width="48" height="11" rx="5.5" fill="#fff" stroke="#e6e6e6" strokeWidth="1" />
      <circle cx="12" cy="42.5" r="1.4" fill="#e6e6e6" />
      <circle cx="24" cy="41.5" r="1.4" fill="#e6e6e6" />
      <circle cx="37" cy="43" r="1.4" fill="#e6e6e6" />
      {/* pom-pom */}
      <circle cx="57" cy="19" r="6" fill="#fff" stroke="#e6e6e6" strokeWidth="1" />
    </svg>
  )
}
