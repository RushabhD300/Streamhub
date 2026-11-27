import { useEffect, useState } from 'react'
import { ImagePlus, Trash2, Check, Plus } from 'lucide-react'
import { playlistApi, videoApi } from '../api'
import { errorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useUI } from '../context/UIContext'
import { Button, Field, Modal, Spinner, cx } from './ui'
import { DropZone, useObjectUrl } from './UploadModal'
import { assetUrl } from '../lib/format'

export function EditVideoModal({ video, onClose, onSaved }) {
  const { toast } = useUI()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [thumbnail, setThumbnail] = useState(null)
  const [saving, setSaving] = useState(false)
  const preview = useObjectUrl(thumbnail)

  useEffect(() => {
    if (video) {
      setTitle(video.title || '')
      setDescription(video.description || '')
      setThumbnail(null)
    }
  }, [video])

  const save = async () => {
    setSaving(true)
    try {
      const updated = await videoApi.update(video._id, { title, description, thumbnail })
      toast('Video updated')
      onSaved?.(updated)
      onClose()
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={!!video}
      onClose={onClose}
      title="Edit video"
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button loading={saving} disabled={!title.trim() || !description.trim() || !thumbnail} onClick={save}>
            Save changes
          </Button>
        </>
      }
    >
      <div className="grid gap-5 sm:grid-cols-[220px_1fr]">
        <div>
          <span className="label">Thumbnail</span>
          {preview || assetUrl(video?.thumbnail) ? (
            <div className="relative overflow-hidden rounded-xl">
              <img src={preview || assetUrl(video?.thumbnail)} alt="" className="aspect-video w-full object-cover" />
              {!preview && <span className="absolute left-2 top-2 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-white">Current</span>}
            </div>
          ) : null}
          <DropZone
            accept="image/*"
            icon={ImagePlus}
            title={thumbnail ? 'Replace image' : 'Choose new thumbnail'}
            hint="Required to save changes"
            onFile={setThumbnail}
            className="mt-3 py-5"
          />
        </div>
        <div className="space-y-4">
          <Field label="Title">
            <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label="Description">
            <textarea className="input min-h-40" value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>
        </div>
      </div>
    </Modal>
  )
}

export function ConfirmDialog({ open, title, body, confirmLabel = 'Delete', onConfirm, onClose }) {
  const [busy, setBusy] = useState(false)
  return (
    <Modal open={open} onClose={onClose} size="sm">
      <div className="text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-danger/10">
          <Trash2 className="size-6 text-danger" />
        </span>
        <h2 className="mt-4 font-display text-lg font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-muted">{body}</p>
        <div className="mt-6 grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button
            variant="danger"
            loading={busy}
            onClick={async () => {
              setBusy(true)
              try {
                await onConfirm()
                onClose()
              } finally {
                setBusy(false)
              }
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  )
}

export function PlaylistFormModal({ open, initial, onClose, onSaved }) {
  const { toast } = useUI()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    if (open) {
      setName(initial?.name || '')
      setDescription(initial?.description || '')
    }
  }, [open, initial])

  const save = async () => {
    setSaving(true)
    try {
      const body = { name: name.trim(), description: description.trim() }
      const pl = initial?._id ? await playlistApi.update(initial._id, body) : await playlistApi.create(body)
      toast(initial?._id ? 'Playlist updated' : 'Playlist created')
      onSaved?.(pl)
      onClose()
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setSaving(false)
    }
  }
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial?._id ? 'Edit playlist' : 'New playlist'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button loading={saving} disabled={!name.trim() || !description.trim()} onClick={save}>
            {initial?._id ? 'Save' : 'Create'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Name">
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Weekend watchlist" autoFocus />
        </Field>
        <Field label="Description">
          <textarea className="input min-h-24" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What ties these videos together?" />
        </Field>
      </div>
    </Modal>
  )
}

/** "Save to playlist" sheet used on the watch page. */
export function SaveToPlaylistModal({ videoId, open, onClose }) {
  const { user } = useAuth()
  const { toast } = useUI()
  const [lists, setLists] = useState(null)
  const [containing, setContaining] = useState(new Set())
  const [pending, setPending] = useState(null)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    if (!open || !user) return
    setLists(null)
    playlistApi
      .byUser(user._id)
      .then(async (pls) => {
        setLists(pls)
        // The list endpoint has no video ids, so check membership per playlist.
        const details = await Promise.all(pls.map((p) => playlistApi.get(p._id).catch(() => null)))
        setContaining(
          new Set(details.filter((d) => d?.videos?.some((v) => v._id === videoId)).map((d) => d._id)),
        )
      })
      .catch(() => setLists([]))
  }, [open, user, videoId])

  const toggle = async (pl) => {
    const has = containing.has(pl._id)
    setPending(pl._id)
    try {
      await (has ? playlistApi.removeVideo(videoId, pl._id) : playlistApi.addVideo(videoId, pl._id))
      setContaining((s) => {
        const n = new Set(s)
        if (has) n.delete(pl._id)
        else n.add(pl._id)
        return n
      })
      toast(has ? `Removed from ${pl.name}` : `Saved to ${pl.name}`)
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setPending(null)
    }
  }

  return (
    <>
      <Modal open={open && !creating} onClose={onClose} title="Save to playlist" size="sm">
        {!lists ? (
          <div className="grid place-items-center py-8"><Spinner /></div>
        ) : (
          <div className="space-y-1">
            {lists.length === 0 && <p className="py-4 text-center text-sm text-muted">No playlists yet.</p>}
            {lists.map((pl) => {
              const on = containing.has(pl._id)
              return (
                <button
                  key={pl._id}
                  onClick={() => toggle(pl)}
                  disabled={pending === pl._id}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-raised"
                >
                  <span className={cx('grid size-5 place-items-center rounded-md border transition', on ? 'brand-gradient border-transparent text-accent-fg' : 'border-line')}>
                    {on && <Check className="size-3.5" strokeWidth={3} />}
                  </span>
                  <span className="flex-1 truncate font-medium">{pl.name}</span>
                  <span className="text-xs text-muted">{pl.totalVideos ?? 0}</span>
                </button>
              )
            })}
            <button
              onClick={() => setCreating(true)}
              className="mt-2 flex w-full items-center gap-3 rounded-xl border border-dashed border-line px-3 py-2.5 text-sm font-semibold text-muted hover:border-accent hover:text-accent"
            >
              <Plus className="size-4" /> Create new playlist
            </button>
          </div>
        )}
      </Modal>
      <PlaylistFormModal
        open={open && creating}
        onClose={() => setCreating(false)}
        onSaved={async (pl) => {
          setCreating(false)
          try {
            await playlistApi.addVideo(videoId, pl._id)
            setLists((l) => [...(l || []), { ...pl, totalVideos: 1 }])
            setContaining((s) => new Set(s).add(pl._id))
          } catch (err) {
            toast(errorMessage(err), 'error')
          }
        }}
      />
    </>
  )
}

