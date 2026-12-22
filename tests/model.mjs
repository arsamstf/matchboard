import test from "node:test";
import assert from "node:assert/strict";
test("initial assignments and labels are logged once, then removals are tracked", () => {
  const board = seed();
  const task = {
    ...blank("todo"),
    title: "Check access",
    assignees: board.team.slice(0, 2).map((m) => m.id),
    labels: [board.labels[0].id],
  };
  const created = change(board, task);
  const saved = change(created, { ...task, description: "Updated" });
  const cleared = change(saved, {
    ...saved.tasks[0],
    assignees: [],
    labels: [],
  });
  assert.deepEqual(
    cleared.tasks[0].activity.map((e) => e.body),
    [
      "Created task in To Do",
      "Assigned " + board.team[0].name,
      "Assigned " + board.team[1].name,
      "Added label " + board.labels[0].name,
      "Edited description",
      "Unassigned " + board.team[0].name,
      "Unassigned " + board.team[1].name,
      "Removed label " + board.labels[0].name,
    ],
  );
});
import { date, seed, change, urgency, blank } from "../src/model.ts";
test("due date boundaries and completed tasks", () => {
  const task = blank("todo");
  assert.equal(urgency(task), "");
  for (const [offset, expected] of [
    [-1, "overdue"],
    [0, "soon"],
    [2, "soon"],
    [3, ""],
  ]) {
    task.due_date = date(offset);
    assert.equal(urgency(task), expected);
    assert.equal(urgency({ ...task, status: "done" }), "");
  }
});
test("multi-assignment and history preserve unrelated tasks", () => {
  const b = seed();
  const t = blank("todo");
  const created = change(b, t);
  const next = change(created, {
    ...t,
    title: "Game",
    status: "in_review",
    assignees: b.team.map((m) => m.id),
    labels: b.labels.slice(0, 2).map((l) => l.id),
  });
  assert.equal(next.tasks[1], b.tasks[0]);
  assert.equal(created.tasks[0].activity.length, 1);
  const log = next.tasks[0].activity.map((e) => e.body);
  assert.ok(log.includes("Moved from To Do → In Review"));
  assert.equal(log.filter((s) => s.startsWith("Assigned ")).length, 4);
  assert.equal(log.filter((s) => s.startsWith("Added label")).length, 2);
});
test("fresh guests never share seed identifiers", () => {
  const a = seed(),
    b = seed();
  for (const key of ["tasks", "team", "labels", "comments"])
    assert.ok(
      a[key].every((row) => !b[key].some((other) => other.id === row.id)),
    );
});
