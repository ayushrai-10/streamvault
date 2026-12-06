# StreamVault

A full-stack video streaming platform built with Node.js, Express, MongoDB, Mongoose, JWT authentication, Multer, and Cloudinary.

Live demo: https://streamvault-nrrt.onrender.com

## Features

- User registration and login with bcrypt password hashing and HTTP-only access/refresh JWT cookies
- Multi-file media uploads (avatars, cover images, videos, thumbnails) using Multer disk storage, Cloudinary ingestion, and automatic temp file cleanup
- Video publishing, search, sorting, pagination (`mongoose-aggregate-paginate-v2`), view tracking, and publish status toggles
- Channel profiles, subscriptions, watch history, likes (videos, comments, tweets), comments, playlists, community tweets, and creator dashboard stats using MongoDB aggregation pipelines
- Built-in web client served from `public/` for browsing, watching, uploading, commenting, and managing a channel

## Stack

- Node.js & Express 5
- MongoDB & Mongoose 9
- JWT (`jsonwebtoken`) & `bcrypt`
- Multer & Cloudinary
- Vanilla HTML, CSS, and JavaScript frontend

## Getting Started

1. Clone the repository and install dependencies:

```bash
git clone https://github.com/ayushrai-10/streamvault.git
cd streamvault
npm install
```

2. Create a `.env` file based on `.env.sample` and fill in your MongoDB URI, JWT secrets, and Cloudinary credentials:

```bash
cp .env.sample .env
```

3. Start the server:

```bash
npm run dev
```

Open `http://localhost:8000` for the web app or hit the API at `http://localhost:8000/api/v1`.

4. Run the test suite:

```bash
npm test
```

## API Routes

- `GET /api/v1/healthcheck` - Server health status
- `/api/v1/users` - Register, login, logout, refresh token, password change, profile/avatar/cover updates, channel profile (`/c/:username`), watch history (`/history`)
- `/api/v1/videos` - List/search/paginate videos, publish video, get video by ID, update, delete, toggle publish status
- `/api/v1/subscriptions` - Toggle subscription, channel subscribers, subscribed channels
- `/api/v1/comments` - Paginated video comments, add, update, delete
- `/api/v1/likes` - Toggle likes on videos, comments, and tweets; fetch liked videos
- `/api/v1/playlists` - Create, list, update, delete playlists and add/remove videos
- `/api/v1/tweets` - Create, list, update, delete community posts
- `/api/v1/dashboard` - Creator channel stats and uploaded videos
