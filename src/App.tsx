import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { HashRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { useRegisterSW } from 'virtual:pwa-register/react'
import {
  BookOpen,
  Bookmark,
  Compass,
  Ellipsis,
  Map,
  Menu,
  PenLine,
  Settings as Gear,
  Sparkles,
  X,
} from 'lucide-react'
import { MotionConfig } from 'motion/react'
import { AtlasProvider, useNotice } from './atlas'
import { db } from './db'
import { Wind } from './components'
import Home from './Home'
const Explore = lazy(() => import('./Explore'))
const page = <T extends Record<string, unknown>, K extends keyof T>(
  load: () => Promise<T>,
  key: K,
) => lazy(async () => ({ default: (await load())[key] as React.ComponentType }))
const PlaceDetails = page(() => import('./Places'), 'PlaceDetails'),
  Saved = page(() => import('./Places'), 'Saved'),
  Surprise = page(() => import('./Places'), 'Surprise')
const Itineraries = page(() => import('./Planner'), 'Itineraries'),
  Planner = page(() => import('./Planner'), 'Planner'),
  Trips = page(() => import('./Trips'), 'Trips'),
  TripPage = page(() => import('./Trips'), 'TripPage'),
  SettingsPage = page(() => import('./Info'), 'Settings'),
  About = page(() => import('./Info'), 'About')
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <main className="loading">
        <h1>Journal unavailable</h1>
        <p>
          Your browser could not open this page. Check that local storage is enabled and reload.
        </p>
        <button onClick={() => location.reload()}>Reload</button>
      </main>
    ) : (
      this.props.children
    )
  }
}
const links = [
  { to: '/explore/goa', label: 'Explore', Icon: Compass },
  { to: '/itineraries', label: 'Itineraries', Icon: Map },
  { to: '/trips', label: 'My trips', Icon: BookOpen },
  { to: '/saved', label: 'Saved', Icon: Bookmark },
]
function Shell() {
  const location = useLocation(),
    [menu, setMenu] = useState(false),
    [online, setOnline] = useState(navigator.onLine),
    { message, notify } = useNotice(),
    theme = useLiveQuery(
      async () => (await db.prefs.get('theme'))?.value ?? 'system',
      [],
      'system',
    ),
    {
      needRefresh: [refresh, setRefresh],
      updateServiceWorker,
    } = useRegisterSW(),
    menuRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    setMenu(false)
    window.scrollTo(0, 0)
  }, [location.pathname])
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])
  useEffect(() => {
    if (!message) return
    const t = setTimeout(() => notify(''), 6500)
    return () => clearTimeout(t)
  }, [message, notify])
  useEffect(() => {
    const fn = () => setOnline(navigator.onLine)
    window.addEventListener('online', fn)
    window.addEventListener('offline', fn)
    return () => {
      window.removeEventListener('offline', fn)
      window.removeEventListener('online', fn)
    }
  }, [])
  useEffect(() => {
    if (!menu) return
    const key = (e: KeyboardEvent) => {
        if (e.key === 'Escape') setMenu(false)
      },
      close = (e: PointerEvent) => {
        if (
          !menuRef.current?.contains(e.target as Node) &&
          !(e.target as Element).closest('[data-menu-toggle]')
        )
          setMenu(false)
      }
    window.addEventListener('keydown', key)
    window.addEventListener('pointerdown', close)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('pointerdown', close)
    }
  }, [menu])
  return (
    <>
      <a
        className="skip"
        href="#content"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('content')?.focus()
        }}
      >
        Skip to content
      </a>
      <header className="masthead">
        <div className="mast-inner">
          <Link to="/" className="brand" aria-label="Roam home">
            <Wind size={39} />
            <span>
              Roam<span className="brand-period">.</span>
            </span>
          </Link>
          <nav className="desktop-nav" aria-label="Main navigation">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to}>
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="mast-actions">
            <Link to="/planner" className="nav-plan">
              <PenLine size={16} />
              Plan a trip
            </Link>
            <button
              className="menu-toggle"
              data-menu-toggle
              aria-label="More navigation"
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>
      </header>
      {menu && (
        <nav className="menu-pop" aria-label="More navigation links" ref={menuRef}>
          <Link to="/surprise">
            <Sparkles />
            Surprise me
          </Link>
          <Link to="/settings">
            <Gear />
            Settings
          </Link>
          <Link to="/about">
            <BookOpen />
            About & credits
          </Link>
          <Link to="/planner">
            <PenLine />
            Plan a trip
          </Link>
        </nav>
      )}
      {!online && (
        <div className="status-strip">
          Offline · your journal and downloaded places are available.
        </div>
      )}
      {refresh && (
        <div className="status-strip">
          An atlas update is ready.{' '}
          <button onClick={() => updateServiceWorker(true)}>Update now</button>
          <button aria-label="Dismiss update" onClick={() => setRefresh(false)}>
            ×
          </button>
        </div>
      )}
      <div id="content" tabIndex={-1}>
        <Suspense fallback={<div className="loading">Opening page…</div>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/explore/:destination" element={<Explore />} />
            <Route path="/place/:placeId" element={<PlaceDetails />} />
            <Route path="/itineraries" element={<Itineraries />} />
            <Route path="/planner" element={<Planner />} />
            <Route path="/trips" element={<Trips />} />
            <Route path="/trips/:tripId" element={<TripPage />} />
            <Route path="/saved" element={<Saved />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/about" element={<About />} />
            <Route path="/surprise" element={<Surprise />} />
            <Route
              path="*"
              element={
                <main className="page">
                  <h1>Page unavailable</h1>
                  <Link to="/">Return to Roam</Link>
                </main>
              }
            />
          </Routes>
        </Suspense>
      </div>
      {!location.pathname.startsWith('/explore/') && (
        <footer>
          <Link className="brand" to="/">
            <Wind size={28} />
            Roam.
          </Link>
          <span>Discover beyond the ordinary.</span>
          <div>
            <Link to="/settings">Privacy & settings</Link>
            <Link to="/about">Credits</Link>
            <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>
          </div>
        </footer>
      )}
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {links.map(({ to, label, Icon }) => (
          <NavLink key={to} to={to}>
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
        <button aria-label="More" data-menu-toggle onClick={() => setMenu(!menu)}>
          <Ellipsis size={18} />
          More
        </button>
      </nav>
      {message && (
        <div className="toast" role="status">
          {message}
          <button onClick={() => notify('')} aria-label="Dismiss notification">
            <X size={15} />
          </button>
        </div>
      )}
    </>
  )
}
export default function App() {
  return (
    <Boundary>
      <MotionConfig reducedMotion="user">
        <AtlasProvider>
          <HashRouter>
            <Shell />
          </HashRouter>
        </AtlasProvider>
      </MotionConfig>
    </Boundary>
  )
}
