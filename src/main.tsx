import { createRoot } from "react-dom/client";
import { useEffect, useRef, useState } from "react";
import {
  DndContext,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  DragOverlay,
  pointerWithin,
} from "@dnd-kit/core";
import {
  Grid2x2,
  Users,
  Tag,
  Search,
  ChevronDown,
  ClipboardList,
  CircleCheck,
  CircleAlert,
  SlidersHorizontal,
  Plus,
  Trash2,
  X,
  Check,
} from "lucide-react";
import {
  states,
  columns,
  blank,
  change,
  urgency,
  type Board,
  type Task,
  type Status,
} from "./model";
import { cloud, load, save } from "./store";
import { Avatar, Card, Lane } from "./Card";
import { Dialog, Directory, Editor, Filters, defaults } from "./Panels";
import "@fontsource-variable/dm-sans/index.css";
import "./style.css";
const message = (err: unknown) =>
  err && typeof err === "object" && "message" in err
    ? String(err.message)
    : "Could not reach the board. Please retry.";
function App() {
  const [data, setData] = useState<Board>(),
    [error, fail] = useState("");
  const start = () => {
    fail("");
    load()
      .then(setData)
      .catch((e) => fail(message(e)));
  };
  useEffect(start, []);
  if (!data)
    return (
      <div className="loading">
        <img width="50" src="/mark.svg" alt="Matchboard" />
        {error ? (
          <>
            <p role="alert">{error}</p>
            <button className="primary" onClick={start}>
              Retry
            </button>
          </>
        ) : (
          "Loading board…"
        )}
      </div>
    );
  return <Workspace board={data} update={setData} />;
}
function Workspace({
  board,
  update,
}: {
  board: Board;
  update: (b: Board) => void;
}) {
  const [panel, show] = useState(""),
    [task, select] = useState<Task>(),
    [drag, setDrag] = useState<Task>();
  const [query, search] = useState(""),
    [filters, filter] = useState(defaults),
    [error, fail] = useState(""),
    [busy, lock] = useState(false);
  const [, tick] = useState(0);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!panel && e.key === "/" && e.target !== ref.current) {
        e.preventDefault();
        ref.current?.focus();
      }
    };
    window.addEventListener("keydown", key);
    const timer = setInterval(() => tick(Date.now()), 60000);
    return () => {
      window.removeEventListener("keydown", key);
      clearInterval(timer);
    };
  }, [panel]);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 220, tolerance: 8 },
    }),
  );
  const close = () => {
    if (!busy) {
      show("");
      fail("");
    }
  };
  const clear = () => {
    filter(defaults);
    search("");
  };
  async function commit(next: Board, stay = false) {
    if (busy) return false;
    lock(true);
    fail("");
    try {
      update(await save(next, board));
      if (!stay) {
        show("");
        if (panel === "New task") clear();
      }
      return true;
    } catch (e) {
      fail(message(e));
      return false;
    } finally {
      lock(false);
    }
  }
  const edit = (t: Task, p = "Task details") => {
    select(t);
    show(p);
  };
  const add = (s: Status = "todo") => edit(blank(s), "New task");
  const move = (t: Task, s: Status) => {
    if (t.status !== s) commit(change(board, { ...t, status: s }));
    else close();
  };
  const { tasks, team } = board;
  const visible = tasks.filter(
    (t) =>
      t.title.toLowerCase().includes(query.trim().toLowerCase()) &&
      (!filters.priority || filters.priority === t.priority) &&
      (!filters.label || t.labels.includes(filters.label)) &&
      (!filters.assignee || t.assignees.includes(filters.assignee)) &&
      (!filters.due || filters.due === urgency(t)),
  );
  const num = Object.values(filters).filter(Boolean).length;
  return (
    <>
      <header>
        <nav>
          <div className="brand">
            <img src="/mark.svg" alt="" />
            Matchboard
          </div>
          <button className="active" onClick={clear}>
            <Grid2x2 />
            Board
          </button>
          <button onClick={() => show("Team")}>
            <Users />
            Team
          </button>
          <button onClick={() => show("Labels")}>
            <Tag />
            Labels
          </button>
          <label className="search">
            <Search />
            <input
              type="search"
              ref={ref}
              aria-label="Search tasks"
              placeholder="Search tasks…"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            <kbd>/</kbd>
          </label>
          <button className="guest" onClick={() => show("Guest session")}>
            <span>⚽</span>
            <b>Guest</b>
            <ChevronDown size={15} />
          </button>
        </nav>
      </header>
      <main>
        <div className="toolbar">
          <div>
            <button className="title" onClick={() => show("Rename board")}>
              <h1>{board.name}</h1>
              <ChevronDown />
            </button>
            <div className="stats">
              <span>
                <ClipboardList />
                {tasks.length} {tasks.length === 1 ? "task" : "tasks"}
              </span>
              <span>
                <CircleCheck />
                {tasks.filter((t) => t.status === "done").length} completed
              </span>
              <span>
                <CircleAlert />
                {tasks.filter((t) => urgency(t) === "overdue").length} overdue
              </span>
            </div>
          </div>
          <div className="actions">
            <button
              className="stack"
              aria-label="Manage team"
              onClick={() => show("Team")}
            >
              {team.slice(0, 4).map((m) => (
                <Avatar item={m} key={m.id} />
              ))}
              <span className="avatar">
                {team.length > 4 ? "+" + (team.length - 4) : <Plus />}
              </span>
            </button>
            <button className="secondary" onClick={() => show("Filters")}>
              <SlidersHorizontal />
              Filters{num ? " (" + num + ")" : ""}
            </button>
            <button className="primary" onClick={() => add()}>
              <Plus />
              New task
            </button>
          </div>
        </div>
        {(query || num > 0) && (
          <div className="results">
            {visible.length
              ? visible.length +
                (visible.length === 1 ? " matching task" : " matching tasks")
              : "No matching tasks"}
            <button onClick={clear}>
              <X />
              Clear all
            </button>
          </div>
        )}
        {!panel && error && (
          <div role="alert">
            {error} <button onClick={() => location.reload()}>Reload</button>
          </div>
        )}
        {busy && (
          <span className="saving" role="status">
            Saving…
          </span>
        )}
        <DndContext
          sensors={sensors}
          collisionDetection={pointerWithin}
          onDragStart={(e) => setDrag(tasks.find((t) => t.id === e.active.id))}
          onDragCancel={() => setDrag(undefined)}
          onDragEnd={(e) => {
            setDrag(undefined);
            if (e.over && drag) move(drag, e.over.id as Status);
          }}
        >
          <div className="board">
            {columns.map((s) => {
              const items = visible.filter((t) => t.status === s);
              return (
                <Lane
                  key={s}
                  status={s}
                  count={items.length}
                  add={() => add(s)}
                >
                  {items.map((t) => (
                    <Card
                      key={t.id}
                      board={board}
                      t={t}
                      open={() => edit(t)}
                      menu={() => edit(t, "Task actions")}
                    />
                  ))}
                </Lane>
              );
            })}
          </div>
          <DragOverlay dropAnimation={null}>
            {drag && <div className="floating">{drag.title}</div>}
          </DragOverlay>
        </DndContext>
      </main>
      {panel && (
        <Dialog
          key={panel}
          title={panel}
          error={error}
          close={close}
          busy={busy}
        >
          {(panel === "Team" || panel === "Labels") && (
            <Directory
              board={board}
              kind={panel === "Team" ? "team" : "labels"}
              commit={commit}
            />
          )}
          {panel === "Filters" && (
            <Filters
              board={board}
              value={filters}
              apply={(f) => {
                filter(f);
                close();
              }}
            />
          )}
          {panel === "Guest session" && (
            <>
              <p>
                {cloud
                  ? "Signed in anonymously with Supabase. This board belongs to your browser session. Clearing site data will remove access."
                  : "Local preview. Changes are saved only in this browser."}
              </p>
              <p>
                Team members are assignees on your private board. Adding someone
                doesn’t grant them access.
              </p>
            </>
          )}
          {panel === "Rename board" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const name = String(
                  new FormData(e.currentTarget).get("name"),
                ).trim();
                if (name) commit({ ...board, name });
              }}
            >
              <input
                aria-label="Board name"
                autoFocus
                name="name"
                required
                maxLength={55}
                defaultValue={board.name}
              />
              <button className="primary">Rename</button>
            </form>
          )}
          {task && (panel === "Task details" || panel === "New task") && (
            <Editor
              board={board}
              initial={task}
              commit={commit}
              remove={() => show("Delete task?")}
            />
          )}
          {task && panel === "Task actions" && (
            <div className="menu">
              <button onClick={() => edit(task)}>Edit task</button>
              <small>Move to</small>
              {columns.map((s) => (
                <button key={s} onClick={() => move(task, s)}>
                  {states[s]}
                  {task.status === s && <Check />}
                </button>
              ))}
              <button className="danger" onClick={() => show("Delete task?")}>
                <Trash2 />
                Delete task
              </button>
            </div>
          )}
          {task && panel === "Delete task?" && (
            <>
              <p>
                “{task.title}” and its comments will be permanently deleted.
              </p>
              <div className="row">
                <button onClick={close}>Cancel</button>
                <button
                  className="danger"
                  onClick={() =>
                    commit({
                      ...board,
                      tasks: tasks.filter((t) => t.id !== task.id),
                      comments: board.comments.filter(
                        (c) => c.task_id !== task.id,
                      ),
                    })
                  }
                >
                  Delete task
                </button>
              </div>
            </>
          )}
        </Dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
