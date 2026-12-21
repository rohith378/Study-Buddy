import { useEffect, useState } from 'react'
import { Bell, Mail } from 'lucide-react'
import api from '../utils/api'
import LoadError from '../components/LoadError'
export default function Reminders() {
  const [saved, save] = useState(null),
    [form, set] = useState(null),
    [busy, wait] = useState(false),
    [message, say] = useState('')
  const [failed, fail] = useState(false)
  function load(data) {
    save(data)
    set(data)
  }
  useEffect(() => {
    api
      .get('/reminders/settings')
      .then((r) => load(r.data))
      .catch(() => fail(true))
  }, [])
  if (failed) return <LoadError />
  if (!form) return <p className="p-6">Loading…</p>
  const dirty = JSON.stringify(saved) !== JSON.stringify(form)
  function update(key, value) {
    set({ ...form, [key]: value })
    say('')
  }
  async function submit(test) {
    wait(true)
    try {
      const { data } = await api.post(
        test ? '/reminders/send-test' : '/reminders/settings',
        test ? { email: saved.email } : form,
      )
      if (!test) load(data)
      say(test ? data.message : 'Settings saved.')
    } catch (e) {
      say(e.response?.data?.message || 'Could not connect. Please try again.')
    } finally {
      wait(false)
    }
  }
  return (
    <section className="p-4 md:p-6 max-w-2xl">
      <p className="eyebrow">Study routine</p>
      <h1>Email reminders</h1>
      <p className="muted mb-6">Receive a list of recent topics and a link to continue studying.</p>
      <form
        className="panel"
        onSubmit={(e) => {
          e.preventDefault()
          submit(false)
        }}
      >
        <fieldset disabled={busy} className="space-y-5">
          <label className="flex gap-3 items-center font-bold">
            <Bell size={19} />
            Automatic reminders
            <input
              className="ml-auto w-5 h-5 accent-primary-600"
              type="checkbox"
              checked={form.enabled}
              onChange={(e) => update('enabled', e.target.checked)}
            />
          </label>
          {!form.available && (
            <p className="text-amber-800 text-sm">
              Email delivery is unavailable until the server is configured.
            </p>
          )}
          <label className="field">
            Reminder email address
            <input
              required
              type="email"
              value={form.email}
              onChange={(e) => update('email', e.target.value)}
            />
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {['daily', 'weekly', 'monthly', 'custom'].map((f) => (
              <button
                type="button"
                key={f}
                aria-pressed={f === form.frequency}
                className={
                  'capitalize text-sm p-3 rounded-xl border ' +
                  (form.frequency === f ? 'bg-primary-50 text-primary-800 border-primary-400' : '')
                }
                onClick={() => update('frequency', f)}
              >
                {f}
              </button>
            ))}
          </div>
          {form.frequency === 'custom' && (
            <label className="field">
              Repeat every (days)
              <input
                type="number"
                min="1"
                max="365"
                required
                value={form.interval || ''}
                onChange={(e) => update('interval', Number(e.target.value))}
              />
            </label>
          )}
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="field">
              Local time
              <input
                required
                type="time"
                value={form.time}
                onChange={(e) => update('time', e.target.value)}
              />
            </label>
            <label className="field">
              Time zone
              <input
                required
                list="zones"
                value={form.zone}
                onChange={(e) => update('zone', e.target.value)}
              />
            </label>
            <datalist id="zones">
              {(Intl.supportedValuesOf?.('timeZone') || ['Asia/Kolkata', 'UTC']).map((z) => (
                <option key={z}>{z}</option>
              ))}
            </datalist>
          </div>
          <p className="muted">
            {!dirty && saved.next
              ? 'Next reminder · ' +
                new Date(saved.next).toLocaleString('en-IN', { timeZone: saved.zone }) +
                ' ' +
                saved.zone
              : 'The first reminder uses the next occurrence of the selected time. Save changes before sending a test.'}
          </p>
          <div className="flex gap-3 flex-wrap">
            <button disabled={!dirty} className="action">
              Save settings
            </button>
            <button
              type="button"
              className="action secondary"
              disabled={dirty || !saved.available}
              onClick={() => submit(true)}
            >
              <Mail size={16} />
              Send test email
            </button>
          </div>
          <p role="status" className="text-primary-800 text-sm">
            {busy ? 'Please wait…' : message}
          </p>
        </fieldset>
      </form>
    </section>
  )
}
