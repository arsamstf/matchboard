import { useDraggable, useDroppable } from "@dnd-kit/core";
import {
  CircleDashed,
  CircleCheck,
  Eye,
  Contrast,
  Plus,
  Calendar,
  Flag,
  MessageCircle,
  Ellipsis,
} from "lucide-react";
import {
  states,
  flags,
  urgency,
  type Board,
  type Item,
  type Task,
  type Status,
} from "./model";
import type { ReactNode } from "react";
export function Avatar({ item }: { item: Item }) {
  return (
    <span
      className="avatar"
      title={item.name}
      style={{ backgroundColor: item.color }}
    >
      {item.photo ? (
        <img
          src={"/" + item.photo + ".jpg"}
          alt={item.name}
          draggable={false}
        />
      ) : (
        item.name
          .split(/\s+/)
          .slice(0, 2)
          .map((n) => n[0])
          .join("")
          .toUpperCase()
      )}
    </span>
  );
}
export function Tag({ item }: { item: Item }) {
  return (
    <span
      className="tag"
      style={{ color: item.color, backgroundColor: item.color + "26" }}
    >
      {item.name}
    </span>
  );
}
export function Lane({
  status,
  count,
  add,
  children,
}: {
  status: Status;
  count: number;
  add: () => void;
  children: ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const Icon = {
    todo: CircleDashed,
    in_progress: Contrast,
    in_review: Eye,
    done: CircleCheck,
  }[status];
  return (
    <section
      ref={setNodeRef}
      className={"lane " + status + (isOver ? " over" : "")}
    >
      <div className="lanehead">
        <Icon size={22} />
        <h2>{states[status]}</h2>
        <span>
          {count} {count === 1 ? "task" : "tasks"}
        </span>
        <button aria-label={"Add task to " + states[status]} onClick={add}>
          <Plus />
        </button>
      </div>
      {children}
      {!count && (
        <button className="empty" onClick={add}>
          <Plus />
          Add task
        </button>
      )}
    </section>
  );
}
type Props = { board: Board; t: Task; open: () => void; menu: () => void };
export function Card({ board, t, open, menu }: Props) {
  const { listeners, attributes, setNodeRef, isDragging } = useDraggable({
    id: t.id,
  });
  const count = board.comments.filter((c) => c.task_id === t.id).length;
  const members = board.team.filter((m) => t.assignees.includes(m.id));
  return (
    <article
      ref={setNodeRef}
      className={"card" + (isDragging ? " dragging" : "")}
      {...attributes}
      {...listeners}
      aria-label={t.title}
      onClick={open}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && ["Enter", " "].includes(e.key)) {
          e.preventDefault();
          open();
        }
      }}
    >
      <div
        className={"cardtop " + (t.cover ? "cover" : "")}
        style={
          t.cover
            ? {
                backgroundImage:
                  "linear-gradient(#0006,transparent 55%),url(/" +
                  t.cover +
                  ".webp)",
              }
            : {}
        }
      >
        <div className="tags">
          {board.labels
            .filter((l) => t.labels.includes(l.id))
            .map((l) => (
              <Tag key={l.id} item={l} />
            ))}
        </div>
        <button
          aria-label={"Actions for " + t.title}
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            menu();
          }}
        >
          <Ellipsis />
        </button>
      </div>
      <div className="body">
        <h3>{t.title}</h3>
        {t.description && <p>{t.description}</p>}
        <footer>
          <span title={t.priority + " priority"}>
            <Flag color={flags[t.priority]} fill={flags[t.priority]} />
            <b>{t.priority}</b>
          </span>
          {t.due_date && (
            <span className={urgency(t)} title={urgency(t) + " " + t.due_date}>
              <Calendar />
              {new Date(t.due_date + "T12:00").toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}
            </span>
          )}
          {count > 0 && (
            <span>
              <MessageCircle />
              {count}
            </span>
          )}
          <div className="stack">
            {members.slice(0, 2).map((m) => (
              <Avatar key={m.id} item={m} />
            ))}
            {members.length > 2 && (
              <span className="avatar extra">+{members.length - 2}</span>
            )}
          </div>
        </footer>
      </div>
    </article>
  );
}
