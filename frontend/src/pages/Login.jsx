import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { BookStack } from '../components/Cover'
import { Brand, ThemeSwitch } from '../components/Controls'
import api from '../utils/api'

export default function Login() {
  const [register, setRegister] = useState(false)
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login, user } = useAuth()
  const navigate = useNavigate()
  if (user) return <Navigate to="/" replace />

  async function submit(e) {
    e.preventDefault()
    if (loading) return
    setError('')
    setLoading(true)
    try {
      const form = Object.fromEntries(new FormData(e.currentTarget))
      const { data } = await api.post(register ? '/auth/register' : '/auth/login', form)
      login(data.user, data.token)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.response?.data?.message || 'Couldn’t connect. Please try again.')
    } finally {
      setLoading(false)
    }
  }
  return (
    <div className="welcome">
      <header>
        <Brand />
        <ThemeSwitch />
      </header>
      <div className="welcome-body">
        <section className="showcase">
          <BookStack />
          <h2>A shelf of your own.</h2>
          <p>Turn your notes into summaries, quizzes and flashcards.</p>
        </section>
        <form className="sign-in" onSubmit={submit}>
          <h1>{register ? 'Create account' : 'Welcome back'}</h1>
          <p>{register ? 'Start building your study library.' : 'Sign in to open your library.'}</p>
          {register && (
            <label className="field">
              Full name
              <input name="name" autoComplete="name" placeholder="Your name" maxLength={80} required />
            </label>
          )}
          <label className="field">
            Email
            <input
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@college.edu"
              required
            />
          </label>
          <label className="field" htmlFor="password">
            Password
          </label>
          <div className="password">
            <input
              id="password"
              name="password"
              type={show ? 'text' : 'password'}
              autoComplete={register ? 'new-password' : 'current-password'}
              minLength={register ? 8 : 1}
              placeholder={register ? 'At least 8 characters' : 'Enter your password'}
              required
            />
            <button
              type="button"
              onClick={() => setShow(!show)}
              aria-label={show ? 'Hide password' : 'Show password'}
            >
              {show ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>
          {error && (
            <p role="alert" className="danger">
              {error}
            </p>
          )}
          <button className="action" disabled={loading}>
            {loading ? 'Please wait…' : register ? 'Create account' : 'Sign in'} <ArrowRight size={19} />
          </button>
          <p>
            {register ? 'Already have an account? ' : 'New to Study Buddy? '}
            <button
              type="button"
              className="link"
              disabled={loading}
              onClick={() => {
                setRegister(!register)
                setError('')
                setShow(false)
              }}
            >
              {register ? 'Sign in' : 'Sign up'}
            </button>
          </p>
        </form>
      </div>
    </div>
  )
}
