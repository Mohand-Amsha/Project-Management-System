# Architecture notes

## Overview

```
Browser (Next.js)  --HTTP/JSON-->  Express API  --Mongoose-->  MongoDB
        \                              |
         \-------- Socket.IO ----------/      uploaded files -> disk volume
```

The browser talks to the API directly. Express and Socket.IO share one HTTP server, so there is a single port.

## Multi-tenancy

Every document (project, task, comment, attachment, notification) stores an `organization` id. Every query filters by the organization in the signed-in user's token. A record from another organization answers `404`, not `403`, so its existence is not revealed.

## Authentication and permissions

- Passwords are hashed with bcrypt. Sign-in returns a short-lived JWT access token (and a refresh token).
- The `protect` middleware reads the token and sets `req.user` (`userId`, `organizationId`, `role`).
- `authorize("admin", "pm")` guards routes by role.
- Project access is checked on top of the role: you must be a member of the project, unless you are an admin.

## Layers (backend)

`routes` -> `controllers` -> `services` -> `models`

- Routes declare URLs, permissions and the Zod schema for validation.
- Controllers only translate HTTP to a service call and back.
- Services hold the rules (who may do what, cascade deletes, notifications).
- Express 5 forwards errors from async handlers, so controllers need no try/catch. One error handler turns `AppError` into a JSON response.

## Task dependencies

A task stores `dependsOn`, the ids of tasks it waits for (finish-to-start). On every create or update the service checks that:

1. a task does not depend on itself,
2. every dependency is in the same project,
3. the new links do not create a loop (a graph walk, `wouldCreateCycle`).

Deleting a task removes it from the `dependsOn` of the others.

## Real-time notifications

1. A service action (assign a task, add a comment) calls `notify()`, which saves a `Notification` and never throws, so a notification problem cannot break the main action.
2. The same call emits `notification:new` to the recipient's private room (`user:<id>`).
3. The browser, which holds one socket while signed in, shows a toast and refreshes the affected queries (bell, comments, task lists).

Nobody is notified about their own actions.

## File uploads

Multer stores files on disk under a random name, so the name the user chose never touches the file system. Only allow-listed extensions are accepted, and the size limit is 10 MB. Files are not served as static content: every download goes through an authenticated endpoint that re-checks project access. If a request fails after the file was saved, the file is removed again.

## Frontend

- Next.js App Router. `/` is the public landing page, `(auth)` holds login and register, `(dashboard)` holds the signed-in app behind an `AuthGuard`.
- Server data goes through TanStack Query hooks (`hooks/`), which call small service functions (`services/`) built on one axios instance.
- Timeline dates are handled as whole "day numbers" to avoid time zone and daylight saving bugs.