# VideoVault — Cloud Video Upload Platform

A full-stack video upload platform with **chunked/resumable uploads**, **role-based access control**, and **Alibaba Cloud OSS** integration.

## Architecture Overview

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   Next.js 14    │────▶│  Express API     │────▶│   PostgreSQL    │
│   (Frontend)    │     │  (TypeScript)    │     │   (Database)    │
│   Port: 3000    │     │  Port: 4000      │     │   Port: 5432    │
└────────┬────────┘     └────────┬─────────┘     └─────────────────┘
         │                       │
         │  Presigned URLs       │  ali-oss SDK
         ▼                       ▼
    ┌─────────────────────────────────┐
    │      Alibaba Cloud OSS         │
    │  (Hangzhou / Hong Kong Bucket) │
    └─────────────────────────────────┘
```

### Technology Stack

| Layer | Technology |
|-------|-----------|
| **Backend** | Node.js 20 + Express + TypeScript |
| **Frontend** | Next.js 14 (App Router) + Tailwind CSS |
| **Database** | PostgreSQL 16 + Sequelize ORM |
| **Storage** | Alibaba Cloud OSS (Multipart Upload API) |
| **Auth** | JWT (Access + Refresh Tokens) + bcrypt |
| **Container** | Docker + docker-compose |

---

## Quick Start

### Prerequisites
- Node.js 20+
- PostgreSQL 16 (or use Docker)
- Alibaba Cloud OSS credentials

### Option 1: Docker (Recommended)

```bash
# 1. Clone and configure
cp .env.example .env
# Edit .env with your database password and OSS credentials

# 2. Start all services
docker-compose up --build

# 3. Seed the database
docker exec videoupload-backend npm run db:seed
```

### Option 2: Local Development

```bash
# 1. Configure environment
cp .env.example .env
# Edit .env — set DB_HOST=localhost, add OSS credentials

# 2. Install dependencies
cd backend && npm install
cd ../frontend && npm install

# 3. Start PostgreSQL (ensure it's running on port 5432)

# 4. Start backend
cd backend && npm run dev

# 5. Start frontend (new terminal)
cd frontend && npm run dev

# 6. Seed database
cd backend && npm run db:seed
```

**Access:**
- Frontend: http://localhost:3000
- Backend API: http://localhost:4000/api
- Health check: http://localhost:4000/health

### Default Credentials
| Role | Email | Password |
|------|-------|----------|
| Admin | admin@videoupload.com | Admin@123456 |
| Uploader | uploader@test.com | Test@123456 |
| Viewer | viewer@test.com | Test@123456 |

---

## API Reference

### Authentication

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/register` | Public | Register new user |
| POST | `/api/auth/login` | Public | Login, get tokens |
| POST | `/api/auth/logout` | Token | Revoke refresh token |
| POST | `/api/auth/refresh` | Public | Refresh access token |
| POST | `/api/auth/forgot-password` | Public | Send reset email |
| POST | `/api/auth/reset-password` | Public | Reset with token |
| GET | `/api/auth/me` | Token | Get current profile |

### Videos

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/videos` | Token | List videos (role-filtered) |
| POST | `/api/videos/upload/init` | Uploader+ | Init chunked upload |
| PUT | `/api/videos/upload/:id/chunk` | Uploader+ | Upload a single chunk |
| GET | `/api/videos/upload/:id/status` | Uploader+ | Get upload session status |
| POST | `/api/videos/upload/:id/complete` | Uploader+ | Complete upload |
| DELETE | `/api/videos/upload/:id/abort` | Uploader+ | Abort & cleanup |
| GET | `/api/videos/:id` | Token | Get video + presigned URL |
| DELETE | `/api/videos/:id` | Owner/Admin | Soft delete video |
| GET | `/api/videos/storage/stats` | Token | User storage stats |

### Admin

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/admin/users` | Admin | List all users |
| PATCH | `/api/admin/users/:id/role` | Admin | Change user role |
| PATCH | `/api/admin/users/:id/status` | Admin | Activate/deactivate user |
| GET | `/api/admin/storage` | Admin | Global storage stats |
| GET | `/api/admin/videos` | Admin | List all videos |

### System

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/health` | Public | Health check |

---

## Design Decisions

### Chunked Upload Architecture
- **Server-Proxy Pattern**: Chunks are sent to the Express API, which forwards them to OSS via the `ali-oss` SDK. This avoids CORS complications and keeps OSS credentials server-side.
- **Resumable**: The `UploadSession` model tracks which parts have been uploaded. On reconnect, the client queries `/upload/:id/status` and skips completed chunks.
- **Retry**: Each chunk is retried up to 3 times with exponential backoff + jitter (1s, 2s, 4s base delays, random jitter up to 1s).
- **Concurrency**: Client uploads up to 3 chunks in parallel (configurable).

### Authentication
- **JWT + Refresh Token**: Short-lived access tokens (15 min) with long-lived refresh tokens (7 days) stored in the database. Refresh tokens are revoked on logout and password reset.
- **bcrypt**: Passwords hashed with bcrypt (12 rounds) via Sequelize model hooks.

### Role-Based Access Control
- **Three roles**: `admin`, `uploader`, `viewer`
- **Middleware-enforced**: `requireRole()` middleware factory checks `req.user.role` before route handlers execute.
- **Ownership checks**: Uploaders can only manage their own videos; admins can manage all.

### Soft Delete
- Videos are marked with `deletedAt` timestamp and `status: 'deleted'` instead of being removed from the database or OSS. This allows recovery and audit trails.

### Security
- **Helmet**: Sets security headers (X-Content-Type-Options, X-Frame-Options, etc.)
- **CORS**: Configured to only accept requests from the frontend origin
- **Rate Limiting**: Strict (5 req/min) on `/auth` routes, moderate on upload endpoints
- **Input Validation**: All inputs validated via `express-validator` before reaching controllers
- **OSS Access**: All video access via presigned URLs (no public bucket access)

---

## Project Structure

```
video-upload/
├── backend/
│   ├── src/
│   │   ├── config/          # Database, OSS, app config
│   │   ├── controllers/     # Auth, Video, Admin handlers
│   │   ├── middleware/       # Auth, RBAC, validation, rate limiting
│   │   ├── models/          # Sequelize models (User, Video, UploadSession, RefreshToken)
│   │   ├── routes/          # Express route definitions
│   │   ├── services/        # OSS, Email, Storage services
│   │   ├── types/           # TypeScript type definitions
│   │   ├── utils/           # Logger, JWT helpers
│   │   ├── scripts/         # Database seed
│   │   ├── app.ts           # Express app setup
│   │   └── server.ts        # Entry point
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/             # Next.js App Router pages
│   │   │   ├── dashboard/   # Dashboard, Upload, Videos, Admin
│   │   │   ├── login/       # Auth pages
│   │   │   ├── register/
│   │   │   └── forgot-password/
│   │   ├── contexts/        # React contexts (Auth)
│   │   └── lib/             # API client, Uploader engine, Constants
│   └── package.json
├── docker-compose.yml
├── Dockerfile.backend
├── Dockerfile.frontend
├── .env.example
└── README.md
```

---

## Implemented Bonus Features

- ✅ **Responsive Web UI** with dark glassmorphism design
- ✅ **Drag-and-drop upload** with progress bars and upload queue
- ✅ **Browser video playback** via OSS presigned URLs
- ✅ **User dashboard** with upload history and storage stats
- ✅ **Admin panel** with user management, role assignment, and video moderation
- ✅ **File naming validation** (alphanumeric, Chinese chars, underscore, hyphen)
- ✅ **Configurable chunk size** and concurrent upload settings
- ✅ **Parallel chunk uploads** with concurrency control
- ✅ **Exponential backoff** with jitter for retry strategy
- ✅ **Upload rate limiting** to prevent abuse
- ✅ **Structured JSON logging** (Winston)
- ✅ **Health check endpoint** (`/health`)
- ✅ **Docker containerization** with docker-compose
- ✅ **CORS configuration**
- ✅ **Helmet security headers**
- ✅ **Input validation** on all endpoints
- ✅ **OSS bucket security** (presigned URLs only, no public read)
- ✅ **Auth route rate limiting** (brute-force protection)

---

## Known Limitations

1. **OSS credentials required**: The application requires valid Alibaba Cloud OSS credentials to function. Without them, uploads will fail.
2. **No thumbnail generation**: Post-upload thumbnail generation is not implemented (would require ffmpeg or a cloud transcoding service).
3. **No video transcoding**: The platform stores videos as-is without format conversion.
4. **No WebSocket progress**: Upload progress is tracked client-side; real-time server-push updates are not implemented.
5. **Single-region OSS**: Currently uses a single OSS client; the HK bucket client is prepared but not exposed in the upload flow.

---

## Environment Variables

See [`.env.example`](.env.example) for all required configuration variables.

| Variable | Description | Required |
|----------|-------------|----------|
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | PostgreSQL connection | Yes |
| `JWT_SECRET`, `JWT_REFRESH_SECRET` | JWT signing secrets | Yes |
| `OSS_ACCESS_KEY_ID`, `OSS_ACCESS_KEY_SECRET`, `OSS_BUCKET` | Alibaba Cloud OSS | Yes |
| `OSS_ENDPOINT`, `OSS_REGION` | OSS endpoint/region | Yes |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Email (for password reset) | Optional |
| `UPLOAD_CHUNK_SIZE` | Chunk size in bytes (default: 5MB) | Optional |
| `UPLOAD_MAX_RETRIES` | Max retries per chunk (default: 3) | Optional |
