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
3. Start MongoDB and create the base records:
   ```bash
   npm run seed
   ```
4. To add clearly labeled sample bookings after the base seed, optionally run:
   ```bash
   npm run seed:demo
   ```
5. Start the API:
   ```bash
   npm run dev
   ```

## Seeded users
- Admin: `admin@sahulat.test`
- Customers: `customer1@sahulat.test`, `customer2@sahulat.test`
- Providers: `provider1@sahulat.test`, `provider2@sahulat.test`, `provider3@sahulat.test`
- Demo password: the value of `SEED_PASSWORD`, defaulting to `Sahulat@123`

## API overview
- `GET /api/health` - reports API and MongoDB status
- `GET /api/public/track/:trackingNumber` - public safe status history (30 requests per 15 minutes per IP)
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
- `POST /api/bookings` - customer requests a service from a verified provider
- `GET /api/bookings/my` - customer's own bookings
- `GET /api/bookings/assigned` - provider's assigned bookings
- `GET /api/bookings/:id` - booking details for its customer/provider or an admin
- `PATCH /api/bookings/:id/status` - apply a permitted booking status transition
- `GET /api/bookings/:id/receipt` - authorized receipt details
- `GET /api/wallet` - customer's balance and last 20 transactions
- `POST /api/wallet/topup` - simulated wallet credit (PKR 100–10,000)
- `POST /api/wallet/pay` - pay for an unpaid, non-cancelled booking
- `GET /api/notifications` - current user's newest 30 notifications and unread count
- `PATCH /api/notifications/:id/read` - mark one of the current user's notifications as read
- `PATCH /api/notifications/read-all` - mark all of the current user's notifications as read
- `GET /api/admin/stats` - admin-only marketplace totals, breakdowns, revenue, and 14-day booking counts
- `GET /api/admin/bookings` - admin-only paginated booking search and filtering

Admin booking filters include `search`, `status`, `category`, `area`, `paymentStatus`, `startDate`, and `endDate`, alongside `page` and `limit`. Dates are UTC calendar dates applied to booking creation time. Search input is treated as literal text, not a regular expression.

Provider documents use Cloudinary when all Cloudinary settings are configured; otherwise they are stored under `backend/uploads` and served from `/uploads`.

### Demo bookings
`npm run seed:demo` adds up to 25 bookings marked with the exact note `Demo data` and a `DEMO ONLY` address. It uses existing seeded customers, services, and verified providers where available, creates paid-booking Transaction records for completed demo bookings, and does not change wallet balances or remove existing bookings. Stable demo addresses make subsequent runs skip already-created records. These records are sample dashboard data, not real customer activity.

### Booking status rules
- Providers may accept a request, move it through `On the way` and `In Progress`, complete it, or decline a `Requested` booking.
- Customers may cancel a `Requested` or `Accepted` booking. Admins may cancel any booking that is not already completed.
- Every status change is checked against the current status and appended to `statusHistory` atomically; the append-only history is not replaced or edited.
- Cancelling a paid booking refunds the original price to the customer's wallet in the same MongoDB transaction. A stable booking-specific refund key prevents duplicate refunds.

### Wallet idempotency
Wallet top-ups and payments require an `Idempotency-Key` header. Retrying an operation with the same key for the same user returns the original transaction result without applying it again; keys already used by another user are rejected. The frontend retains a payment attempt's key for retries. Payment and refund transactions use MongoDB transactions, so use a replica-set deployment such as MongoDB Atlas.

## Known issues
- Wallet top-ups are simulated; no external payment gateway is connected. MongoDB-backed HTTP and socket behavior requires a reachable database to exercise.

## Socket.IO
- Connect to the server with `auth: { token: "<JWT>" }`; the token is verified and the active user is loaded before connection.
- Each client is automatically added to `user:<userId>`. Admins also join `role:admin`. Clients cannot request rooms or mutate bookings/payments over sockets.
- `notification:new` is emitted to the notification owner's user room after the notification is saved. Payload: the saved Notification document (`user`, `type`, `message`, optional `booking`, `isRead`, timestamps).
- `booking:new` is emitted to the assigned provider's user room when a booking is created. Payload: `{ bookingId, trackingNumber, service, customerName, scheduledAt, area, price, status }`.
- `booking:updated` is emitted to the customer's and assigned provider's rooms after a status change or payment. Payload: `{ bookingId, status, historyEntry, paymentStatus?, paidAt? }`.

## AI tools used
GitHub Copilot and Claude were used as coding assistants; all code was reviewed and understood by the author.

## Architecture
- The React + Vite frontend handles role-aware navigation and calls the REST API with JWT bearer tokens.
- The Express API validates requests, enforces authentication/roles/ownership, and uses Mongoose models for marketplace data.
- Socket.IO shares the HTTP server and sends authenticated, user-targeted live notifications and booking updates.
- MongoDB stores users, provider profiles, services, bookings, transactions, and notifications.
- Provider documents use Cloudinary when configured; otherwise, they are stored in the backend `uploads/` directory and served by Express.

```mermaid
flowchart LR
  Browser["React + Vite frontend"] -->|"JWT-authenticated JSON requests"| API["Express REST API"]
  Browser <-->|"JWT-authenticated targeted events"| Socket["Socket.IO"]
  API -->|"Mongoose models"| Mongo[("MongoDB")]
  API -->|"Persist and emit events"| Socket
  API -->|"Provider documents"| Storage["Cloudinary or backend/uploads"]
```
