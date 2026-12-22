import { createClient } from "@supabase/supabase-js";
import assert from "node:assert/strict";
import { seed } from "../src/model.ts";
const guest = async () => {
  const client = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY,
    { auth: { persistSession: false } },
  );
  const { error } = await client.auth.signInAnonymously();
  if (error) throw error;
  return client;
};
const a = await guest(),
  b = await guest();
const { tasks, comments, ...board } = seed();
const { error } = await a.rpc("save_board", {
  board,
  changed: tasks,
  added: comments,
  removed: [],
});
if (error) throw error;
try {
  const { data, error } = await a
    .from("boards")
    .select("name,revision,team,labels,tasks(*,comments(*))")
    .single();
  if (error) throw error;
  assert.equal(data.tasks.length, 12);
  assert.equal(data.tasks.flatMap((t) => t.comments).length, comments.length);
  for (const table of ["boards", "tasks", "comments"]) {
    const check = await b.from(table).select("*");
    assert.deepEqual(check.data, []);
  }
  const update = await b
    .from("tasks")
    .update({ title: "Forbidden" })
    .eq("id", tasks[0].id)
    .select();
  assert.deepEqual(update.data, []);
  const move = await a.rpc("save_board", {
    board: { ...board, revision: 1 },
    changed: [{ ...tasks[0], status: "done" }],
    added: [],
    removed: [],
  });
  if (move.error) throw move.error;
  assert.equal(
    (await a.from("tasks").select("status").eq("id", tasks[0].id).single()).data
      .status,
    "done",
  );
  console.log(
    "Two guests: private reads and writes, board joins and task moves passed",
  );
} finally {
  const cleanup = await a
    .from("boards")
    .delete()
    .eq("user_id", (await a.auth.getUser()).data.user.id);
  if (cleanup.error) throw cleanup.error;
}
