import { createContext, useContext, useState, useEffect, useRef } from 'react'
import { Trash2, CircleCheck, CircleAlert, X } from 'lucide-react'
import './notifications.css'

const Context = createContext(null)
export const useNotifications = () => useContext(Context)

export default function Notifications({ children }) {
  const [notice, setNotice] = useState(null)
  const [request, setRequest] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const modal = useRef(null)
  const cancel = useRef(null)
  const running = useRef(false)
  function notify(text, kind = 'error') {
    setNotice({ text, kind })
  }
  function askDelete(topic, action) {
    setNotice(null)
    setError('')
    setRequest({ topic, action })
  }
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), notice.kind === 'success' ? 3800 : 8000)
    return () => clearTimeout(timer)
  }, [notice])
  useEffect(() => {
    if (!request) return
    const dialog = modal.current
    dialog.showModal()
    cancel.current.focus()
    return () => dialog.close()
  }, [request])
  function dismiss() {
    if (!running.current) setRequest(null)
  }
  async function remove() {
    if (!request || running.current) return
    running.current = true
    setBusy(true)
    setError('')
    try {
      await request.action()
      setRequest(null)
      notify('Topic deleted.', 'success')
    } catch {
      setError('Could not delete this topic. Check your connection and try again.')
    } finally {
      running.current = false
      setBusy(false)
    }
  }
  const success = notice?.kind === 'success'
  return (
    <Context.Provider value={{ notify, askDelete }}>
      {children}
      {notice && (
        <div className={'sb-toast ' + (success ? 'sb-success' : '')} role={success ? 'status' : 'alert'}>
          {success ? <CircleCheck size={21} /> : <CircleAlert size={21} />}
          <span>{notice.text}</span>
          <button aria-label="Dismiss notification" onClick={() => setNotice(null)}>
            <X size={17} />
          </button>
        </div>
      )}
      <dialog
        className="sb-confirm"
        ref={modal}
        aria-labelledby="delete-heading"
        aria-describedby="delete-description"
        onCancel={(e) => {
          e.preventDefault()
          dismiss()
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) dismiss()
        }}
      >
        <div>
          <div className="sb-confirm-icon">
            <Trash2 size={23} />
          </div>
          <h2 id="delete-heading">Delete topic?</h2>
          <p id="delete-description">
            Deleting <strong>“{request?.topic}”</strong> permanently removes its summary, quizzes,
            flashcards and study progress.
          </p>
          {error && <p role="alert">{error}</p>}
          <footer>
            <button ref={cancel} type="button" disabled={busy} onClick={dismiss}>
              Cancel
            </button>
            <button type="button" disabled={busy} onClick={remove}>
              {busy ? 'Deleting…' : 'Delete topic'}
            </button>
          </footer>
        </div>
      </dialog>
    </Context.Provider>
  )
}
