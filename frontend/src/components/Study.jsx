import { Link, useParams, useNavigate, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { ArrowLeft, Bookmark, Trash2 } from 'lucide-react'
import { useLibrary } from '../context/Library'
import { coverDesign } from '../utils/library.mjs'
import LoadError from './LoadError'

export default function Study({ children }) {
  const { notes, remember, failed, shelf, toggleSave, remove } = useLibrary()
  const { id } = useParams()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const page = pathname.split('/')[1]
  const note = id ? notes?.find((n) => n._id === id) : notes?.[0]
  const topicId = note?._id
  useEffect(() => {
    if (topicId) remember(topicId)
  }, [topicId, remember])
  if (failed) return <LoadError />
  if (!notes) return <p className="loading">Opening topic…</p>
  if (!note)
    return (
      <div className="empty">
        <img alt="" src="/owl.svg" />
        <h1>{notes.length ? 'Topic unavailable' : 'Your shelf is empty'}</h1>
        <Link className="action" to={notes.length ? '/' : '/upload'}>
          {notes.length ? 'Back to library' : 'Upload notes'}
        </Link>
      </div>
    )
  const saved = shelf.saved.includes(note._id)
  return (
    <section className="study">
      <div className="study-top">
        <Link className="back-link" to="/">
          <ArrowLeft size={16} />
          Library
        </Link>
        <select
          aria-label="Switch topic"
          value={note._id}
          onChange={(e) => navigate('/' + page + '/' + e.target.value)}
        >
          {notes.map((n) => (
            <option key={n._id} value={n._id}>
              {n.topic}
            </option>
          ))}
        </select>
        <button
          title={saved ? 'Remove from Saved' : 'Save topic'}
          aria-pressed={saved}
          onClick={() => toggleSave(note._id)}
        >
          <Bookmark fill={saved ? 'currentColor' : 'none'} size={20} />
        </button>
        <button
          title="Delete topic"
          aria-label={'Delete ' + note.topic}
          onClick={() => remove(note, () => navigate('/', { replace: true }))}
        >
          <Trash2 size={19} />
        </button>
      </div>
      <div className="chapter">
        <span className={'mini-book ' + coverDesign(note).color} aria-hidden="true" />
        <div>
          <p>{note.subject}</p>
          <h1>{note.topic}</h1>
        </div>
      </div>
      <nav aria-label="Study tools" className="filters">
        {[
          ['summary', 'Summary'],
          ['quiz', 'Quiz'],
          ['flashcards', 'Flashcards'],
        ].map(([path, title]) => (
          <Link
            key={path}
            aria-current={page === path ? 'page' : undefined}
            to={'/' + path + '/' + note._id}
          >
            {title}
          </Link>
        ))}
      </nav>
      {children(note)}
    </section>
  )
}
