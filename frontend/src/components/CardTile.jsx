import { useEffect, useRef, useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import Avatar from './Avatar.jsx';
import Icon from './Icon.jsx';
import { useBoard } from '../context/BoardContext.jsx';

/* Labels are free-form, so a known name picks a hue token and anything else
   falls back to a neutral chip. The token pair carries both themes, which is
   what keeps chip text legible without hardcoding a hex per label. */
const LABEL_TOKENS = {
  bug: 'bug',
  p1: 'p1',
  p2: 'p2',
  p3: 'p3',
  design: 'design',
  docs: 'docs'
};

export function Label({ name }) {
  const token = LABEL_TOKENS[name] || 'misc';
  return (
    <span className="label" style={{ '--lab': `var(--lab-${token})`, '--lab-bg': `var(--labbg-${token})` }}>
      {name}
    </span>
  );
}

function dueTone(dueDate) {
  if (!dueDate) return null;
  const days = Math.ceil((new Date(dueDate) - Date.now()) / 86_400_000);
  if (days < 0) return 'late';
  if (days === 0) return 'today';
  if (days <= 2) return 'soon';
  return null;
}

function CardMenu({ card, lists, onOpen, onMove }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    const onKeyDown = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const otherLists = lists.filter((l) => l.id !== card.listId);

  return (
    <div
      className="cardmenu"
      ref={rootRef}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        className="cardmenu__trigger"
        aria-label="Card actions"
        aria-haspopup="menu"
        aria-expanded={open}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') e.stopPropagation();
        }}
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name="more" size={15} />
      </button>

      {open && (
        <div className="cardmenu__panel" role="menu">
          <button
            type="button"
            role="menuitem"
            className="cardmenu__item"
            onClick={() => {
              setOpen(false);
              onOpen(card);
            }}
          >
            <Icon name="arrowUpRight" size={13} /> Open card
          </button>
          {otherLists.length > 0 && <p className="cardmenu__label">Move to</p>}
          {otherLists.map((list) => (
            <button
              key={list.id}
              type="button"
              role="menuitem"
              className="cardmenu__item"
              onClick={() => {
                setOpen(false);
                onMove?.(card.id, list.id);
              }}
            >
              <Icon name="move" size={13} /> {list.title}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function CardTile({ card, lists = [], people, onOpen, onMove, disabled, index = 0 }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: card.id,
    data: { type: 'card', card },
    disabled
  });

  const { cardEditors } = useBoard();
  const assignee = card.assigneeId ? people[card.assigneeId] : null;
  const tone = dueTone(card.dueDate);
  const taskCount = (card.description?.match(/- \[[ xX]\]/g) || []).length;
  const taskDone = (card.description?.match(/- \[[xX]\]/g) || []).length;
  const editors = cardEditors?.[card.id] || [];

  /**
   * Opened on click, not double-click.
   *
   * Double-click is a mouse-only gesture: there is no such thing on a
   * touchscreen, so on a phone this card had no way in at all — every card's
   * description, labels, due date, assignee and comment thread were unreachable.
   *
   * Click is correct for all three inputs. The drag cannot eat it because the
   * touch sensor now needs a 200ms hold and the mouse sensor needs 6px of
   * travel, so a stationary press never becomes a drag; and dnd-kit swallows
   * the synthetic click that follows a real drag, so dropping a card does not
   * also open it.
   */
  return (
    <article
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, '--i': index }}
      className={`card ${isDragging ? 'card--dragging' : ''} ${card._pending ? 'card--pending' : ''} ${editors.length > 0 ? 'card--active-editing' : ''}`}
      {...attributes}
      {...listeners}
      onClick={() => onOpen(card)}
      onKeyDown={(e) => {
        // Enter and Space are both expected on a focusable card; Space is also
        // the keyboard drag key, so it must not double as "open" or lifting a
        // card with the keyboard would immediately open it.
        if (e.key === 'Enter') {
          e.preventDefault();
          onOpen(card);
        }
      }}
      tabIndex={0}
      aria-label={`${card.title}. Open card`}
    >
      <span className="card__grab" aria-hidden="true">
        <Icon name="gripVertical" size={13} />
      </span>

      {!disabled && (
        <CardMenu card={card} lists={lists} onOpen={onOpen} onMove={onMove} />
      )}

      {card.labels.length > 0 && (
        <div className="card__labels">
          {card.labels.map((name) => (
            <Label key={name} name={name} />
          ))}
        </div>
      )}

      <p className="card__title">{card.title}</p>

      {card.description && <p className="card__excerpt">{card.description.slice(0, 90)}</p>}

      {(taskCount > 0 || card.dueDate || editors.length > 0 || assignee) && (
      <div className="card__foot">
        <div className="card__foot-left">
          {taskCount > 0 && (
            <span
              className={`card__tasks ${taskDone === taskCount ? 'card__tasks--done' : ''}`}
              title={`${taskDone} of ${taskCount} tasks completed`}
            >
              <Icon name="check" size={11} />
              {taskDone}/{taskCount}
            </span>
          )}
          {card.dueDate && (
            <span className={`due ${tone ? `due--${tone}` : ''}`}>
              <Icon name="clock" size={12} />
              {new Date(card.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
            </span>
          )}
        </div>
        <div className="card__foot-right">
          {editors.length > 0 && (
            <div className="card__active-editors" title={`Currently viewing/editing: ${editors.map((e) => e.username).join(', ')}`}>
              <span className="card__active-pulse" />
              {editors.slice(0, 2).map((e) => (
                <Avatar
                  key={e.userId}
                  userId={e.userId}
                  username={e.username}
                  size={19}
                />
              ))}
            </div>
          )}
          {assignee && (
            <Avatar
              userId={card.assigneeId}
              username={assignee.username}
              displayName={assignee.displayName}
              avatar={assignee.avatar}
              avatarColor={assignee.avatarColor}
              size={22}
            />
          )}
          <span className="card__open" aria-hidden="true">
            <Icon name="chevron" size={13} />
          </span>
        </div>
      </div>
      )}
    </article>
  );
}
