# Sahulat

Sahulat is a services marketplace where customers book trusted local providers for home services, health appointments, tutoring and bill assistance. It was built individually during the Saylani IT FemHack 2026 (Task Paper MWAD-F, Final level) on the MERN stack with Socket.IO for live updates.

Author: Sadaf Iqbal (GitHub: sadafiqbal91)

## Features

Mandatory tasks (all six implemented):

1. **Auth and RBAC.** Register and login with JWT. Three roles: customer, provider, admin. Admin registration needs a server-side invite code.
2. **Provider management.** Providers apply with a category, bio and area, then upload up to 3 verification documents (PDF, JPG or PNG, 5 MB each). An admin verifies or rejects with a reason. Only verified providers can be booked.
3. **Booking lifecycle.** Tracking numbers like `SH-2026-0001`. Statuses: Requested, Accepted, On the way, In Progress, Completed, Cancelled. Every change is appended to an immutable status history.
4. **Real-time updates.** Socket.IO with JWT-authenticated connections. Notifications are saved in MongoDB first and then emitted, so users see them even if they were offline.
5. **Wallet payment (simulated).** Top-up and pay from a wallet with idempotency keys, a receipt page, and automatic refund when a paid booking is cancelled.
6. **Admin dashboard.** Overview statistics and charts (status, category, area, bookings per day, simulated revenue), a searchable and filterable bookings table with pagination, and provider verification.

Stretch goals implemented:

- **QR code on the receipt** and a **public tracking page** (`/track/:trackingNumber`) that shows only safe fields (no names, contact details, address or price).

Stretch goals not implemented: reviews and ratings, CSV or PDF export, provider availability calendar.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React (Vite, JavaScript), React Router, Tailwind CSS v4, Axios, React Hook Form, lucide-react, socket.io-client, qrcode.react |
| Backend | Node.js, Express, Mongoose, Socket.IO, JSON Web Tokens, bcryptjs, helmet, express-rate-limit, Multer |
| Database | MongoDB Atlas (replica set, needed for transactions) |
| File storage | Cloudinary when configured, otherwise local disk (`backend/uploads`) |

## Project structure

```
hackathon-project/
  backend/
    src/
      config/        database connection
      models/        User, ProviderProfile, Service, Booking, Transaction, Notification, Counter
      middleware/    protect, authorize(role), ownerOrAdmin, upload, error handling
      routes/        REST routes
      controllers/   request handlers
      services/      bookingService, walletService, notificationService
      sockets/       Socket.IO setup and rooms
      utils/         token and tracking number helpers
      seed.js        base data and seeded users
      seedDemo.js    optional sample bookings for the dashboard
      server.js
    postman/         Postman collection
    .env.example
  frontend/
    src/             pages, components, context (Auth, Socket), api client
    .env.example
```

## Setup

Requirements: Node.js 20 or newer and a MongoDB Atlas connection string (a replica set is needed for wallet transactions).

### 1. Backend

```bash
cd backend
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
# fill in the values (see the table below)
npm install
npm run seed                # base data: services and seeded users
npm run seed:demo           # optional: 25 clearly labelled sample bookings, run once
npm run dev                 # API on http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev                 # app on http://localhost:5173
```

### Environment variables

Backend (`backend/.env`):

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | MongoDB Atlas connection string |
| `PORT` | API port, default 5000 |
| `JWT_SECRET` | Secret used to sign tokens |
| `JWT_EXPIRES_IN` | Token lifetime, for example `7d` |
| `ADMIN_INVITE_CODE` | Code required to register an admin account |
| `CLIENT_URL` | Frontend origin allowed by CORS and Socket.IO (comma-separated list allowed) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Optional. If all three are set, provider documents go to Cloudinary |
| `SEED_PASSWORD` | Optional. Password for seeded users, default `Sahulat@123` |

Frontend (`frontend/.env`): `VITE_API_URL` (for example `http://localhost:5000`).

No real keys or passwords are committed. `.env` files are git-ignored and only `.env.example` files are in the repository.

## Seeded users

Password for every seeded user: `Sahulat@123` (unless `SEED_PASSWORD` was set). This is for the local demo seed only.

| Role | Email | Notes |
|---|---|---|
| Admin | `admin@sahulat.test` | Full dashboard access |
| Customer | `customer1@sahulat.test` | Has demo bookings |
| Customer | `customer2@sahulat.test` | Wallet balance PKR 5000 |
| Provider | `provider1@sahulat.test` | Usman Electrician, home services, Lahore, verified |
| Provider | `provider2@sahulat.test` | Dr. Hina Clinic, health, Islamabad, verified |
| Provider | `provider3@sahulat.test` | Ayesha Tutor, tutoring, Karachi |

## Demo walkthrough (one booking from request to completion)

Use two browser windows (one normal, one incognito) so both users stay logged in.

1. **Customer** (`customer1@sahulat.test`): open Providers, choose Usman Electrician, book AC Repair. A tracking number such as `SH-2026-00xx` is created.
2. **Provider** (`provider1@sahulat.test`): the new job appears live with a notification. Accept it.
3. **Customer**: the notification bell updates without refreshing. Pay with wallet (top up first if needed). Open the receipt and see the QR code.
4. **Provider**: move the booking to On the way, then In Progress, then Completed.
5. **Customer**: the status timeline updates live at each step.
6. **Anyone**: scan the receipt QR code or open `/track/<trackingNumber>` to see the public status page.
7. **Admin** (`admin@sahulat.test`): open the dashboard, check the overview charts and search the booking in the Bookings tab.

## Postman

Import `backend/postman/sahulat.postman_collection.json` (32 requests) into Postman. Log in with a seeded user first and use the returned token for protected requests. The public tracking request needs no token.

## API overview

Auth and users
- `POST /api/auth/register` register a customer or provider
- `POST /api/auth/register-admin` register an admin using `ADMIN_INVITE_CODE`
- `POST /api/auth/login` log in and receive a JWT
- `GET /api/auth/me` current user
- `GET /api/users` admin-only user list
- `GET /api/users/:id` owner or admin lookup

Services and providers
- `GET /api/services` active services, optional `category` filter
- `GET /api/providers` verified providers, optional `category` and `area` filters
- `GET /api/providers/me` own provider profile
- `PUT /api/providers/me` update own category, bio or area
- `POST /api/providers/me/documents` upload up to 3 PDF, JPG or PNG files (5 MB each)
- `GET /api/admin/providers?status=pending|verified|rejected` application list
- `PATCH /api/admin/providers/:id/verify` verify a provider
- `PATCH /api/admin/providers/:id/reject` reject with `{ "reason": "..." }`

Bookings
- `POST /api/bookings` customer requests a service from a verified provider
- `GET /api/bookings/my` customer's bookings
- `GET /api/bookings/assigned` provider's assigned bookings
- `GET /api/bookings/:id` details for its customer, its provider or an admin
- `PATCH /api/bookings/:id/status` apply a permitted status transition
- `GET /api/bookings/:id/receipt` authorized receipt details
- `GET /api/public/track/:trackingNumber` public safe status history (30 requests per 15 minutes per IP)

Wallet
- `GET /api/wallet` balance and last 20 transactions
- `POST /api/wallet/topup` simulated credit (PKR 100 to 10,000), needs `Idempotency-Key`
- `POST /api/wallet/pay` pay for an unpaid booking, needs `Idempotency-Key`

Notifications
- `GET /api/notifications` newest 30 notifications and unread count
- `PATCH /api/notifications/:id/read` mark one as read
- `PATCH /api/notifications/read-all` mark all as read

Admin
- `GET /api/admin/stats` totals, breakdowns, revenue and 14-day booking counts
- `GET /api/admin/bookings` paginated search and filters: `search`, `status`, `category`, `area`, `paymentStatus`, `startDate`, `endDate`, `page`, `limit`

Health
- `GET /api/health` API and database status

## Architecture

```mermaid
flowchart LR
  Browser["React + Vite frontend"] -->|"JWT-authenticated JSON requests"| API["Express REST API"]
  Browser <-->|"JWT-authenticated targeted events"| Socket["Socket.IO"]
  API -->|"Mongoose models"| Mongo[("MongoDB Atlas")]
  API -->|"Persist, then emit"| Socket
  API -->|"Provider documents"| Storage["Cloudinary or backend/uploads"]
```

Request flow: the frontend sends a Bearer token with each request. The `protect` middleware verifies it, `authorize(...roles)` checks the role, and ownership checks make sure users only reach their own bookings, wallet and notifications. Controllers call services (booking, wallet, notification), which talk to MongoDB through Mongoose. After a change, the notification service saves the notification and then emits it to the right Socket.IO room.

### Booking status machine

```mermaid
stateDiagram-v2
  direction LR
  [*] --> Requested
  Requested --> Accepted: provider accepts
  Requested --> Cancelled: customer cancels or provider declines
  Accepted --> On_the_way: provider
  Accepted --> Cancelled: customer cancels
  On_the_way --> In_Progress: provider
  In_Progress --> Completed: provider
  Completed --> [*]
  Cancelled --> [*]
```

An admin may cancel any booking that is not already completed. Each transition is applied with one atomic `findOneAndUpdate` that filters on the current status and appends to `statusHistory` with `$push`, so two requests cannot both apply the same transition and the history is never rewritten.

### Wallet idempotency

Top-ups and payments require an `Idempotency-Key` header. The key is stored with a unique index on the transaction. Repeating a request with the same key for the same user returns the original result without charging again. A key already used by another user is rejected. A payment debits the wallet only if the balance is sufficient (`walletBalance >= price` in the update filter), and payments and refunds run inside MongoDB transactions. Cancelling a paid booking refunds the price once, using a stable booking-specific refund key.

### Socket.IO

- The client connects with `auth: { token: "<JWT>" }`. The token is verified and the active user is loaded before the connection is accepted.
- Each client joins `user:<userId>`. Admins also join `role:admin`. Clients cannot choose rooms and cannot change bookings or payments over sockets; sockets are read-only for clients.
- `notification:new` goes to the owner's user room after the notification is saved.
- `booking:new` goes to the assigned provider when a booking is created.
- `booking:updated` goes to the customer and the provider after a status change or payment.

## Security measures

- Passwords hashed with bcrypt; JWT-based sessions; admin registration protected by an invite code.
- Role-based route protection and server-side ownership checks on every booking, wallet and notification route.
- Booking price is read from the database, never from the client.
- `helmet` security headers and `express-rate-limit` on sensitive routes, including the public tracking endpoint.
- Upload checks for file type, file size and file count.
- Admin search input is treated as literal text, not a regular expression.
- The public tracking endpoint returns only the tracking number, status, history, service name, category and area.
- Secrets live in git-ignored `.env` files.

## AI tools used

- **GitHub Copilot (VS Code Chat)** generated most of the code from step-by-step prompts that described each requirement.
- **Claude (Anthropic)** was used to plan the work, write those prompts, interpret errors and test results, and draft documentation.

All generated code was reviewed and tested by the author.

## Known issues and limitations

- **Not deployed.** The project runs locally. Free hosting options that support Socket.IO needed payment details, so the demo runs on a local machine.
- **Wallet is simulated.** There is no real payment gateway.
- **Cloudinary was not tested end to end.** The integration is implemented, but testing used the local-disk fallback. Files in `backend/uploads` are not persistent on hosts that reset their disk.
- **No automated test suite.** Features were checked manually through the UI, PowerShell and Postman requests.
- **Dependency audit.** `npm audit` reports 3 high-severity advisories in the frontend dependency tree. No automatic fix was applied to avoid breaking changes.
- **Demo data.** `npm run seed:demo` adds sample bookings marked `Demo data` with `DEMO ONLY` addresses. A few completed demo bookings are unpaid, which is only sample data.
- **Atlas DNS workaround.** `server.js`, `config/db.js` and `seed.js` call `dns.setServers(["8.8.8.8", "1.1.1.1"])` because some networks fail Atlas SRV lookups with `queryTxt ETIMEOUT`. Remove those lines if your network resolves Atlas normally.
- Reviews, CSV or PDF export and the provider availability calendar are not implemented.