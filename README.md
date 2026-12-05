# streamvault-api

Backend REST API for a video hosting platform built with Node.js, Express, and MongoDB.

## Stack

- Node.js + Express
- MongoDB + Mongoose (aggregation pipelines, pagination)
- JWT access/refresh token auth + bcrypt password hashing
- Multer + Cloudinary media upload pipeline

## Setup

Copy `.env.sample` to `.env` and fill in your MongoDB URI, JWT secrets, and Cloudinary credentials:

```bash
npm install
npm run dev
```

## Status

In active development — user registration, media upload pipeline, models, and core middleware are in place; login, auth middleware, video routes, and playlists are next.
