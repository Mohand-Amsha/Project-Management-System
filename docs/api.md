# API reference

Base URL: `http://localhost:5050`. All bodies are JSON unless noted.

Every endpoint except register, login and the invite endpoints needs the header `Authorization: Bearer <access token>`.

Responses look like `{ "success": true, "data": ... }`. Errors look like `{ "success": false, "message": "..." }` with a matching status code (400 validation, 401 not signed in, 403 not allowed, 404 not found).

Roles: **admin**, **pm** (project manager), **member**.

## Health

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/health` | Is the API running (public) |

## Auth

| Method | Path | Who | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | public | Create an organization and its first admin |
| POST | `/api/auth/login` | public | Sign in, returns tokens and the user |
| POST | `/api/auth/forgot-password` | public | Send `{ "email": "..." }`. Always answers 200, whether or not the account exists. If it does, a reset link is emailed (valid 1 hour, one email per minute) |
| POST | `/api/auth/reset-password` | public | Send `{ "token": "...", "password": "..." }` from the emailed link. Works once. Ends older sessions |

| POST | `/api/auth/refresh` | public | Send `{ "refreshToken": "..." }`, get a new access token and refresh token |
| GET | `/api/auth/me` | any | The signed-in user |
| PATCH | `/api/auth/me` | any | Update your name |
| POST | `/api/auth/change-password` | any | Change your password |
| GET | `/api/auth/invite/:token` | public | Show who invited you and to what |
| POST | `/api/auth/accept-invite` | public | Create your account from an invite |

## Organization

| Method | Path | Who | Description |
| --- | --- | --- | --- |
| GET | `/api/organization` | any | The current organization |
| PATCH | `/api/organization` | admin | Rename the organization |

## Members and invites

| Method | Path | Who | Description |
| --- | --- | --- | --- |
| GET | `/api/members` | any | People in the organization |
| PATCH | `/api/members/:userId` | admin | Change a role or deactivate someone |
| GET | `/api/members/invites` | admin, pm | Pending invites |
| POST | `/api/members/invites` | admin, pm | Invite someone by email |
| DELETE | `/api/members/invites/:id` | admin, pm | Revoke an invite |

## Projects

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/projects` | Projects you can see |
| POST | `/api/projects` | Create a project |
| GET | `/api/projects/:id` | One project with its members |
| PATCH | `/api/projects/:id` | Update a project |
| DELETE | `/api/projects/:id` | Delete a project |
| PATCH | `/api/projects/:id/members` | Add members |
| DELETE | `/api/projects/:id/members/:userId` | Remove a member |

## Tasks

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/projects/:projectId/tasks` | Tasks of a project |
| POST | `/api/projects/:projectId/tasks` | Create a task |
| GET | `/api/tasks/mine` | Tasks assigned to you |
| GET | `/api/tasks/:id` | One task |
| PATCH | `/api/tasks/:id` | Update a task (status, position, dates, assignee, `dependsOn` ...) |
| DELETE | `/api/tasks/:id` | Delete a task, its comments and its files |

Task fields: `title`, `description`, `status` (`todo`, `in_progress`, `review`, `done`), `priority` (`low`, `medium`, `high`, `urgent`), `assignee`, `startDate`, `dueDate`, `dependsOn` (ids of tasks that must finish first).

## Comments

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/tasks/:taskId/comments` | Comments of a task, oldest first |
| POST | `/api/tasks/:taskId/comments` | Add a comment `{ "content": "..." }` |
| PATCH | `/api/comments/:id` | Edit your own comment |
| DELETE | `/api/comments/:id` | Delete (author or admin) |

## Attachments

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/tasks/:taskId/attachments` | Files of a task |
| POST | `/api/tasks/:taskId/attachments` | Upload a file. `multipart/form-data`, field name `file`, max 10 MB |
| GET | `/api/attachments/:id/download` | Download a file |
| DELETE | `/api/attachments/:id` | Delete (uploader or admin) |

## Notifications

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/notifications` | Latest 30 and the unread count |
| PATCH | `/api/notifications/read-all` | Mark all as read |
| PATCH | `/api/notifications/:id/read` | Mark one as read |

### Live events (Socket.IO)

Connect to the same host and port with `auth: { token: "<access token>" }`. Each user joins a private room, and the server emits `notification:new` with the notification object when something concerns that user.

## Dashboard

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/dashboard` | Stats, status breakdown, recent projects, upcoming tasks |