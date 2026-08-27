# PairCode Technical Explanation

## 1. High-Level Architecture

PairCode is a full-stack real-time coding duel application. The main folders are:

- `client/`: React frontend built with Vite.
- `server/`: Express HTTP API plus Socket.IO real-time server.
- `prisma/`: Prisma schema for PostgreSQL.
- `docker-compose.yml`: local/container service definitions.

### Frontend Architecture

The frontend is a React single-page app.

Important files:

- `client/src/App.jsx`: route definitions.
- `client/src/pages/HomePage.jsx`: login, registration, room creation, ranked matchmaking entry.
- `client/src/pages/RoomPage.jsx`: duel UI, problem statement, editor, timer, submissions, chat.
- `client/src/pages/DashboardPage.jsx`: user progress dashboard.
- `client/src/pages/LeaderboardPage.jsx`: public leaderboard page.
- `client/src/pages/AdminPage.jsx`: admin user/rating/reset dashboard.
- `client/src/hooks/useRoomSocket.js`: Socket.IO room state hook.
- `client/src/hooks/useLeaderboard.js`: leaderboard fetch hook.
- `client/src/lib/api.js`: Axios HTTP client.
- `client/src/lib/socket.js`: Socket.IO client singleton.
- `client/src/lib/auth.js`: browser session helpers.
- `client/src/lib/firebase.js`: Firebase Google auth client.

React owns UI state and delegates real-time room state to `useRoomSocket`. Monaco Editor is used in `RoomPage.jsx` for code editing. The frontend uses HTTP for account, dashboard, leaderboard, admin, and matchmaking operations, and Socket.IO for room operations that must update both players immediately.

Why React:

- Component model fits a dashboard/editor-heavy app.
- Hooks are convenient for socket and API state.
- Large ecosystem and Monaco support.

Alternatives:

- Vue or Svelte for simpler component ergonomics.
- Next.js if server-side rendering, auth middleware, or full-stack routing were needed.
- Plain HTML/JS would be simpler but harder to maintain for this UI.

Why Vite:

- Fast dev server.
- Simple React build setup.
- Good default asset handling.

Alternatives:

- Webpack for more configurable legacy builds.
- Next.js for SSR.
- Parcel for zero-config bundling.

### Backend Architecture

The backend is an Express app with Socket.IO attached to the same HTTP server.

Important files:

- `server/src/index.js`: creates HTTP server, attaches Socket.IO, connects Prisma.
- `server/src/app.js`: Express middleware and route mounting.
- `server/src/socket/index.js`: real-time room, timer, code, judging, submission, match persistence logic.
- `server/src/routes/auth.routes.js`: password and Google login.
- `server/src/routes/matchmaking.routes.js`: ranked matchmaking queue and ranked room config.
- `server/src/routes/progress.routes.js`: dashboard data.
- `server/src/routes/leaderboard.routes.js`: leaderboard data.
- `server/src/routes/admin.routes.js`: admin-only operations.
- `server/src/lib/prisma.js`: Prisma client.
- `server/src/lib/judge0.js`: Judge0 integration.
- `server/src/lib/elo.js`: Elo formula.
- `server/src/lib/questions.js`: hard-coded question bank and language metadata.

Express handles request/response API endpoints. Socket.IO handles low-latency shared room state. Prisma abstracts PostgreSQL access. Judge0 executes submitted code.

Why Express:

- Minimal and familiar HTTP routing.
- Easy integration with Socket.IO.

Alternatives:

- Fastify for higher throughput and schema validation.
- NestJS for a more structured enterprise architecture.
- Hono for lightweight edge-style APIs.

Why Socket.IO:

- Handles WebSocket fallback, reconnection, rooms, and event-based messaging.
- Easier than raw WebSocket for two-player rooms.

Alternatives:

- Native WebSocket with custom room logic.
- WebRTC data channels for peer-to-peer editor sync.
- Server-sent events for one-way updates, but not enough for this app.

### Data Flow

There are two major data flows.

HTTP flow:

1. React calls Axios through `client/src/lib/api.js`.
2. Express route handles the request in `server/src/routes/*`.
3. Route uses Prisma or external services.
4. JSON response returns to React.
5. React updates UI state.

Socket flow:

1. React connects through `client/src/lib/socket.js`.
2. `useRoomSocket.js` emits events like `join_room`, `start_duel`, `run_code`, `submit_code`.
3. `server/src/socket/index.js` mutates in-memory room state.
4. Server emits updates to one socket or the whole room.
5. `useRoomSocket.js` listeners update React state.

Database flow:

1. API/socket handler calls Prisma.
2. Prisma maps models from `prisma/schema.prisma`.
3. PostgreSQL stores persistent users, matches, progress, ratings.
4. In-memory room state is not persisted.

## 2. End-to-End User Flow: Find Ranked Match

The ranked matchmaking flow starts in `client/src/pages/HomePage.jsx`.

### Frontend Button Click

The button is rendered by `client/src/components/RoomForm.jsx`. It calls `onFindMatch`, passed from `HomePage.jsx`.

`HomePage.jsx` function:

- `onFindMatch`
- validates `sessionUser`
- rejects admin by navigating to `/admin`
- sets `isMatchmaking = true`
- calls `joinMatchmaking(user)`

### API Request

`joinMatchmaking(user)` sends:

```js
api.post("/matchmaking/join", { email: user.email })
```

Axios base URL is defined in `client/src/lib/api.js`.

### Backend Matchmaking Route

The request hits:

- `server/src/app.js`: `app.use("/matchmaking", matchmakingRouter)`
- `server/src/routes/matchmaking.routes.js`: `matchmakingRouter.post("/join", ...)`

The route:

1. Normalizes email with `normalizeEmail`.
2. Rejects missing email.
3. Rejects admin email.
4. Loads user from Prisma:

```js
prisma.user.findUnique({ where: { email } })
```

5. Checks `pendingMatches` for a previously created match.
6. If the user is already waiting, returns `{ status: "waiting" }`.
7. Calls `findClosestOpponent(user)`.

### Matchmaking Algorithm

The queue is an in-memory `Map`:

```js
const waitingPlayers = new Map();
```

Each queued player includes:

- `id`
- `name`
- `email`
- `rating`
- `queuedAt`

`findClosestOpponent(user)`:

- scans `waitingPlayers`
- excludes the same user
- computes rating gap
- computes allowed range:

```js
INITIAL_RATING_RANGE + queuedSeconds * RANGE_EXPANSION_PER_SECOND
```

- sorts by closest rating gap
- returns the closest candidate

If no opponent exists, the user is added to `waitingPlayers`.

### Ranked Question Selection

When an opponent is found:

1. Backend generates a room id with `generateRoomId`.
2. Computes average rating.
3. Calls `selectQuestionForMatch(playerA, playerB)`.

Difficulty bands in `getAllowedDifficulties`:

- `< 1400`: Easy
- `1400-1699`: Easy / Medium
- `1700-1999`: Medium
- `2000+`: Medium / Hard

The backend queries recent ranked matches:

```js
prisma.match.findMany({
  where: {
    ranked: true,
    OR: [
      { playerAId: { in: [playerA.id, playerB.id] } },
      { playerBId: { in: [playerA.id, playerB.id] } }
    ]
  },
  orderBy: { createdAt: "desc" },
  take: 8,
  select: { questionId: true }
})
```

It excludes recent questions when possible.

### Background Room Creation

The match route stores ranked room config in:

```js
const rankedRoomConfigs = new Map();
```

It sets:

- `ranked: true`
- `questionId`
- `duration: 600`
- `playerIds`

It also creates a shared `entryAt` timestamp and stores the same match payload for both users in `pendingMatches`.

### Countdown Synchronization

Both clients receive:

```js
{
  status: "matched",
  roomId,
  players,
  selectedQuestion,
  entryAt
}
```

In `HomePage.jsx`, `scheduleMatchedRoomEntry(roomId, entryAt)`:

- displays `Matched. Entering in 3...`
- updates countdown by interval
- calls `navigate(`/room/${roomId}`)` at `entryAt`

This makes both users enter the same room at the same scheduled time.

### Room Entry

React Router renders:

- `client/src/pages/RoomPage.jsx`

`RoomPage` calls:

```js
useRoomSocket(roomId)
```

The hook connects Socket.IO and emits `join_room`.

## 3. Room Join Flow

Important files:

- `client/src/pages/RoomPage.jsx`
- `client/src/hooks/useRoomSocket.js`
- `client/src/lib/socket.js`
- `server/src/socket/index.js`
- `server/src/routes/matchmaking.routes.js`
- `server/src/lib/questions.js`

### Socket Connection

`useRoomSocket(roomId)` registers listeners and calls:

```js
socket.connect()
```

or immediately joins if already connected.

On `connect`, `joinCurrentRoom` emits:

```js
socket.emit("join_room", {
  roomId,
  playerEmail
})
```

### Backend join_room Handler

In `server/src/socket/index.js`:

```js
socket.on("join_room", (payload) => {
  handleJoinRoom(io, socket, payload)
})
```

`handleJoinRoom`:

1. Validates `roomId` and `playerEmail`.
2. Removes socket from old room if needed.
3. Calls `getOrCreateRoom(roomId)`.
4. Loads user from PostgreSQL by email.
5. Rejects admin users.
6. Finds role with `getRoleForPlayer`.
7. Assigns owner if first user.
8. Adds socket id to `room.users`.
9. Stores role in `room.roles[socket.id]`.
10. Stores player snapshot in `room.players.A` or `room.players.B`.
11. Calls `socket.join(roomId)`.

### Room State Initialization

`createRoomState(roomId)` creates:

- `ranked`
- `users`
- `roles`
- `ownerPlayerId`
- `questionId`
- `players`
- `languages`
- `code`
- `submissions`
- `timer`
- `edit`
- `messages`
- `awaitingTeardown`
- `winner`

For ranked rooms, it reads `rankedRoomConfigs`. For practice rooms, it uses the default question.

### Role Assignment

Server emits:

```js
socket.emit("role_assigned", getRoleAssignedPayload(...))
```

Payload includes:

- `role`
- `isOwner`
- `totalUsers`
- `languages`
- `code`
- `submissions`
- `winner`
- `ranked`
- `selectedQuestion`
- `questionList`
- `players`
- `messages`

In ranked mode, partner code is not included in the payload.

Frontend listener:

- `handleRoleAssigned` in `useRoomSocket.js`

It sets:

- role
- owner
- question
- ranked flag
- current code
- language
- submissions
- players
- chat messages

### Synchronization

The server broadcasts:

```js
io.to(roomId).emit("user_joined", ...)
```

Frontend listener updates user count and player cards.

### Chat Loading

Chat messages are stored in memory in `room.messages`. `role_assigned` sends existing messages. New messages use `send_chat_message` and `chat_message`.

### Timer Sync

After joining, server calls:

```js
emitTimerSync(socket, roomId, room)
```

If a duel is running, client receives `sync_timer` with:

- `startTime`
- `duration`
- `serverNow`

Frontend computes local deadline and updates display.

### Editor Sync

Practice mode:

- user edits own editor
- frontend emits `code_change`
- backend updates `room.code`
- backend broadcasts `code_update`
- partner sees live snapshot

Ranked mode:

- backend stores own code
- no partner broadcast
- no partner snapshot UI

### Language Sync

Practice mode:

- `change_language`
- backend broadcasts `language_changed`

Ranked mode:

- backend emits language change only back to the same socket.

## 4. Duel Lifecycle

Important files:

- `client/src/pages/RoomPage.jsx`
- `client/src/hooks/useRoomSocket.js`
- `server/src/socket/index.js`
- `server/src/lib/judge0.js`
- `server/src/lib/elo.js`
- `prisma/schema.prisma`

### Start Duel

Button in `RoomPage.jsx` calls `startDuel` from `useRoomSocket`.

Frontend emits:

```js
socket.emit("start_duel", { roomId })
```

Backend handler:

- `handleStartDuel`

It:

1. Validates room and socket.
2. Requires exactly two users.
3. Rejects teardown rooms.
4. Checks existing timer.
5. Calls `resetDuelState`.
6. Sets `room.timer.startTime = Date.now()`.
7. Sets `room.timer.isRunning = true`.
8. Calls `scheduleDuelExpiry`.
9. Emits `duel_started`.

### Timer

The server is authoritative. `duel_started` includes:

- `startTime`
- `duration`
- `serverNow`

The frontend derives local remaining time. The backend has a timeout that calls `finalizeDuel(..., { expired: true })`.

### Run Code

Button calls `runCode` in `useRoomSocket`.

Frontend emits:

```js
run_code { roomId, languageKey, code }
```

Backend handler:

- `handleRunCode`

It:

1. Validates room, role, language.
2. Requires timer running.
3. Uses visible tests only.
4. Calls `evaluateCode`.
5. Emits `run_result` only to runner.

### Judge0

`evaluateCode` loops over test cases and calls `runCode` from `server/src/lib/judge0.js`.

Judge0 request:

```http
POST /submissions?base64_encoded=false&wait=true
```

Payload:

- `source_code`
- `language_id`
- `stdin`

Response fields used:

- `status`
- `stdout`
- `time`
- `memory`
- `stderr`
- `compile_output`
- `message`

### Submit Code

Button calls `submitCode`.

Frontend emits:

```js
submit_code { roomId, languageKey, code }
```

Backend handler:

- `handleSubmitCode`

It:

1. Validates room and role.
2. Requires timer running.
3. Prevents duplicate submission.
4. Combines visible and hidden tests.
5. Runs Judge0 for every test.
6. Builds submission object.
7. Stores it in `room.submissions[role]`.
8. Emits `submission_result`.
9. If both submitted, calls `finalizeDuel`.

### Scoring

Each passed test is worth `MARKS_PER_TEST`, currently 20. Score is:

```js
passedCount * MARKS_PER_TEST
```

### Winner Calculation

Normal completion uses `determineWinner`:

1. Higher score wins.
2. If tied, earlier submit wins.
3. If tied, lower execution time wins.
4. Else `none`.

Timer expiry uses `determineWinnerOnTimerExpiry`:

1. Only A submitted: A wins.
2. Only B submitted: B wins.
3. Neither submitted: draw.
4. Both submitted: normal rules.

### Match Persistence

`finalizeDuel` calls `persistMatchResult`.

`persistMatchResult`:

1. Runs Prisma transaction.
2. Saves question progress for non-timeout submissions.
3. Loads fresh players.
4. Calculates Elo if ranked.
5. Creates `Match`.
6. Updates ranked user stats if ranked.
7. Updates in-memory player snapshots.

Database writes:

- `userQuestionScore.upsert-like update/create`
- `match.create`
- `user.update` for ranked matches

## 5. Socket.IO Deep Dive

Socket.IO is used because room state changes are interactive, low-latency, and bidirectional. REST would force polling for code changes, timers, chat, partner joins, submissions, and duel results.

### Client Emits

#### `join_room`

- Emitted by: `useRoomSocket.joinCurrentRoom`
- Received by: backend `handleJoinRoom`
- Payload: `{ roomId, playerEmail }`
- Purpose: join/create active room and receive role/state.

#### `select_question`

- Emitted by: practice room owner.
- Received by: `handleSelectQuestion`
- Payload: `{ roomId, questionId }`
- Purpose: change active practice question.
- Ranked behavior: rejected.

#### `change_language`

- Emitted by: frontend language dropdown.
- Received by: `handleLanguageChange`
- Payload: `{ roomId, languageKey }`
- Purpose: change editor language and starter/current code.
- Ranked behavior: emitted back only to sender.

#### `code_change`

- Emitted by: Monaco `onChange`.
- Received by: `handleCodeChange`
- Payload: `{ roomId, targetRole, languageKey, code }`
- Purpose: update room code state and sync practice editor.
- Ranked behavior: own code stored, no partner broadcast.

#### `request_partner_edit`

- Emitted by: practice user asking to edit partner code.
- Received by: `handleRequestPartnerEdit`
- Payload: `{ roomId }`
- Purpose: permission request.
- Ranked behavior: rejected.

#### `respond_partner_edit`

- Emitted by: partner approving/denying.
- Received by: `handleRespondPartnerEdit`
- Payload: `{ roomId, approved }`
- Purpose: set edit permission.
- Ranked behavior: ignored.

#### `send_chat_message`

- Emitted by: chat drawer.
- Received by: `handleSendChatMessage`
- Payload: `{ roomId, message }`
- Purpose: broadcast room chat.

#### `start_duel`

- Emitted by: start button.
- Received by: `handleStartDuel`
- Payload: `{ roomId }`
- Purpose: start timer and duel state.

#### `run_code`

- Emitted by: run button.
- Received by: `handleRunCode`
- Payload: `{ roomId, languageKey, code }`
- Purpose: run visible tests.

#### `submit_code`

- Emitted by: submit button.
- Received by: `handleSubmitCode`
- Payload: `{ roomId, languageKey, code }`
- Purpose: submit visible + hidden tests.

### Server Emits

#### `role_assigned`

- Emitted by: backend to joining socket.
- Listener: `handleRoleAssigned`
- Purpose: initialize room state.

#### `room_full`

- Emitted by: backend to third user.
- Listener: `handleRoomFull`
- Purpose: reject extra player.

#### `user_joined`

- Emitted by: backend to room.
- Listener: `handleUserJoined`
- Purpose: update player count/cards.

#### `user_left`

- Emitted by: backend to room.
- Listener: `handleUserLeft`
- Purpose: update count after disconnect.

#### `partner_left_room`

- Emitted by: backend to remaining user.
- Listener: `handlePartnerLeftRoom`
- Purpose: pause/teardown room after partner leaves.

#### `question_selected`

- Emitted by: backend to practice room.
- Listener: `handleQuestionSelected`
- Purpose: reset duel for new question.

#### `language_changed`

- Emitted by: backend.
- Listener: `handleLanguageChanged`
- Purpose: update language/code.

#### `code_update`

- Emitted by: backend in practice rooms.
- Listener: `handleCodeUpdate`
- Purpose: live code sync.

#### `partner_edit_requested`

- Emitted by: backend to partner.
- Listener: `handlePartnerEditRequested`
- Purpose: show approval prompt.

#### `partner_edit_permission_changed`

- Emitted by: backend to room.
- Listener: `handlePartnerEditPermissionChanged`
- Purpose: update edit access state.

#### `chat_message`

- Emitted by: backend to room.
- Listener: `handleChatMessage`
- Purpose: append chat.

#### `duel_started`

- Emitted by: backend to room.
- Listener: `handleDuelStarted`
- Purpose: start timer and reset submissions.

#### `sync_timer`

- Emitted by: backend to one socket.
- Listener: `handleTimerSync`
- Purpose: reconnect/join timer alignment.

#### `run_result`

- Emitted by: backend to runner.
- Listener: `handleRunResult`
- Purpose: show visible test results.

#### `submission_result`

- Emitted by: backend to room.
- Listener: `handleSubmissionResult`
- Purpose: show submitted state.

#### `duel_result`

- Emitted by: backend to room.
- Listener: `handleDuelResult`
- Purpose: final winner, ratings, submissions.

#### `room_error`

- Emitted by: backend.
- Listener: `handleRoomError`
- Purpose: display validation/runtime errors.

## 6. Database Design

Prisma schema is in `prisma/schema.prisma`.

### User

Fields:

- `id`: CUID primary key.
- `name`: display name.
- `email`: unique identity.
- `password`: SHA-256 hash.
- `rating`: current Elo rating, default 1200.
- `rankedMatches`: number of ranked matches.
- `wins`, `losses`, `draws`: ranked record.

Relationships:

- `matchesAsA`
- `matchesAsB`
- `questionProgress`

Why it exists:

- stores login identity and rating state.

Constraints:

- `email @unique`
- `id @id`

Recommended indexes:

- `(rating DESC, email ASC)` for leaderboard.
- `(rankedMatches)` for leaderboard filtering.
- Lowercase email is already normalized in code, but database-level case-insensitive email would be safer.

### Match

Fields:

- `id`: primary key.
- `questionId`: question bank id.
- `playerAId`, `playerBId`: users.
- `playerAScore`, `playerBScore`: final scores.
- `ranked`: ranked/practice.
- `playerARatingBefore`, `playerBRatingBefore`: pre-match Elo.
- `playerARatingAfter`, `playerBRatingAfter`: post-match Elo.
- `ratingChangeA`, `ratingChangeB`: deltas.
- `winner`: `"A"`, `"B"`, or `"none"`.
- `createdAt`: timestamp.

Relationships:

- `playerA` to `User`
- `playerB` to `User`

Why it exists:

- immutable match history, dashboard, Elo audit.

Recommended indexes:

- `(playerAId, createdAt DESC)`
- `(playerBId, createdAt DESC)`
- `(ranked, createdAt DESC)`
- `(questionId)`

### UserQuestionScore

Fields:

- `id`: primary key.
- `userId`: user.
- `questionId`: question bank id.
- `score`: best score.
- `createdAt`
- `updatedAt`

Constraint:

- `@@unique([userId, questionId])`

Why it exists:

- tracks attempts/solved problems independent of match history.

Recommended indexes:

- `(userId)`
- `(questionId)`

### Room

Fields:

- `id`
- `createdAt`

Current role:

- mostly unused persistent metadata. Active room state is in memory.

Normalization:

- Users, matches, and question scores are separated to avoid duplicated user/rating/progress data.
- Question bank is hard-coded, so `questionId` is a string rather than a foreign key.

Why PostgreSQL:

- strong consistency for ratings and match records.
- relational joins for user/match dashboard.
- transaction support for Elo updates.
- mature indexing.

Alternatives:

- MySQL: also valid.
- MongoDB: less natural for rating/match relational queries.
- SQLite: fine for local development, weaker for multi-user production.

## 7. Authentication

### Email/Password

Routes:

- `POST /auth/register`
- `POST /auth/login`

Files:

- `server/src/routes/auth.routes.js`
- `server/src/lib/auth.js`

Registration:

1. Normalize email.
2. Check required fields.
3. Check duplicate email.
4. Hash password using `hashPassword`.
5. Create user with rating 1200.

Login:

1. Normalize email.
2. Find user.
3. Verify hash with `verifyPassword`.
4. Return serialized user.

### Google Login

Frontend:

- `client/src/lib/firebase.js`
- `signInWithGooglePopup`

Backend:

- `server/src/routes/auth.routes.js`
- `server/src/lib/firebaseAuth.js`

Flow:

1. Firebase popup returns ID token.
2. Frontend posts token to `/auth/google`.
3. Backend verifies token with Google JWK set using `jose`.
4. Checks issuer and audience against `FIREBASE_PROJECT_ID`.
5. Requires verified email.
6. Finds or creates local user.

### Session Storage

`client/src/lib/auth.js` stores auth in `sessionStorage` under:

```text
paircode.auth
```

Old `localStorage` auth is cleared on app load. This prevents previous login details from appearing after browser reopen.

### Admin Authentication

Admin email is hard-coded:

```js
admin@gmail.com
```

Admin routes use headers:

- `x-user-email`
- `x-user-password`

`requireAdmin` checks email, loads user, checks admin email, verifies password.

### Security Limitations

Current limitations:

- Password hashing is SHA-256, not production safe.
- Password can be stored in browser session for admin route use.
- No JWT or server-side session.
- No rate limiting.
- Admin identity is hard-coded.
- Socket events trust session email from client.

Production improvements:

- bcrypt/argon2/scrypt.
- HTTP-only secure cookies.
- JWT or opaque sessions with expiration.
- CSRF protection for cookie auth.
- Rate limiting on login/admin.
- Strong RBAC.
- Socket authentication middleware.
- Audit logging.

## 8. Matchmaking Algorithm

File:

- `server/src/routes/matchmaking.routes.js`

Data structures:

- `waitingPlayers`: in-memory queue map.
- `pendingMatches`: matched players waiting for countdown.
- `rankedRoomConfigs`: ranked room setup consumed by socket room creation.

Search range:

```js
INITIAL_RATING_RANGE = 100
RANGE_EXPANSION_PER_SECOND = 10
```

Allowed range grows as:

```js
100 + queuedSeconds * 10
```

Fairness:

- closest rating gap is selected.
- waiting longer increases acceptable range.

Starvation prevention:

- expanding range means a player eventually matches with a wider rating band.

Complexity:

- `findClosestOpponent` scans all waiting users: O(n).
- Sort is O(n log n), though it could be optimized to a single pass O(n).

Possible improvements:

- Redis sorted sets by rating.
- Bucket queues by rating range.
- Region/latency filters.
- Match cancellation expiry jobs.
- Skill uncertainty or Glicko.
- Avoid matching same pair repeatedly.

Why these values:

- 100 points gives reasonably close matches.
- 10 points/sec prevents long waits.
- Simple constants are easy to tune.

## 9. Elo Rating

File:

- `server/src/lib/elo.js`

Constants:

```js
K_FACTOR = 20
```

Expected score:

```js
1 / (1 + 10 ^ ((opponentRating - playerRating) / 400))
```

New rating:

```js
rating + K * (actualScore - expectedScore)
```

Actual score:

- win: 1
- draw: 0.5
- loss: 0

Example:

If A is 1200 and B is 1200:

- expected A = 0.5
- A wins: `1200 + 20 * (1 - 0.5) = 1210`
- B loses: `1200 + 20 * (0 - 0.5) = 1190`

Database updates happen in `persistMatchResult`:

- match row stores before/after and deltas.
- ranked users get updated rating and record counters.

Why Elo:

- simple.
- explainable.
- common for 1v1 games.
- easy to store and audit.

Alternatives:

- Glicko/Glicko-2 for uncertainty.
- TrueSkill for team/multiplayer.
- custom score-based rating.

## 10. Judge0 Integration

Files:

- `server/src/lib/judge0.js`
- `server/src/socket/index.js`
- `server/src/lib/questions.js`

### Run Code

`run_code` uses only visible tests. Result goes only to the runner.

### Submit Code

`submit_code` uses visible + hidden tests. Results are stored as a final submission.

### Test Cases

Visible tests are shown in UI.

Hidden tests are used only on submission.

### Execution Time

Judge0 returns `time`. Backend sums per-test time and stores `execTime`.

### Error Handling

If Judge0 request fails:

- `run_result` or `submission_result` includes failure message.
- score becomes 0 for failed submission.

### Security Considerations

Judge0 isolates execution externally, which is safer than running code on the app server.

Production concerns:

- rate-limit code execution.
- cap source size.
- cap submissions per user.
- isolate Judge0 deployment.
- monitor abusive code.
- avoid exposing hidden tests.

## 11. Code Synchronization

Practice mode:

1. Monaco `onChange` calls `updateMyCode`.
2. Frontend emits `code_change`.
3. Backend `handleCodeChange` checks `getEditorAccess`.
4. Backend updates `room.code`.
5. Backend emits `code_update`.
6. Other client updates partner snapshot.

Partner edit:

- if approved, a player may target partner role.

Ranked mode:

- own code changes are stored server-side.
- backend does not broadcast `code_update`.
- frontend hides partner editor/snapshot.

Conflict handling:

- last write wins.
- no operational transform or CRDT.

Latency:

- Socket.IO gives low-latency updates.
- Monaco edits are sent frequently; production should debounce/throttle.

## 12. Timer Synchronization

Server is authoritative.

On duel start:

- server sets `startTime = Date.now()`.
- server sets `duration`.
- server emits `duel_started`.

Frontend computes:

```js
deadline = Date.now() + remainingMs
```

Reconnect:

- server emits `sync_timer` with startTime, duration, serverNow.
- client recalculates remaining time.

Timer expiry:

- server schedules timeout with `scheduleDuelExpiry`.
- timeout calls `finalizeDuel(..., { expired: true })`.

Why this approach:

- clients can display locally without spamming server.
- server remains source of truth.
- reconnects are deterministic.

## 13. Partner Edit Feature

Practice only.

Request flow:

1. User clicks ask permission.
2. Frontend emits `request_partner_edit`.
3. Backend validates room running and practice mode.
4. Backend sets `room.edit.pendingRequests[requesterRole] = true`.
5. Backend emits `partner_edit_requested` to partner.

Approval flow:

1. Partner clicks allow/deny.
2. Frontend emits `respond_partner_edit`.
3. Backend updates `room.edit.access[requesterRole]`.
4. Backend emits `partner_edit_permission_changed`.
5. Requester can now send `code_change` targeting partner role.

State:

- `room.edit.access`
- `room.edit.pendingRequests`
- frontend `canEditPartnerCode`
- frontend `incomingEditRequest`

Edge cases:

- disabled before duel start.
- disabled when partner leaves.
- ranked mode rejects it.
- duplicate pending request ignored.

## 14. Dashboard

Files:

- `client/src/pages/DashboardPage.jsx`
- `server/src/routes/progress.routes.js`

Route:

```http
GET /progress/:userId
```

Queries:

1. User:

```js
prisma.user.findUnique({ where: { id: userId }, select: ... })
```

2. Recent matches:

```js
prisma.match.findMany({
  where: { OR: [{ playerAId: userId }, { playerBId: userId }] },
  orderBy: { createdAt: "desc" },
  take: 30,
  include: { playerA, playerB }
})
```

3. Ranked matches for chart:

```js
prisma.match.findMany({
  where: { ranked: true, OR: [...] },
  orderBy: { createdAt: "desc" },
  take: 30
})
```

4. Question progress:

```js
prisma.userQuestionScore.findMany({ where: { userId } })
```

5. Rank:

```js
prisma.user.count({
  where: {
    rankedMatches: { gt: 0 },
    OR: [{ rating: { gt: user.rating } }, ...]
  }
})
```

Computed:

- rating history
- attempted problems
- solved problems
- match history
- win rate
- global rank

Recent Matches table:

- includes ranked and practice.
- `Type` column shows `Ranked` or `Practice`.
- ranked rows show rating delta.
- practice rows show `-`.

## 15. Leaderboard

File:

- `server/src/routes/leaderboard.routes.js`

Query:

```js
prisma.user.findMany({
  where: {
    email: { not: ADMIN_EMAIL },
    rankedMatches: { gt: 0 }
  },
  orderBy: [{ rating: "desc" }, { email: "asc" }],
  take: 20
})
```

Sorting:

- highest rating first.
- email tie-breaker.

Optimization:

- add index on `(rating DESC, email ASC)`.
- add index on `rankedMatches`.

Pagination:

- offset pagination for simple pages.
- cursor pagination using `(rating, email)` for scale.

Scalability:

- cache top leaderboard in Redis.
- update cache after ranked match.

## 16. Admin Dashboard

Files:

- `client/src/pages/AdminPage.jsx`
- `server/src/routes/admin.routes.js`

Authentication:

- headers `x-user-email`, `x-user-password`.
- `requireAdmin` verifies admin email and password.

Operations:

- `GET /admin/users`: list users.
- `PATCH /admin/users/:userId/rating`: update rating.
- `POST /admin/reset`: delete all non-admin users and match/progress data.

Reset uses transaction:

- delete matches.
- delete question scores.
- delete non-admin users.
- reset admin stats.

Limitations:

- password in headers/session.
- no JWT.
- hard-coded admin.
- no audit log.

## 17. Concurrency

### Both players submit simultaneously

Potential issue:

- two `submit_code` events can complete at similar times.

Current handling:

- each role has one slot in `room.submissions`.
- duplicate submission for same role returns existing submission.
- finalization checks both slots.

Risk:

- `finalizeDuel` could be entered twice in rare async timing.
- current `room.winner !== null` guard reduces duplicate finalization.
- database-level uniqueness for a match per room does not exist.

### Player disconnects

`removeSocketFromRoom`:

- removes socket.
- clears role.
- pauses timer.
- sets `awaitingTeardown`.
- emits `partner_left_room`.

### Reconnects

Reconnect works while room still exists and is not teardown. Current disconnect logic tears down active two-player rooms, so robust reconnect is limited.

### Duplicate socket events

Handled partly by:

- duplicate submission check.
- room full check.
- pending edit request check.

### Race conditions

Potential:

- simultaneous room join.
- simultaneous submit/finalize.
- Judge0 slow response after timer expiry.
- matchmaking in memory across multiple instances.

Production fixes:

- DB transaction constraints.
- Redis locks.
- idempotency keys.
- room-level mutex.

## 18. Error Handling

Major scenarios:

- Judge0 unavailable: caught in run/submit, result message returned.
- PostgreSQL unavailable: server startup fails if Prisma cannot connect.
- Socket disconnect: backend removes socket and emits partner-left flow.
- Partner disconnect: timer paused, room teardown prompt shown.
- Invalid room: room is created if missing; room full rejects third player.
- Admin joining room: rejected.
- Duplicate submission: existing submission returned.
- Network failures: frontend catches Axios errors and displays messages.
- Firebase invalid token: backend returns 401.
- Missing env: server config throws on required env.

Current error handling is functional but minimal. Production should add structured logs, monitoring, retry strategy, and user-friendly error codes.

## 19. Scalability

Current bottlenecks:

- rooms stored in server memory.
- matchmaking maps stored in server memory.
- Socket.IO single-instance room state.
- Judge0 calls are sequential per test.
- leaderboard not cached.
- no rate limits.

Memory usage:

- each room stores code for both roles/languages, messages, submissions, sockets.
- chat capped at 100 messages.

Scaling to 10,000 concurrent users:

1. Move room state to Redis or a dedicated room service.
2. Use Socket.IO Redis adapter for multi-instance events.
3. Store matchmaking queue in Redis sorted sets.
4. Add room-level locks.
5. Run multiple Node instances behind a load balancer.
6. Use sticky sessions or Socket.IO adapter.
7. Use managed PostgreSQL with indexes and connection pooling.
8. Add Judge0 worker queue.
9. Cache leaderboard.
10. Add observability and autoscaling.

## 20. Security Review

Issues:

- SHA-256 password hashing is weak.
- no HTTP-only auth cookies.
- no JWT/session expiration.
- admin uses password headers.
- Socket.IO trusts client-provided email.
- no rate limiting.
- CORS is single-origin but not full auth protection.
- code execution depends on Judge0 isolation.
- no input schema validation.
- no audit logs.

SQL injection:

- Prisma parameterizes queries, so SQL injection risk is low.

XSS:

- React escapes text by default.
- chat text is rendered as text, not raw HTML.

CSRF:

- low because auth is not cookie-based, but production cookie auth would need CSRF protection.

Socket security improvements:

- authenticate socket handshake.
- verify user id server-side.
- authorize room membership.
- rate-limit socket events.

Production improvements:

- argon2/bcrypt.
- secure cookies.
- RBAC.
- request validation with Zod/Joi.
- helmet.
- rate limits.
- audit logs.
- secrets management.

## 21. Design Decisions

### React

Pros: component model, ecosystem, Monaco support.

Cons: client-heavy complexity.

Alternatives: Vue, Svelte, Angular.

### Vite

Pros: fast dev/build, simple.

Cons: less opinionated than full frameworks.

Alternatives: Webpack, Next.js.

### Express

Pros: simple routing, Socket.IO integration.

Cons: less structure.

Alternatives: Fastify, NestJS.

### Prisma

Pros: type-safe-ish client, migrations/schema, easy queries.

Cons: abstraction overhead, generated client.

Alternatives: Drizzle, TypeORM, Knex.

### PostgreSQL

Pros: transactions, relational data, indexing.

Cons: requires operations knowledge.

Alternatives: MySQL, SQLite, MongoDB.

### Socket.IO

Pros: events, rooms, reconnects.

Cons: scaling needs adapter.

Alternatives: raw WebSocket, WebRTC.

### Firebase

Pros: Google auth popup and token verification.

Cons: vendor dependency.

Alternatives: Auth0, Clerk, custom OAuth.

### Judge0

Pros: external sandboxed code execution.

Cons: latency, dependency, quota.

Alternatives: self-hosted sandbox workers, Docker isolates, Piston.

### Docker

Pros: reproducible local services/deployment.

Cons: requires Docker runtime.

Alternatives: native installs, Kubernetes manifests, Compose alternatives.

## 22. Production Improvements

Authentication:

- argon2/bcrypt.
- HTTP-only secure cookies.
- refresh/session expiration.
- OAuth account linking.

Security:

- socket auth middleware.
- request validation.
- rate limiting.
- helmet.
- CSRF for cookie auth.
- admin RBAC.

Monitoring/logging:

- structured logs.
- metrics.
- tracing.
- error reporting.

Deployment:

- CI/CD.
- environment-specific configs.
- managed PostgreSQL.
- managed Redis.
- reverse proxy/TLS.

Scalability:

- Socket.IO Redis adapter.
- Redis room/matchmaking state.
- worker queue for Judge0.
- leaderboard cache.
- connection pooling.

Testing:

- unit tests for Elo, winner logic, matchmaking.
- integration tests for routes.
- Socket.IO event tests.
- Playwright end-to-end tests.

Kubernetes:

- deployments for frontend/backend.
- services/ingress.
- secrets.
- HPA.
- Redis/Postgres managed outside cluster or operators.

## 23. Most Difficult Parts

### 1. Real-time room state

Why difficult:

- two users mutate shared state concurrently.

How it works:

- in-memory `rooms` object in `server/src/socket/index.js`.

Interview question:

- How do you prevent room state from diverging?

Ideal answer:

- make server authoritative, validate every socket event, broadcast state changes, use locks/Redis for multi-instance scale.

### 2. Timer synchronization

Why difficult:

- client clocks differ.

How it works:

- server sends `startTime`, `duration`, `serverNow`.

Question:

- Why not trust client timers?

Answer:

- clients can drift, disconnect, or cheat; server should finalize expiry.

### 3. Timer expiry winner logic

Why difficult:

- missing submissions must still produce a match result.

How it works:

- `scheduleDuelExpiry`, `fillTimedOutSubmissions`, `determineWinnerOnTimerExpiry`.

Question:

- What if one player submits and the other times out?

Answer:

- submitted player wins; missing submission is treated as timed out zero score.

### 4. Judge0 orchestration

Why difficult:

- external code execution is slow and failure-prone.

How it works:

- backend sends each test to Judge0 and normalizes output.

Question:

- Why use Judge0?

Answer:

- sandboxing and language runtime isolation are hard and dangerous to build inside the app server.

### 5. Hidden vs visible tests

Why difficult:

- users need feedback without exposing full judge.

How it works:

- run uses visible tests; submit uses visible plus hidden.

Question:

- How are hidden tests protected?

Answer:

- they stay server-side in question bank and are not shown in UI.

### 6. Ranked matchmaking

Why difficult:

- balance fairness and wait time.

How it works:

- starts with rating window and expands over time.

Question:

- How do you avoid starvation?

Answer:

- expand allowed rating range as queue time increases.

### 7. Elo updates

Why difficult:

- rating updates must be consistent with stored match history.

How it works:

- transaction creates match and updates users.

Question:

- Why transaction?

Answer:

- match and user ratings must commit together or not at all.

### 8. Ranked privacy vs practice collaboration

Why difficult:

- same room UI/socket path supports two modes.

How it works:

- ranked mode hides partner UI and backend blocks partner sync/edit events.

Question:

- Why enforce on backend too?

Answer:

- UI hiding is not security; clients can still emit socket events manually.

### 9. Dashboard aggregation

Why difficult:

- data comes from users, matches, question progress, and rating history.

How it works:

- `progress.routes.js` combines multiple Prisma queries and computed fields.

Question:

- How would you optimize it?

Answer:

- indexes, pagination, materialized stats, cache frequent dashboard summaries.

### 10. Disconnect handling

Why difficult:

- room state must stay fair when a player leaves.

How it works:

- `removeSocketFromRoom` pauses timer, clears role, emits partner-left.

Question:

- How would production reconnect work?

Answer:

- preserve player slots for a grace period, authenticate reconnect, and resume room state from Redis.

