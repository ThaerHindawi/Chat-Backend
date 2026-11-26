# Chat Backend

Backend API for a chat application. It supports real-time messaging, voice/video calls, chat rooms, user accounts and an admin-managed website. It is built with Node.js, Express, MongoDB and Socket.IO.

## Features

- **Authentication**: login with email and password or Google OAuth, JWT tokens, sessions, email verification and OTP, and password reset.
- **Direct and room chat**: one-to-one conversations and group chat rooms, with real-time delivery over WebSockets.
- **End-to-end encryption**: per-user public/private key pairs (NaCl `box`) for message encryption.
- **Voice and video calls**: LiveKit-based calls, peer-to-peer call signaling, and call permission management.
- **Contacts**: manage a contact list and set who is allowed to call you.
- **Confessions**: anonymous posts organized by category.
- **Push notifications**: Firebase Cloud Messaging.
- **File uploads**: media and file storage on Cloudflare R2 (S3-compatible) with configurable max file sizes.
- **Moderation and security**: IP logging, banned and blocked IPs, blocked users, reports, and role-based access levels.
- **CMS and admin content**: website info and settings, per-page SEO, articles, FAQs, partners, contact-us messages, app version management, sitemap generation and data backup.

## Tech Stack

| Area | Technology |
| --- | --- |
| Runtime | Node.js |
| Web framework | Express 4 |
| Database | MongoDB with Mongoose |
| Real-time | Socket.IO |
| Calls | LiveKit (`livekit-server-sdk`) |
| Auth | JWT (`jsonwebtoken`), `express-session`, `bcrypt`, Google Auth Library |
| Encryption | TweetNaCl (`tweetnacl`, `tweetnacl-util`) |
| Push notifications | Firebase Admin SDK |
| File storage | Cloudflare R2 through the AWS SDK, `multer`, `express-fileupload` |
| Email | Plunk API, Nodemailer, Handlebars templates |
| Validation | `express-validation`, `validator` |
| Utilities | `axios`, `moment`, `geoip-lite`, `sitemap`, `archiver`, `unzipper` |
| Dev tooling | Nodemon |

## Project Structure

```
.
├── index.js          # Express app, middleware and Socket.IO setup
├── server.js         # Entry point: connects to MongoDB and starts the server
├── connect.js        # MongoDB connection
├── scripts/          # One-off migration scripts
└── src/
    ├── controllers/  # Routes and controllers (users, login, rooms, chat, calls, ...)
    ├── services/     # Business logic and third-party integrations
    ├── models/       # Mongoose schemas
    ├── middleware/   # Auth, IP logging and blocking, file uploads, access levels
    ├── utils/        # Socket handlers, P2P calls, helpers
    ├── seeders/      # Default data (super admin, settings, SEO, ...)
    └── migrations/   # Database migrations
```

## API Overview

All routes are mounted under `/api/v1`:

`/users`, `/login`, `/rooms`, `/info`, `/page-info`, `/chat`, `/notifications`, `/confessions`, `/calls`, `/call-permissions`

Call permission endpoints are documented in [`src/controllers/call-permission/CALL_PERMISSION_API.md`](src/controllers/call-permission/CALL_PERMISSION_API.md).

## Getting Started

### Prerequisites

- Node.js
- A MongoDB instance
- Accounts and credentials for the services you want to use: Cloudflare R2, Plunk, Google OAuth, Firebase, LiveKit

### Setup

```bash
# Install dependencies
npm install

# Create your environment file and fill in the values
cp .env.sample .env

# Start the dev server with auto-reload
npm run dev
```

The server listens on `PORT`, which defaults to `3001`. On startup it seeds default data such as the super admin and website settings.

### Environment Variables

See [`.env.sample`](.env.sample) for the full list. The main groups are:

- **App**: `NODE_ENV`, `PORT`, `DOMAINNAME`, `CLIENT_URL`
- **Auth**: `SESSION_SECRET`, `JWT_SECRET`, `RESET_TOKEN_LIFE`
- **Database**: `MONGODB_CONNECTION`
- **Storage (Cloudflare R2)**: `R2_*`
- **Email (Plunk)**: `PLUNK_*`
- **Google OAuth**: `GOOGLE_CLIENT_ID`, `GOOGLE_ANDROID_CLIENT_ID`
- **LiveKit**: `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `LIVEKIT_API_URL`, `LIVEKIT_WS_URL`

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the server with Nodemon |
| `npm run migrate:seo` | Migrate SEO data to the new models |
| `npm run migrate:website-info` | Migrate website info data |

## License

ISC
