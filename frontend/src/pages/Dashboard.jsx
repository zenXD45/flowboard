import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api.js';
import { emit, getSocket } from '../lib/socket.js';
import { useAuth } from '../context/AuthContext.jsx';
import Avatar from '../components/Avatar.jsx';
import AvatarMenu from '../components/AvatarMenu.jsx';
import Icon from '../components/Icon.jsx';
import Logo from '../components/Logo.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import Toasts from '../components/Toasts.jsx';

const BLANK = ['', 'In progress', 'Done'];

let toastSeq = 0;

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

/** A stable colour per board, so the grid has rhythm without randomising on render. */
function toneOf(id = '') {
  let total = 0;
  for (let i = 0; i < id.length; i += 1) total = (total * 31 + id.charCodeAt(i)) % 9973;
  return total % 5;
}

function ago(iso) {
  if (!iso) return '';
  const seconds = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86_400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604_800) return `${Math.floor(seconds / 86_400)}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function Dashboard({ onOpen }) {
  const { user } = useAuth();
  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [toasts, setToasts] = useState([]);

  const toast = useCallback((message, tone = 'info') => {
    toastSeq += 1;
    const id = toastSeq;
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4200);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const load = useCallback(async () => {
    try {
      const data = await api.boards();
      setBoards(data.boards);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    // Start the handshake while the user is still reading the board list, so the
    // first click on "New board" is not waiting on a connection.
    getSocket();
  }, [load]);

  const create = async (e) => {
    e.preventDefault();
    const value = title.trim();
    if (!value) return;
    try {
      const ack = await emit('board:create', { title: value, description: BLANK[0] });
      if (ack.status !== 'ok') throw new Error(ack.message);
      setTitle('');
      onOpen(ack.board.id);
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const totals = useMemo(() => {
    const people = new Set();
    let cards = 0;
    for (const board of boards) {
      cards += board.cardCount || 0;
      for (const p of board.people || []) people.add(p.userId);
    }
    return { cards, people: people.size };
  }, [boards]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return boards;
    return boards.filter((b) => b.title?.toLowerCase().includes(q));
  }, [boards, query]);

  const firstName = (user?.displayName || user?.username || 'there').split(/\s+/)[0];

  return (
    <div className="dash">
      <header className="dash__top">
        <Logo size={30} />
        <div className="dash__top-actions">
          <ThemeToggle />
          <AvatarMenu />
        </div>
      </header>

      <section className="dash__hero">
        <div className="dash__hero-copy">
          <p className="dash__kicker">Your workspace</p>
          <h1>
            {greeting()}, <span>{firstName}</span>.
          </h1>
          <p className="dash__lede">
            {boards.length === 0
              ? 'Start with a board. Everything else — lists, cards, teammates — grows from there.'
              : 'Pick up where you left off, or start something new with your team.'}
          </p>
        </div>

        <dl className="dash__stats">
          <div>
            <dt>Boards</dt>
            <dd>{boards.length}</dd>
          </div>
          <div>
            <dt>Cards</dt>
            <dd>{totals.cards}</dd>
          </div>
          <div>
            <dt>People</dt>
            <dd>{totals.people}</dd>
          </div>
        </dl>
      </section>

      <form className="dash__new" onSubmit={create}>
        <span className="dash__new-icon">
          <Icon name="plus" size={16} />
        </span>
        <label className="vh" htmlFor="new-board">
          Board title
        </label>
        <input
          id="new-board"
          value={title}
          placeholder="Name a new board…"
          maxLength={80}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button type="submit" className="btn">
          Create board
          <Icon name="arrowRight" size={14} />
        </button>
      </form>

      <div className="dash__toolbar">
        <h2>
          Your boards
          <span className="dash__count">{boards.length}</span>
        </h2>
        {boards.length > 2 && (
          <div className="dash__search">
            <Icon name="search" size={14} />
            <input
              type="search"
              value={query}
              placeholder="Filter boards…"
              aria-label="Filter boards"
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button type="button" className="iconbtn" onClick={() => setQuery('')} aria-label="Clear filter">
                <Icon name="close" size={12} />
              </button>
            )}
          </div>
        )}
      </div>

      {loading && <p className="muted">Loading your boards…</p>}
      {error && <p className="auth__error">{error}</p>}

      {!loading && visible.length > 0 && (
        <div className="dash__grid">
          {visible.map((b) => {
            const tone = toneOf(b.id);
            const people = b.people || [];
            return (
              <button
                key={b.id}
                type="button"
                className="boardcard"
                data-tone={tone}
                onClick={() => onOpen(b.id)}
              >
                <span className="boardcard__top">
                  <span className="boardcard__icon">
                    <Icon name="board" size={17} />
                  </span>
                  <span className={`boardcard__role boardcard__role--${b.role}`}>{b.role}</span>
                </span>

                <span className="boardcard__title">{b.title}</span>

                <span className="boardcard__preview" aria-hidden="true">
                  <span className="boardcard__lane">
                    <i /><i /><i />
                  </span>
                  <span className="boardcard__lane">
                    <i /><i />
                  </span>
                  <span className="boardcard__lane">
                    <i />
                  </span>
                </span>

                <span className="boardcard__foot">
                  <span className="boardcard__meta">
                    {b.cardCount} {b.cardCount === 1 ? 'card' : 'cards'}
                    {b.updatedAt ? ` · ${ago(b.updatedAt)}` : ''}
                  </span>
                  <span className="boardcard__people">
                    {people.slice(0, 4).map((p) => (
                      <Avatar
                        key={p.userId}
                        userId={p.userId}
                        username={p.username}
                        displayName={p.displayName}
                        avatar={p.avatar}
                        avatarColor={p.avatarColor}
                        size={22}
                      />
                    ))}
                    {people.length > 4 && (
                      <span className="boardcard__more">+{people.length - 4}</span>
                    )}
                  </span>
                  <span className="boardcard__go">
                    <Icon name="arrowUpRight" size={15} />
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {!loading && visible.length === 0 && boards.length > 0 && (
        <div className="empty">
          <p>No board matches “{query}”.</p>
          <button type="button" className="ghostbtn" onClick={() => setQuery('')}>
            Clear filter
          </button>
        </div>
      )}

      {!loading && boards.length === 0 && (
        <div className="empty empty--first">
          <span className="empty__mark">
            <Icon name="board" size={22} />
          </span>
          <h3>Your first board is a name away</h3>
          <p>Use the field above, then add lists and cards. Invite a teammate when you are ready.</p>
        </div>
      )}

      <footer className="dash__foot">
        <span>FlowBoard</span>
        <span className="dash__foot-dot" />
        <span>Real-time collaborative kanban</span>
      </footer>

      <Toasts toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
