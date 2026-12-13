# TeamSync — Smart Team Project Management

CS1445 Web Application Development | Node.js / Express / MongoDB / plain JavaScript

## Windows quick start

1. Install Node.js 20+ (LTS) from https://nodejs.org/ and MongoDB Community Server from https://www.mongodb.com/try/download/community. During MongoDB setup, install it as a Windows service. MongoDB Compass is optional, not a server.
2. Extract this folder. Open the **TeamSync** folder in VS Code (the folder containing `package.json`). Open Terminal > New Terminal.
3. Verify MongoDB is running: open Windows Services (`services.msc`), locate MongoDB Server, and start it if stopped. If the default service is not installed, configure MongoDB according to the official installation guide.
4. Run `npm ci` in the project folder to install the locked dependencies. On Windows PowerShell, use `npm.cmd ci` if needed.
5. Optional: run `npm run seed` to create a sample five-member project in the local MongoDB database. This is separate from normal registration. Do not use the sample passwords outside a local demonstration.
6. Run `npm start` and keep the terminal open. Open http://localhost:3000 to see the TeamSync landing page. Choose **Sign in** for an existing account or **Create an account** to register. After signing in, the home page shows your project overview. Do not open HTML with Live Server: the Express server must serve protected pages.
7. Demo leader login: `leader@teamsync.test` / `DemoPass123!`. Demo member: `ali@teamsync.test` / `DemoPass123!`. Alternatively, create your own accounts and invite a member with the project invite code.
8. To stop the server, press Ctrl+C. Start again with `npm start`; data remains in MongoDB.

Default connection: `mongodb://127.0.0.1:27017/teamsync`. Override in PowerShell before starting and seeding if needed: `$env:MONGODB_URI="mongodb://127.0.0.1:27017/teamsync"`. Default port 3000; set `$env:PORT="3001"` if needed and update the browser/demo link. Do not put secrets in source files. For a deployed HTTPS environment set `COOKIE_SECURE=true`; this version is a local coursework prototype, not hardened for public deployment.

## Verification

- `npm test` runs algorithm and workspace tests (does not need MongoDB or npm packages).
- With MongoDB and the app running, open another terminal and execute `npm run test:api`. This tests unauthenticated access, registration, project creation, outsider protection, invitations, role permissions, status workflow, comments, analytics, deletion and logout. It deletes its test project and leaves three test accounts in the local database. If using another port set `$env:BASE_URL="http://localhost:3001"`.
- Manually sign in as the demo leader; open Board, Analytics, Calendar, Team, Notifications and Settings. Create a task, request a suggested assignee, assign it, then sign in as its assignee and submit it for review. Sign back in as leader and approve. Verify points update. Refresh and restart the server to verify persistence. Verify a user not in the project cannot open its API URL.
- Images under `docs/screenshots` are older sample previews; replace them with screenshots from the current running application for submission.

## Project organization

- `src/server.js`: MongoDB connection and server startup.
- `src/app.js`: Express configuration and route registration.
- `src/routes/`: separate authentication, account, projects, tasks, analytics, notifications and page routes.
- `src/middleware/`: session authentication, HTTP security and error handling.
- `src/services/projects.js`: project membership checks and shared data helpers.
- `src/models/`: individual Mongoose models; `src/models.js` re-exports them for existing scripts.
- `src/analytics.js`: deterministic contribution, workload, risk and recommendation algorithms.
- `public/app.js`: navigation and workspace coordination; `public/js/pages/`: page classes; `public/js/ui.js`: shared UI helpers.
- `public/workspace.js`, `public/theme.js`: data requests, workspace state and theme persistence.
- `views/`, `scripts/`, `tests/`, `docs/`: HTML views, local scripts, automated checks and documentation.

## Roles and workflow

A leader creates a project, shares the invite code, assigns tasks, reviews submissions, edits/deletes projects and tasks. A member joins with the code, updates assigned tasks, submits work and discusses tasks. Only leaders approve or reopen submissions. All project access checks membership server-side. Completed points represent approved recorded work only, not an objective grade. No external AI service is used.

## Troubleshooting

- `npm is not recognized`: install Node.js and reopen VS Code.
- `ECONNREFUSED 127.0.0.1:27017`: start MongoDB service. Compass alone does not run MongoDB.
- `EADDRINUSE`: stop the other server or use another port.
- `Cannot find package`: run `npm ci` from the folder containing package.json.
- `npm.ps1 cannot be loaded`: use Command Prompt terminal or `npm.cmd install` / `npm.cmd start` instead of disabling PowerShell protection.
- If login works but no sample project appears, verify `npm run seed` used the same MongoDB URI and use the demo leader email.
