import { Link } from 'react-router-dom'
import { Play } from 'lucide-react'
import { Avatar, cx } from './ui'
import { assetUrl, formatCount, formatDuration, timeAgo, titleCase } from '../lib/format'

// Normalises the different owner shapes the backend returns
// (ownerDetails on lists/likes, owner on history/detail).
const ownerOf = (v) => v.ownerDetails || v.owner || {}

function Thumb({ video, className = '' }) {
  const thumb = assetUrl(video.thumbnail)
  return (
    <div className={cx('group/thumb relative aspect-video overflow-hidden rounded-2xl bg-raised', className)}>
      {thumb ? (
        <img
          src={thumb}
          alt=""
          loading="lazy"
          className="size-full object-cover transition duration-500 group-hover:scale-[1.04]"
        />
      ) : (
        <div className="brand-gradient size-full opacity-30" />
      )}
      <div className="absolute inset-0 grid place-items-center bg-black/0 opacity-0 transition group-hover:bg-black/25 group-hover:opacity-100">
        <span className="grid size-12 place-items-center rounded-full bg-white/90 text-black shadow-xl">
          <Play className="size-5 translate-x-px fill-current" />
        </span>
      </div>
      {video.duration != null && (
        <span className="absolute bottom-2 right-2 rounded-md bg-black/75 px-1.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur">
          {formatDuration(video.duration)}
        </span>
      )}
    </div>
  )
}

export function VideoCard({ video, showOwner = true }) {
  const owner = ownerOf(video)
  return (
    <article className="group animate-fade-up">
      <Link to={`/watch/${video._id}`} className="block">
        <Thumb video={video} />
      </Link>
      <div className="mt-3 flex gap-3">
        {showOwner && owner.username && (
          <Link to={`/c/${owner.username}`} className="shrink-0">
            <Avatar src={owner.avatar} name={owner.fullName || owner.username} size={36} />
          </Link>
        )}
        <div className="min-w-0">
          <Link to={`/watch/${video._id}`}>
            <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug group-hover:text-accent">
              {video.title}
            </h3>
          </Link>
          {showOwner && owner.username && (
            <Link to={`/c/${owner.username}`} className="mt-1 block text-[13px] text-muted hover:text-fg">
              {owner.fullName ? titleCase(owner.fullName) : `@${owner.username}`}
            </Link>
          )}
          <p className="text-[13px] text-muted">
            {formatCount(video.views)} views · {timeAgo(video.createdAt)}
          </p>
        </div>
      </div>
    </article>
  )
}

export function VideoRow({ video, actions, compact = false }) {
  const owner = ownerOf(video)
  return (
    <article className="group flex animate-fade-up gap-4">
      <Link to={`/watch/${video._id}`} className={cx('shrink-0', compact ? 'w-40' : 'w-44 sm:w-72')}>
        <Thumb video={video} className={compact ? 'rounded-xl' : ''} />
      </Link>
      <div className="min-w-0 flex-1 py-0.5">
        <div className="flex items-start justify-between gap-2">
          <Link to={`/watch/${video._id}`} className="min-w-0">
            <h3
              className={cx(
                'line-clamp-2 font-semibold leading-snug group-hover:text-accent',
                compact ? 'text-sm' : 'text-base sm:text-lg',
              )}
            >
              {video.title}
            </h3>
          </Link>
          {actions}
        </div>
        <p className="mt-1 text-xs text-muted">
          {formatCount(video.views)} views · {timeAgo(video.createdAt)}
        </p>
        {owner.username && (
          <Link
            to={`/c/${owner.username}`}
            className={cx('flex items-center gap-2 text-xs text-muted hover:text-fg', compact ? 'mt-1' : 'mt-3')}
          >
            {!compact && <Avatar src={owner.avatar} name={owner.username} size={24} />}
            {owner.fullName ? titleCase(owner.fullName) : `@${owner.username}`}
          </Link>
        )}
        {!compact && video.description && (
          <p className="mt-2 line-clamp-2 hidden text-sm text-muted sm:block">{video.description}</p>
        )}
      </div>
    </article>
  )
}

export function VideoGrid({ children }) {
  return (
    <div className="grid grid-cols-1 gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">{children}</div>
  )
}

export function VideoCardSkeleton() {
  return (
    <div>
      <div className="skeleton aspect-video rounded-2xl" />
      <div className="mt-3 flex gap-3">
        <div className="skeleton size-9 shrink-0 rounded-full" />
        <div className="flex-1 space-y-2">
          <div className="skeleton h-4 w-11/12" />
          <div className="skeleton h-3 w-1/2" />
        </div>
      </div>
    </div>
  )
}

export function VideoRowSkeleton({ compact = false }) {
  return (
    <div className="flex gap-4">
      <div className={cx('skeleton aspect-video shrink-0 rounded-2xl', compact ? 'w-40' : 'w-44 sm:w-72')} />
      <div className="flex-1 space-y-2 py-1">
        <div className="skeleton h-4 w-4/5" />
        <div className="skeleton h-3 w-1/3" />
      </div>
    </div>
  )
}

export const GridSkeleton = ({ count = 8 }) => (
  <VideoGrid>
    {Array.from({ length: count }, (_, i) => (
      <VideoCardSkeleton key={i} />
    ))}
  </VideoGrid>
)

export const ListSkeleton = ({ count = 5, compact }) => (
  <div className="space-y-5">
    {Array.from({ length: count }, (_, i) => (
      <VideoRowSkeleton key={i} compact={compact} />
    ))}
  </div>
)
