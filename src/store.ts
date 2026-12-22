import { type Board, seed } from "./model";

const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key } = import.meta.env;
const connection =
  url && key
    ? import("@supabase/supabase-js").then(({ createClient }) =>
        createClient(url, key),
      )
    : null;
const localKey = "matchboard-v1";
export const cloud = !!connection;
export async function save(next: Board, previous?: Board) {
  const { tasks, comments, ...board } = next;
  const result = { ...next, revision: next.revision + 1 };
  const db = await connection;
  if (db) {
    const { error } = await db.rpc("save_board", {
      board,
      changed: tasks.filter((t) => !previous?.tasks.includes(t)),
      added: comments.filter((c) => !previous?.comments.includes(c)),
      removed:
        previous?.tasks
          .filter((t) => !tasks.some((n) => n.id === t.id))
          .map((t) => t.id) ?? [],
    });
    if (error) throw error;
  } else localStorage.setItem(localKey, JSON.stringify(result));
  return result;
}
export async function load(): Promise<Board> {
  const db = await connection;
  if (!db) {
    if (url || key) throw Error("Both Supabase settings are required.");
    const local = localStorage.getItem(localKey);
    return local ? JSON.parse(local) : save(seed());
  }
  const session = await db.auth.getSession();
  if (session.error) throw session.error;
  if (!session.data.session) {
    const { error } = await db.auth.signInAnonymously();
    if (error) throw error;
  }
  const { data, error } = await db
    .from("boards")
    .select("name,revision,team,labels,tasks(*,comments(*))")
    .maybeSingle();
  if (error) throw error;
  if (!data) return save(seed());
  const comments = data.tasks
    .flatMap((t) => t.comments)
    .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
  const tasks = data.tasks
    .map(({ comments, ...task }) => task)
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  return { ...data, tasks, comments } as Board;
}
