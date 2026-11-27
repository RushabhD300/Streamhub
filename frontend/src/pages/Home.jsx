import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { LayoutGrid, List, Clapperboard, SearchX, Plus } from 'lucide-react'
import { videoApi } from '../api'
import { errorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useUI } from '../context/UIContext'
import { VideoCard, VideoGrid, VideoRow, GridSkeleton, ListSkeleton } from '../components/VideoCard'
import { Button, EmptyState, ErrorState, Spinner, cx } from '../components/ui'
import { titleCase } from '../lib/format'

const SORTS = [
  { id: 'latest', label: 'Latest', sortBy: 'createdAt', sortType: 'desc' },
  { id: 'popular', label: 'Most viewed', sortBy: 'views', sortType: 'desc' },
  { id: 'oldest', label: 'Oldest', sortBy: 'createdAt', sortType: 'asc' },
  { id: 'longest', label: 'Longest', sortBy: 'duration', sortType: 'desc' },
]
const PAGE_SIZE = 12

const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

/** Paginated /videos feed with infinite scroll. */
function useVideoFeed(params) {
  const { dataVersion } = useUI()
  const [items, setItems] = useState([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const key = JSON.stringify(params)
  const reqId = useRef(0)

  const load = useCallback(
    async (p) => {
      const id = ++reqId.current
      setLoading(true)
      setError('')
      try {
        const res = await videoApi.list({ ...JSON.parse(key), page: p, limit: PAGE_SIZE })
        if (id !== reqId.current) return
        setItems((prev) => (p === 1 ? res.docs : [...prev, ...res.docs]))
        setHasMore(res.hasNextPage)
        setPage(p)
      } catch (err) {
        if (id === reqId.current) setError(errorMessage(err))
      } finally {
        if (id === reqId.current) setLoading(false)
      }
    },
    [key],
  )

  useEffect(() => {
    setItems([])
    load(1)
  }, [load, dataVersion])

  return { items, loading, error, hasMore, loadMore: () => load(page + 1), retry: () => load(1) }
}

function Sentinel({ onVisible, disabled }) {
  const ref = useRef(null)
  useEffect(() => {
    if (disabled || !ref.current) return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && onVisible(), { rootMargin: '600px' })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [onVisible, disabled])
  return <div ref={ref} className="h-px" />
}

function ViewToggle({ view, setView }) {
  return (
    <div className="flex rounded-xl border border-line bg-surface p-1">
      {[
        ['grid', LayoutGrid, 'Grid view'],
        ['list', List, 'List view'],
      ].map(([id, Icon, label]) => (
        <button
          key={id}
          onClick={() => setView(id)}
          aria-label={label}
          aria-pressed={view === id}
          className={cx('rounded-lg p-1.5 transition', view === id ? 'bg-raised text-fg' : 'text-muted hover:text-fg')}
        >
          <Icon className="size-4" />
        </button>
      ))}
    </div>
  )
}

function Feed({ params, view, empty }) {
  const { items, loading, error, hasMore, loadMore, retry } = useVideoFeed(params)
  if (error && !items.length) return <ErrorState message={error} onRetry={retry} />
  if (loading && !items.length) return view === 'grid' ? <GridSkeleton /> : <ListSkeleton />
  if (!items.length) return empty

  return (
    <>
      {view === 'grid' ? (
        <VideoGrid>
          {items.map((v) => (
            <VideoCard key={v._id} video={v} />
          ))}
        </VideoGrid>
      ) : (
        <div className="mx-auto max-w-5xl space-y-6">
          {items.map((v) => (
            <VideoRow key={v._id} video={v} />
          ))}
        </div>
      )}
      <Sentinel onVisible={loadMore} disabled={!hasMore || loading} />
      {loading && (
        <div className="grid place-items-center py-10">
          <Spinner />
        </div>
      )}
    </>
  )
}

const usePersistedView = (fallback) => {
  const [view, setView] = useState(() => {
    try {
      return localStorage.getItem('sh-view') || fallback
    } catch {
      return fallback
    }
  })
  const update = (v) => {
    setView(v)
    try {
      localStorage.setItem('sh-view', v)
    } catch {
      /* ignore */
    }
  }
  return [view, update]
}

export function Home() {
  const { user } = useAuth()
  const { openUpload } = useUI()
  const [sort, setSort] = useState('latest')
  const [view, setView] = usePersistedView('grid')
  const s = SORTS.find((x) => x.id === sort)

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted">{greeting()},</p>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            {titleCase(user?.fullName?.split(' ')[0] || 'there')} <span className="text-gradient">✦</span>
          </h1>
        </div>
        <ViewToggle view={view} setView={setView} />
      </div>
      <div className="no-scrollbar sticky top-16 z-10 -mx-4 mb-6 flex gap-2 overflow-x-auto bg-bg/85 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        {SORTS.map((x) => (
          <button
            key={x.id}
            onClick={() => setSort(x.id)}
            className={cx(
              'shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition',
              sort === x.id ? 'bg-fg text-bg' : 'bg-raised text-muted hover:bg-hover hover:text-fg',
            )}
          >
            {x.label}
          </button>
        ))}
      </div>
      <Feed
        params={{ sortBy: s.sortBy, sortType: s.sortType }}
        view={view}
        empty={
          <EmptyState
            icon={Clapperboard}
            title="No videos yet"
            body="Nothing has been published on Streamhub yet. Be the first to share something."
            action={
              <Button onClick={openUpload}>
                <Plus className="size-4" /> Upload a video
              </Button>
            }
          />
        }
      />
    </div>
  )
}

export function Search() {
  const [params] = useSearchParams()
  const q = params.get('q') || ''
  const [view, setView] = usePersistedView('list')
  return (
    <div>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted">Results for</p>
          <h1 className="font-display text-2xl font-bold tracking-tight">"{q}"</h1>
        </div>
        <ViewToggle view={view} setView={setView} />
      </div>
      <Feed
        params={{ query: q }}
        view={view}
        empty={<EmptyState icon={SearchX} title="No matches" body={`We couldn't find any videos for "${q}". Try a different keyword.`} />}
      />
    </div>
  )
}
