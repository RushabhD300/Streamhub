import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ThumbsUp, Share2, ListPlus, Bell, BellRing, MoreHorizontal, Pencil, Trash2, MessageSquare } from 'lucide-react'
import { commentApi, likeApi, subscriptionApi, videoApi } from '../api'
import { errorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useUI } from '../context/UIContext'
import { useAsync } from '../lib/useAsync'
import { Avatar, Button, ErrorState, Spinner, cx } from '../components/ui'
import { VideoRow, ListSkeleton } from '../components/VideoCard'
import { SaveToPlaylistModal } from '../components/VideoModals'
import { formatCount, plural, timeAgo } from '../lib/format'

function Pill({ active, onClick, icon: Icon, children, label }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      className={cx(
        'inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold transition active:scale-95',
        active ? 'bg-accent-soft text-accent' : 'bg-raised hover:bg-hover',
      )}
    >
      <Icon className={cx('size-4', active && 'fill-current')} />
      {children}
    </button>
  )
}

function Description({ text, views, createdAt }) {
  const [open, setOpen] = useState(false)
  const long = (text?.length || 0) > 220 || (text?.split('\n').length || 0) > 3
  return (
    <div className="mt-4 rounded-2xl bg-surface p-4 text-sm">
      <p className="font-semibold">
        {formatCount(views)} views · {timeAgo(createdAt)}
      </p>
      <p className={cx('mt-2 whitespace-pre-line leading-6 text-fg/85', !open && 'line-clamp-3')}>{text}</p>
      {long && (
        <button onClick={() => setOpen((o) => !o)} className="mt-2 font-semibold text-accent">
          {open ? 'Show less' : 'Show more'}
        </button>
      )}
    </div>
  )
}

function CommentItem({ c, me, onChange, onDelete }) {
  const { toast } = useUI()
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(c.content)
  const [menu, setMenu] = useState(false)
  const mine = c.ownerDetails?._id === me?._id

  const like = async () => {
    const was = c.isLiked
    onChange({ ...c, isLiked: !was, likesCount: c.likesCount + (was ? -1 : 1) })
    try {
      await likeApi.comment(c._id)
    } catch (err) {
      onChange(c)
      toast(errorMessage(err), 'error')
    }
  }
  const save = async () => {
    try {
      const updated = await commentApi.update(c._id, text.trim())
      onChange({ ...c, content: updated?.content ?? text.trim() })
      setEditing(false)
    } catch (err) {
      toast(errorMessage(err), 'error')
    }
  }

  return (
    <div className="group flex animate-fade-up gap-3">
      <Link to={`/c/${c.ownerDetails?.username}`}>
        <Avatar src={c.ownerDetails?.avatar} name={c.ownerDetails?.fullName || c.ownerDetails?.username} size={38} />
      </Link>
      <div className="min-w-0 flex-1">
        <p className="text-xs">
          <Link to={`/c/${c.ownerDetails?.username}`} className="font-semibold hover:text-accent">
            @{c.ownerDetails?.username}
          </Link>
          <span className="ml-2 text-muted">{timeAgo(c.createdAt)}</span>
        </p>
        {editing ? (
          <div className="mt-1.5">
            <textarea className="input min-h-16" value={text} onChange={(e) => setText(e.target.value)} autoFocus />
            <div className="mt-2 flex justify-end gap-2">
              <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
              <Button size="sm" disabled={!text.trim()} onClick={save}>Save</Button>
            </div>
          </div>
        ) : (
          <p className="mt-1 whitespace-pre-line text-sm leading-6">{c.content}</p>
        )}
        <button
          onClick={like}
          className={cx('mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold', c.isLiked ? 'text-accent' : 'text-muted hover:text-fg')}
        >
          <ThumbsUp className={cx('size-3.5', c.isLiked && 'fill-current')} /> {c.likesCount || ''}
        </button>
      </div>
      {mine && !editing && (
        <div className="relative">
          <button onClick={() => setMenu((m) => !m)} className="rounded-lg p-1.5 text-muted opacity-0 hover:bg-raised group-hover:opacity-100 focus:opacity-100" aria-label="Comment options">
            <MoreHorizontal className="size-4" />
          </button>
          {menu && (
            <div className="absolute right-0 z-10 w-36 animate-pop rounded-xl border border-line bg-surface p-1 shadow-xl" onMouseLeave={() => setMenu(false)}>
              <button onClick={() => { setEditing(true); setMenu(false) }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-raised">
                <Pencil className="size-3.5" /> Edit
              </button>
              <button onClick={() => { onDelete(c); setMenu(false) }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-danger hover:bg-raised">
                <Trash2 className="size-3.5" /> Delete
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function Comments({ videoId }) {
  const { user } = useAuth()
  const { toast } = useUI()
  const [items, setItems] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [draft, setDraft] = useState('')
  const [focused, setFocused] = useState(false)
  const [posting, setPosting] = useState(false)

  const load = async (p) => {
    setLoading(true)
    try {
      const res = await commentApi.list(videoId, { page: p, limit: 15 })
      setItems((prev) => (p === 1 ? res.docs : [...prev, ...res.docs]))
      setTotal(res.totalDocs)
      setHasMore(res.hasNextPage)
      setPage(p)
    } catch {
      /* comments are secondary; fail quietly */
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
    load(1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId])

  const post = async () => {
    setPosting(true)
    try {
      const c = await commentApi.add(videoId, draft.trim())
      setItems((prev) => [
        { ...c, ownerDetails: { _id: user._id, username: user.username, fullName: user.fullName, avatar: user.avatar }, likesCount: 0, isLiked: false },
        ...prev,
      ])
      setTotal((t) => t + 1)
      setDraft('')
      setFocused(false)
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setPosting(false)
    }
  }

  const remove = async (c) => {
    try {
      await commentApi.remove(c._id)
      setItems((prev) => prev.filter((x) => x._id !== c._id))
      setTotal((t) => t - 1)
      toast('Comment deleted')
    } catch (err) {
      toast(errorMessage(err), 'error')
    }
  }

  return (
    <section className="mt-8">
      <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
        <MessageSquare className="size-5 text-accent" /> {plural(total, 'comment')}
      </h2>
      <div className="mt-5 flex gap-3">
        <Avatar src={user?.avatar} name={user?.fullName} size={38} />
        <div className="flex-1">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onFocus={() => setFocused(true)}
            rows={focused ? 3 : 1}
            placeholder="Add a comment…"
            className="input resize-none"
          />
          {(focused || draft) && (
            <div className="mt-2 flex justify-end gap-2">
              <Button size="sm" variant="ghost" onClick={() => { setDraft(''); setFocused(false) }}>Cancel</Button>
              <Button size="sm" loading={posting} disabled={!draft.trim()} onClick={post}>Comment</Button>
            </div>
          )}
        </div>
      </div>
      <div className="mt-8 space-y-6">
        {items.map((c) => (
          <CommentItem
            key={c._id}
            c={c}
            me={user}
            onChange={(n) => setItems((prev) => prev.map((x) => (x._id === n._id ? n : x)))}
            onDelete={remove}
          />
        ))}
        {loading && <div className="grid place-items-center py-4"><Spinner /></div>}
        {!loading && hasMore && (
          <Button variant="secondary" size="sm" className="w-full" onClick={() => load(page + 1)}>Load more comments</Button>
        )}
      </div>
    </section>
  )
}

function UpNext({ currentId }) {
  const { data, loading } = useAsync(() => videoApi.list({ limit: 15 }), [])
  const list = (data?.docs || []).filter((v) => v._id !== currentId)
  return (
    <aside>
      <h2 className="mb-4 font-display text-lg font-semibold">Up next</h2>
      {loading ? (
        <ListSkeleton compact count={6} />
      ) : list.length ? (
        <div className="space-y-4">
          {list.map((v) => (
            <VideoRow key={v._id} video={v} compact />
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted">Nothing else to watch yet.</p>
      )}
    </aside>
  )
}

export default function Watch() {
  const { videoId } = useParams()
  const { user } = useAuth()
  const { toast } = useUI()
  const { data: v, error, loading, reload, setData } = useAsync(() => videoApi.get(videoId), [videoId])
  const [saveOpen, setSaveOpen] = useState(false)

  if (error) return <ErrorState message={error} onRetry={reload} />

  const owner = v?.owner || {}
  const isMine = owner._id === user?._id

  const toggleLike = async () => {
    const was = v.isLiked
    setData((d) => ({ ...d, isLiked: !was, likesCount: d.likesCount + (was ? -1 : 1) }))
    try {
      await likeApi.video(v._id)
    } catch (err) {
      setData((d) => ({ ...d, isLiked: was, likesCount: d.likesCount + (was ? 1 : -1) }))
      toast(errorMessage(err), 'error')
    }
  }
  const toggleSub = async () => {
    const was = owner.isSubscribed
    const patch = (sub) => (d) => ({
      ...d,
      owner: { ...d.owner, isSubscribed: sub, subscribersCount: d.owner.subscribersCount + (sub ? 1 : -1) },
    })
    setData(patch(!was))
    try {
      await subscriptionApi.toggle(owner._id)
      toast(was ? `Unsubscribed from @${owner.username}` : `Subscribed to @${owner.username}`)
    } catch (err) {
      setData(patch(was))
      toast(errorMessage(err), 'error')
    }
  }
  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast('Link copied to clipboard')
    } catch {
      toast('Could not copy link', 'error')
    }
  }

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="min-w-0">
        <div className="relative -mx-4 overflow-hidden bg-black sm:mx-0 sm:rounded-3xl">
          {loading || !v ? (
            <div className="grid aspect-video place-items-center"><Spinner /></div>
          ) : (
            <video key={v._id} src={v.videoFile?.url} controls autoPlay playsInline className="aspect-video w-full bg-black" />
          )}
        </div>

        {v && (
          <>
            <h1 className="mt-5 font-display text-xl font-bold leading-snug tracking-tight sm:text-2xl">{v.title}</h1>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Link to={`/c/${owner.username}`}>
                  <Avatar src={owner.avatar} name={owner.username} size={44} />
                </Link>
                <div className="mr-2">
                  <Link to={`/c/${owner.username}`} className="font-semibold hover:text-accent">@{owner.username}</Link>
                  <p className="text-xs text-muted">{plural(owner.subscribersCount, 'subscriber')}</p>
                </div>
                {isMine ? (
                  <Button as={Link} to="/studio" variant="secondary">Manage</Button>
                ) : owner.isSubscribed ? (
                  <Button variant="secondary" onClick={toggleSub}><BellRing className="size-4" /> Subscribed</Button>
                ) : (
                  <Button onClick={toggleSub}><Bell className="size-4" /> Subscribe</Button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <Pill active={v.isLiked} onClick={toggleLike} icon={ThumbsUp} label="Like">{formatCount(v.likesCount)}</Pill>
                <Pill onClick={share} icon={Share2} label="Share">Share</Pill>
                <Pill onClick={() => setSaveOpen(true)} icon={ListPlus} label="Save">Save</Pill>
              </div>
            </div>
            <Description text={v.description} views={v.views} createdAt={v.createdAt} />
            <Comments videoId={v._id} />
          </>
        )}
      </div>
      <UpNext currentId={videoId} />
      <SaveToPlaylistModal videoId={videoId} open={saveOpen} onClose={() => setSaveOpen(false)} />
    </div>
  )
}
