import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { History as HistoryIcon, ThumbsUp, Users, ListVideo, Pencil, Trash2, X, Play, Film } from 'lucide-react'
import { likeApi, playlistApi, subscriptionApi, userApi } from '../api'
import { errorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useUI } from '../context/UIContext'
import { useAsync } from '../lib/useAsync'
import { Avatar, Button, EmptyState, ErrorState, PageHeader } from '../components/ui'
import { VideoCard, VideoGrid, VideoRow, GridSkeleton, ListSkeleton } from '../components/VideoCard'
import { PlaylistsGrid } from './Channel'
import { ConfirmDialog, PlaylistFormModal } from '../components/VideoModals'
import { assetUrl, formatCount, plural, timeAgo, titleCase } from '../lib/format'

export function Library() {
  const { user } = useAuth()
  return (
    <div>
      <PageHeader eyebrow="Library" title="Your playlists" subtitle="Collections you've curated. Open one to play it through or share it." />
      <PlaylistsGrid userId={user._id} isMine />
    </div>
  )
}

export function Liked() {
  const { data, loading, error, reload } = useAsync(() => likeApi.likedVideos(), [])
  const videos = (data || []).map((d) => d.likedVideo).filter(Boolean)
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader eyebrow="Library" title="Liked videos" subtitle={!loading && !error ? plural(videos.length, 'video') : undefined} />
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading ? (
        <ListSkeleton />
      ) : videos.length === 0 ? (
        <EmptyState icon={ThumbsUp} title="No liked videos" body="Tap the like button on a video and it'll be saved here." action={<Button as={Link} to="/">Browse videos</Button>} />
      ) : (
        <div className="space-y-6">
          {videos.map((v) => (
            <VideoRow key={v._id} video={v} />
          ))}
        </div>
      )}
    </div>
  )
}

export function History() {
  const { data, loading, error, reload } = useAsync(() => userApi.history(), [])
  // $addToSet keeps insertion order (oldest first); show most recent first.
  const videos = [...(data || [])].reverse()
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader eyebrow="Library" title="Watch history" subtitle="Videos you've watched, most recent first." />
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading ? (
        <ListSkeleton />
      ) : videos.length === 0 ? (
        <EmptyState icon={HistoryIcon} title="Nothing watched yet" body="Videos you watch will show up here so you can find them again." action={<Button as={Link} to="/">Start watching</Button>} />
      ) : (
        <div className="space-y-6">
          {videos.map((v) => (
            <VideoRow key={v._id} video={v} />
          ))}
        </div>
      )}
    </div>
  )
}

export function Subscriptions() {
  const { user } = useAuth()
  const { data, loading, error, reload } = useAsync(() => subscriptionApi.subscribedTo(user._id), [user._id])
  const channels = (data || []).map((d) => d.subscribedChannel)
  const latest = channels
    .filter((c) => c.latestVideo)
    .map((c) => ({ ...c.latestVideo, ownerDetails: { username: c.username, fullName: c.fullName, avatar: c.avatar } }))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

  if (error) return <ErrorState message={error} onRetry={reload} />
  return (
    <div>
      <PageHeader eyebrow="Following" title="Subscriptions" subtitle={!loading ? plural(channels.length, 'channel') : undefined} />
      {loading ? (
        <GridSkeleton count={6} />
      ) : channels.length === 0 ? (
        <EmptyState icon={Users} title="No subscriptions yet" body="Subscribe to creators you like and their newest uploads will collect here." action={<Button as={Link} to="/">Discover creators</Button>} />
      ) : (
        <>
          <div className="no-scrollbar -mx-4 mb-10 flex gap-6 overflow-x-auto px-4 pb-2">
            {channels.map((c) => (
              <Link key={c._id} to={`/c/${c.username}`} className="group flex w-20 shrink-0 flex-col items-center gap-2 text-center">
                <span className="brand-gradient rounded-full p-[2px] transition group-hover:scale-105">
                  <Avatar src={c.avatar} name={c.fullName} size={64} className="ring-2 ring-bg" />
                </span>
                <span className="w-full truncate text-xs font-medium text-muted group-hover:text-fg">{titleCase(c.fullName)}</span>
              </Link>
            ))}
          </div>
          <h2 className="mb-5 font-display text-lg font-semibold">Latest from your channels</h2>
          {latest.length ? (
            <VideoGrid>
              {latest.map((v) => (
                <VideoCard key={v._id} video={v} />
              ))}
            </VideoGrid>
          ) : (
            <p className="text-sm text-muted">Your channels haven't uploaded anything yet.</p>
          )}
        </>
      )}
    </div>
  )
}

export function PlaylistDetail() {
  const { playlistId } = useParams()
  const { user } = useAuth()
  const { toast } = useUI()
  const navigate = useNavigate()
  const { data: pl, setData, loading, error, reload } = useAsync(() => playlistApi.get(playlistId), [playlistId])
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)

  if (error) return <ErrorState message={error} onRetry={reload} />
  if (loading || !pl)
    return (
      <div className="grid gap-8 lg:grid-cols-[360px_1fr]">
        <div className="skeleton h-96 rounded-3xl" />
        <ListSkeleton />
      </div>
    )

  // owner is projected without _id; compare by username instead.
  const isMine = pl.owner?.username === user?.username
  const videos = pl.videos || []
  const cover = assetUrl(videos[0]?.thumbnail)

  const removeVideo = async (v) => {
    try {
      await playlistApi.removeVideo(v._id, pl._id)
      setData((d) => ({ ...d, videos: d.videos.filter((x) => x._id !== v._id), totalVideos: d.totalVideos - 1 }))
      toast('Removed from playlist')
    } catch (err) {
      toast(errorMessage(err), 'error')
    }
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[360px_1fr]">
      <aside className="relative overflow-hidden rounded-3xl border border-line bg-surface p-5 lg:sticky lg:top-24">
        {cover && <img src={cover} alt="" className="absolute inset-0 size-full scale-125 object-cover opacity-25 blur-3xl" />}
        <div className="relative">
          <div className="aspect-video overflow-hidden rounded-2xl bg-raised">
            {cover ? <img src={cover} alt="" className="size-full object-cover" /> : <div className="brand-gradient grid size-full place-items-center opacity-40"><ListVideo className="size-10" /></div>}
          </div>
          <h1 className="mt-5 font-display text-2xl font-bold leading-tight tracking-tight">{pl.name}</h1>
          <Link to={`/c/${pl.owner?.username}`} className="mt-3 flex items-center gap-2 text-sm font-semibold hover:text-accent">
            <Avatar src={pl.owner?.avatar} name={pl.owner?.fullName} size={28} /> {titleCase(pl.owner?.fullName)}
          </Link>
          <p className="mt-3 text-xs text-muted">
            {plural(pl.totalVideos ?? videos.length, 'video')} · {formatCount(pl.totalViews)} views · updated {timeAgo(pl.updatedAt)}
          </p>
          <p className="mt-3 whitespace-pre-line text-sm leading-6 text-fg/80">{pl.description}</p>
          <div className="mt-5 flex gap-2">
            {videos[0] && (
              <Button as={Link} to={`/watch/${videos[0]._id}`} className="flex-1">
                <Play className="size-4 fill-current" /> Play all
              </Button>
            )}
            {isMine && (
              <>
                <Button variant="secondary" size="icon" onClick={() => setEditing(true)} aria-label="Edit playlist"><Pencil className="size-4" /></Button>
                <Button variant="secondary" size="icon" onClick={() => setDeleting(true)} aria-label="Delete playlist"><Trash2 className="size-4 text-danger" /></Button>
              </>
            )}
          </div>
        </div>
      </aside>

      <section>
        {videos.length === 0 ? (
          <EmptyState icon={Film} title="This playlist is empty" body={isMine ? 'Use "Save" on any video to add it here.' : 'No videos have been added yet.'} />
        ) : (
          <ol className="space-y-3">
            {videos.map((v, i) => (
              <li key={v._id} className="flex items-center gap-3 rounded-2xl p-2 transition hover:bg-surface">
                <span className="w-6 shrink-0 text-center text-sm font-semibold text-muted">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <VideoRow
                    video={{ ...v, ownerDetails: undefined }}
                    compact
                    actions={
                      isMine && (
                        <button onClick={() => removeVideo(v)} className="rounded-lg p-1.5 text-muted hover:bg-raised hover:text-danger" aria-label="Remove from playlist">
                          <X className="size-4" />
                        </button>
                      )
                    }
                  />
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <PlaylistFormModal open={editing} initial={pl} onClose={() => setEditing(false)} onSaved={(u) => setData((d) => ({ ...d, name: u?.name ?? d.name, description: u?.description ?? d.description }))} />
      <ConfirmDialog
        open={deleting}
        title="Delete playlist?"
        body={`"${pl.name}" will be deleted. The videos themselves won't be affected.`}
        onClose={() => setDeleting(false)}
        onConfirm={async () => {
          try {
            await playlistApi.remove(pl._id)
            toast('Playlist deleted')
            navigate('/library')
          } catch (err) {
            toast(errorMessage(err), 'error')
          }
        }}
      />
    </div>
  )
}
