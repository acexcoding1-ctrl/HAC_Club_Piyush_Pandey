# EventSphere

A production-ready, hyper-local event ticketing platform.

## Architecture

- **Frontend**: React + Vite (`artifacts/eventsphere`) — serves at `/`
- **Backend**: Express 5 API (`artifacts/api-server`) — serves at `/api`
- **Database**: PostgreSQL with Drizzle ORM (`lib/db`)
- **API Spec**: OpenAPI YAML (`lib/api-spec`) with generated React Query hooks (`lib/api-client-react`)

## User Roles

| Role | Access |
|------|--------|
| Attendee | Browse events, book tickets, view QR codes in dashboard |
| Organizer | All attendee features + create/manage events + organizer analytics |
| Admin | All features + approve/reject events + platform-wide analytics |

## Seeded Accounts

| Email | Password | Role |
|-------|----------|------|
| admin@eventsphere.com | admin123 | admin |
| organizer@eventsphere.com | organizer123 | organizer |

## Key Features

- **Event discovery** with search, category filters, sort
- **Ticket booking** with QR code generation (base64 PNG)
- **Attendee dashboard** — booking history, QR code viewer
- **Organizer dashboard** — event management, revenue charts (Recharts)
- **Admin panel** — pending event approvals, platform analytics (pie + bar charts)
- **Dark mode** — persisted in localStorage
- **JWT auth** — tokens stored in localStorage under `eventsphere_token`

## API Routes

- `POST /api/auth/register` — create account
- `POST /api/auth/login` — get JWT
- `GET /api/events` — list with search/filter/pagination
- `GET /api/events/trending` — top 6 events
- `GET /api/events/categories` — category counts
- `POST /api/events` — create event (organizer+)
- `GET/PUT /api/admin/events` — admin approval queue
- `POST /api/bookings` — book tickets
- `GET /api/bookings/my` — my bookings with QR code
- `GET /api/users/profile` — current user

## Tech Stack

- React 18, Vite 7, TypeScript, Wouter (routing)
- TanStack Query, Zod, React Hook Form
- Recharts (charts), lucide-react (icons)
- shadcn/ui components
- Express 5, Drizzle ORM, bcryptjs, jsonwebtoken, qrcode
- PostgreSQL

## Dev Credentials

- DATABASE_URL: auto-configured via Replit PostgreSQL
- SESSION_SECRET: set as Replit secret
- JWT_SECRET: falls back to SESSION_SECRET if not set
