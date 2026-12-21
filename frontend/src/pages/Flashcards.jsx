import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, RotateCcw } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { useNotifications } from '../components/Notifications'
import Study from '../components/Study'
import { useLibrary } from '../context/Library'
import { dueIndices } from '../utils/library.mjs'
import api from '../utils/api'

export default function Flashcards() {
  return <Study>{(note) => <Deck key={note._id} note={note} />}</Study>
}

function Deck({ note }) {
  const { notify } = useNotifications()
  const { update } = useLibrary()
  const [params] = useSearchParams()
  const reviewOnly = params.get('due') === '1'
  const [queue, setQueue] = useState(() =>
    reviewOnly ? dueIndices(note) : note.flashcards.map((_, i) => i),
  )
  const [current, setCurrent] = useState(0)
  const [flipped, flip] = useState(false)
  const [saving, setSaving] = useState(false)
  const touch = useRef(null)
  const index = queue[current]
  const card = note.flashcards[index]
  const mastered = note.mastered || []
  const total = queue.length
  if (!card)
    return (
      <div className="empty">
        <img src="/owl.svg" alt="" />
        <h2>{reviewOnly ? 'Review complete' : 'No flashcards for this topic'}</h2>
        <Link className="action" to="/">
          Return to library
        </Link>
      </div>
    )

  function move(step) {
    if (saving) return
    flip(false)
    setCurrent((current + step + total) % total)
  }
  async function review(known) {
    if (saving) return
    setSaving(true)
    try {
      await api.put('/notes/' + note._id + '/cards', { index, mastered: known })
      const now = Date.now()
      update(note._id, (n) => {
        const learned = new Set(n.mastered || [])
        if (known) learned.add(index)
        else learned.delete(index)
        return {
          ...n,
          mastered: [...learned],
          reviews: [...(n.reviews || []), new Date(now)].slice(-365),
          nextReview: { ...n.nextReview, [index]: new Date(now + (known ? 7 : 1) * 86400000) },
        }
      })
      flip(false)
      if (reviewOnly) {
        setQueue((q) => q.filter((i) => i !== index))
        if (current === total - 1) setCurrent(0)
      } else move(1)
    } catch {
      notify('Review could not be saved. Try again.')
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="deck">
      <div className="status-line" aria-live="polite">
        <span>{reviewOnly ? total + ' remaining' : 'Card ' + (current + 1) + ' of ' + total}</span>
        <span>
          {mastered.length} mastered · {note.flashcards.length - mastered.length} learning
        </span>
      </div>
      <div className="dots">
        {queue.map((i, j) => (
          <i key={i} className={j === current ? 'current' : mastered.includes(i) ? 'learned' : ''} />
        ))}
      </div>
      <button
        key={index}
        disabled={saving}
        className={'flip ' + (flipped ? 'turned' : '')}
        onTouchStart={(e) => {
          touch.current = e.touches[0]
        }}
        onTouchEnd={(e) => {
          if (!touch.current) return
          const dx = e.changedTouches[0].clientX - touch.current.clientX
          const dy = e.changedTouches[0].clientY - touch.current.clientY
          if (Math.abs(dx) > 55 && Math.abs(dx) > 1.5 * Math.abs(dy)) {
            move(dx < 0 ? 1 : -1)
          }
          touch.current = null
        }}
        onClick={() => flip(!flipped)}
      >
        <span className="flip-inner">
          <span className="face" aria-hidden={flipped}>
            <b>{card.term}</b>
            <small>Tap to reveal</small>
          </span>
          <span className="face answer" aria-hidden={!flipped}>
            {card.definition}
            <small>Tap to see the term</small>
          </span>
        </span>
      </button>
      <div className="deck-actions">
        <button
          className="icon-button"
          disabled={saving || total === 1}
          aria-label="Previous card"
          onClick={() => move(-1)}
        >
          <ArrowLeft size={19} />
        </button>
        <button className="action secondary" disabled={saving} onClick={() => review(false)}>
          <RotateCcw size={16} />
          Still learning
        </button>
        <button className="action" disabled={saving} onClick={() => review(true)}>
          <Check size={17} />
          Got it
        </button>
        <button
          className="icon-button"
          disabled={saving || total === 1}
          aria-label="Next card"
          onClick={() => move(1)}
        >
          <ArrowRight size={19} />
        </button>
      </div>
    </div>
  )
}
