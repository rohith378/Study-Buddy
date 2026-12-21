import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, X } from 'lucide-react'
import { useNotifications } from '../components/Notifications'
import { useLibrary } from '../context/Library'
import Study from '../components/Study'
import api from '../utils/api'

export default function Quiz() {
  return <Study>{(note) => <Questions key={note._id} note={note} />}</Study>
}

function Questions({ note }) {
  const { notify } = useNotifications()
  const { update } = useLibrary()
  const [current, setCurrent] = useState(0)
  const [answers, setAnswers] = useState([])
  const [saving, setSaving] = useState(false)
  const [result, setResult] = useState(null)
  const q = note.quiz[current]
  const selected = answers[current]
  const answered = selected !== undefined
  const score = answers.filter((a, i) => a === note.quiz[i].correct).length
  const last = current === note.quiz.length - 1
  function reset() {
    setResult(null)
    setCurrent(0)
    setAnswers([])
  }
  async function advance() {
    if (!last) return setCurrent(current + 1)
    setSaving(true)
    try {
      const { data } = await api.post('/notes/' + note._id + '/attempts', { answers })
      update(note._id, (n) => ({ ...n, attempts: [...(n.attempts || []), data].slice(-100) }))
      setResult(data)
    } catch {
      notify('Couldn’t save your score. Select See results to retry.')
    } finally {
      setSaving(false)
    }
  }
  if (!q) return <p>No quiz questions for this topic.</p>
  if (result)
    return (
      <div className="empty">
        <img src="/owl.svg" alt="" />
        <h2>
          {result.score} / {result.total} correct
        </h2>
        <p>{Math.round((result.score / result.total) * 100)}% · Score saved to your progress</p>
        <div className="flex gap-3 flex-wrap justify-center">
          <button className="action secondary" onClick={reset}>
            Retry quiz
          </button>
          <Link className="action" to={'/flashcards/' + note._id}>
            Review flashcards
          </Link>
        </div>
      </div>
    )
  return (
    <div className="quiz">
      <div className="status-line">
        <span>
          Question {current + 1} of {note.quiz.length}
        </span>
        <span>Score {score}</span>
      </div>
      <progress value={answers.length} max={note.quiz.length} />
      <h2>{q.question}</h2>
      {q.options.map((option, i) => {
        const right = answered && i === q.correct
        const wrong = selected === i && !right
        return (
          <button
            className={'choice ' + (right ? 'right' : wrong ? 'wrong' : '')}
            key={i}
            disabled={answered}
            onClick={() => setAnswers([...answers, i])}
          >
            <b>{'ABCD'[i]}</b>
            <span>{option.replace(/^[A-D][.)]\s+/, '')}</span>
            {right ? <Check /> : wrong ? <X /> : null}
          </button>
        )
      })}
      <p role="status">
        {answered &&
          (selected === q.correct ? 'Correct!' : 'The correct answer is ' + 'ABCD'[q.correct] + '.')}
      </p>
      <div className="flex justify-between">
        <button className="link" disabled={saving} onClick={reset}>
          Reset
        </button>
        <button disabled={saving || !answered} className="action" onClick={advance}>
          {saving ? 'Saving…' : last ? 'See results' : 'Next question'}
          <ArrowRight size={18} />
        </button>
      </div>
    </div>
  )
}
