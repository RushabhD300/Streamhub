import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  Film, ListVideo, MessageCircle, Users, Bell, BellRing, Plus, Pencil, Trash2, ThumbsUp, Settings2, ListMusic,
} from 'lucide-react'
import { playlistApi, subscriptionApi, tweetApi, userApi, videoApi, likeApi } from '../api'
import { errorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useUI } from '../context/UIContext'
import { useAsync } from '../lib/useAsync'
import { Avatar, Button, EmptyState, ErrorState, Tabs, Spinner, cx } from '../components/ui'
import { VideoCard, VideoGrid, GridSkeleton } from '../components/VideoCard'
import { PlaylistFormModal, ConfirmDialog } from '../components/VideoModals'
import { assetUrl, formatCount, plural, timeAgo, titleCase } from '../lib/format'

/* ---------------- Videos ---------------- */
function VideosTab({ channel, isMine }) {
  const { openUpload, dataVersion } = useUI()
  const { data, loading, error, reload } = useAsync(
    () => videoApi.list({ userId: channel._id, limit: 48 }),
    [channel._id, dataVersion],
  )
  if (error) return <ErrorState message={error} onRetry={reload} />
  if (loading) return <GridSkeleton count={6} />
  if (!data.docs.length)
    return (
      <EmptyState
        icon={Film}
        title={isMine ? 'Your channel is waiting' : 'No videos yet'}
        body={isMine ? 'Upload your first video to start building an audience.' : `@${channel.username} hasn't published any videos.`}
        action={isMine && <Button onClick={openUpload}><Plus className="size-4" /> Upload video</Button>}
      />
    )
  return (
    <VideoGrid>
      {data.docs.map((v) => (
        <VideoCard key={v._id} video={v} showOwner={false} />
      ))}
    </VideoGrid>
  )
}

/* ---------------- Playlists ---------------- */
export function PlaylistTile({ pl }) {
  return (
    <Link to={`/playlist/${pl._id}`} className="group block animate-fade-up">
      <div className="relative aspect-video">
        {/* stacked-card effect */}
        <div className="absolute inset-x-4 -top-2 h-full rounded-2xl bg-raised/60" />
        <div className="absolute inset-x-2 -top-1 h-full rounded-2xl bg-raised" />
        <div className="relative flex h-full flex-col justify-end overflow-hidden rounded-2xl border border-line bg-surface p-4">
          <div className="brand-gradient absolute -right-10 -top-10 size-32 rounded-full opacity-20 blur-2xl transition group-hover:opacity-40" />
          <ListMusic className="absolute left-4 top-4 size-6 text-accent" />
          <span className="absolute right-3 top-3 rounded-full bg-bg/80 px-2.5 py-1 text-[11px] font-semibold backdrop-blur">
            {plural(pl.totalVideos ?? 0, 'video')}
          </span>
          <p className="relative line-clamp-2 font-display text-lg font-semibold leading-tight group-hover:text-accent">{pl.name}</p>
        </div>
      </div>
      <p className="mt-2.5 line-clamp-1 text-sm text-muted">{pl.description}</p>
      <p className="text-xs text-muted">
        {formatCount(pl.totalViews)} views · updated {timeAgo(pl.updatedAt)}
      </p>
    </Link>
  )
}

export function PlaylistsGrid({ userId, isMine }) {
  const { data, loading, error, reload } = useAsync(() => playlistApi.byUser(userId), [userId])
  const [creating, setCreating] = useState(false)
  if (error) return <ErrorState message={error} onRetry={reload} />
  if (loading) return <div className="grid place-items-center py-16"><Spinner /></div>
  return (
    <>
      {data.length === 0 ? (
        <EmptyState
          icon={ListVideo}
          title="No playlists"
          body={isMine ? 'Group videos into collections you can come back to or share.' : "This channel hasn't created any playlists."}
          action={isMine && <Button onClick={() => setCreating(true)}><Plus className="size-4" /> New playlist</Button>}
        />
      ) : (
        <div className="grid gap-x-5 gap-y-8 pt-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {isMine && (
            <button
              onClick={() => setCreating(true)}
              className="flex aspect-video flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line text-sm font-semibold text-muted transition hover:border-accent hover:text-accent"
            >
              <Plus className="size-6" /> New playlist
            </button>
          )}
          {data.map((pl) => (
            <PlaylistTile key={pl._id} pl={pl} />
          ))}
        </div>
      )}
      <PlaylistFormModal open={creating} onClose={() => setCreating(false)} onSaved={reload} />
    </>
  )
}

/* ---------------- Posts (tweets) ---------------- */
function Post({ t, isMine, onChange, onDelete }) {
  const { toast } = useUI()
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(t.content)
  const like = async () => {
    const was = t.isLiked
    onChange({ ...t, isLiked: !was, likesCount: t.likesCount + (was ? -1 : 1) })
    try {
      await likeApi.tweet(t._id)
    } catch (err) {
      onChange(t)
      toast(errorMessage(err), 'error')
    }
  }
  const save = async () => {
    try {
      await tweetApi.update(t._id, text.trim())
      onChange({ ...t, content: text.trim() })
      setEditing(false)
    } catch (err) {
      toast(errorMessage(err), 'error')
    }
  }
  return (
    <article className="card group flex animate-fade-up gap-3 p-5">
      <Avatar src={t.ownerDetails?.avatar} name={t.ownerDetails?.username} size={40} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm">
            <span className="font-semibold">@{t.ownerDetails?.username}</span>
            <span className="ml-2 text-xs text-muted">{timeAgo(t.createdAt)}</span>
          </p>
          {isMine && !editing && (
            <div className="flex gap-1 opacity-0 transition group-hover:opacity-100">
              <button onClick={() => setEditing(true)} className="rounded-lg p-1.5 text-muted hover:bg-raised hover:text-fg" aria-label="Edit post"><Pencil className="size-3.5" /></button>
              <button onClick={() => onDelete(t)} className="rounded-lg p-1.5 text-muted hover:bg-raised hover:text-danger" aria-label="Delete post"><Trash2 className="size-3.5" /></button>
            </div>
          )}
        </div>
        {editing ? (
          <div className="mt-2">
            <textarea className="input min-h-20" value={text} onChange={(e) => setText(e.target.value)} autoFocus />
            <div className="mt-2 flex justify-end gap-2">
              <Button size="sm" variant="ghost" onClick={() => { setEditing(false); setText(t.content) }}>Cancel</Button>
              <Button size="sm" disabled={!text.trim()} onClick={save}>Save</Button>
            </div>
          </div>
        ) : (
          <p className="mt-1.5 whitespace-pre-line text-[15px] leading-7">{t.content}</p>
        )}
        <button onClick={like} className={cx('mt-3 inline-flex items-center gap-1.5 text-xs font-semibold', t.isLiked ? 'text-accent' : 'text-muted hover:text-fg')}>
          <ThumbsUp className={cx('size-4', t.isLiked && 'fill-current')} /> {t.likesCount}
        </button>
      </div>
    </article>
  )
}

function PostsTab({ channel, isMine }) {
  const { user } = useAuth()
  const { toast } = useUI()
  const { data, setData, loading, error, reload } = useAsync(() => tweetApi.byUser(channel._id), [channel._id])
  const [draft, setDraft] = useState('')
  const [posting, setPosting] = useState(false)
  const [toDelete, setToDelete] = useState(null)
  const MAX = 280

  const post = async () => {
    setPosting(true)
    try {
      const t = await tweetApi.create(draft.trim())
      setData((d) => [{ ...t, ownerDetails: { _id: user._id, username: user.username, avatar: user.avatar }, likesCount: 0, isLiked: false }, ...(d || [])])
      setDraft('')
      toast('Posted')
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setPosting(false)
    }
  }

  if (error) return <ErrorState message={error} onRetry={reload} />
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {isMine && (
        <div className="card p-4">
          <div className="flex gap-3">
            <Avatar src={user.avatar} name={user.fullName} size={40} />
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value.slice(0, MAX))}
              placeholder="Share an update with your subscribers…"
              className="min-h-20 flex-1 resize-none bg-transparent pt-2 text-[15px] outline-none placeholder:text-muted"
            />
          </div>
          <div className="mt-2 flex items-center justify-end gap-3 border-t border-line pt-3">
            <span className={cx('text-xs', draft.length > MAX - 20 ? 'text-accent' : 'text-muted')}>{draft.length}/{MAX}</span>
            <Button size="sm" loading={posting} disabled={!draft.trim()} onClick={post}>Post</Button>
          </div>
        </div>
      )}
      {loading ? (
        <div className="grid place-items-center py-16"><Spinner /></div>
      ) : data.length === 0 ? (
        <EmptyState
          icon={MessageCircle}
          title="No posts yet"
          body={isMine ? 'Posts are a quick way to talk to your audience between uploads.' : `@${channel.username} hasn't posted anything yet.`}
        />
      ) : (
        data.map((t) => (
          <Post
            key={t._id}
            t={t}
            isMine={isMine}
            onChange={(n) => setData((d) => d.map((x) => (x._id === n._id ? n : x)))}
            onDelete={setToDelete}
          />
        ))
      )}
      <ConfirmDialog
        open={!!toDelete}
        title="Delete this post?"
        body="It will be removed from your channel permanently."
        onClose={() => setToDelete(null)}
        onConfirm={async () => {
          try {
            await tweetApi.remove(toDelete._id)
            setData((d) => d.filter((x) => x._id !== toDelete._id))
            toast('Post deleted')
          } catch (err) {
            toast(errorMessage(err), 'error')
          }
        }}
      />
    </div>
  )
}

/* ---------------- Following ---------------- */
function FollowingTab({ channel, isMine }) {
  const { user } = useAuth()
  const { toast } = useUI()
  const { data, setData, loading, error, reload } = useAsync(() => subscriptionApi.subscribedTo(channel._id), [channel._id])
  const [q, setQ] = useState('')
  if (error) return <ErrorState message={error} onRetry={reload} />
  if (loading) return <div className="grid place-items-center py-16"><Spinner /></div>
  if (!data.length)
    return <EmptyState icon={Users} title="Not following anyone" body={isMine ? 'Channels you subscribe to will show up here.' : `@${channel.username} isn't subscribed to any channels.`} />

  const list = data
    .map((d) => d.subscribedChannel)
    .filter((c) => !q || c.username.includes(q.toLowerCase()) || c.fullName?.toLowerCase().includes(q.toLowerCase()))

  const unsubscribe = async (c) => {
    try {
      await subscriptionApi.toggle(c._id)
      setData((d) => d.filter((x) => x.subscribedChannel._id !== c._id))
      toast(`Unsubscribed from @${c.username}`)
    } catch (err) {
      toast(errorMessage(err), 'error')
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <input className="input mb-4" placeholder="Filter channels…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="divide-y divide-line rounded-2xl border border-line bg-surface">
        {list.map((c) => (
          <div key={c._id} className="flex items-center gap-4 p-4">
            <Link to={`/c/${c.username}`}><Avatar src={c.avatar} name={c.fullName} size={48} /></Link>
            <div className="min-w-0 flex-1">
              <Link to={`/c/${c.username}`} className="font-semibold hover:text-accent">{titleCase(c.fullName)}</Link>
              <p className="truncate text-xs text-muted">
                @{c.username}
                {c.latestVideo && <> · latest: {c.latestVideo.title}</>}
              </p>
            </div>
            {isMine && channel._id === user._id ? (
              <Button size="sm" variant="secondary" onClick={() => unsubscribe(c)}>Unsubscribe</Button>
            ) : (
              <Button size="sm" variant="outline" as={Link} to={`/c/${c.username}`}>View</Button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------------- Page ---------------- */
export default function Channel() {
  const { username } = useParams()
  const { user } = useAuth()
  const { toast } = useUI()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'videos'
  const { data: ch, setData, loading, error, reload } = useAsync(() => userApi.channel(username), [username])

  if (error) return <ErrorState message={error} onRetry={reload} />
  if (loading || !ch)
    return (
      <div>
        <div className="skeleton h-40 rounded-3xl sm:h-56" />
        <div className="mt-4 flex items-center gap-4 px-2">
          <div className="skeleton size-24 rounded-full" />
          <div className="space-y-2"><div className="skeleton h-6 w-48" /><div className="skeleton h-4 w-32" /></div>
        </div>
      </div>
    )

  const isMine = ch._id === user?._id
  const cover = assetUrl(ch.coverImage)

  const toggleSub = async () => {
    const was = ch.isSubscribed
    setData((d) => ({ ...d, isSubscribed: !was, subscribersCount: d.subscribersCount + (was ? -1 : 1) }))
    try {
      await subscriptionApi.toggle(ch._id)
    } catch (err) {
      setData((d) => ({ ...d, isSubscribed: was, subscribersCount: d.subscribersCount + (was ? 1 : -1) }))
      toast(errorMessage(err), 'error')
    }
  }

  const tabs = [
    { id: 'videos', label: 'Videos', icon: Film },
    { id: 'playlists', label: 'Playlists', icon: ListVideo },
    { id: 'posts', label: 'Posts', icon: MessageCircle },
    { id: 'following', label: 'Following', icon: Users },
  ]

  return (
    <div>
      <div className="relative h-40 overflow-hidden rounded-3xl border border-line bg-surface sm:h-56">
        {cover ? (
          <img src={cover} alt="" className="size-full object-cover" />
        ) : (
          <div className="size-full bg-[radial-gradient(ellipse_at_top_left,var(--accent),transparent_55%),radial-gradient(ellipse_at_bottom_right,var(--accent-2),transparent_50%)] opacity-40" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-bg/70 to-transparent" />
      </div>

      <div className="relative flex flex-wrap items-end gap-x-5 gap-y-3 px-2 sm:px-6">
        <Avatar src={ch.avatar} name={ch.fullName} size={112} ring className="-mt-12 shadow-2xl sm:-mt-14" />
        <div className="min-w-0 flex-1 pb-1 pt-3">
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">{titleCase(ch.fullName)}</h1>
          <p className="mt-0.5 text-sm text-muted">
            @{ch.username} · <span className="text-fg">{plural(ch.subscribersCount, 'subscriber')}</span> · {formatCount(ch.channelSubscribedToCount)} following
          </p>
        </div>
        <div className="flex gap-2 pb-1">
          {isMine ? (
            <>
              <Button as={Link} to="/settings" variant="secondary"><Settings2 className="size-4" /> Customize</Button>
              <Button as={Link} to="/studio">Studio</Button>
            </>
          ) : ch.isSubscribed ? (
            <Button variant="secondary" onClick={toggleSub}><BellRing className="size-4" /> Subscribed</Button>
          ) : (
            <Button onClick={toggleSub}><Bell className="size-4" /> Subscribe</Button>
          )}
        </div>
      </div>

      <div className="mt-6">
        <Tabs tabs={tabs} active={tab} onChange={(id) => setParams(id === 'videos' ? {} : { tab: id }, { replace: true })} />
      </div>
      <div className="mt-6">
        {tab === 'videos' && <VideosTab channel={ch} isMine={isMine} />}
        {tab === 'playlists' && <PlaylistsGrid userId={ch._id} isMine={isMine} />}
        {tab === 'posts' && <PostsTab channel={ch} isMine={isMine} />}
        {tab === 'following' && <FollowingTab channel={ch} isMine={isMine} />}
      </div>
    </div>
  )
}
