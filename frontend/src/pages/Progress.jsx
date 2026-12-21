import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useLibrary } from '../context/Library'
import LoadError from '../components/LoadError'
import { metrics } from '../utils/metrics.mjs'

export default function Progress() {
  const { notes, failed, now } = useLibrary()
  if (failed) return <LoadError />
  if (!notes) return <p className="loading">Loading progress…</p>
  const { attempts, average, streak, cards, mastered, activity } = metrics(notes, new Date(now))
  return (
    <section className="progress-view">
      <h1>Your progress</h1>
      <div className="totals">
        {[
          [notes.length, 'Topics'],
          [average, 'Quiz average'],
          [mastered + ' / ' + cards, 'Cards mastered'],
          [streak + (streak === 1 ? ' day' : ' days'), 'Study streak'],
        ].map(([value, label]) => (
          <div key={label}>
            <strong>{value}</strong>
            <p>{label}</p>
          </div>
        ))}
      </div>
      <div className="history">
        <section className="panel">
          <h2>Study activity</h2>
          <p className="muted">Quizzes and card reviews over 12 weeks</p>
          <div className="calendar" aria-label="Daily study activity">
            <div>
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>
            <div>
              {activity.map(({ date, count, future }) => (
                <i
                  key={date}
                  title={date + (future ? '' : ' · ' + count + ' activities')}
                  aria-label={date + (future ? '' : ' · ' + count + ' activities')}
                  role="img"
                  data-count={future ? 'future' : Math.min(count, 4)}
                />
              ))}
            </div>
          </div>
          <div className="legend">
            Less{' '}
            {[0, 1, 2, 3, 4].map((i) => (
              <i key={i} data-count={i} />
            ))}{' '}
            More
          </div>
          <small>Streaks count consecutive study days ending today or yesterday.</small>
        </section>
        <section className="panel">
          <h2>Quiz history</h2>
          {!attempts.length && <p className="muted">Complete a quiz to record your first score.</p>}
          <div className="attempts">
            {attempts.slice(0, 20).map((a, i) => (
              <Link key={i} className="row" to={'/quiz/' + a.id}>
                <span>
                  {a.topic}
                  <small>{new Date(a.at).toLocaleString()}</small>
                </span>
                <strong>
                  {a.score}/{a.total}
                </strong>
              </Link>
            ))}
          </div>
          <Link className="link" to="/quiz">
            Practice quiz <ArrowRight size={16} />
          </Link>
        </section>
      </div>
      <section className="panel">
        <h2>Flashcard mastery</h2>
        {!notes.length && <p className="muted">Upload notes to start practising.</p>}
        {notes.map((n) => (
          <Link className="row" key={n._id} to={'/flashcards/' + n._id}>
            <span>{n.topic}</span>
            <progress value={n.mastered?.length || 0} max={n.flashcards.length || 1} />
            {n.mastered?.length || 0}/{n.flashcards.length}
          </Link>
        ))}
        <small>Deleting a topic removes its scores and reviews.</small>
      </section>
    </section>
  )
}
