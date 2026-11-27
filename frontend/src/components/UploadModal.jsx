import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { UploadCloud, Film, ImagePlus, CheckCircle2, Loader2 } from 'lucide-react'
import { videoApi } from '../api'
import { errorMessage } from '../api/client'
import { useUI } from '../context/UIContext'
import { Button, Field, Modal, cx } from './ui'

const STEPS = ['Select', 'Details', 'Publish']

export function useObjectUrl(file) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    if (!file) return setUrl('')
    const u = URL.createObjectURL(file)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [file])
  return url
}

export function DropZone({ accept, onFile, icon: Icon, title, hint, className = '' }) {
  const [drag, setDrag] = useState(false)
  const input = useRef(null)
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        setDrag(true)
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDrag(false)
        const f = e.dataTransfer.files?.[0]
        if (f) onFile(f)
      }}
      onClick={() => input.current?.click()}
      className={cx(
        'flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition',
        drag ? 'border-accent bg-accent-soft' : 'border-line hover:border-muted hover:bg-raised/50',
        className,
      )}
    >
      <Icon className="mb-3 size-8 text-accent" strokeWidth={1.6} />
      <p className="text-sm font-semibold">{title}</p>
      <p className="mt-1 text-xs text-muted">{hint}</p>
      <input
        ref={input}
        type="file"
        accept={accept}
        hidden
        onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
      />
    </div>
  )
}

/**
 * One modal that replaces the reference's three separate popups
 * (upload → uploading → uploaded) with a single stepper. Progress is real:
 * axios' onUploadProgress reports bytes sent; after 100% the server is still
 * pushing to Cloudinary, so we show a "processing" state until it responds.
 */
export default function UploadModal({ open, onClose }) {
  const { toast, invalidate } = useUI()
  const [step, setStep] = useState(0)
  const [videoFile, setVideoFile] = useState(null)
  const [thumbnail, setThumbnail] = useState(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [progress, setProgress] = useState(0)
  const [phase, setPhase] = useState('idle') // idle | uploading | processing | done | error
  const [error, setError] = useState('')
  const [created, setCreated] = useState(null)
  const videoUrl = useObjectUrl(videoFile)
  const thumbUrl = useObjectUrl(thumbnail)

  const reset = () => {
    setStep(0)
    setVideoFile(null)
    setThumbnail(null)
    setTitle('')
    setDescription('')
    setProgress(0)
    setPhase('idle')
    setError('')
    setCreated(null)
  }
  const busy = phase === 'uploading' || phase === 'processing'
  const close = () => {
    if (busy) return
    onClose()
    setTimeout(reset, 200)
  }

  const submit = async () => {
    setStep(2)
    setPhase('uploading')
    setError('')
    try {
      const video = await videoApi.upload({ title, description, videoFile, thumbnail }, (e) => {
        const pct = e.total ? Math.round((e.loaded / e.total) * 100) : 0
        setProgress(pct)
        if (pct >= 100) setPhase('processing')
      })
      setCreated(video)
      setPhase('done')
      invalidate()
      toast('Video published')
    } catch (err) {
      setError(errorMessage(err, 'Upload failed'))
      setPhase('error')
    }
  }

  const canNext = step === 0 ? !!videoFile : title.trim() && description.trim() && thumbnail

  return (
    <Modal open={open} onClose={close} title="Upload video" size="lg" dismissable={!busy}>
      {/* Stepper */}
      <ol className="mb-6 flex items-center gap-2">
        {STEPS.map((s, i) => (
          <li key={s} className="flex flex-1 items-center gap-2">
            <span
              className={cx(
                'grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold transition',
                i < step || phase === 'done' ? 'brand-gradient text-accent-fg' : i === step ? 'border-2 border-accent text-accent' : 'bg-raised text-muted',
              )}
            >
              {i + 1}
            </span>
            <span className={cx('text-xs font-semibold', i <= step ? 'text-fg' : 'text-muted')}>{s}</span>
            {i < STEPS.length - 1 && <span className={cx('h-px flex-1', i < step ? 'bg-accent' : 'bg-line')} />}
          </li>
        ))}
      </ol>

      {step === 0 && (
        <DropZone
          accept="video/*"
          icon={UploadCloud}
          title={videoFile ? videoFile.name : 'Drag & drop a video, or click to browse'}
          hint={videoFile ? `${(videoFile.size / 1e6).toFixed(1)} MB · click to replace` : 'MP4, WebM or MOV'}
          onFile={setVideoFile}
          className="py-16"
        />
      )}

      {step === 1 && (
        <div className="grid gap-5 sm:grid-cols-[1fr_220px]">
          <div className="space-y-4">
            <Field label="Title">
              <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} placeholder="Give it a title people will click" />
            </Field>
            <Field label="Description" hint={`${description.length}/5000`}>
              <textarea className="input min-h-32 resize-y" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={5000} placeholder="What is this video about?" />
            </Field>
          </div>
          <div className="space-y-3">
            <span className="label">Preview</span>
            <video src={videoUrl} poster={thumbUrl || undefined} className="aspect-video w-full rounded-xl bg-black object-cover" muted controls />
            <span className="label pt-2">Thumbnail</span>
            {thumbUrl ? (
              <button onClick={() => setThumbnail(null)} className="group relative block w-full overflow-hidden rounded-xl">
                <img src={thumbUrl} alt="Thumbnail preview" className="aspect-video w-full object-cover" />
                <span className="absolute inset-0 grid place-items-center bg-black/60 text-xs font-semibold text-white opacity-0 transition group-hover:opacity-100">Replace</span>
              </button>
            ) : (
              <DropZone accept="image/*" icon={ImagePlus} title="Add thumbnail" hint="16:9 image" onFile={setThumbnail} className="py-6" />
            )}
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="py-6 text-center">
          {phase === 'done' ? (
            <div className="animate-fade-up">
              <CheckCircle2 className="mx-auto size-14 text-success" strokeWidth={1.6} />
              <h3 className="mt-4 font-display text-xl font-semibold">You're live!</h3>
              <p className="mt-1 text-sm text-muted">"{title}" is now published on your channel.</p>
            </div>
          ) : phase === 'error' ? (
            <div>
              <p className="font-display text-lg font-semibold text-danger">Upload failed</p>
              <p className="mt-1 text-sm text-muted">{error}</p>
            </div>
          ) : (
            <div>
              <div className="mx-auto flex max-w-md items-center gap-4 rounded-2xl border border-line bg-raised/50 p-4 text-left">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-accent-soft">
                  <Film className="size-5 text-accent" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{videoFile?.name}</p>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-hover">
                    <div className="brand-gradient h-full rounded-full transition-[width] duration-300" style={{ width: `${progress}%` }} />
                  </div>
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted">
                    {phase === 'processing' ? (
                      <>
                        <Loader2 className="size-3 animate-spin" /> Processing on the server…
                      </>
                    ) : (
                      `Uploading · ${progress}%`
                    )}
                  </p>
                </div>
              </div>
              <p className="mt-4 text-xs text-muted">Keep this window open until processing finishes.</p>
            </div>
          )}
        </div>
      )}

      <div className="mt-6 flex justify-end gap-2">
        {step === 1 && (
          <Button variant="ghost" onClick={() => setStep(0)}>
            Back
          </Button>
        )}
        {step < 2 && (
          <Button disabled={!canNext} onClick={() => (step === 0 ? setStep(1) : submit())}>
            {step === 0 ? 'Continue' : 'Publish'}
          </Button>
        )}
        {phase === 'error' && (
          <Button variant="secondary" onClick={() => setStep(1)}>
            Edit details
          </Button>
        )}
        {phase === 'done' && (
          <>
            <Button variant="secondary" onClick={() => reset()}>
              Upload another
            </Button>
            <Button as={Link} to={`/watch/${created?._id}`} onClick={close}>
              Watch now
            </Button>
          </>
        )}
      </div>
    </Modal>
  )
}
