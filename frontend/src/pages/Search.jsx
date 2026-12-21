import { useState } from 'react'
import { Search as SearchIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLibrary } from '../context/Library'
import { coverDesign } from '../utils/library.mjs'
import LoadError from '../components/LoadError'

function match(note, query) {
  const contains = (s) => s?.toLowerCase().includes(query)
  if (contains(note.topic) || contains(note.subject)) return ['Summary', note.summary[0]]
  const point = note.summary?.find(contains)
  if (point) return ['Summary', point]
  const card = note.flashcards.find((c) => contains(c.term) || contains(c.definition))
  if (card) return ['Flashcard', card.term + ' — ' + card.definition]
  const q = note.quiz.find((q) => contains(q.question))
  if (q) return ['Quiz', q.question]
}

function Highlight({ value, query }) {
  if (!query || !value) return value
  const i = value.toLowerCase().indexOf(query)
  if (i < 0) return value
  return (
    <>
      {value.slice(0, i)}
      <mark>{value.slice(i, i + query.length)}</mark>
      {value.slice(i + query.length)}
    </>
  )
}

export default function Search() {
  const { notes, failed } = useLibrary()
  const [term, setTerm] = useState('')
  const query = term.trim().toLowerCase()
  if (failed) return <LoadError />
  if (!notes) return <p className="loading">Loading topics…</p>
  const results = notes.map((n) => [n, match(n, query)]).filter(([, found]) => found)
  return (
    <section className="search-view">
      <h1>Search topics</h1>
      <label>
        <SearchIcon />
        <input
          type="search"
          autoFocus
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          aria-label="Search your library"
          placeholder="Search notes, flashcards and quizzes"
        />
      </label>
      <p className="muted" role="status">
        {results.length} {results.length === 1 ? 'result' : 'results'}
      </p>
      {!results.length && (
        <div className="empty">
          <img src="/owl.svg" alt="" />
          <h2>{notes.length ? 'Try another keyword' : 'Your shelf is empty'}</h2>
          <Link to="/upload" className="link">
            Upload notes
          </Link>
        </div>
      )}
      {results.map(([n, [kind, excerpt]]) => (
        <article key={n._id} className="search-result">
          <span className={'mini-book ' + coverDesign(n).color} />
          <div>
            <small>
              <Highlight value={n.subject} query={query} /> ·{' '}
              {new Date(n.createdAt).toLocaleDateString()}
            </small>
            <h2>
              <Link to={'/summary/' + n._id}>
                <Highlight value={n.topic} query={query} />
              </Link>
            </h2>
            <p>
              {kind} · <Highlight value={excerpt} query={query} />
            </p>
            <div className="flex flex-wrap gap-5">
              <Link className="link" to={'/summary/' + n._id}>
                Summary
              </Link>
              <Link className="link" to={'/quiz/' + n._id}>
                Quiz
              </Link>
              <Link className="link" to={'/flashcards/' + n._id}>
                Flashcards
              </Link>
            </div>
          </div>
        </article>
      ))}
    </section>
  )
}
