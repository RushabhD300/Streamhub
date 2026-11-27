# Streamhub — frontend

React 19 + Vite + Tailwind CSS v4 client for the Streamhub video platform API (`../backend`).

```bash
npm install
npm run dev      # http://localhost:5173, proxies /api → http://localhost:3000
npm run build
```

## Structure

| Path | What's there |
| --- | --- |
| `src/api/client.js` | Axios instance, unwraps `ApiResponse.data`, single-flight refresh-token retry on 401 |
| `src/api/index.js` | One function per backend endpoint |
| `src/context/` | `AuthContext` (session), `UIContext` (theme, sidebar, upload modal, toasts) |
| `src/components/` | App shell, video cards, upload stepper, edit/delete/playlist modals, UI primitives |
| `src/pages/` | Auth, Home/Search, Watch, Channel (videos/playlists/posts/following), Library, Studio, Settings, legal |

## Screens

Login · Register · Home feed (grid/list, sort chips, infinite scroll) · Search · Watch (likes, subscribe,
save-to-playlist, comments) · Channel (Videos / Playlists / Posts / Following, owner tools) · Playlist detail ·
Subscriptions · Playlists · History · Liked · Creator Studio (stats, publish toggle, edit, delete) ·
Settings (profile, banner, theme, password) · Upload stepper with real progress · Privacy · Terms · 404.
Every list has a skeleton loading state and an empty state.
