import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { useAuth } from './AuthContext'
import { useNotifications } from '../components/Notifications'
import api from '../utils/api'
import { dueIndices } from '../utils/library.mjs'

const Library = createContext(null)
export const useLibrary = () => useContext(Library)

function readShelf(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key))
    if (Array.isArray(data?.saved) && Array.isArray(data?.recent)) return data
  } catch {}
  return { saved: [], recent: [] }
}

export default function LibraryProvider({ children }) {
  const { user } = useAuth()
  const { askDelete, notify } = useNotifications()
  const key = 'sb_shelf_' + user.id
  const [shelf, setShelf] = useState(() => readShelf(key))
  const [notes, setNotes] = useState(null)
  const [failed, setFailed] = useState(false)
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const controller = new AbortController()
    api
      .get('/notes', { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return
        // Preserve a topic created while the initial list request was pending.
        setNotes((current) =>
          current ? [...current, ...data.filter((n) => !current.some((c) => c._id === n._id))] : data,
        )
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true)
      })
    const timer = setInterval(() => setNow(Date.now()), 60000)
    return () => {
      controller.abort()
      clearInterval(timer)
    }
  }, [])
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(shelf))
    } catch {}
  }, [key, shelf])

  function toggleSave(id) {
    const saved = shelf.saved.includes(id)
    setShelf((prev) => ({
      ...prev,
      saved: saved ? prev.saved.filter((i) => i !== id) : [id, ...prev.saved],
    }))
    notify(saved ? 'Removed from Saved.' : 'Saved on this device.', 'success')
  }
  function remove(note, after) {
    askDelete(note.topic, async () => {
      await api.delete('/notes/' + note._id)
      setNotes((list) => list.filter((n) => n._id !== note._id))
      setShelf((prev) => ({
        saved: prev.saved.filter((i) => i !== note._id),
        recent: prev.recent.filter((i) => i !== note._id),
      }))
      after?.()
    })
  }
  function add({ rawText, ...note }) {
    setNotes((list) => [note, ...(list || []).filter((n) => n._id !== note._id)])
    setFailed(false)
  }
  function update(id, fn) {
    setNotes((list) => list.map((n) => (n._id === id ? fn(n) : n)))
  }
  const remember = useCallback((id) => {
    setShelf((prev) =>
      prev.recent[0] === id
        ? prev
        : { ...prev, recent: [id, ...prev.recent.filter((i) => i !== id)].slice(0, 50) },
    )
  }, [])
  const due = (notes || [])
    .map((note) => ({ note, count: dueIndices(note, now).length }))
    .filter((x) => x.count)
  return (
    <Library.Provider
      value={{
        notes,
        failed: failed && !notes,
        shelf,
        toggleSave,
        remove,
        add,
        update,
        remember,
        now,
        due,
      }}
    >
      {children}
    </Library.Provider>
  )
}
