import { useEffect, useRef, useState } from 'react'
import { Sun, Moon } from 'lucide-react'

export function Brand() {
  return (
    <span className="brand">
      <img alt="" src="/book.svg" />
      Study Buddy
    </span>
  )
}

export function ThemeSwitch() {
  const [dark, setDark] = useState(document.documentElement.dataset.theme === 'dark')
  const title = dark ? 'Light mode' : 'Dark mode'
  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label={title}
      title={title}
      onClick={() => {
        const value = dark ? 'light' : 'dark'
        document.documentElement.dataset.theme = value
        setDark(!dark)
        try {
          localStorage.setItem('sb_theme', value)
        } catch {}
      }}
    >
      {dark ? <Sun /> : <Moon />}
      <span>{title}</span>
    </button>
  )
}

export function Menu({ label, trigger, children, className = '', active = false }) {
  const [open, setOpen] = useState(false)
  const area = useRef(null)
  const button = useRef(null)
  useEffect(() => {
    if (!open) return
    const outside = (e) => {
      if (!area.current?.contains(e.target)) setOpen(false)
    }
    const escape = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        button.current?.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])
  return (
    <div ref={area} className={'menu ' + className}>
      <button
        ref={button}
        title={label}
        aria-label={label}
        aria-expanded={open}
        className={'trigger ' + (active ? 'is-active' : '')}
        onClick={() => setOpen(!open)}
      >
        {trigger}
      </button>
      {open && (
        <div
          className="popup"
          onClick={(e) => {
            if (e.target.closest('a,button')) {
              setOpen(false)
              button.current?.focus()
            }
          }}
        >
          {children}
        </div>
      )}
    </div>
  )
}
