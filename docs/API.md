# REST API reference

Base URL: `http://localhost:3000/api`. Requests carrying data use JSON (`Content-Type: application/json`). The server sets an HTTP-only SameSite=Strict session cookie; send it on subsequent requests. Public: register/login only. All remaining endpoints require authentication. Project endpoints also require membership; leader-only actions are indicated below. GET never changes application records. POST payloads use JSON, not query parameters. Date fields are ISO 8601 strings. IDs are MongoDB ObjectIds.

| Method | Route | Body or query | Access / result |
|---|---|---|---|
| POST | /auth/register | name, email, password | Public; account and session |
| POST | /auth/login | email, password | Public; session |
| POST | /auth/logout | {} | Signed in; ends session |
| GET | /me | none | Own profile |
| PUT | /me | name, skills (comma-separated), capacity, theme | Own profile |
| PUT | /me/password | current, password | Own password; other sessions revoked |
| GET | /projects | none | Own memberships |
| POST | /projects | name, description, deadline | Create and become leader; 201 |
| POST | /projects/join | code | Join existing project |
| GET | /projects/:id | none | Project details, team, tasks, activity and analytics |
| PUT | /projects/:id | name, description, deadline | Leader |
| DELETE | /projects/:id | none | Leader; deletes related records |
| DELETE | /projects/:id/members/:user | none | Leader; no existing assigned tasks |
| GET | /projects/:id/tasks | none | Member |
| POST | /projects/:id/tasks | task fields below | Leader; 201 |
| PUT | /tasks/:id | task fields below | Leader; not Review/Done |
| PATCH | /tasks/:id/status | status, progress | Assignee/leader; leader approves or reopens |
| DELETE | /tasks/:id | none | Leader |
| GET | /tasks/:id/comments | none | Project member |
| POST | /tasks/:id/comments | body | Project member; 201 |
| GET | /projects/:id/analytics | none | Project member |
| GET | /projects/:id/recommendations | skill, effort, optional excludeTask (query) | Project member |
| GET | /notifications | none | Own notifications |
| PATCH | /notifications/read | {} | Mark own notifications read |

Task fields: `title`, `description`, `assignee`, `skill`, `priority` (Low/Medium/High), `effort` (1–80 hours), `difficulty` (integer 1–5), `deadline` (ISO). States: To do, In progress, Review, Done. Progress is 0–99 until submission; Review and Done store 100. Approval is restricted to the leader.

Common status codes: 200 OK; 201 created; 400 invalid request; 401 not authenticated; 403 forbidden; 404 resource not found/not a member; 409 conflict; 415 wrong content type; 500 unexpected server error. Errors contain `{ "error": "message" }`.

Example: `GET /api/projects/:id/recommendations?skill=Backend&effort=4` retrieves ranked candidates; it does not assign a task. When editing an existing task, pass its ID as `excludeTask` so its remaining effort is replaced rather than counted twice. The leader selects a candidate and submits a POST to create the task.
