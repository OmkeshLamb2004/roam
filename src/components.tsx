import { Link } from 'react-router-dom'
import {
  Anchor,
  Bookmark,
  Camera,
  Castle,
  Church,
  Coffee,
  Compass,
  Landmark,
  Leaf,
  MapPin,
  Mountain,
  Music2,
  ShoppingBasket,
  Trees,
  Waves,
  type LucideIcon,
} from 'lucide-react'
import { Slot } from '@radix-ui/react-slot'
import { cva } from 'class-variance-authority'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { covers, perform } from './atlas'
import { db } from './db'
import { asset, pretty, type Place } from './model'
export const categoryIcons: Record<string, LucideIcon> = {
  beach: Waves,
  fort: Castle,
  heritage: Landmark,
  art: Camera,
  nature: Trees,
  waterfall: Waves,
  market: ShoppingBasket,
  viewpoint: Mountain,
  worship: Church,
  food: Coffee,
  nightlife: Music2,
  adventure: Anchor,
  wildlife: Leaf,
}
export const iconFor = (c: string) => categoryIcons[c] ?? MapPin
export function Wind({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 72 72" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="1.3">
        <circle cx="36" cy="36" r="23" />
        <circle cx="36" cy="36" r="19" strokeDasharray="1 4" />
        <path d="m36 2 4.6 27 15-12-13 15L70 36l-27 4 12 15-15-12-4 27-4-27-15 12 12-15L2 36l27-4-12-15 15 12z" />
      </g>
      <path d="m36 3 0 33 5-6zM69 36H36l6 4zM36 69V36l-4 6zM3 36h33l-6-4z" fill="currentColor" />
    </svg>
  )
}
const buttonStyle = cva('btn', {
  variants: { tone: { main: 'primary', quiet: 'secondary', wine: 'wine' } },
  defaultVariants: { tone: 'main' },
})
export function Button({
  tone,
  asChild,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: 'main' | 'quiet' | 'wine'
  asChild?: boolean
}) {
  const Tag = asChild ? Slot : 'button'
  return <Tag className={buttonStyle({ tone }) + ' ' + className} {...props} />
}
export function PageHead({
  kicker,
  title,
  children,
}: {
  kicker?: string
  title: string
  children?: ReactNode
}) {
  return (
    <header className="page-head">
      {kicker && <span className="eyebrow">{kicker}</span>}
      <h1>{title}</h1>
      {children && <p>{children}</p>}
    </header>
  )
}
export function Picture({
  id,
  category = '',
  large = false,
}: {
  id: string
  category?: string
  large?: boolean
}) {
  const cover = covers[id]
  const Glyph = iconFor(category)
  return cover ? (
    <img
      src={asset('media/' + cover.file)}
      alt={cover.alt}
      loading={large ? 'eager' : 'lazy'}
      className="photo"
    />
  ) : (
    <div
      className={'illustration tone-' + (category.length % 3)}
      aria-label={pretty(category) + ' illustration'}
    >
      <Wind size={130} />
      <Glyph size={44} />
    </div>
  )
}
export function SaveButton({ id, saved = false }: { id: string; saved?: boolean }) {
  return (
    <button
      className={'icon-btn save-button ' + (saved ? 'on' : '')}
      aria-label={saved ? 'Remove saved place' : 'Save place'}
      aria-pressed={saved}
      onClick={() =>
        perform(
          () =>
            db.editMemory(id, (m) => {
              m.saved = !m.saved
            }),
          saved ? 'Removed from saved places' : 'Saved to your journal',
        )
      }
    >
      <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} />
    </button>
  )
}
export function PlaceCard({ place, saved }: { place: Place; saved?: boolean }) {
  return (
    <article className="place-card">
      <div className="card-image">
        <Link to={'/place/' + place.id}>
          <Picture id={place.id} category={place.category} />
        </Link>
        <SaveButton id={place.id} saved={saved} />
      </div>
      <div className="card-copy">
        <span className="eyebrow">{pretty(place.category)}</span>
        <h3>
          <Link to={'/place/' + place.id}>{place.name}</Link>
        </h3>
        <small>
          <MapPin size={13} />
          {place.locality || place.region || 'Goa'}
        </small>
      </div>
    </article>
  )
}
export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <Compass size={32} />
      <h3>{title}</h3>
      {children}
    </div>
  )
}
