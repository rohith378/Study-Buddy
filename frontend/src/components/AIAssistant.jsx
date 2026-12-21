import './assistant.css'
import { useState, useRef, useEffect } from 'react'
import {
  MessageCircle,
  X,
  ArrowUp,
  Check,
  RotateCcw,
  BookOpen,
  ListChecks,
  CalendarDays,
  AlignLeft,
} from 'lucide-react'
import api from '../utils/api'

const suggestions = [
  [BookOpen, 'Explain my latest topic'],
  [ListChecks, 'Give me a quick quiz question'],
  [CalendarDays, 'What should I study today?'],
  [AlignLeft, 'Summarize my notes in simple terms'],
]

// Format only text nodes. Never inject HTML from model output.
function Rich({ text }) {
  return text.split(/(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`)/g).map((v, i) => {
    if (i % 2 === 0) return v
    if (v.startsWith('`')) return <code key={i}>{v.slice(1, -1)}</code>
    return <strong key={i}>{v.slice(2, -2)}</strong>
  })
}

function parseQuiz(text) {
  const cleaned = text.replace(/\*\*|__/g, '').trim()
  const answer =
    /(?:^|\s)(?:correct\s+)?answer\s*[:\-]?\s*(?:is\s+)?(?:option\s+)?\(?([a-d])\b[.):]?\s*/i.exec(
      cleaned,
    )
  if (!answer) return null
  const body = cleaned.slice(0, answer.index)
  const marks = [...body.matchAll(/(?:^|\s)(?:[-*]\s+)?\(?([A-D])[).:]\s+/gi)]
  if (marks.map((m) => m[1].toUpperCase()).join('') !== 'ABCD') return null
  const question = body
    .slice(0, marks[0].index)
    .replace(/^(?:#{1,5}\s*)?(?:quick\s+)?(?:quiz(?:\s+question)?|question|Q)\s*\d*\s*[:.\-]?\s+/i, '')
    .trim()
  const options = marks.map((m, i) => body.slice(m.index + m[0].length, marks[i + 1]?.index).trim())
  if (!question || options.some((o) => !o)) return null
  const correct = 'ABCD'.indexOf(answer[1].toUpperCase())
  let extra = cleaned.slice(answer.index + answer[0].length).trim()
  if (extra.startsWith(options[correct])) extra = extra.slice(options[correct].length)
  return {
    question,
    options,
    correct,
    extra: extra.replace(/^\s*(?:[.\-–—]\s*)?(?:Explanation:\s*)?/i, ''),
  }
}

function Reply({ text }) {
  const [choice, pick] = useState(null)
  const quiz = parseQuiz(text)
  if (!quiz)
    return (
      <div className="sb-prose">
        {text.split(/(```[\s\S]*?```)/g).map((part, i) =>
          i % 2 ? (
            <pre key={i}>{part.slice(3, -3).replace(/^\w*\n/, '')}</pre>
          ) : (
            <span key={i}>
              <Rich text={part.replace(/^#{1,6}\s+(.+)$/gm, '**$1**').replace(/^\s*[-*]\s+/gm, '• ')} />
            </span>
          ),
        )}
      </div>
    )
  const { question, options, correct, extra } = quiz
  const shown = choice !== null
  return (
    <section className="sb-quiz">
      <div className="sb-tag">
        <ListChecks size={16} />
        Quick quiz
      </div>
      <h3>
        <Rich text={question} />
      </h3>
      <div role="group" aria-label="Choose an answer">
        {options.map((option, i) => {
          const right = shown && i === correct
          const wrong = shown && choice === i && !right
          return (
            <button
              key={i}
              disabled={shown}
              onClick={() => pick(i)}
              className={'sb-option ' + (right ? 'right' : wrong ? 'wrong' : '')}
            >
              <b>{'ABCD'[i]}</b>
              <span>
                <Rich text={option} />
              </span>
              {right ? <Check size={17} /> : wrong ? <X size={17} /> : null}
            </button>
          )
        })}
      </div>
      {shown ? (
        <div role="status" className="sb-result">
          <strong>
            {choice === correct ? 'Correct! ' : choice === -1 ? '' : 'Try again. '}Answer{' '}
            {'ABCD'[correct]}
          </strong>
          {extra && (
            <p>
              <Rich text={extra} />
            </p>
          )}
          <button onClick={() => pick(null)}>
            <RotateCcw size={13} />
            Retry
          </button>
        </div>
      ) : (
        <button className="sb-reveal" onClick={() => pick(-1)}>
          Show answer
        </button>
      )}
    </section>
  )
}

export default function AIAssistant() {
  const [open, toggle] = useState(false),
    [messages, setMessages] = useState([]),
    [input, setInput] = useState(''),
    [loading, setLoading] = useState(false)
  const field = useRef(null),
    log = useRef(null),
    launcher = useRef(null),
    dialog = useRef(null)
  const close = () => {
    toggle(false)
    launcher.current?.focus()
  }
  useEffect(() => {
    if (!open) return
    const panel = dialog.current
    panel.showModal()
    if (window.matchMedia('(pointer:fine)').matches) field.current?.focus()
    return () => panel.close()
  }, [open])
  useEffect(() => {
    const box = log.current
    if (!box || !open) return
    const last = box.lastElementChild
    if (last) box.scrollTop = last.offsetTop - 14
  }, [open, messages, loading])
  async function send(value) {
    const q = value.trim()
    if (!q || loading) return
    setInput('')
    setLoading(true)
    setMessages((prev) => [...prev, { role: 'user', text: q }])
    try {
      const { data } = await api.post('/assistant/ask', {
        question: q,
        history: messages
          .filter((m) => !m.error)
          .slice(-6)
          .map((m) => ({ role: m.role, content: m.text })),
      })
      if (typeof data.answer !== 'string' || !data.answer.trim()) throw Error()
      setMessages((prev) => [...prev, { role: 'assistant', text: data.answer }])
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          error: true,
          text: e.response?.data?.message || 'Could not load a reply. Please try again.',
        },
      ])
    } finally {
      setLoading(false)
    }
  }
  return (
    <>
      <dialog
        ref={dialog}
        className="sb-chat"
        aria-label="Study Buddy AI"
        onCancel={close}
        onClick={(e) => {
          if (e.target === dialog.current && e.clientX < dialog.current.getBoundingClientRect().left)
            close()
        }}
      >
        <header>
          <span>
            <img src="/book.svg" alt="" width="30" />
          </span>
          <strong>Study Buddy AI</strong>
          <button aria-label="Close chat" onClick={close}>
            <X size={20} />
          </button>
        </header>
        <div className="sb-log" role="log" ref={log}>
          {!messages.length && (
            <div className="sb-start">
              <h3>What are we studying?</h3>
              <p>Ask a question or start with one of these.</p>
              {suggestions.map(([Icon, label]) => (
                <button key={label} onClick={() => send(label)}>
                  <Icon size={17} />
                  {label}
                </button>
              ))}
            </div>
          )}
          {messages.map((m, i) =>
            m.role === 'user' ? (
              <div className="sb-mine" key={i}>
                {m.text}
              </div>
            ) : (
              <div key={i} className="sb-reply">
                <Reply text={m.text} />
              </div>
            ),
          )}
          {loading && <div className="sb-wait">Preparing your answer…</div>}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            send(input)
          }}
        >
          <input
            ref={field}
            value={input}
            maxLength={3000}
            onChange={(e) => setInput(e.target.value)}
            placeholder={messages.length ? 'Ask a follow-up…' : 'Ask about your notes…'}
            aria-label="Message"
          />
          <button disabled={loading || !input.trim()} aria-label="Send message">
            <ArrowUp size={19} />
          </button>
        </form>
      </dialog>
      <button
        className="sb-launch"
        title="AI Assistant"
        aria-label="AI Assistant"
        aria-expanded={open}
        onClick={() => toggle(!open)}
        ref={launcher}
      >
        <MessageCircle />
      </button>
    </>
  )
}
