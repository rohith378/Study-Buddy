import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bookmark,
  Plus,
  ArrowRight,
  ArrowDownWideNarrow,
  EllipsisVertical,
  Layers,
  ListChecks,
  Trash2,
  Check,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useLibrary } from '../context/Library'
import LoadError from '../components/LoadError'
import { Menu } from '../components/Controls'
import Cover, { BookStack } from '../components/Cover'
import { shelfItems } from '../utils/library.mjs'

const tabs = [
  ['all', 'All subjects'],
  ['recent', 'Recently opened'],
  ['saved', 'Saved'],
]

function Book({ note, number }) {
  const { shelf, toggleSave, remove } = useLibrary()
  const saved = shelf.saved.includes(note._id)
  const points = note.summary?.length || 0
  const cards = note.flashcards.length
  return (
    <article className="volume">
      <Link to={'/summary/' + note._id} aria-label={'Read ' + note.topic}>
        <Cover note={note} number={number} />
        {saved && (
          <span className="ribbon" title="Saved">
            <Bookmark size={18} fill="currentColor" />
          </span>
        )}
      </Link>
      <footer>
        <span>
          {points} {points === 1 ? 'point' : 'points'} <em>·</em> {cards}{' '}
          {cards === 1 ? 'card' : 'cards'}
        </span>
        <Menu className="book-menu" label={'Options for ' + note.topic} trigger={<EllipsisVertical />}>
          <button onClick={() => toggleSave(note._id)}>
            <Bookmark fill={saved ? 'currentColor' : 'none'} />
            {saved ? 'Remove from Saved' : 'Save topic'}
          </button>
          <Link to={'/quiz/' + note._id}>
            <ListChecks />
            Take quiz
          </Link>
          <Link to={'/flashcards/' + note._id}>
            <Layers />
            Flashcards
          </Link>
          <hr />
          <button className="danger" onClick={() => remove(note)}>
            <Trash2 />
            Delete topic
          </button>
        </Menu>
      </footer>
    </article>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const { notes, failed, due, shelf } = useLibrary()
  const [tab, setTab] = useState('all')
  const [order, sort] = useState('default')
  if (failed) return <LoadError />
  if (!notes)
    return (
      <p className="loading" role="status">
        Opening your library…
      </p>
    )
  const items = shelfItems(notes, tab, order, shelf)
  const numbers = new Map(notes.map((n, i) => [n._id, notes.length - i]))
  const next = due[0]
  return (
    <div className="library">
      <header className="shelf-heading">
        <div>
          <p>{user.name?.trim().split(/\s+/)[0] || 'Student'}’s workspace</p>
          <h1>My library</h1>
        </div>
        <Link className="action" to="/upload">
          <Plus />
          Upload notes
        </Link>
      </header>
      {notes.length ? (
        <>
          <div className="filters">
            {tabs.map(([id, title]) => (
              <button
                key={id}
                aria-pressed={tab === id}
                onClick={() => {
                  setTab(id)
                  sort('default')
                }}
              >
                {title}
              </button>
            ))}
            <Menu className="sort-menu" label="Sort topics" trigger={<ArrowDownWideNarrow />}>
              {[
                [
                  tab === 'recent' ? 'default' : 'newest',
                  tab === 'recent' ? 'Last opened' : 'Newest first',
                ],
                ['oldest', 'Oldest first'],
                ['title', 'Title A–Z'],
              ].map(([id, label]) => (
                <button key={id} onClick={() => sort(id)}>
                  {label}
                  {(id === order || (order === 'default' && id === 'newest')) && <Check />}
                </button>
              ))}
            </Menu>
          </div>
          {items.length ? (
            <section className="shelves" aria-label="Topics">
              {items.map((note) => (
                <Book note={note} number={numbers.get(note._id)} key={note._id} />
              ))}
            </section>
          ) : (
            <div className="empty">
              <img src="/owl.svg" alt="" />
              <h2>{tab === 'saved' ? 'Keep your favourites here' : 'Pick up where you left off'}</h2>
              <p>
                {tab === 'saved'
                  ? 'Open the menu below a book and choose Save topic.'
                  : 'Topics you open on this device will appear here.'}
              </p>
              <button className="link" onClick={() => setTab('all')}>
                Browse all subjects
              </button>
            </div>
          )}
          <section className="review-strip">
            <img src="/owl.svg" alt="" />
            <div>
              <h2>
                {next
                  ? next.count + (next.count === 1 ? ' flashcard due' : ' flashcards due')
                  : 'You’re all caught up'}
              </h2>
              <p>{next ? next.note.topic : 'No flashcards due. Try a practice quiz.'}</p>
            </div>
            <Link className="action" to={next ? '/flashcards/' + next.note._id + '?due=1' : '/quiz'}>
              {next ? 'Start review' : 'Take quiz'}
              <ArrowRight />
            </Link>
          </section>
        </>
      ) : (
        <section className="first-book">
          <BookStack />
          <div>
            <h2>Start your first book</h2>
            <p>
              Upload a PDF or paste your notes. Each topic becomes a book with a summary, quiz and
              flashcards.
            </p>
            <Link className="action" to="/upload">
              Add your first topic <ArrowRight />
            </Link>
          </div>
        </section>
      )}
    </div>
  )
}
