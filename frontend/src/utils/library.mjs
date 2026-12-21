export function dueIndices(note, now = Date.now()) {
  return note.flashcards.flatMap((_, index) => {
    const date = note.nextReview?.[index]
    return !date || new Date(date).getTime() <= now ? [index] : []
  })
}

export function shelfItems(notes, tab, order, { saved, recent }) {
  let items = notes
  if (tab === 'saved') items = notes.filter((n) => saved.includes(n._id))
  if (tab === 'recent') {
    const rank = new Map(recent.map((id, i) => [id, i]))
    items = notes.filter((n) => rank.has(n._id)).sort((a, b) => rank.get(a._id) - rank.get(b._id))
  }
  if (order === 'title') return [...items].sort((a, b) => a.topic.localeCompare(b.topic))
  if (order === 'oldest') return [...items].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
  if (order === 'newest') return [...items].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  return items
}

const designs = [
  [/\b(dbms|rdbms|database\w*|sql|relational)\b/i, 'DBMS', 'gold'],
  [/\b(operating systems?|os|scheduling|deadlock\w*)\b/i, 'OS', 'coral'],
  [/\b(network\w*|tcp|protocol\w*|cn|physics|quantum|atom\w*)\b/i, '', 'blue'],
  [/\b(data structures?|algorithm\w*|dsa|trees?)\b/i, 'DSA', 'mint'],
  [/\b(biology|botany|plant\w*|cell\w*|dna|photosynthesis)\b/i, 'BIO', 'leaf'],
  [/\b(math\w*|geometry|algebra|calculus|statistics)\b/i, 'MATH', 'lilac'],
  [/\b(chemistry|molecule\w*)\b/i, 'CHEM', 'blue'],
  [/\b(english|history|literature|poetry)\b/i, '', 'rose'],
]
export function coverDesign({ topic, subject, _id }) {
  const match = designs.find(([re]) => re.test(topic)) || designs.find(([re]) => re.test(subject))
  const code = /network|\btcp\b|protocol/i.test(topic)
    ? 'CN'
    : subject === 'Computer Science'
      ? 'CS'
      : subject?.trim().slice(0, 5).toUpperCase()
  const colors = ['gold', 'coral', 'blue', 'mint', 'lilac', 'leaf', 'rose']
  const hash = Array.from(_id || topic).reduce((a, c) => (31 * a + c.charCodeAt(0)) >>> 0, 0)
  return { label: match?.[1] || code || 'GEN', color: match?.[2] || colors[hash % colors.length] }
}
