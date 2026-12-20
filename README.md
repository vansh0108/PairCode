# PairCode

PairCode is a full-stack collaborative coding duel app. Two signed-in users join the same room, solve a selected programming question in real time, run code against visible test cases, submit against visible and hidden test cases, chat during the duel, and climb a rating leaderboard.

The project is a Node.js monorepo with a React/Vite frontend, an Express + Socket.IO backend, Prisma, PostgreSQL, Firebase Google login support, ranked matchmaking, Elo ratings, progress dashboards, and Judge0 code execution.

## What This Project Does

- Lets users register/login with email and password.
- Supports optional Google login through Firebase Auth.
- Shows a login-first home screen, then reveals room actions, ranked matchmaking, leaderboard, and dashboard entry points after login.
- Creates or joins two-player coding rooms using short room IDs.
- Finds ranked matches between similarly rated users, then sends both players into the matched room together after a visible countdown.
- Assigns room roles as Player A and Player B.
- Lets the room creator select the active question before the duel starts.
- Selects ranked-match questions automatically from a rating-appropriate pool.
- Provides a Monaco code editor for C++ and Java.
- Synchronizes code, language, timer, players, submissions, and chat over Socket.IO.
- Allows a player to request permission to edit the partner's code.
- Runs code against visible test cases during the duel.
- Submits code against both visible and hidden test cases.
- Finalizes duels automatically when the timer expires.
- Stores best per-question scores.
- Stores completed match records.
- Updates Elo ratings for ranked matches.
- Shows a public leaderboard.
- Shows a user dashboard with rank, rating history, match history, win rate, attempted problems, and solved problems.
- Provides an admin dashboard for viewing users, editing ratings, and resetting non-admin data.

## Tech Stack

| Area | Technology |
| --- | --- |
| Frontend | React 18, Vite, Tailwind CSS, React Router |
| Editor | Monaco Editor via `@monaco-editor/react` |
| HTTP client | Axios |
| Realtime | Socket.IO client/server |
| Backend | Node.js 20, Express |
| Database | PostgreSQL |
| ORM | Prisma |
| Code runner | Judge0 API |
| Google auth | Firebase Auth ID tokens verified with `jose` |
| Deployment | Docker Compose, Nginx for frontend container |

## Repository Structure

```text
paircode/
|-- client/                 React frontend
|   |-- src/
|   |   |-- components/     Shared UI components
|   |   |-- hooks/          Socket and leaderboard hooks
|   |   |-- layouts/        App shell layout
|   |   |-- lib/            API, auth, Firebase, socket helpers
|   |   `-- pages/          Home, room, leaderboard, dashboard, admin pages
|   |-- Dockerfile
|   |-- nginx.conf
|   `-- package.json
|-- server/                 Express + Socket.IO backend
|   |-- src/
|   |   |-- config/         Environment loading
|   |   |-- lib/            Auth, Firebase token verification, Judge0, Prisma, questions
|   |   |-- routes/         HTTP API routes
|   |   `-- socket/         Realtime room/duel logic
|   |-- Dockerfile
|   `-- package.json
|-- prisma/
|   `-- schema.prisma      Database schema
|-- docker-compose.yml
|-- package.json           Root workspace scripts
|-- package-lock.json
`-- .env.example
```

## Main User Flow

1. A user registers or logs in on the home page.
2. Before login, the home page only shows login/register options.
3. After login, the user can create a practice room, enter an existing room ID, find a ranked match, open the leaderboard, or open their dashboard.
4. The first player in a room becomes the room owner and Player A.
5. The second player becomes Player B.
6. The owner can choose a question before the duel starts.
7. Ranked rooms are created through matchmaking and receive an automatic question.
8. When a ranked match is found, both users see a `Matched. Entering in 3...2...1...` countdown before entering the room.
9. Either player starts the duel once two users are present.
10. The timer starts at 10 minutes.
11. Players write code in their own editor.
12. Players can run code against visible test cases while the duel is active.
13. Players submit once; submission is judged against visible and hidden tests.
14. When both players submit, or when the timer expires, the backend determines the winner and stores the match.
15. Ranked matches update Elo ratings, wins, losses, draws, and dashboard history.

## Scoring And Winner Logic

Questions have visible and hidden test cases. Each test case is worth `20` marks.

During `Run Code`, only visible test cases are judged. During `Submit Code`, visible and hidden test cases are judged.

Per-question progress is tracked separately from ranking:

- For each `(user, question)` pair, the database stores the user's best score for that question.
- Attempted problem count is the number of questions with stored progress.
- Solved problem count is the number of questions where the user's best score reaches the question's maximum possible score.

Ranked rating is classic Elo-style:

- New users start at `1200`.
- Practice rooms store matches and question progress but do not change Elo.
- Ranked matchmaking rooms update both players' ratings after the match.
- Ranked stats include ranked match count, wins, losses, draws, rating changes, and rating history.

Winner selection after both players submit:

1. Higher score wins.
2. If scores tie, earlier submission wins.
3. If submission time also ties, lower total execution time wins.
4. If everything ties, winner is recorded as `none`.

Winner selection when the timer expires:

1. If only one player submitted before expiry, that player wins.
2. If neither player submitted before expiry, the match is recorded as a draw with `winner = "none"`.
3. If both players submitted before expiry, the normal score/time tie-break rules apply.
4. Ranked expiry draws apply Elo as a draw.

## Prerequisites

- Node.js `>=20`
- npm
- Docker Desktop, if you want local PostgreSQL or full containerized startup
- A PostgreSQL database
- Judge0 access. The default points to `https://ce.judge0.com`
- Firebase project credentials, only if Google login is needed

## Environment Variables

Create `.env` in the project root. Use `.env.example` as the starting point.

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/paircode
JWT_SECRET=replace-with-a-strong-secret
CLIENT_URL=http://localhost:5174
PORT=4000
JUDGE0_URL=https://ce.judge0.com
JUDGE0_API_KEY=
FIREBASE_PROJECT_ID=pair-code-2668c
```

Backend variables:

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string used by Prisma |
| `JWT_SECRET` | Yes | Required by config, currently not used for issuing app JWTs |
| `CLIENT_URL` | No | Allowed CORS origin; local Vite supports ports `5173` and `5174` |
| `PORT` | No | Backend port, defaults to `4000` |
| `JUDGE0_URL` | No | Judge0 base URL, defaults to `https://ce.judge0.com` |
| `JUDGE0_API_KEY` | No | Optional Judge0 auth token sent as `X-Auth-Token` |
| `FIREBASE_PROJECT_ID` | Google login only | Firebase project ID used to verify ID token issuer/audience |

Frontend variables are read by Vite and must be prefixed with `VITE_`. Add these to a client env file or your deployment environment if needed:

```env
VITE_API_URL=http://localhost:4000
VITE_SOCKET_URL=http://localhost:4000
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

If any Firebase client value is missing, Google login is treated as unavailable in the UI.

## Local Development Setup

Install dependencies:

```bash
npm install
```

Create the env file:

```bash
cp .env.example .env
```

Start PostgreSQL with Docker:

```bash
docker compose up -d postgres
```

Generate Prisma Client:

```bash
npm run prisma:generate
```

Apply the schema to the database:

```bash
npm run prisma:migrate -- --name init
```

Start both frontend and backend:

```bash
npm run dev
```

Default local URLs:

- Frontend: `http://localhost:5174`
- Backend: `http://localhost:4000`
- Health check: `http://localhost:4000/health`

## Available Scripts

Root scripts:

| Command | Description |
| --- | --- |
| `npm run dev` | Runs client and server together with `concurrently` |
| `npm run build` | Builds the client and runs the server no-op build |
| `npm run start` | Starts the backend |
| `npm run prisma:generate` | Generates Prisma Client |
| `npm run prisma:migrate -- --name <name>` | Creates/applies a Prisma migration |
| `npm run prisma:studio` | Opens Prisma Studio |

Client scripts:

| Command | Description |
| --- | --- |
| `npm run dev --workspace client` | Starts Vite dev server |
| `npm run build --workspace client` | Builds frontend to `client/dist` |
| `npm run preview --workspace client` | Serves built frontend preview |

Server scripts:

| Command | Description |
| --- | --- |
| `npm run dev --workspace server` | Starts backend with Nodemon |
| `npm run start --workspace server` | Starts backend with Node |
| `npm run build --workspace server` | Prints that no build step is required |

## Docker

Start the full stack:

```bash
docker compose up --build
```

Services:

| Service | Container | Port |
| --- | --- | --- |
| Backend | `paircode-backend` | `4000` |
| Frontend | `paircode-frontend` | `5174` mapped to Nginx port `80` |

Compose starts only the backend and frontend containers. PostgreSQL stays outside Docker: for local Docker runs, set `DATABASE_URL` in the root `.env` to use `host.docker.internal` for your host PostgreSQL. For AWS deployment, replace it with the RDS connection URL. Compose applies the Prisma schema with `db push` before starting the backend.

The backend Dockerfile installs dependencies, copies Prisma and server files, generates Prisma Client, and starts `server/src/index.js`.

The frontend Dockerfile builds the Vite app and serves `client/dist` through Nginx with SPA fallback. Set the build argument `VITE_API_URL` when the browser should use a non-default backend URL.

## Database Schema

Prisma models live in `prisma/schema.prisma`.

### User

Stores application users.

- `id`: CUID primary key
- `name`: display name
- `email`: unique login identity
- `password`: SHA-256 hash generated by app helper
- `rating`: current Elo rating, default `1200`
- `rankedMatches`, `wins`, `losses`, `draws`: ranked match stats
- Relations to matches and question progress

### Match

Stores completed two-player duels.

- `questionId`
- `playerAId`, `playerBId`
- `playerAScore`, `playerBScore`
- `ranked`
- rating before/after fields and rating change fields for both players
- `winner`: `"A"`, `"B"`, or `"none"`
- `createdAt`

### UserQuestionScore

Stores each user's best score for each question.

- `userId`
- `questionId`
- `score`
- Unique constraint on `(userId, questionId)`

### Room

Currently only defines persistent room metadata, but active room state is stored in backend memory.

## Authentication

### Email And Password

The backend supports:

- `POST /auth/register`
- `POST /auth/login`

Passwords are hashed with SHA-256 using a fixed prefix in `server/src/lib/auth.js`.

Important: this is simple project-level hashing, not production-grade password storage. For production, replace this with a slow password hashing function such as bcrypt, argon2, or scrypt.

### Google Login

The frontend signs in with Firebase Auth popup and sends the Firebase ID token to:

- `POST /auth/google`

The backend verifies the token using Google's JWK set and checks:

- token issuer is `https://securetoken.google.com/<FIREBASE_PROJECT_ID>`
- token audience is `<FIREBASE_PROJECT_ID>`
- email exists
- email is verified

If the Google user does not already exist locally, the backend creates a local user.

### Session Storage

The frontend stores auth state in `sessionStorage` under:

```text
paircode.auth
```

Old `localStorage` auth data is cleared on app load, so reopening the browser does not prefill the previous user's login details.

Google sessions are checked periodically by `AuthSessionSync`. If the Firebase session expires, becomes invalid, or the Firebase user is deleted, local browser auth state is cleared. For deleted Google users, the backend also removes matching app user data through:

- `POST /auth/google/session-ended`

## Admin Account

The admin identity is hard-coded as:

```text
admin@gmail.com
```

Any user whose email is `admin@gmail.com` is treated as admin. The admin user must still exist in the database and must log in with the correct password.

One simple local setup path:

1. Register with email `admin@gmail.com`.
2. Log in with that account.
3. The frontend redirects admin users to `/admin`.

Admin abilities:

- View all users.
- Manually set any user's rating.
- Reset all non-admin users, matches, and question scores.

Admin accounts cannot join coding rooms.

## HTTP API

Base URL in development:

```text
http://localhost:4000
```

### General

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/` | Basic server status |
| `GET` | `/health` | Checks database connectivity and returns service health |

### Auth

| Method | Path | Body | Description |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | `{ name, email, password }` | Creates a password user |
| `POST` | `/auth/login` | `{ email, password }` | Logs in a password user |
| `POST` | `/auth/google` | `{ idToken }` | Logs in or creates a Google user |
| `POST` | `/auth/google/session-ended` | `{ email }` | Deletes app data for a deleted Google user, excluding admin |

### Leaderboard

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/leaderboard` | Returns top 20 non-admin users ordered by rating descending, then email ascending |

### Matchmaking

| Method | Path | Body | Description |
| --- | --- | --- | --- |
| `POST` | `/matchmaking/join` | `{ email }` | Joins ranked matchmaking or returns a matched ranked room with synchronized entry time |
| `POST` | `/matchmaking/leave` | `{ email }` | Leaves matchmaking |
| `GET` | `/matchmaking/status` | none | Shows queue status for debugging/admin visibility |

Matchmaking starts with a `100` rating search range and expands by `10` rating points per second. Ranked question difficulty is chosen from the players' average rating and avoids recent ranked questions when possible.

Ranked question difficulty bands:

| Average Rating | Question Pool |
| --- | --- |
| `< 1400` | Easy |
| `1400-1699` | Easy / Medium |
| `1700-1999` | Medium |
| `2000+` | Medium / Hard |

Ranked questions are selected automatically by the backend. Practice rooms keep manual question selection by the room creator.

When two players match, the backend creates the ranked room config in memory and returns the same `entryAt` timestamp to both users. The frontend shows `Matched. Entering in 3...`, then `2...`, then `1...`, and navigates both users into the room at the scheduled time.

### Progress

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/progress/:userId` | Returns dashboard data, global rank, win rate, attempted/solved problems, recent ranked/practice matches, and ranked rating progression |

### Admin

Admin requests require headers:

```text
x-user-email: admin@gmail.com
x-user-password: <admin password>
```

| Method | Path | Body | Description |
| --- | --- | --- | --- |
| `GET` | `/admin/users` | none | Lists all users ordered by rating |
| `PATCH` | `/admin/users/:userId/rating` | `{ rating }` | Sets a user's rating to a non-negative integer |
| `POST` | `/admin/reset` | `{}` | Deletes non-admin users and all match/progress data |

## Socket.IO API

Socket server runs on the backend URL. Frontend defaults to `VITE_SOCKET_URL`, then `VITE_API_URL`, then `http://localhost:4000`.

### Client Emits

| Event | Payload | Purpose |
| --- | --- | --- |
| `join_room` | `{ roomId, playerEmail }` | Join or create a room |
| `select_question` | `{ roomId, questionId }` | Room owner changes question before duel starts |
| `change_language` | `{ roomId, languageKey }` | Change own language, currently `cpp` or `java` |
| `code_change` | `{ roomId, targetRole, languageKey, code }` | Sync editor changes |
| `request_partner_edit` | `{ roomId }` | Ask partner for write access |
| `respond_partner_edit` | `{ roomId, approved }` | Approve/deny partner write request |
| `send_chat_message` | `{ roomId, message }` | Send room chat message |
| `start_duel` | `{ roomId }` | Start the 10-minute duel |
| `run_code` | `{ roomId, languageKey, code }` | Judge visible tests |
| `submit_code` | `{ roomId, languageKey, code }` | Submit once against visible and hidden tests |

### Server Emits

| Event | Purpose |
| --- | --- |
| `role_assigned` | Sends assigned role, room state, question, code, players, submissions, messages |
| `room_full` | Notifies a third user that the room already has two players |
| `user_joined` | Broadcasts updated user count and players |
| `user_left` | Broadcasts updated user count and players |
| `partner_left_room` | Pauses timer and asks remaining player to leave/close the room |
| `question_selected` | Broadcasts selected question and reset duel state |
| `language_changed` | Broadcasts language change and starter/current code |
| `code_update` | Syncs code edits |
| `partner_edit_requested` | Notifies partner of write access request |
| `partner_edit_permission_changed` | Broadcasts write permission result |
| `chat_message` | Broadcasts new chat message |
| `duel_started` | Starts timer and resets submissions |
| `sync_timer` | Sends current timer state to reconnecting/new sockets |
| `run_result` | Sends visible test run result to the runner |
| `submission_result` | Broadcasts a player's submission result |
| `duel_result` | Broadcasts final winner and persisted player ratings |
| `room_error` | Sends room-specific error messages |

## Room State Details

Active room state is kept in memory inside `server/src/socket/index.js`.

Each room stores:

- connected socket IDs
- role assignments
- owner player ID
- selected question
- Player A and Player B profile snapshots
- selected language per role
- code per role and language
- submissions per role
- timer state
- partner-edit permission state
- chat history, capped at 100 messages
- winner
- teardown state after a player leaves

Because room state is in memory:

- Restarting the backend clears all active rooms.
- Multiple backend instances would not share active rooms unless this is redesigned with a shared store.
- Completed matches and ratings still persist in PostgreSQL.

## Question Bank

Questions are currently hard-coded in `server/src/lib/questions.js`.

Supported languages:

| Key | Label | Monaco language | Judge0 language ID |
| --- | --- | --- | --- |
| `cpp` | C++ | `cpp` | `105` |
| `java` | Java | `java` | `91` |

To add a question:

1. Add a new object to `QUESTION_BANK`.
2. Include `id`, `title`, `difficulty`, `description`, `examples`, `visibleTests`, `hiddenTests`, and `starterCode`.
3. Provide starter code for both `cpp` and `java`.

To add a language:

1. Add it to `LANGUAGE_OPTIONS`.
2. Add starter code for every question.
3. Update frontend language labels and editor language mapping in `RoomPage.jsx`.
4. Verify the Judge0 language ID.

## Frontend Pages

| Route | File | Purpose |
| --- | --- | --- |
| `/` | `client/src/pages/HomePage.jsx` | Login/register first, then create/join room, ranked matchmaking, leaderboard, and dashboard entry |
| `/room/:roomId` | `client/src/pages/RoomPage.jsx` | Main duel workspace |
| `/leaderboard` | `client/src/pages/LeaderboardPage.jsx` | Public leaderboard |
| `/dashboard/:userId` | `client/src/pages/DashboardPage.jsx` | User rating/progress dashboard |
| `/admin` | `client/src/pages/AdminPage.jsx` | Admin dashboard |

The dashboard keeps one Recent Matches table for both ranked and practice matches. The Type column shows `Ranked` or `Practice`; ranked rows show rating movement, while practice rows show `—` because practice matches do not affect Elo.

## Important Files

| File | Why it matters |
| --- | --- |
| `server/src/socket/index.js` | Core realtime duel, room, timer, scoring, Judge0 orchestration |
| `server/src/lib/questions.js` | Question bank, test cases, language options, marks per test |
| `server/src/routes/auth.routes.js` | Password login/register and Google login |
| `server/src/routes/admin.routes.js` | Admin-only user/rating/reset APIs |
| `server/src/routes/leaderboard.routes.js` | Leaderboard API |
| `server/src/routes/matchmaking.routes.js` | Ranked matchmaking queue and ranked room setup |
| `server/src/routes/progress.routes.js` | User dashboard/progress API |
| `client/src/hooks/useRoomSocket.js` | Frontend state machine for room socket events |
| `client/src/pages/RoomPage.jsx` | Main coding duel UI |
| `client/src/pages/DashboardPage.jsx` | User dashboard UI |
| `client/src/lib/firebase.js` | Firebase client configuration and Google popup login |
| `prisma/schema.prisma` | Database schema |

## Common Development Tasks

### Check Backend Health

```bash
curl http://localhost:4000/health
```

Expected shape:

```json
{
  "status": "ok",
  "service": "paircode-server",
  "timestamp": "..."
}
```

### Reset Local Database With Prisma

For development only:

```bash
npm run prisma:migrate -- --name reset
```

Or use Prisma Studio:

```bash
npm run prisma:studio
```

### Build The App

```bash
npm run build
```

### Run Only The Frontend

```bash
npm run dev --workspace client
```

### Run Only The Backend

```bash
npm run dev --workspace server
```

## Known Limitations And Notes

- Active rooms are in memory and disappear when the backend restarts.
- Matchmaking queues and pending ranked room configs are in memory and disappear when the backend restarts.
- The app is designed for two-player rooms only.
- Admin identity is hard-coded to `admin@gmail.com`.
- Password hashing is simple SHA-256 and should be upgraded before production use.
- `JWT_SECRET` is required by config but app login currently returns user data directly instead of issuing JWT sessions.
- Google login requires both frontend Firebase config and backend `FIREBASE_PROJECT_ID`.
- Judge0 failures are returned to the user as run/submission errors.
- The backend CORS origin is a single `CLIENT_URL`.
- There is no automated test suite in the current project.

## Quick Mental Model

PairCode has three main layers:

1. React manages the UI and local room state.
2. Socket.IO manages live room coordination, code sync, timer sync, chat, judging requests, and duel results.
3. Prisma/PostgreSQL persists users, ratings, best question scores, and completed matches.

If you need to understand or modify duel behavior, start with:

```text
server/src/socket/index.js
client/src/hooks/useRoomSocket.js
client/src/pages/RoomPage.jsx
```

If you need to understand or modify login/admin/leaderboard/dashboard behavior, start with:

```text
server/src/routes/auth.routes.js
server/src/routes/admin.routes.js
server/src/routes/leaderboard.routes.js
server/src/routes/matchmaking.routes.js
server/src/routes/progress.routes.js
client/src/pages/HomePage.jsx
client/src/pages/AdminPage.jsx
client/src/pages/LeaderboardPage.jsx
client/src/pages/DashboardPage.jsx
```
