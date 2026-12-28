# CollabX

A full-stack hackathon collaboration platform for discovering events, finding teammates, forming teams, tracking tasks, sharing projects and chatting in real time.

## Architecture

- React 18, React Router, Vite and Tailwind CSS.
- Express, Socket.IO and MongoDB using Mongoose.
- JWT authentication with revocable, expiring database sessions.
- Team-scoped task boards and persistent invitations.
- Heuristic teammate recommendations and idea suggestions; these are not a hosted generative AI model.

## Development setup

Requires Node.js 22 LTS, npm and MongoDB 7 or compatible MongoDB service.

1. Copy `backend/.env.example` to `backend/.env` and set a random JWT secret and your MongoDB connection string.
2. In one terminal run:

```sh
cd backend
npm ci
npm run dev
```

3. In a second terminal run:

```sh
cd frontend
npm ci
npm start
```

Open http://localhost:3000. API and Socket.IO traffic are proxied to port 6050 by Vite. For a split deployment set VITE_API_URL and VITE_SOCKET_URL at build time and set CLIENT_URL on the backend to the exact frontend origin.

## Production configuration

Prefer a single long-lived Node container with WebSocket support and a persistent MongoDB database. The Dockerfile builds the frontend and serves it with the backend at one origin. It does not contain credentials.

```sh
docker build -t collabx .
docker run --rm -p 6050:6050 --env-file /secure/path/collabx.env collabx
```

Use a real external MongoDB connection string, strong random JWT_SECRET (32 bytes minimum), NODE_ENV=production, SERVE_FRONTEND=true and CLIENT_URL=https://your-domain. Configure TLS at the trusted ingress. Set TRUST_PROXY_HOPS only after confirming the exact proxy topology. The default trusts no forwarded IP headers. The health endpoint is /api/health.

The deployment platform must support persistent WebSocket connections; a short-lived serverless function is not an equivalent runtime. No deployment is configured automatically.

## Workflows

- Register, edit a profile, discover/join hackathons and create or join teams.
- Team leaders can send persistent invitations and approve join requests; recipients can accept or decline from Invitations.
- Workspace and Task Dashboard share the same team-scoped MongoDB task board. Use the optional browser-local import control to copy old tasks to the shared board. Existing local data is not deleted.
- Team leaders can transfer leadership. Members can leave; a sole leader may archive and leave a team while preserving existing project records.
- Showcase projects support create/list/detail/like/delete with ownership restrictions.
- Socket.IO authenticates the session and checks membership before joining chat rooms or sending messages.

## Verification

GitHub Actions workflow `.github/workflows/verify.yml` runs backend syntax checks, MongoDB-backed integration tests, production frontend build, Chromium desktop/mobile end-to-end tests, container build and dependency audits.

To run the backend integration suite against a disposable database only:

```sh
cd backend
npm ci
# Start server separately with PORT=6050 and a fresh disposable MONGO_URI.
node tests/integration.js
```

Run `npm audit --omit=dev` in backend and `npm audit` in frontend to reproduce dependency checks. Never run the integration suite against production data.

## Security and operational boundaries

Passwords are hashed with bcrypt; JWT sessions expire after 24 hours and are revoked on logout. Sessions created before database-backed session management require signing in again. Bearer tokens are stored in the browser; Content Security Policy, HttpOnly cookie migration and refresh-token rotation are future hardening options. The login limiter is per process and per IP; use a shared limiter before horizontally scaling. Chat and join request arrays are embedded in team documents and should be moved to paginated collections before large-scale use. Multi-document membership changes are not transactional in standalone MongoDB; use a replica set and transactional service layer for stronger failure recovery.

Team membership uniqueness is enforced by a MongoDB index. Before upgrading a pre-existing database, back it up and reconcile duplicate memberships or the index build can fail. Configure backups, monitoring, incident alerting and TLS before serving real users. Dependency audits are point-in-time checks, not a guarantee that all security defects are absent.

## Focused product experience

The sidebar now has seven destinations: Dashboard, Hackathons, Smart Matchmaking, Teams, Workspace, Invitations and Portfolio. The old task, recommendation, skill-gap and showcase URLs redirect to their consolidated destinations. The idea generator and leaderboard redirect to Dashboard. Projects and task data are preserved; likes remain in legacy API records for compatibility but are no longer displayed as a social feed.

Smart Matchmaking uses explicit project skill requirements, event participation, current team membership, interests and availability. It excludes busy users and users already in teams for the selected event, and suggests complementary candidates using greedy marginal skill coverage within team capacity. Fit points are explainable heuristics, not ML predictions; profile skills are self-reported. Matching considers at most 500 eligible profiles, and team leaders can send invitations through the existing authorized invitation API. Portfolio projects are attributed to their actual publishers; team membership alone does not imply individual contribution.
