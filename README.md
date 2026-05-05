# CollabX — Full Stack Setup Guide

## Project Structure

```
collabx/
├── backend/
│   ├── config/
│   │   └── db.js                  # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js      # Register, Login, GetMe
│   │   ├── userController.js      # Profile, Browse, Recommend
│   │   ├── hackathonController.js # CRUD + Join/Leave
│   │   └── teamController.js      # CRUD + Join Requests + Chat
│   ├── middleware/
│   │   ├── auth.js                # JWT protect middleware
│   │   └── errorHandler.js        # Central error handler
│   ├── models/
│   │   ├── User.js
│   │   ├── Hackathon.js
│   │   └── Team.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   ├── hackathonRoutes.js
│   │   └── teamRoutes.js
│   ├── server.js                  # Express + Socket.io entry
│   ├── .env
│   └── package.json
│
└── frontend/
    ├── public/
    │   └── index.html
    ├── src/
    │   ├── components/
    │   │   ├── common/
    │   │   │   ├── index.jsx        # Button, Card, Badge, Avatar, etc.
    │   │   │   └── ProtectedRoute.jsx
    │   │   └── layout/
    │   │       └── Layout.jsx       # Sidebar navigation
    │   ├── context/
    │   │   └── AuthContext.jsx      # Global auth state
    │   ├── pages/
    │   │   ├── auth/
    │   │   │   ├── Login.jsx
    │   │   │   └── Register.jsx
    │   │   ├── hackathons/
    │   │   │   ├── Hackathons.jsx
    │   │   │   └── HackathonDetail.jsx
    │   │   ├── teams/
    │   │   │   ├── Teams.jsx
    │   │   │   └── TeamDetail.jsx
    │   │   ├── profile/
    │   │   │   └── Profile.jsx
    │   │   ├── Dashboard.jsx
    │   │   └── Recommend.jsx
    │   ├── services/
    │   │   ├── api.js               # Axios instance
    │   │   └── index.js             # All API call functions
    │   ├── App.jsx
    │   ├── index.js
    │   └── index.css
    ├── tailwind.config.js
    └── package.json
```

---

## Prerequisites

Install these before starting:
- Node.js v18+ → https://nodejs.org
- MongoDB Community → https://www.mongodb.com/try/download/community
- (Optional) MongoDB Compass for GUI

---

## Step 1: Start MongoDB

```bash
# macOS (Homebrew)
brew services start mongodb-community

# Ubuntu/Debian
sudo systemctl start mongod

# Windows — open MongoDB Compass or run:
mongod --dbpath C:\data\db
```

---

## Step 2: Run the Backend

```bash
# Navigate to backend
cd collabx/backend

# Install dependencies
npm install

# Start in development mode (auto-restarts on file changes)
npm run dev

# Expected output:
# ✅ MongoDB Connected: localhost
# 🚀 CollabX server running on http://localhost:5000
```

The backend runs on **http://localhost:5000**

---

## Step 3: Run the Frontend

Open a **new terminal**:

```bash
cd collabx/frontend

# Install dependencies
npm install

# Start the React dev server
npm start

# Opens automatically at http://localhost:3000
```

The `"proxy": "http://localhost:5000"` in `package.json` forwards all `/api/*`
requests from the frontend to the backend — no CORS issues in development.

---

## Step 4: First-Time Use Flow

1. Go to **http://localhost:3000/register**
2. Create an account
3. Go to **Profile → Edit Profile** → add your skills and interests
4. Go to **Hackathons** → Create a hackathon → Join it
5. Go to **Teams** → Create a team for that hackathon
6. Go to **Find Teammates** → See skill-matched recommendations
7. Register a second account, join the same hackathon, request to join the team
8. Back on the first account → **Teams → [team] → Requests tab** → Accept

---

## REST API Reference

All protected routes require:
```
Authorization: Bearer <your_jwt_token>
```

### Auth

| Method | URL                   | Body                                     | Auth? | Description          |
|--------|-----------------------|------------------------------------------|-------|----------------------|
| POST   | /api/auth/register    | name, email, password, college?          | No    | Register user        |
| POST   | /api/auth/login       | email, password                          | No    | Login, get token     |
| GET    | /api/auth/me          | —                                        | Yes   | Get current user     |

### Users

| Method | URL                   | Params / Body                            | Auth? | Description              |
|--------|-----------------------|------------------------------------------|-------|--------------------------|
| GET    | /api/users            | ?skill=React&availability=available      | Yes   | List all users           |
| GET    | /api/users/recommend  | —                                        | Yes   | Skill-matched teammates  |
| GET    | /api/users/:id        | —                                        | Yes   | User profile             |
| PUT    | /api/users/profile    | name, bio, skills[], interests[], etc.   | Yes   | Update own profile       |

### Hackathons

| Method | URL                         | Body                                     | Auth? | Description        |
|--------|-----------------------------|------------------------------------------|-------|--------------------|
| GET    | /api/hackathons             | —                                        | Yes   | List all           |
| POST   | /api/hackathons             | title, description, themes[], startDate, endDate | Yes | Create     |
| GET    | /api/hackathons/:id         | —                                        | Yes   | Get one            |
| POST   | /api/hackathons/:id/join    | —                                        | Yes   | Join hackathon     |
| POST   | /api/hackathons/:id/leave   | —                                        | Yes   | Leave hackathon    |

### Teams

| Method | URL                                    | Body                         | Auth? | Description              |
|--------|----------------------------------------|------------------------------|-------|--------------------------|
| GET    | /api/teams                             | ?hackathonId=xxx             | Yes   | List all teams           |
| POST   | /api/teams                             | name, hackathonId, requiredSkills[] | Yes | Create team        |
| GET    | /api/teams/:id                         | —                            | Yes   | Get team + requests      |
| POST   | /api/teams/:id/request                 | message?                     | Yes   | Request to join team     |
| PUT    | /api/teams/:id/requests/:requestId     | action: 'accept'/'reject'    | Yes   | Handle join request      |
| GET    | /api/teams/:id/chat                    | —                            | Yes   | Get chat history         |

---

## Testing with Postman

### Setup

1. Download Postman → https://www.postman.com/downloads/
2. Create a new Collection called **CollabX**
3. Set a Collection Variable: `baseUrl = http://localhost:5000/api`
4. Set a Collection Variable: `token = ` (fill after login)

### Test Flow

#### 1. Register
```
POST {{baseUrl}}/auth/register
Body (JSON):
{
  "name": "Dharma Teja",
  "email": "dharma@test.com",
  "password": "123456",
  "college": "BVRIT"
}
```
Copy the `token` from the response.

#### 2. Set Token
In Postman → Collection → Variables → set `token` = the copied value.

Add to all subsequent requests:
```
Headers:
Authorization: Bearer {{token}}
```

#### 3. Update Profile with Skills
```
PUT {{baseUrl}}/users/profile
Body (JSON):
{
  "skills": ["React", "Node.js", "Python", "MongoDB"],
  "interests": ["AI/ML", "FinTech"],
  "availability": "available",
  "bio": "Building CollabX!"
}
```

#### 4. Create a Hackathon
```
POST {{baseUrl}}/hackathons
Body (JSON):
{
  "title": "HackIndia 2025",
  "description": "Build for social good with AI.",
  "themes": ["AI", "Social Impact"],
  "startDate": "2025-03-20",
  "endDate": "2025-03-22",
  "location": "Online",
  "prizePool": "₹1,00,000",
  "teamSize": { "min": 2, "max": 5 }
}
```
Copy the hackathon `_id`.

#### 5. Create a Team
```
POST {{baseUrl}}/teams
Body (JSON):
{
  "name": "ByteBuilders",
  "hackathonId": "<paste hackathon _id>",
  "requiredSkills": ["React", "Python", "ML"],
  "description": "We're building an AI recommendation system."
}
```

#### 6. Register Second User and Request to Join
```
# Register second user (no auth header)
POST {{baseUrl}}/auth/register
{
  "name": "Ananya K",
  "email": "ananya@test.com",
  "password": "123456"
}

# Join the hackathon with second user's token
POST {{baseUrl}}/hackathons/<hackathon_id>/join

# Request to join the team
POST {{baseUrl}}/teams/<team_id>/request
{ "message": "I have great ML skills!" }
```

#### 7. Accept Request (back to first user token)
```
PUT {{baseUrl}}/teams/<team_id>/requests/<request_id>
{ "action": "accept" }
```

#### 8. Get Recommendations
```
GET {{baseUrl}}/users/recommend
```
Returns users sorted by skill + interest compatibility score.

---

## Socket.io — Real-time Chat

The frontend connects automatically when a team member opens the Team Detail page.

If you want to test the socket manually:

```javascript
// In browser console on the team page, or via a test script:
const socket = io('http://localhost:5000');
socket.emit('join_team', '<team_id>');
socket.emit('send_message', {
  teamId:     '<team_id>',
  senderId:   '<user_id>',
  senderName: 'Dharma Teja',
  message:    'Hello team!'
});
socket.on('receive_message', console.log);
```

Messages are persisted to MongoDB in `Team.chatMessages[]` and broadcast to all
connected team members.

---

## Environment Variables (.env)

```
PORT=5000
MONGO_URI=mongodb://localhost:27017/collabx
JWT_SECRET=collabx_super_secret_jwt_key_change_in_production
CLIENT_URL=http://localhost:3000
NODE_ENV=development
```

For production, change `JWT_SECRET` to a long random string and update `CLIENT_URL`
to your deployed frontend URL.

---

## Recommendation Algorithm (How It Works)

File: `backend/controllers/userController.js → recommendTeammates()`

```
Input: current user's skills + interests
For each other user:
  sharedSkills    = intersection of my skills with their skills
  skillScore      = sharedSkills.length / mySkills.length         (0–1)

  sharedInterests = intersection of my interests with their interests
  interestScore   = sharedInterests.length / myInterests.length   (0–1)

  availabilityBonus = +0.10 if they are "available"

  compatibilityScore = min(1, skillScore*0.60 + interestScore*0.40 + bonus)
  → converted to percentage (0–100)

Output: top 10 users sorted by compatibilityScore descending
```

This is a rule-based algorithm — no ML library needed. It's fast, explainable,
and can be extended with collaborative filtering later.

---

## Common Errors & Fixes

| Error | Fix |
|-------|-----|
| `ECONNREFUSED 27017` | MongoDB is not running. Start it first. |
| `jwt malformed` | Token is missing or wrong. Re-login and copy new token. |
| `Cannot POST /api/...` | Wrong URL or backend not running on port 5000. |
| `You must join the hackathon first` | Call `/hackathons/:id/join` before creating a team. |
| `CORS error in browser` | Make sure `"proxy"` is in frontend `package.json` and you're using `/api/...` not `http://localhost:5000/api/...` directly. |
| React blank screen | Open browser console → check for import errors. |
