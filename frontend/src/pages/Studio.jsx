import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, Users, ThumbsUp, Film, Plus, Pencil, Trash2, Search, ExternalLink } from 'lucide-react'
import { dashboardApi, videoApi } from '../api'
import { errorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useUI } from '../context/UIContext'
import { useAsync } from '../lib/useAsync'
import { Button, EmptyState, ErrorState, PageHeader, Switch, cx } from '../components/ui'
import { ConfirmDialog, EditVideoModal } from '../components/VideoModals'
import { assetUrl, formatCount, formatDate, partsToDate, titleCase } from '../lib/format'

function Stat({ icon: Icon, label, value, tint }) {
  return (
    <div className="card relative overflow-hidden p-5">
      <div className={cx('absolute -right-6 -top-6 size-24 rounded-full opacity-20 blur-2xl', tint)} />
      <span className="grid size-10 place-items-center rounded-xl bg-raised">
        <Icon className="size-5 text-accent" />
      </span>
      <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-muted">{label}</p>
      <p className="mt-1 font-display text-3xl font-bold tracking-tight">{value}</p>
    </div>
  )
}

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'published', label: 'Published' },
  { id: 'draft', label: 'Hidden' },
]

export default function Studio() {
  const { user } = useAuth()
  const { openUpload, toast, dataVersion, invalidate } = useUI()
  const stats = useAsync(() => dashboardApi.stats(), [dataVersion])
  const vids = useAsync(() => dashboardApi.videos(), [dataVersion])
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [pending, setPending] = useState(null)

  const rows = useMemo(
    () =>
      (vids.data || []).filter(
        (v) =>
          (filter === 'all' || (filter === 'published' ? v.isPublished : !v.isPublished)) &&
          v.title.toLowerCase().includes(q.toLowerCase()),
      ),
    [vids.data, q, filter],
  )

  const togglePublish = async (v) => {
    setPending(v._id)
    vids.setData((d) => d.map((x) => (x._id === v._id ? { ...x, isPublished: !x.isPublished } : x)))
    try {
      await videoApi.togglePublish(v._id)
      toast(v.isPublished ? 'Video hidden from your channel' : 'Video published')
    } catch (err) {
      vids.setData((d) => d.map((x) => (x._id === v._id ? { ...x, isPublished: v.isPublished } : x)))
      toast(errorMessage(err), 'error')
    } finally {
      setPending(null)
    }
  }

  const s = stats.data
  return (
    <div>
      <PageHeader
        eyebrow="Creator studio"
        title={`Welcome back, ${titleCase(user.fullName?.split(' ')[0])}`}
        subtitle="Track how your channel is doing and manage your uploads."
        actions={<Button onClick={openUpload}><Plus className="size-4" /> Upload</Button>}
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.loading
          ? Array.from({ length: 4 }, (_, i) => <div key={i} className="skeleton h-36 rounded-2xl" />)
          : [
              [Eye, 'Total views', s?.totalViews, 'bg-[#ff6a3d]'],
              [Users, 'Subscribers', s?.totalSubscribers, 'bg-[#6d5dfc]'],
              [ThumbsUp, 'Total likes', s?.totalLikes, 'bg-[#10b981]'],
              [Film, 'Videos', s?.totalVideos, 'bg-[#ffb547]'],
            ].map(([icon, label, value, tint]) => <Stat key={label} icon={icon} label={label} value={formatCount(value)} tint={tint} />)}
      </div>

      <section className="card mt-8 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
          <div className="flex rounded-xl bg-raised p-1">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={cx('rounded-lg px-3 py-1.5 text-xs font-semibold transition', filter === f.id ? 'bg-surface text-fg shadow' : 'text-muted hover:text-fg')}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input className="input pl-9" placeholder="Search your uploads" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>

        {vids.error ? (
          <ErrorState message={vids.error} onRetry={vids.reload} />
        ) : vids.loading ? (
          <div className="space-y-3 p-4">{Array.from({ length: 4 }, (_, i) => <div key={i} className="skeleton h-16" />)}</div>
        ) : !vids.data.length ? (
          <EmptyState icon={Film} title="No uploads yet" body="Your uploaded videos will appear here with their stats." action={<Button onClick={openUpload}><Plus className="size-4" /> Upload video</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wider text-muted">
                  <th className="px-4 py-3 font-semibold">Video</th>
                  <th className="px-4 py-3 font-semibold">Visibility</th>
                  <th className="px-4 py-3 font-semibold">Likes</th>
                  <th className="px-4 py-3 font-semibold">Uploaded</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((v) => (
                  <tr key={v._id} className="group transition hover:bg-raised/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {assetUrl(v.thumbnail) ? (
                          <img src={assetUrl(v.thumbnail)} alt="" className="aspect-video w-24 shrink-0 rounded-lg bg-raised object-cover" />
                        ) : (
                          <div className="brand-gradient aspect-video w-24 shrink-0 rounded-lg opacity-30" />
                        )}
                        <div className="min-w-0">
                          <p className="line-clamp-1 font-semibold">{v.title}</p>
                          <p className="line-clamp-1 max-w-sm text-xs text-muted">{v.description}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Switch checked={v.isPublished} disabled={pending === v._id} onChange={() => togglePublish(v)} label="Published" />
                        <span className={cx('rounded-full px-2 py-0.5 text-[11px] font-semibold', v.isPublished ? 'bg-success/15 text-success' : 'bg-raised text-muted')}>
                          {v.isPublished ? 'Public' : 'Hidden'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-semibold">{formatCount(v.likesCount)}</td>
                    <td className="px-4 py-3 text-muted">{formatDate(v.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Link to={`/watch/${v._id}`} className="rounded-lg p-2 text-muted hover:bg-raised hover:text-fg" aria-label="View"><ExternalLink className="size-4" /></Link>
                        <button onClick={() => setEditing({ ...v, createdAt: partsToDate(v.createdAt) })} className="rounded-lg p-2 text-muted hover:bg-raised hover:text-fg" aria-label="Edit"><Pencil className="size-4" /></button>
                        <button onClick={() => setDeleting(v)} className="rounded-lg p-2 text-muted hover:bg-raised hover:text-danger" aria-label="Delete"><Trash2 className="size-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!rows.length && (
                  <tr><td colSpan={5} className="px-4 py-10 text-center text-sm text-muted">No videos match your filters.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <EditVideoModal video={editing} onClose={() => setEditing(null)} onSaved={invalidate} />
      <ConfirmDialog
        open={!!deleting}
        title="Delete this video?"
        body={`"${deleting?.title}" and its comments and likes will be permanently removed. This can't be undone.`}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          try {
            await videoApi.remove(deleting._id)
            toast('Video deleted')
            invalidate()
          } catch (err) {
            toast(errorMessage(err), 'error')
          }
        }}
      />
    </div>
  )
}
