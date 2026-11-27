# YouTube Clone

![Node.js](https://img.shields.io/badge/Node.js-v18%2B-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-v5-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)
![Cloudinary](https://img.shields.io/badge/Cloudinary-Media%20Storage-3448C5?logo=cloudinary&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-Auth-000000?logo=jsonwebtokens&logoColor=white)

A YouTube-like platform with a React (Vite) frontend in `frontend/` and a production-style RESTful API in `backend/`. Built with Node.js, Express, and MongoDB, featuring JWT-based authentication with token rotation, Cloudinary media management, and MongoDB aggregation pipelines for channel analytics.

---

## Architecture Overview

```
Client (Browser / Mobile)
         │
         ▼
  ┌─────────────────┐
  │   Express App   │  ← CORS, cookie-parser, JSON body parser
  │   (Port 3000)   │
  └────────┬────────┘
           │
   ┌───────▼────────┐
   │   API Router   │  /api/v1/users/*
   └───────┬────────┘
           │
   ┌───────▼────────────────────────────────────────┐
   │              Middleware Layer                   │
   │  verifyJWT (auth)  │  Multer (file upload)      │
   └───────┬────────────────────────────────────────┘
           │
   ┌───────▼────────┐
   │   Controllers  │  ← asyncHandler wraps all async logic
   └───────┬────────┘
           │
     ┌─────┴──────┐
     │            │
┌────▼────┐  ┌────▼──────────┐
│ MongoDB │  │  Cloudinary   │
│  Atlas  │  │ (Media Store) │
└─────────┘  └───────────────┘

Data Flow for File Uploads:
Client → Multer (local /public/temp) → Cloudinary → URL saved in MongoDB
                                    ↓
                          Local temp file deleted
```

---

## Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| Runtime | Node.js (ES Modules) | Server-side JavaScript |
| Framework | Express v5 | HTTP routing and middleware |
| Database | MongoDB Atlas + Mongoose v8 | Document storage and ODM |
| Authentication | JSON Web Tokens (jsonwebtoken) | Stateless auth with token rotation |
| Password Hashing | bcrypt | Secure password storage |
| File Uploads | Multer | Multipart form-data parsing |
| Media Storage | Cloudinary | Cloud image/video hosting |
| Cookie Handling | cookie-parser | HTTP-only secure cookie management |
| Dev Tooling | nodemon + prettier | Auto-reload and code formatting |

---

## Features

### Authentication & Session Management
- **User Registration** — Accepts `fullName`, `username`, `email`, `password`, `avatar` (required), and `coverImage` (optional)
- **Login** — Supports login via username **or** email with password
- **Dual JWT Token Strategy** — Access token (1-day) + Refresh token (10-day), both stored in HTTP-only secure cookies
- **Token Refresh** — `/refresh-token` endpoint validates signature and matches against DB-stored value before rotating tokens
- **Logout** — Clears cookies and nullifies refresh token in the database

### User Profile Management
- **Get Current User** — Returns authenticated user's profile
- **Update Account Details** — Update `fullName` and `email`
- **Update Avatar** — Uploads new avatar to Cloudinary and deletes the old one automatically
- **Update Cover Image** — Same lifecycle-managed pattern as avatar updates
- **Change Password** — Requires old password verification before accepting new one

### Channel & Social Features
- **Channel Profile** — Returns subscriber count, subscriptions count, `isSubscribed` flag, avatar, and cover image for any channel by username — computed via a single MongoDB aggregation pipeline
- **Watch History** — Returns the authenticated user's watch history with each video's owner info populated via nested aggregation

### Infrastructure & Developer Experience
- `asyncHandler` — Higher-order function that eliminates try-catch boilerplate from every controller
- `ApiError` — Custom error class extending `Error` with `statusCode` and `errors[]` array
- `ApiResponse` — Standardized response envelope used on every endpoint
- Automatic temp file cleanup — Local files are always deleted after Cloudinary upload, success or failure

---

## API Endpoints

Base URL: `/api/v1/users`

| Method | Endpoint | Auth Required | Description |
|---|---|---|---|
| `POST` | `/register` | No | Register a new user with avatar and optional cover image |
| `POST` | `/login` | No | Login with username or email + password; returns tokens in cookies |
| `POST` | `/logout` | Yes | Logout and clear tokens from cookies and database |
| `POST` | `/refresh-token` | No | Exchange a valid refresh token for a new access + refresh token pair |
| `POST` | `/change-password` | Yes | Change password; requires current password verification |
| `GET` | `/current-user` | Yes | Get the currently authenticated user's profile |
| `PATCH` | `/update-account` | Yes | Update `fullName` and `email` |
| `PATCH` | `/avatar` | Yes | Upload and update profile avatar; old avatar is deleted from Cloudinary |
| `PATCH` | `/cover-image` | Yes | Upload and update cover image; old image is deleted from Cloudinary |
| `GET` | `/c/:username` | Yes | Get a channel's profile with live subscriber metrics |
| `GET` | `/watch-history` | Yes | Get the authenticated user's full watch history |

> **Auth Required** endpoints expect a valid access token in either:
> - Cookie: `accessToken`
> - Header: `Authorization: Bearer <token>`

---

## Data Models

### User
| Field | Type | Notes |
|---|---|---|
| `username` | String | Unique, indexed, lowercase |
| `email` | String | Unique, lowercase |
| `fullName` | String | Indexed |
| `password` | String | Bcrypt-hashed (10 rounds) via pre-save hook |
| `avatar` | String | Cloudinary URL (required) |
| `coverImage` | String | Cloudinary URL (optional) |
| `watchHistory` | [ObjectId] | References to Video documents |
| `refreshToken` | String | Stored on login, cleared on logout |

Custom methods: `isPasswordCorrect(password)`, `generateAccessToken()`, `generateRefreshToken()`

### Video
| Field | Type | Notes |
|---|---|---|
| `videoFile` | String | Cloudinary URL |
| `thumbnail` | String | Cloudinary URL |
| `owner` | ObjectId | Reference to User |
| `title` | String | Required |
| `description` | String | Required |
| `duration` | Number | In seconds, from Cloudinary metadata |
| `views` | Number | Default 0 |
| `isPublished` | Boolean | Default true |

Plugin: `mongoose-aggregate-paginate-v2` for paginated aggregation queries

### Subscription
| Field | Type | Notes |
|---|---|---|
| `subscriber` | ObjectId | The user who subscribes (ref: User) |
| `channel` | ObjectId | The channel being subscribed to (ref: User) |

This join-table model powers the subscriber/subscriptions counts and `isSubscribed` flag in the channel profile aggregation.

---

## Project Structure

```
youtube-clone/
├── frontend/               # React + Vite app (dev server proxies /api → backend)
│   ├── src/
│   ├── vite.config.js
│   └── package.json
├── backend/              # Express + MongoDB API
│   ├── public/
│   │   └── temp/               # Multer temp upload directory (gitkeep)
│   ├── src/
│   │   ├── index.js            # Entry point — DB connect + server start
│   │   ├── app.js              # Express setup — CORS, body parsers, routes
│   │   ├── constants.js        # App-wide constants (DB name)
│   │   ├── db/
│   │   │   └── index.js        # MongoDB Atlas connection
│   │   ├── models/
│   │   │   ├── user.model.js   # User schema + bcrypt + JWT methods
│   │   │   ├── video.model.js  # Video schema + aggregate paginate plugin
│   │   │   └── subscription.model.js  # Subscriber ↔ Channel mapping
│   │   ├── controllers/
│   │   │   └── user.controller.js     # All user-related business logic
│   │   ├── routes/
│   │   │   └── user.routes.js         # Route definitions + middleware wiring
│   │   ├── middlewares/
│   │   │   ├── auth.middleware.js      # JWT verification → req.user
│   │   │   └── multer.middleware.js    # Multer config for file uploads
│   │   └── utils/
│   │       ├── asyncHandler.js         # Async error forwarding HOF
│   │       ├── ApiError.js             # Custom error class
│   │       ├── ApiResponse.js          # Standardized response wrapper
│   │       ├── cloudinary.js           # Upload utility with temp file cleanup
│   │       └── deleteFromCloudinary.js # Asset deletion by Cloudinary URL
│   ├── .env                    # Environment variables (not committed)
│   ├── .prettierrc
│   └── package.json
├── .gitignore              # Root ignore rules for both apps
└── package.json            # Convenience scripts (dev:backend, dev:frontend)
```

---

## Getting Started

### Prerequisites
- Node.js v18 or higher
- A [MongoDB Atlas](https://www.mongodb.com/atlas) cluster
- A [Cloudinary](https://cloudinary.com) account

### Installation

```bash
# Clone the repository
git clone https://github.com/RushabhD300/youtube-clone.git
cd youtube-clone

# Install dependencies for both apps
npm run install:all
```

### Environment Variables

Create a `.env` file in the `backend/` directory with the following variables:

```env
PORT=3000

# MongoDB Atlas connection string
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net

# CORS (must be an explicit origin, not *, because cookies are sent with credentials)
CORS_ORIGIN=http://localhost:5173

# JWT secrets (use long random strings)
ACCESS_TOKEN_SECRET=your_access_token_secret_here
ACCESS_TOKEN_EXPIRY=1d
REFRESH_TOKEN_SECRET=your_refresh_token_secret_here
REFRESH_TOKEN_EXPIRY=10d

# Cloudinary credentials
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

### Run the App

Use two terminals from the repo root:

```bash
# Terminal 1 — backend (nodemon auto-reload) on http://localhost:3000
npm run dev:backend

# Terminal 2 — frontend (Vite) on http://localhost:5173
npm run dev:frontend
```

In development the Vite dev server proxies every `/api/*` request to the backend, so frontend code can call `fetch("/api/v1/...", { credentials: "include" })` directly.

---

## Authentication Flow

```
1. POST /register  →  User created, avatar uploaded to Cloudinary
2. POST /login     →  Access token (1d) + Refresh token (10d) set as HTTP-only cookies
3. Protected routes verify token via verifyJWT middleware
4. POST /refresh-token  →  New token pair issued when access token expires
5. POST /logout    →  Cookies cleared, refresh token removed from DB
```

---

## License

ISC © Rushabh Darji
