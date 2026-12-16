import { useState, useRef, useEffect } from 'react'
import {
  Sparkles,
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
    launcher = useRef(null)
  const close = () => {
    toggle(false)
    launcher.current?.focus()
  }
  useEffect(() => {
    if (!open) return
    const key = (e) => {
      if (e.key === 'Escape') close()
    }
    document.addEventListener('keydown', key)
    if (window.matchMedia('(pointer:fine)').matches) field.current?.focus()
    return () => document.removeEventListener('keydown', key)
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
      <style>{styles}</style>
      <section hidden={!open} className="sb-chat" role="dialog" aria-label="Study Buddy AI">
        <header>
          <span>
            <Sparkles size={19} />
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
            placeholder="Ask a follow-up…"
            aria-label="Message"
          />
          <button disabled={loading || !input.trim()} aria-label="Send message">
            <ArrowUp size={19} />
          </button>
        </form>
      </section>
      <button
        className="sb-launch"
        title="AI Assistant"
        aria-label="AI Assistant"
        aria-expanded={open}
        onClick={() => toggle(!open)}
        ref={launcher}
      >
        {open ? <X /> : <Sparkles />}
      </button>
    </>
  )
}

const styles = `
.sb-chat,.sb-launch{--violet:#5541ce;position:fixed;right:18px;z-index:60;font-family:inherit}
.sb-launch{bottom:16px;border-radius:50%;background:var(--violet);width:50px;height:50px;color:white;display:grid;place-items:center;box-shadow:0 6px 20px #30208038}
.sb-chat:not([hidden]){display:flex}
.sb-chat{bottom:82px;width:min(414px,calc(100vw - 36px));height:min(628px,calc(100dvh - 104px));flex-direction:column;background:white;border:1px solid #e1def2;border-radius:22px;overflow:hidden;box-shadow:0 18px 65px #20195529,0 3px 9px #17123b0a;color:#22233d;font-size:14px;line-height:1.5}
.sb-chat header,.sb-chat form,.sb-option,.sb-tag,.sb-result button,.sb-start button{display:flex;align-items:center;gap:10px}
.sb-chat header{background:linear-gradient(110deg,#4836bd,#6a52df);color:white;padding:13px 17px;font-size:16px;letter-spacing:-.35px}
.sb-chat header span,.sb-chat header button,.sb-chat form button,.sb-option b{display:grid;place-items:center;border-radius:11px;width:34px;height:34px;flex:none}
.sb-chat header span,.sb-chat header button:hover{background:#ffffff26}
.sb-chat header button{margin-left:auto}
.sb-log{position:relative;min-height:0;flex:1;overflow:auto;overscroll-behavior:contain;background:#f7f8fd;padding:16px;scrollbar-width:thin;scrollbar-color:#dad9ed transparent;overflow-wrap:anywhere}
.sb-log>*+*{margin-top:14px}
.sb-mine{width:fit-content;max-width:90%;margin-left:auto;padding:9px 14px;color:white;background:var(--violet);border-radius:17px 17px 4px 17px}
.sb-reply{padding:16px;background:white;border-radius:6px 18px 18px;border:1px solid #e7e7f3;box-shadow:0 2px 4px #18124005}
.sb-prose,.sb-result p{white-space:pre-wrap;line-height:1.7}
.sb-chat code{color:#4836ac;background:#efecff;border-radius:5px;padding:1px 4px;font-size:.92em}
.sb-chat pre{overflow:auto;background:#24233e;color:white;border-radius:10px;padding:10px}
.sb-tag{font-size:11px;font-weight:750;letter-spacing:1.25px;text-transform:uppercase;color:var(--violet);gap:7px}
.sb-chat h3{font-size:16px;line-height:1.4;font-weight:700;letter-spacing:-.35px;margin:9px 0 15px}
.sb-option,.sb-start button{width:100%;margin-top:8px;padding:10px 11px;border-radius:12px;border:1px solid #e1e3ee;text-align:left;background:white;font-size:13.5px;line-height:1.45}
.sb-option span{flex:1;min-width:0}
.sb-option b{width:27px;height:27px;border-radius:8px;font-size:12px;background:#f1f0fa;color:#5347ad}
.sb-option:enabled:hover,.sb-start button:hover{border-color:#9487e6;background:#f7f6ff}
.sb-option:disabled{opacity:1;cursor:default}
.sb-option.right{border-color:#6ac6a3;background:#eefbf6;color:#08634c}
.sb-option.wrong{border-color:#f2afa9;background:#fff4f2;color:#a03633}
.sb-option.right b{background:#13825e;color:white}.sb-option.wrong b{background:#c14d46;color:white}
.sb-reveal,.sb-result button{font-weight:650;font-size:13px;color:var(--violet);margin-top:13px;padding:3px 0}
.sb-result{margin-top:12px;font-size:13px}.sb-result button{margin-top:4px;gap:5px}
.sb-chat form{padding:12px 14px;border-top:1px solid #ececf4}
.sb-chat input{min-width:0;flex:1;padding:10px 13px;background:#f6f7fb;border-radius:13px;border:1px solid #e6e7ef}
.sb-chat form button{background:var(--violet);color:white;width:39px;height:39px}
.sb-start{padding:15px 2px}.sb-start h3{font-size:21px;margin-bottom:4px}.sb-start p,.sb-wait{font-size:13px;color:#656b85;margin-bottom:18px}.sb-start svg{color:var(--violet)}
@media(max-width:500px),(max-height:510px){.sb-chat{bottom:8px;right:8px;width:min(414px,calc(100vw - 16px));height:calc(100dvh - 16px);border-radius:17px}.sb-launch[aria-expanded=true]{display:none}.sb-log{padding:12px}.sb-reply{padding:13px}.sb-chat input{font-size:16px}}
`
