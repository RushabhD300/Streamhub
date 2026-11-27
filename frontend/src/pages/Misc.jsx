import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { Button, Logo } from '../components/ui'

function LegalLayout({ title, updated, children }) {
  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-10 border-b border-line bg-bg/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-5">
          <Logo />
          <Button as={Link} to="/" variant="secondary" size="sm">Back to Streamhub</Button>
        </div>
      </header>
      <article className="prose-legal mx-auto max-w-3xl px-5 py-12">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">Legal</p>
        <h1 className="mt-2 font-display text-4xl font-bold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-muted">Last updated {updated}</p>
        {children}
      </article>
    </div>
  )
}

export function Privacy() {
  return (
    <LegalLayout title="Privacy Policy" updated="November 2026">
      <p className="mt-6">
        Streamhub is a portfolio project. This page explains what data the app stores and why, in plain language.
      </p>
      <h2>What we collect</h2>
      <ul>
        <li>Account details you provide: full name, username, email, and a hashed password.</li>
        <li>Media you upload: profile photo, channel banner, videos and thumbnails (stored on Cloudinary).</li>
        <li>Activity: videos you watch, like, comment on or save, and channels you subscribe to.</li>
      </ul>
      <h2>How it's used</h2>
      <p>Your data is used only to run the features you see: your feed, watch history, likes, playlists and channel stats. It is not sold or shared with advertisers.</p>
      <h2>Cookies</h2>
      <p>We use two HTTP-only cookies, an access token and a refresh token, to keep you signed in. No tracking or analytics cookies are set.</p>
      <h2>Your choices</h2>
      <p>You can update your profile at any time from Settings, delete videos and posts you've published, and sign out to clear your session cookies.</p>
    </LegalLayout>
  )
}

export function Terms() {
  return (
    <LegalLayout title="Terms of Service" updated="November 2026">
      <p className="mt-6">By creating an account on Streamhub you agree to these terms.</p>
      <h2>Your content</h2>
      <p>You keep ownership of everything you upload. You confirm you have the rights to share it, and you grant Streamhub permission to host and display it to other users.</p>
      <h2>Acceptable use</h2>
      <ul>
        <li>Don't upload content that is illegal, hateful, or infringes someone else's rights.</li>
        <li>Don't attempt to disrupt the service or access other users' accounts.</li>
        <li>Don't use automated tools to scrape or spam the platform.</li>
      </ul>
      <h2>Accounts</h2>
      <p>You're responsible for keeping your password secure. Accounts that violate these terms may be suspended.</p>
      <h2>No warranty</h2>
      <p>Streamhub is provided as-is, as a demonstration project, without guarantees of availability or data retention.</p>
    </LegalLayout>
  )
}

export function NotFound() {
  return (
    <div className="grid min-h-[70vh] place-items-center px-6 text-center">
      <div className="animate-fade-up">
        <p className="text-gradient font-display text-8xl font-extrabold tracking-tighter">404</p>
        <h1 className="mt-2 font-display text-2xl font-bold">This page took a wrong turn</h1>
        <p className="mt-2 text-sm text-muted">The link may be broken, or the video may have been removed.</p>
        <Button as={Link} to="/" className="mt-6"><Compass className="size-4" /> Back to home</Button>
      </div>
    </div>
  )
}
