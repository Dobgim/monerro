// Christmas decorations show automatically from 1 December to 6 January
// (Twelfth Night) and disappear by themselves afterwards — nothing to undo.
// Preview any time with ?xmas=1, or hide with ?xmas=0.
export function isChristmasSeason(date = new Date()) {
  try {
    const flag = new URLSearchParams(window.location.search).get('xmas')
    if (flag === '1') return true
    if (flag === '0') return false
  } catch {
    /* ignore */
  }
  const m = date.getMonth()
  const d = date.getDate()
  return m === 11 || (m === 0 && d <= 6)
}

export const IS_XMAS = isChristmasSeason()
