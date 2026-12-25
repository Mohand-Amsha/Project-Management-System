This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.


# ProjectFlow
[![CI](https://github.com/Mohand-Amsha/Project-Management-System/actions/workflows/ci.yml/badge.svg)](https://github.com/Mohand-Amsha/Project-Management-System/actions/workflows/ci.yml)
A multi-tenant project management app in the style of Trello and Jira. Teams plan work on Kanban boards, see it on a Gantt-style timeline, discuss it in comments and get live notifications.

Built as a full-stack TypeScript monorepo: **Next.js** on the front, **Express + MongoDB** on the back, real-time updates over **Socket.IO**.

## Features

- **Organizations and roles.** Every account belongs to an organization with three roles (admin, project manager, member). Data is isolated per organization.
- **Invites.** Admins and PMs invite people with a one-time link.
- **Projects and tasks.** Keys like `WEB-12`, status, priority, assignee, start and due dates.
- **Kanban board.** Drag and drop between To do, In progress, Review and Done.
- **List view.** Sortable, searchable and filterable table of tasks.
- **Timeline (Gantt) view.** Drag a bar to move a task, drag its edges to change the dates. Week and month zoom, a today line.
- **Task dependencies.** "Finish-to-start" links drawn as arrows on the timeline. The API rejects loops, and an arrow turns red when a task starts before the one it waits for ends.
- **Comments** on every task (edit your own, authors and admins can delete).
- **File attachments.** Upload, download and delete files (10 MB limit, allow-listed file types).
- **Real-time notifications.** A bell with an unread count, plus a toast the moment you are assigned a task or someone comments, with no page reload.
- **My Tasks.** Everything assigned to you, grouped into overdue, this week, later and no due date.
- **Dashboard** with stats, a status chart, recent projects and upcoming tasks.
- **Settings.** Profile (name, password) and organization pages.
- **Light and dark mode**, responsive layout with a mobile menu.
- **Password reset.** "Forgot password?" emails a one-time link that expires after an hour. The answer never reveals whether an account exists, and a reset signs out older sessions.


## Tech stack

| Area | Tools |
| --- | --- |
| Frontend | Next.js (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui, TanStack Query, dnd-kit, Socket.IO client |
| Backend | Node.js, Express 5, TypeScript, Mongoose, Zod, JWT, Multer, Socket.IO |
| Database | MongoDB |
| Tooling | npm workspaces, Docker and Docker Compose, ESLint |

## Project structure

```
apps/
  web/        Next.js frontend
  mobile/     Mobile app (skeleton only)
backend/      Express API, models, services, sockets
packages/     Shared packages (placeholders)
infra/docker/ Dockerfiles for the backend and the web app
docs/         API reference and architecture notes
docker-compose.yml
```

The backend follows a layered design: **routes** (URLs and permissions) call **controllers** (HTTP in and out), which call **services** (business rules and database work). Input is validated with Zod before a controller runs.

## Run it with Docker

You only need Docker.

```bash
cp .env.example .env
# open .env and fill JWT_SECRET and JWT_REFRESH_SECRET with long random strings
# (generate one with: openssl rand -hex 32)

docker compose up --build
```

Then open:

- App: http://localhost:3000
- API health check: http://localhost:5050/api/health

MongoDB data and uploaded files are kept in Docker volumes, so they survive restarts. `docker compose down -v` deletes them.

## Run it for development

You need Node.js 20 or newer and a MongoDB instance (local, or a free MongoDB Atlas cluster).

```bash
npm install                      # installs every workspace

# Backend
cp backend/.env.example backend/.env
# fill MONGO_URI, JWT_SECRET and JWT_REFRESH_SECRET in backend/.env
npm run dev:api                  # http://localhost:5050

# Frontend (second terminal)
npm run dev:web                  # http://localhost:3000
```

The web app reads the API address from `NEXT_PUBLIC_API_URL` (default `http://localhost:5050`).

## Environment variables (backend)

| Name | Required | Description |
| --- | --- | --- |
| `MONGO_URI` | yes | MongoDB connection string |
| `JWT_SECRET` | yes | Secret used to sign access tokens |
| `JWT_REFRESH_SECRET` | yes | Secret used to sign refresh tokens |
| `JWT_EXPIRES_IN` | no | Access token lifetime, default `15m` |
| `JWT_REFRESH_EXPIRES_IN` | no | Refresh token lifetime, default `7d` |
| `CLIENT_URL` | no | Allowed browser origin (CORS) and base of invite links, default `http://localhost:3000` |
| `PORT` | no | API port, default `5050` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | no | Mail server used to email invitations. Leave `SMTP_HOST` empty to disable email |
| `MAIL_FROM` | no | Sender of the emails, e.g. `ProjectFlow <no-reply@yourdomain.com>` |
| `UPLOAD_DIR` | no | Where uploaded files are stored, default `./uploads` |

## Tests

```bash
npm test             # backend and web
npm run typecheck    # TypeScript, both apps
```

The tests use [Vitest](https://vitest.dev) and need no database: they cover the dependency-loop check, input validation, authentication and role rules on every route, file uploads (limits, allowed types, permissions, cleanup) and live Socket.IO notifications, using fake database models. GitHub Actions runs lint, type checks, tests, a production build and the Docker image build on every push and pull request.


## Documentation

- [API reference](docs/api.md)
- [Architecture notes](docs/architecture.md)

## Current limitations

- Invite emails need an SMTP server (see the environment variables). Without one, the invite link is shown in the app and printed in the backend log.
- The mobile app is a skeleton.
- The tests use fake database models; there are no end-to-end tests against a real MongoDB yet.