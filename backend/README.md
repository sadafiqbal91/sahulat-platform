# Sahulat

## Overview
Sahulat is a MERN-based services marketplace for home services, health appointments, tutoring, and bill assistance.

## Tech stack
- Node.js and Express
- MongoDB and Mongoose
- Socket.IO
- Multer and Cloudinary
- bcrypt and JSON Web Tokens

## Setup
1. Copy `.env.example` to `.env` and provide local or hosted service values.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start MongoDB and run:
   ```bash
   npm run seed
   npm run dev
   ```

## Seeded users
- Admin: `admin@sahulat.test`
- Customers: `customer1@sahulat.test`, `customer2@sahulat.test`
- Providers: `provider1@sahulat.test`, `provider2@sahulat.test`, `provider3@sahulat.test`
- Demo password: the value of `SEED_PASSWORD`, defaulting to `Sahulat@123`

## API overview
- `GET /api/health` - reports API and MongoDB status
- `POST /api/auth/register` - register a customer or provider
- `POST /api/auth/register-admin` - register an admin using `ADMIN_INVITE_CODE`
- `POST /api/auth/login` - authenticate and receive a JWT
- `GET /api/auth/me` - get the protected current user
- `GET /api/users` - admin-only user list
- `GET /api/users/:id` - owner-or-admin user lookup
- `GET /api/services` - active services; optional `category` filter
- `GET /api/providers` - verified providers; optional `category` and `area` filters
- `GET /api/providers/me` - provider's own application profile
- `PUT /api/providers/me` - update own category, bio, or area
- `POST /api/providers/me/documents` - upload up to 3 PDF/JPG/PNG files (5 MB each)
- `GET /api/admin/providers?status=pending|verified|rejected` - admin application list
- `PATCH /api/admin/providers/:id/verify` - verify a provider
- `PATCH /api/admin/providers/:id/reject` - reject a provider with `{ "reason": "..." }`

Provider documents use Cloudinary when all Cloudinary settings are configured; otherwise they are stored under `backend/uploads` and served from `/uploads`.

## Architecture
- Express HTTP server
- Mongoose models
- Source layout under `src/`
- HTTP server created for later Socket.IO attachment

## Known issues
- Bookings, payments, and real-time sockets are not implemented yet.

## AI tools used
GitHub Copilot and Claude were used as coding assistants; all code was reviewed and understood by the author.
