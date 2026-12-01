// A string of twinkling fairy lights hung along the bottom of the header.
const COLORS = ['#e53935', '#fbc02d', '#43a047', '#1e88e5', '#ef742a']

export default function ChristmasLights({ count = 40 }) {
  return (
    <div className="cb-xmas-lights" aria-hidden="true">
      <ul>
        {Array.from({ length: count }, (_, i) => (
          <li key={i} style={{ '--bulb': COLORS[i % COLORS.length], animationDelay: `${(i % 7) * 0.35}s` }} />
        ))}
      </ul>
    </div>
  )
}
