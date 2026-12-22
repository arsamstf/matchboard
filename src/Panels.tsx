import { useEffect, useRef, useState, type ReactNode } from "react";
import { X, Check, Send, Trash2, Plus } from "lucide-react";
import {
  type Board,
  type Item,
  type Task,
  type Event,
  states,
  columns,
  flags,
  id,
  now,
  colors,
  change,
} from "./model";
import { Avatar, Tag } from "./Card";
const taskCount = (n: number) => n + (n === 1 ? " task" : " tasks");
export type Commit = (next: Board, stay?: boolean) => Promise<boolean>;
export function Dialog({
  title,
  children,
  close,
  error,
  busy,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  error: string;
  busy: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="panel">
        <div className="row">
          <h2>{title}</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        <fieldset disabled={busy}>{children}</fieldset>
      </div>
    </dialog>
  );
}
export function Directory({
  board,
  kind,
  commit,
}: {
  board: Board;
  kind: "team" | "labels";
  commit: Commit;
}) {
  const [name, setName] = useState(""),
    [color, setColor] = useState(colors[0]);
  const member = kind === "team";
  const duplicate = board[kind].some(
    (x) => x.name.toLowerCase() === name.trim().toLowerCase(),
  );
  return (
    <>
      <div className="directory">
        {board[kind].map((item) => (
          <div key={item.id} className="row">
            {member ? (
              <>
                <Avatar item={item} />
                {item.name}
              </>
            ) : (
              <Tag item={item} />
            )}
            <small>
              {taskCount(
                board.tasks.filter((t) =>
                  t[member ? "assignees" : "labels"].includes(item.id),
                ).length,
              )}
            </small>
          </div>
        ))}
      </div>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (
            await commit(
              {
                ...board,
                [kind]: [
                  ...board[kind],
                  { id: id(), name: name.trim(), color },
                ],
              },
              true,
            )
          )
            setName("");
        }}
      >
        <label>
          {member ? "New team member" : "New label"}
          <input
            maxLength={member ? 40 : 24}
            required
            placeholder={member ? "Full name" : "Label name"}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        {duplicate && <small>Name already in use</small>}
        <div className="choices">
          {colors.map((c) => (
            <button
              type="button"
              aria-label={"Color " + c}
              className="color"
              key={c}
              style={{ background: c }}
              onClick={() => setColor(c)}
            >
              {c === color && <Check />}
            </button>
          ))}
        </div>
        <button className="primary" disabled={duplicate || !name.trim()}>
          <Plus />
          {member ? "Add member" : "Create label"}
        </button>
      </form>
    </>
  );
}
function Choices({
  items,
  selected,
  update,
  people = false,
}: {
  items: Item[];
  selected: string[];
  update: (ids: string[]) => void;
  people?: boolean;
}) {
  return (
    <div className="choices">
      {items.map((m) => {
        const on = selected.includes(m.id);
        return (
          <button
            type="button"
            aria-pressed={on}
            key={m.id}
            onClick={() =>
              update(
                on ? selected.filter((v) => v !== m.id) : [...selected, m.id],
              )
            }
          >
            {people ? (
              <>
                <Avatar item={m} />
                {m.name}
              </>
            ) : (
              <Tag item={m} />
            )}
          </button>
        );
      })}
    </div>
  );
}
function Timeline({ events }: { events: Event[] }) {
  return (
    <div className="timeline">
      {events.map((event, i) => (
        <div key={i}>
          <small>
            {new Date(event.created_at).toLocaleString(undefined, {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </small>
          <p>{event.body}</p>
        </div>
      ))}
    </div>
  );
}
export function Editor({
  initial,
  board,
  commit,
  remove,
}: {
  initial: Task;
  board: Board;
  commit: Commit;
  remove: () => void;
}) {
  const [t, set] = useState(initial),
    [log, setLog] = useState(false),
    [text, write] = useState("");
  const current = board.tasks.find((x) => x.id === t.id);
  const comments = board.comments.filter((n) => n.task_id === t.id);
  const edit = (patch: Partial<Task>) => set({ ...t, ...patch });
  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          commit(change(board, { ...t, title: t.title.trim() }));
        }}
      >
        <label>
          Title
          <input
            autoFocus={!current}
            required
            maxLength={180}
            placeholder="What needs to happen?"
            value={t.title}
            onChange={(e) => edit({ title: e.target.value })}
          />
        </label>
        <label>
          Description
          <textarea
            rows={2}
            placeholder="Add details…"
            value={t.description}
            onChange={(e) => edit({ description: e.target.value })}
          />
        </label>
        <div className="fields">
          <label>
            Status
            <select
              value={t.status}
              onChange={(e) =>
                edit({ status: e.target.value as Task["status"] })
              }
            >
              {columns.map((s) => (
                <option key={s} value={s}>
                  {states[s]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Priority
            <select
              value={t.priority}
              onChange={(e) =>
                edit({ priority: e.target.value as Task["priority"] })
              }
            >
              {Object.keys(flags).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
          <label>
            Due date
            <input
              type="date"
              value={t.due_date || ""}
              onChange={(e) => edit({ due_date: e.target.value || null })}
            />
          </label>
          <label>
            Cover
            <select
              value={t.cover || ""}
              onChange={(e) => edit({ cover: e.target.value || null })}
            >
              <option value="">None</option>
              <option value="stadium">Stadium</option>
              <option value="kit">Kit</option>
            </select>
          </label>
        </div>
        <div>
          Assignees
          <Choices
            people
            items={board.team}
            selected={t.assignees}
            update={(assignees) => edit({ assignees })}
          />
        </div>
        <div>
          Labels
          <Choices
            items={board.labels}
            selected={t.labels}
            update={(labels) => edit({ labels })}
          />
        </div>
        <div className="row">
          {current && (
            <button className="danger" type="button" onClick={remove}>
              <Trash2 />
              Delete
            </button>
          )}
          <button className="primary" disabled={!t.title.trim()}>
            {current ? "Save changes" : "Create task"}
          </button>
        </div>
      </form>
      {current && (
        <>
          <div className="tabs">
            <button aria-pressed={!log} onClick={() => setLog(false)}>
              Comments ({comments.length})
            </button>
            <button aria-pressed={log} onClick={() => setLog(true)}>
              Activity
            </button>
          </div>
          {log ? (
            <Timeline events={current.activity} />
          ) : (
            <>
              {!comments.length && <p>No comments yet.</p>}
              <Timeline events={comments} />
              <form
                className="row"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (
                    await commit(
                      {
                        ...board,
                        comments: [
                          ...board.comments,
                          {
                            id: id(),
                            task_id: t.id,
                            body: text.trim(),
                            created_at: now(),
                          },
                        ],
                      },
                      true,
                    )
                  )
                    write("");
                }}
              >
                <input
                  aria-label="Comment"
                  placeholder="Write a comment…"
                  maxLength={3000}
                  value={text}
                  onChange={(e) => write(e.target.value)}
                />
                <button
                  className="primary"
                  aria-label="Post comment"
                  disabled={!text.trim()}
                >
                  <Send />
                </button>
              </form>
            </>
          )}
        </>
      )}
    </>
  );
}
export const defaults = { priority: "", assignee: "", label: "", due: "" };
export function Filters({
  board,
  value,
  apply,
}: {
  board: Board;
  value: typeof defaults;
  apply: (f: typeof defaults) => void;
}) {
  const [f, set] = useState(value);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        apply(f);
      }}
    >
      {(["priority", "assignee", "label", "due"] as const).map((k) => {
        const options =
          k === "priority"
            ? Object.keys(flags)
            : k === "due"
              ? ["overdue", "soon"]
              : k === "label"
                ? board.labels
                : board.team;
        return (
          <label key={k}>
            {k === "due" ? "Due date" : k}
            <select
              value={f[k]}
              onChange={(e) => set({ ...f, [k]: e.target.value })}
            >
              <option value="">All</option>
              {options.map((o) =>
                typeof o === "string" ? (
                  <option key={o} value={o}>
                    {o === "soon" ? "Due within 2 days" : o}
                  </option>
                ) : (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ),
              )}
            </select>
          </label>
        );
      })}
      <div className="row">
        <button type="button" onClick={() => apply(defaults)}>
          Clear filters
        </button>
        <button className="primary">Apply filters</button>
      </div>
    </form>
  );
}
