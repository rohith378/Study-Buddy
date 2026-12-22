import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bookmark,
  BookOpen,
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

function Book({ note, number, layout }) {
  const detailed = layout !== 'collection'
  const { shelf, toggleSave, remove } = useLibrary()
  const saved = shelf.saved.includes(note._id)
  const points = note.summary?.length || 0
  const cards = note.flashcards.length
  const questions = note.quiz.length
  const last = note.attempts?.at(-1)
  const menu = (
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
  )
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
      {detailed ? (
        <div className="book-details">
          <p className="book-subject">{note.subject}</p>
          <h2 title={note.topic}>{note.topic}</h2>
          {layout === 'solo' && note.summary?.[0] && <p className="excerpt">{note.summary[0]}</p>}
          <div className="book-links">
            <Link className="action" to={'/summary/' + note._id}>
              <BookOpen size={18} /> Read summary
            </Link>
            {menu}
          </div>
        </div>
      ) : (
        <footer>
          <span>
            {points} {points === 1 ? 'point' : 'points'} <em>·</em> {cards}{' '}
            {cards === 1 ? 'card' : 'cards'}
          </span>
          {menu}
        </footer>
      )}
      {detailed && (
        <div className="book-practice">
          <Link to={'/quiz/' + note._id}>
            <ListChecks />
            <span>
              Take quiz
              <small>
                {last
                  ? 'Last score ' + last.score + '/' + last.total
                  : questions + (questions === 1 ? ' question' : ' questions')}
              </small>
            </span>
            <ArrowRight size={18} />
          </Link>
          <Link to={'/flashcards/' + note._id}>
            <Layers />
            <span>
              Flashcards
              <small>
                {note.mastered?.length || 0} of {cards} mastered
              </small>
            </span>
            <ArrowRight size={18} />
          </Link>
        </div>
      )}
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
  const visible = new Set(items.map((note) => note._id))
  const next = due.find(({ note }) => visible.has(note._id))
  const layout = items.length === 1 ? 'solo' : items.length === 2 ? 'pair' : 'collection'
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
            <section className={'shelves ' + layout} aria-label="Topics">
              {items.map((note) => (
                <Book note={note} number={numbers.get(note._id)} key={note._id} layout={layout} />
              ))}
            </section>
          ) : (
            <div className="empty">
              <img src="/owl.svg" alt="" />
              <h2>{tab === 'saved' ? 'Keep your favourites here' : 'Pick up where you left off'}</h2>
              <p>
                {tab === 'saved'
                  ? 'Open a book’s menu and choose Save topic.'
                  : 'Topics you open on this device will appear here.'}
              </p>
              <button className="link" onClick={() => setTab('all')}>
                Browse all subjects
              </button>
            </div>
          )}
          {items.length > 0 && (
            <section className="review-strip">
              <img src="/owl.svg" alt="" />
              <div>
                <h2>
                  {next
                    ? next.count + (next.count === 1 ? ' flashcard due' : ' flashcards due')
                    : 'You’re all caught up'}
                </h2>
                <p>{next ? next.note.topic : 'No flashcards due. See your study activity.'}</p>
              </div>
              <Link
                className="action"
                to={next ? '/flashcards/' + next.note._id + '?due=1' : '/progress'}
              >
                {next ? 'Start review' : 'View progress'}
                <ArrowRight />
              </Link>
            </section>
          )}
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
