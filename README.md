# Virtual Cosmos

**Virtual Cosmos** is a 2D, real-time “virtual space” web app: users move around a shared map and **automatically join 1:1 text chat when they get close**. When they move away, the chat disconnects.

## Tech stack (and why)

### Frontend (`client/`)
- **React + Vite**: fast dev server + HMR, simple component-based UI.
- **PixiJS**: high-performance 2D rendering for the map, avatars, labels, and camera movement.
- **Tailwind CSS**: quick, consistent styling for the HUD / panels without writing lots of custom CSS.
- **Socket.IO client**: real-time updates for presence, movement, proximity, and chat.

### Backend (`server/`)
- **Node.js + Express**: lightweight API + HTTP server that Socket.IO attaches to.
- **Socket.IO**: reliable real-time transport (WebSocket-first) + room support for pair chats.
- **MongoDB + Mongoose**: persistence for session “last seen” and last known position.
- **Zod**: validates and defaults server environment variables (`PORT`, `CLIENT_ORIGIN`, etc.).

## How it works (high level)

- **Presence**: server tracks connected users with `{ userId, x, y, avatarId, displayName }`.
- **Movement**: client sends `move:update` (throttled). Server broadcasts `user:moved`.
- **Proximity**: server computes nearby users using a spatial grid + squared-distance checks.
- **Chat rooms**: when two users are within the proximity radius, server puts both sockets into a deterministic room: `pair:<a>:<b>`. Chat messages are emitted only inside that room.

## Project structure

```
TuteDude2/
  client/   # React + PixiJS + Tailwind (UI + world)
  server/   # Express + Socket.IO + MongoDB (realtime + persistence)
  README.md
  package.json  # npm workspaces + dev scripts
```

## Prerequisites

- **Node.js**: 18+ recommended (works with newer versions too).
- **npm**: comes with Node.
- **MongoDB Atlas** (recommended) or any reachable MongoDB instance.

## Environment setup

Create/edit:

- `server/.env`

Required variables:

- **`MONGODB_URI`**: your MongoDB connection string  
  (Alias supported: `MONGO_URI`)
- **`PORT`**: server port (default `3001`)
- **`CLIENT_ORIGIN`**: client URL for CORS (default `http://localhost:5173`)

Example `server/.env`:

```env
MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster.example.mongodb.net/TuteDude?retryWrites=true&w=majority
PORT=3001
CLIENT_ORIGIN=http://localhost:5173
```

> Security note: never commit `.env`. This repo is configured to ignore it.

## Install & run (development)

From the repo root:

```bash
npm install
npm run dev
```

This starts:
- **Server** (Socket.IO + API): `http://localhost:3001`
- **Client** (Vite): `http://localhost:5173`

If port 5173/3001 is already in use, either close the other process or change:
- client port (Vite will auto-pick the next port), and/or
- server port via `server/.env` → `PORT=3002`

## Using the app

- Open the client in **two browser tabs** (or two browsers).
- Move with **WASD / Arrow keys**.
- When two users get close, the **Chat panel** appears and you can message instantly.
- Rooms are visual zones on the map; the HUD shows the number of users per room.

## Available scripts

### Root
- `npm run dev`: runs client + server together (workspaces).
- `npm run build`: builds the client.
- `npm run start`: starts the server (production-style).

### Client (`client/`)
- `npm run dev`
- `npm run build`
- `npm run preview`

### Server (`server/`)
- `npm run dev` (nodemon)
- `npm run start`

## Troubleshooting

- **Server crashes with `EADDRINUSE`**: port is already used. Kill the process on `3001` or change `PORT` in `server/.env`.
- **Client runs on a different port (5174/5175...)**: that’s fine. Update `CLIENT_ORIGIN` in `server/.env` if needed.
- **Mongo not connected**: verify `MONGODB_URI` is correct and IP/network access is allowed in MongoDB Atlas.

