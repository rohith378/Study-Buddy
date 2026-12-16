import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  BookOpen,
  Layers,
  Target,
  Flame,
  Plus,
  GraduationCap,
  ArrowRight,
  FileText,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import LoadError from '../components/LoadError'
import api from '../utils/api'
import { metrics } from '../utils/metrics.mjs'

export default function Dashboard({ progress = false }) {
  const { user } = useAuth()
  const [notes, set] = useState(null)
  useEffect(() => {
    api
      .get('/notes')
      .then((r) => set(r.data))
      .catch(() => set(false))
  }, [])
  if (notes === false) return <LoadError />
  if (!notes) return <div className="p-6">Loading your workspace…</div>
  const { average, mastered, cards, streak, week, attempts } = metrics(notes)
  const today = new Date()
  const first = user.name?.split(' ')[0] || 'there'
  return (
    <div className="home p-4 md:p-7 lg:p-9">
      <header className="flex flex-wrap justify-between items-center gap-4 mb-7">
        <div>
          <p className="eyebrow">
            {today.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <h1>{progress ? 'Your progress' : 'Welcome back, ' + first}</h1>
        </div>
        <Link className="action" to="/upload">
          <Plus size={18} />
          New notes
        </Link>
      </header>
      {!progress && (
        <section className="hero">
          <div className="relative z-10">
            <p className="eyebrow">{notes.length ? 'Recently added' : 'Start here'}</p>
            <h2>{notes[0]?.topic || 'Build your first study set'}</h2>
            <p>
              {notes.length
                ? notes[0].subject +
                  ' · ' +
                  notes[0].quiz.length +
                  (notes[0].quiz.length === 1 ? ' question' : ' questions') +
                  ' · ' +
                  notes[0].flashcards.length +
                  (notes[0].flashcards.length === 1 ? ' flashcard' : ' flashcards')
                : 'Upload a PDF or paste notes to create a summary, quiz and flashcards.'}
            </p>
            <Link className="action" to={notes.length ? '/summary/' + notes[0]._id : '/upload'}>
              {notes.length ? 'Review topic' : 'Add your notes'} <ArrowRight size={17} />
            </Link>
          </div>
          <div className="art" aria-hidden="true">
            <div />
            <div />
            <div>
              <BookOpen size={60} strokeWidth={1.6} />
            </div>
          </div>
        </section>
      )}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 my-6">
        {[
          [BookOpen, 'Topics', notes.length],
          [Target, 'Quiz average', average],
          [Layers, 'Cards mastered', mastered + ' / ' + cards],
          [Flame, 'Study streak', streak + ' ' + (streak === 1 ? 'day' : 'days')],
        ].map(([Icon, label, value], i) => (
          <div className={'panel metric shade' + i} key={label}>
            <span>
              <Icon size={18} />
            </span>
            <p>{label}</p>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className="grid lg:grid-cols-[minmax(0,1.45fr)_minmax(265px,1fr)] gap-5 items-start">
        <section className="panel">
          <div className="flex justify-between items-center gap-2">
            <h2>{progress ? 'Quiz history' : 'Recent topics'}</h2>
            <Link className="text-sm text-primary-600" to={progress ? '/quiz' : '/search'}>
              {progress ? 'Practice' : 'View all'}
            </Link>
          </div>
          {progress ? (
            <>
              {!attempts.length && (
                <p className="muted mt-5">Complete a quiz to record your first score.</p>
              )}
              {attempts.slice(0, 20).map((a, i) => (
                <Link key={i} to={'/quiz/' + a.id} className="row">
                  <span className="flex-1">
                    {a.topic}
                    <small>{new Date(a.at).toLocaleString()}</small>
                  </span>
                  <strong>
                    {a.score}/{a.total}
                  </strong>
                </Link>
              ))}
            </>
          ) : (
            <>
              {!notes.length && (
                <div className="py-9 text-center">
                  <FileText className="mx-auto text-primary-400 mb-3" />
                  <p className="muted">Your saved study sets will appear here.</p>
                </div>
              )}
              {notes.slice(0, 6).map((n) => (
                <Link key={n._id} className="row" to={'/summary/' + n._id}>
                  <span className="tile">
                    <FileText size={19} />
                  </span>
                  <span className="flex-1">
                    {n.topic}
                    <small>
                      {n.subject} · {n.mastered?.length || 0} of {n.flashcards.length} cards mastered
                    </small>
                  </span>
                  <ArrowUpRight size={17} />
                </Link>
              ))}
            </>
          )}
        </section>
        <div className="space-y-4">
          <section className="panel">
            <h2>Study activity</h2>
            <p className="muted">Quiz attempts and card reviews</p>
            <div className="flex justify-between gap-2 mt-4">
              {week.map((d) => (
                <div className="bar" key={d.date} title={d.date}>
                  <span>{d.count}</span>
                  <i style={{ height: 4 + (65 * d.count) / Math.max(1, ...week.map((x) => x.count)) }} />
                  {d.day}
                </div>
              ))}
            </div>
          </section>
          <Link className="panel flex gap-3 items-center" to={progress ? '/flashcards' : '/exam-prep'}>
            <GraduationCap className="text-primary-600 shrink-0" />
            <span className="flex-1 font-semibold">
              {progress ? 'Review flashcards' : 'Exam Prep'}
              <small>{progress ? 'Practice your saved cards' : 'Get 2, 5 and 10 mark answers'}</small>
            </span>
            <ArrowRight size={17} />
          </Link>
        </div>
      </div>
      {progress && (
        <section className="panel mt-5">
          <h2>Flashcard mastery</h2>
          {notes.map((n) => (
            <Link key={n._id} className="row flex-wrap" to={'/flashcards/' + n._id}>
              <span className="flex-1">{n.topic}</span>
              <progress
                className="accent-indigo-600 w-1/3"
                value={n.mastered?.length || 0}
                max={n.flashcards.length || 1}
              />
              {n.mastered?.length || 0}/{n.flashcards.length}
            </Link>
          ))}
          <p className="muted mt-4">
            Streaks count consecutive local study days ending today or yesterday. Removing a topic
            removes its history.
          </p>
        </section>
      )}
    </div>
  )
}
