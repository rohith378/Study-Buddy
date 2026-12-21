export function metrics(notes, now = new Date()) {
  const attempts = notes
    .flatMap((n) => (n.attempts || []).map((a) => ({ ...a, topic: n.topic, id: n._id })))
    .sort((a, b) => new Date(b.at) - new Date(a.at))
  const average = attempts.length
    ? Math.round((attempts.reduce((s, a) => s + a.score / a.total, 0) * 100) / attempts.length) + '%'
    : '—'
  const count = new Map()
  for (const when of [...attempts.map((a) => a.at), ...notes.flatMap((n) => n.reviews || [])]) {
    const date = new Date(when).toDateString()
    count.set(date, (count.get(date) || 0) + 1)
  }
  function ago(i) {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
  }
  let streak = 0
  for (let i = count.has(ago(0).toDateString()) ? 0 : 1; count.has(ago(i).toDateString()); i++) streak++
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = ago(6 - i),
      date = d.toDateString()
    return { date, count: count.get(date) || 0, day: d.toLocaleDateString('en', { weekday: 'short' }) }
  })
  const start = 11 * 7 + ((now.getDay() + 6) % 7)
  const activity = Array.from({ length: 84 }, (_, i) => {
    const date = ago(start - i).toDateString()
    return { date, count: count.get(date) || 0, future: i > start }
  })
  return {
    activity,
    attempts,
    average,
    week,
    streak,
    mastered: notes.reduce((s, n) => s + (n.mastered?.length || 0), 0),
    cards: notes.reduce((s, n) => s + n.flashcards.length, 0),
  }
}
