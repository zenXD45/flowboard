# FlowBoard

**Real-time collaborative Kanban for small teams.**

FlowBoard is a shared workspace where a team can plan work on the same board at
the same time. Open a board with a teammate and it is genuinely live: a card you
drag in one window moves in theirs before you let go, presence shows who is in
the room, and every change is versioned so two people editing the same card get
one clear winner instead of silent lost work.

<p align="center">
  <img
    src="docs/screenshots/workspace.webp"
    alt="FlowBoard workspace with a greeting, board statistics and the user's boards"
    width="100%"
  />
</p>

---

## Why FlowBoard

Most free planning tools are collaborative in name only — they refresh on a
timer, or ask you to reload before you see someone else's change. FlowBoard keeps
the live path as the primary path. Opening a board joins a room, dragging a card
is a single acknowledged command, and the server decides where the card lands.
If the connection drops, the client rolls back cleanly instead of pretending the
change went through.

It is built for the small team that would rather ship than synchronise: a
two-to-five person group that needs shared boards, clear ownership and real-time
updates without a paid seat.

## What you can do

- **Share a board with roles.** Owners manage people and the board; members edit
  lists, cards and comments; viewers can read everything without changing it.
- **Move work in real time.** Drag cards between lists, drop them in a new order,
  or reorder the lists themselves. Everyone in the room sees the move.
- **Give a card real context.** Add a description, colour labels, a due date, an
  assignee, markdown checklists and a comment thread.
- **Know who is there.** A live presence row shows who currently has the board
  open, and a per-card indicator shows who is viewing or editing it.
- **See what changed.** An append-only activity feed records every board, list,
  card, member and comment change, with older pages loaded on demand.
- **Find the card you need.** Search across titles and descriptions, then filter
  by label or by due date — soon or overdue.
- **Take your board with you.** Export the whole board — lists, cards, labels,
  assignees, due dates and comments — as a single JSON file.
- **Make it yours.** Sign in with a username and password or with Google/GitHub,
  manage your display name, username, email, avatar and password, and choose
  light, dark or system appearance.
- **Use it on a phone.** Lanes page horizontally with snap, a lane dock jumps
  between lists, card details open as a bottom sheet, and every control is sized
  for a thumb.

## Inside the app

<p align="center">
  <img
    src="docs/screenshots/board.webp"
    alt="FlowBoard board view with colour-coded To Do, In Progress and Done lanes"
    width="49%"
  />
  <img
    src="docs/screenshots/sign-in.webp"
    alt="FlowBoard sign-in screen with Google and GitHub sign-on and a username form"
    width="49%"
  />
</p>

The board is a set of colour-coded lanes, each with its own progress meter and
empty-state invitation. A new board starts with three lists and the composer
that fills them, so the first screen is an invitation rather than an empty
canvas. Sign-in keeps the provider path and the username path side by side, and
the board list, account settings and activity panels follow the same language.

## Real-time, without the mystery

Reads use ordinary HTTP. Anything that mutates goes over Socket.io, because a
mutation is exactly the operation that has to reach every other open client.

The client updates optimistically and marks the change as pending. When the
server replies:

- **`ok`** — the client adopts the server's copy of the card.
- **`conflict`** — someone else got there first. The client snaps to their
  version and says so, rather than merging two moves blindly.
- **`error`** — the client rolls back to the exact state it had before.

Card order is a fractional position computed on the server from the index the
user dropped at, so a drag inside a list and a drag across lists cannot disagree
about where the card belongs.

## Built with

`React 19` · `Vite 7` · `Node.js` · `Express 5` · `MongoDB` · `Mongoose 8` ·
`Socket.io 4` · `dnd-kit` · `Hanken Grotesk` + `Source Serif 4`

The interface is a warm paper-and-ink system with a colour-coded lane for every
list, a humanist serif for titles and a humanist grotesque for the work. Motion
is limited to what explains an action — a card lifting under the cursor, a lane
accepting a drop, a sheet arriving from the edge it belongs to — and the whole
thing respects `prefers-reduced-motion`.

## Run it locally

Requires **Node 22+** and MongoDB.

```bash
# API
cd backend
npm install
cp .env.example .env
npm start                # http://localhost:5002

# Web
cd frontend
npm install
npm run dev              # http://localhost:5173
```

The client reads `VITE_API_URL`; left unset it talks to `localhost:5002`, which
is what development wants. The API reads its configuration from the process
environment (see `backend/.env.example`) and needs `MONGODB_URL`, `JWT_SECRET`
and `FRONTEND_URL`.

## Quality

The parts that are hard to test by hand are covered:

- **171** backend unit and integration tests
- **30** live API checks over real sockets and HTTP
- **21** two-browser checks: two isolated Chrome sessions, a real drag, a
  reload, and presence dropping when a tab closes
- A Pixel 7 and a 360px Android touch audit for swipes, long-press drags, taps
  and column scrolling
- ESLint clean on the frontend

## Read more

- [DESIGN.md](./DESIGN.md) — the architecture and the decisions behind it,
  including the ones that were reversed
- [PRODUCT.md](./PRODUCT.md) — the audience, the deliberate non-goals and the
  success criteria

## License

MIT
