import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
test("Postgres: atomic saves, stale revisions and guest isolation", async () => {
  const db = new PGlite();
  const a = crypto.randomUUID(),
    b = crypto.randomUUID(),
    id = crypto.randomUUID();
  await db.exec(`create role anon;create role authenticated;create schema auth;
create table auth.users(id uuid primary key);
insert into auth.users values ('${a}'),('${b}');
create function auth.uid() returns uuid language sql as $$select current_setting('app.uid')::uuid$$;
grant usage on schema auth to authenticated;`);
  await db.exec(await readFile("supabase/schema.sql", "utf8"));
  const login = (user) =>
    db.exec(`set role authenticated;set app.uid='${user}'`);
  const save = (revision, changed = [], added = [], removed = []) =>
    db.query("select save_board($1,$2,$3,$4)", [
      JSON.stringify({ revision, name: "Board", team: [], labels: [] }),
      JSON.stringify(changed),
      JSON.stringify(added),
      removed,
    ]);
  const task = {
    id,
    title: "Test",
    status: "todo",
    description: "",
    priority: "normal",
    activity: [],
    assignees: [],
    labels: [],
    created_at: new Date(),
  };
  const note = {
    id: crypto.randomUUID(),
    task_id: id,
    body: "Test",
    created_at: new Date(),
  };
  await login(a);
  await save(0, [task], [note]);
  await save(1, [{ ...task, status: "done" }]);
  await assert.rejects(save(1), /another tab/);
  await login(b);
  await save(0);
  for (const table of ["tasks", "comments"])
    assert.equal((await db.query("select * from " + table)).rows.length, 0);
  await assert.rejects(save(1, [task]));
  await assert.rejects(save(1, [], [noteWithNewId()]));
  function noteWithNewId() {
    return { ...note, id: crypto.randomUUID() };
  }
  await save(1, [], [], [id]);
  await login(a);
  assert.equal(
    (await db.query("select status from tasks")).rows[0].status,
    "done",
  );
  assert.equal((await db.query("select * from comments")).rows.length, 1);
  await save(2, [], [], [id]);
  assert.equal((await db.query("select * from comments")).rows.length, 0);
  await db.close();
});
