import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  BookOpen,
  Compass,
  MapPin,
  Search,
  Waves,
  Castle,
  Trees,
  Landmark,
  Sparkles,
  NotebookPen,
} from 'lucide-react'
import { asset } from './model'
import { collections, covers, featureIds, templates, useAtlas } from './atlas'
import { useTrips } from './db'
import { Button, Picture, Wind } from './components'
export default function Home() {
  const { destinations, byDestination } = useAtlas(),
    trips = useTrips(),
    [query, setQuery] = useState(''),
    nav = useNavigate(),
    d = destinations[0]
  const search = (e: React.FormEvent) => {
    e.preventDefault()
    const dest = destinations.find((x) => x.name.toLowerCase() === query.toLowerCase().trim())
    nav('/explore/' + (dest ?? d).id + (query && !dest ? '?q=' + encodeURIComponent(query) : ''))
  }
  return (
    <main className="home">
      <section className="hero">
        <div className="hero-paper">
          <div className="hero-copy">
            <div className="eyebrow hero-kicker">
              <span className="rule" />
              The destination atlas
            </div>
            <h1>
              Your next
              <br />
              <em>adventure</em>
              <br />
              starts here.
            </h1>
            <p>
              Discover beyond the ordinary. Explore Goa’s coast, culture and hidden corners, then
              make the journey your own.
            </p>
            <div className="actions">
              <Button asChild>
                <Link to={'/explore/' + d.id}>
                  <Compass size={18} />
                  Explore {d.name}
                </Link>
              </Button>
              <Link className="text-link" to="/planner">
                <BookOpen size={17} />
                Plan a trip
              </Link>
            </div>
          </div>
          <div className="hero-folio">
            <span className="cross" /> INDIA &nbsp; / &nbsp; WEST COAST
          </div>
        </div>
        <div className="hero-photo">
          <img
            src={asset('media/' + covers[featureIds.beach].file)}
            alt={covers[featureIds.beach].alt}
            fetchPriority="high"
          />
          <div className="photo-caption">
            <span>
              <MapPin size={15} />
              Palolem Beach
            </span>
            <small>Goa, India</small>
          </div>
          <div className="hero-seal" aria-hidden="true">
            <Wind size={46} />
          </div>
        </div>
      </section>
      <section className="discover-bar">
        <form onSubmit={search}>
          <Search size={19} />
          <input
            aria-label="Search destinations or places"
            placeholder="Search destinations or places"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button>Search</button>
        </form>
        <nav aria-label="Explore by category">
          {[
            ['Beaches', 'beach', Waves],
            ['Forts', 'fort', Castle],
            ['Nature', 'nature', Trees],
            ['Heritage', 'heritage', Landmark],
          ].map(([l, c, Icon]) => {
            const Glyph = Icon as typeof Waves
            return (
              <Link key={String(c)} to={'/explore/' + d.id + '?category=' + c}>
                <Glyph size={17} />
                {String(l)}
              </Link>
            )
          })}
        </nav>
      </section>
      <section className="section">
        <div className="section-heading">
          <div>
            <div className="eyebrow">
              <span className="rule" />
              Curated collections
            </div>
            <h2>
              Ways to <em>explore Goa.</em>
            </h2>
          </div>
          <Link className="text-link" to={'/explore/' + d.id}>
            View the atlas <Compass size={16} />
          </Link>
        </div>
        <div className="card-grid">
          {collections.map((c) => (
            <Link
              to={'/explore/' + d.id + '?collection=' + c.key}
              className="collection-card"
              key={c.key}
            >
              <div className="card-image">
                <Picture id={c.cover} />
                <span className="image-label">{c.interest}</span>
              </div>
              <div className="card-copy">
                <h3>{c.name}</h3>
                <p>{c.intro}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
      <section className="journal-band">
        <Wind size={60} />
        <div>
          <span className="eyebrow">Your travel journal</span>
          <h2>{trips.length ? 'Continue planning.' : 'Keep a little room for discovery.'}</h2>
          <p>
            {trips.length
              ? trips[0].name
              : 'Build a day-by-day itinerary from places you want to experience.'}
          </p>
        </div>
        <Button tone="quiet" asChild>
          <Link to={trips.length ? '/trips/' + trips[0].id : '/planner'}>
            <NotebookPen size={18} />
            {trips.length ? 'Open trip' : 'Create an itinerary'}
          </Link>
        </Button>
      </section>
      <section className="section">
        <div className="section-heading">
          <div>
            <div className="eyebrow">
              <span className="rule" />
              Suggested itineraries
            </div>
            <h2>
              Days by <em>design.</em>
            </h2>
          </div>
          <Link to="/itineraries" className="text-link">
            All itineraries
          </Link>
        </div>
        <div className="route-grid">
          {templates.slice(0, 3).map((t, i) => (
            <Link className="route-row" key={t.name} to={'/planner?template=' + i}>
              <BookOpen />
              <div>
                <small>
                  {t.days} {t.days === 1 ? 'day' : 'days'} · {d.name}
                </small>
                <h3>{t.name}</h3>
              </div>
            </Link>
          ))}
        </div>
      </section>
      <section className="home-bottom">
        <Sparkles size={20} />
        <p>Find your next stop among {byDestination(d.id).length} places in the atlas.</p>
        <Link to="/surprise" className="text-link">
          Surprise me
        </Link>
      </section>
    </main>
  )
}
