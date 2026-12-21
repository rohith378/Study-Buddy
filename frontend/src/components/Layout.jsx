import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useEffect } from 'react'
import {
  Bell,
  BookOpen,
  ChevronDown,
  Layers,
  ListChecks,
  LogOut,
  Search,
  Upload,
  CalendarClock,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import LibraryProvider, { useLibrary } from '../context/Library'
import AIAssistant from './AIAssistant'
import { Brand, Menu, ThemeSwitch } from './Controls'

function Header() {
  const { user, logout } = useAuth()
  const { due, failed, notes } = useLibrary()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [page, id] = pathname.slice(1).split('/')
  const suffix = id && ['summary', 'quiz', 'flashcards'].includes(page) ? '/' + id : ''
  const practice = ['flashcards', 'quiz'].includes(page)
  return (
    <header className="masthead">
      <div className="bar-inner">
        <Link to="/" className="brand-link">
          <Brand />
        </Link>
        <nav aria-label="Main">
          <Link className={!page || ['upload', 'summary'].includes(page) ? 'is-active' : ''} to="/">
            My library
          </Link>
          <Menu
            label="Practice"
            className="practice-menu"
            active={practice}
            trigger={
              <>
                Practice <ChevronDown size={15} />
              </>
            }
          >
            <Link to={'/quiz' + suffix}>
              <ListChecks />
              Practice quiz
            </Link>
            <Link to={'/flashcards' + suffix}>
              <Layers />
              Flashcards
            </Link>
            <Link to={'/summary' + suffix}>
              <BookOpen />
              Summaries
            </Link>
          </Menu>
          <NavLink to="/exam-prep">Exam Prep</NavLink>
          <NavLink to="/progress">Progress</NavLink>
        </nav>
        <div className="utilities">
          <NavLink to="/search" title="Search topics" aria-label="Search topics">
            <Search />
          </NavLink>
          <AIAssistant />
          <Menu
            className="alerts"
            label="Notifications"
            trigger={
              <>
                <Bell />
                {due.length > 0 && <i />}
              </>
            }
          >
            <h2>Notifications</h2>
            {due.length ? (
              <div className="due-list">
                {due.map(({ note, count }) => (
                  <Link key={note._id} to={'/flashcards/' + note._id + '?due=1'}>
                    <Layers />
                    <span>
                      {note.topic}
                      <small>
                        {count} {count === 1 ? 'card' : 'cards'} due for review
                      </small>
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <p>
                {failed
                  ? 'Couldn’t load reviews.'
                  : !notes
                    ? 'Checking reviews…'
                    : 'No flashcards due right now.'}
              </p>
            )}
            <hr />
            <Link to="/reminders">
              <CalendarClock />
              Email reminders
            </Link>
          </Menu>
          <Menu className="profile" label="Account" trigger={user.name?.trim()[0]?.toUpperCase() || 'S'}>
            <p>
              <b>{user.name}</b>
              <small>{user.email}</small>
            </p>
            <hr />
            <Link to="/upload">
              <Upload />
              Upload notes
            </Link>
            <Link to="/reminders">
              <CalendarClock />
              Email reminders
            </Link>
            <ThemeSwitch />
            <hr />
            <button
              onClick={() => {
                logout()
                navigate('/login', { replace: true })
              }}
            >
              <LogOut />
              Sign out
            </button>
          </Menu>
        </div>
      </div>
    </header>
  )
}

export default function Layout() {
  const { pathname, search } = useLocation()
  const { user } = useAuth()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname, search])
  return (
    <LibraryProvider key={user.id}>
      <Header />
      <main key={pathname + search}>
        <Outlet />
      </main>
    </LibraryProvider>
  )
}
