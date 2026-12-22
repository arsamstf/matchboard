export const states = {
  todo: "To Do",
  in_progress: "In Progress",
  in_review: "In Review",
  done: "Done",
};
export type Status = keyof typeof states;
export const columns = Object.keys(states) as Status[];
export const flags = { high: "#ff6868", normal: "#ffb54b", low: "#5dabff" };
export const colors = [
  "#67efb3",
  "#89c5ff",
  "#d7a2ff",
  "#ffc877",
  "#ff939c",
  "#89e2ed",
];
export type Item = { id: string; name: string; color: string; photo?: number };
export type Event = { body: string; created_at: string };
export type Task = {
  id: string;
  title: string;
  description: string;
  status: Status;
  priority: keyof typeof flags;
  due_date: string | null;
  assignees: string[];
  labels: string[];
  activity: Event[];
  cover: string | null;
  created_at: string;
};
export type Board = {
  name: string;
  revision: number;
  team: Item[];
  labels: Item[];
  tasks: Task[];
  comments: (Event & { id: string; task_id: string })[];
};
export const id = () => crypto.randomUUID();
export const now = () => new Date().toISOString();
export function date(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function urgency(t: Task) {
  if (!t.due_date || t.status === "done") return "";
  return t.due_date < date() ? "overdue" : t.due_date <= date(2) ? "soon" : "";
}
export function blank(status: Status): Task {
  return {
    id: id(),
    title: "",
    description: "",
    status,
    priority: "normal",
    due_date: null,
    assignees: [],
    labels: [],
    cover: null,
    activity: [],
    created_at: now(),
  };
}
export function change(board: Board, t: Task): Board {
  const old = board.tasks.find((x) => x.id === t.id);
  const changes: string[] = [];
  if (!old) changes.push("Created task in " + states[t.status]);
  else {
    if (t.status !== old.status)
      changes.push(
        "Moved from " + states[old.status] + " → " + states[t.status],
      );
    if (old.title !== t.title)
      changes.push("Renamed “" + old.title + "” to “" + t.title + "”");
    if (old.description !== t.description) changes.push("Edited description");
    if (old.priority !== t.priority)
      changes.push("Changed priority to " + t.priority);
    if (old.due_date !== t.due_date)
      changes.push(
        t.due_date ? "Due date set to " + t.due_date : "Removed due date",
      );
    if (old.cover !== t.cover) changes.push("Updated cover");
    for (const key of ["assignees", "labels"] as const) {
      const list = key === "labels" ? board.labels : board.team;
      for (const item of list) {
        const has = t[key].includes(item.id);
        if (has !== old[key].includes(item.id))
          changes.push(
            (key === "labels"
              ? has
                ? "Added label "
                : "Removed label "
              : has
                ? "Assigned "
                : "Unassigned ") + item.name,
          );
      }
    }
  }
  const next = {
    ...t,
    activity: [
      ...(old?.activity ?? []),
      ...changes.map((body) => ({ body, created_at: now() })),
    ],
  };
  return {
    ...board,
    tasks: old
      ? board.tasks.map((x) => (x.id === t.id ? next : x))
      : [next, ...board.tasks],
  };
}
export function seed(): Board {
  const team = ["Leo Costa", "Maya Chen", "Owen Reid", "Emma Ford"].map(
    (name, i) => ({
      name,
      id: id(),
      photo: [32, 44, 11, 68][i],
      color: colors[i],
    }),
  );
  const labels = [
    "Operations",
    "Logistics",
    "Ticketing",
    "Marketing",
    "Broadcast",
    "Security",
    "Matchday",
    "Facilities",
    "Hospitality",
    "Fixture",
    "Staffing",
    "Comms",
  ].map((name, i) => ({
    name,
    id: id(),
    color: colors[[0, 1, 2, 2, 0, 1, 0, 1, 2, 0, 1, 2][i]],
  }));
  const tasks = [
    [
      "Prepare stadium for matchday",
      "Set up the pitch, dugouts and signage before kick-off.",
      "Check both goals after training.",
      "Ground crew arrives at 8 am.",
    ],
    [
      "Coordinate team travel",
      "Confirm transport and hotel bookings for players and staff.",
      "Coach pickup is at the east gate.",
    ],
    [
      "Finalize ticket allocation",
      "Release remaining seats and update the ticketing system.",
    ],
    [
      "Publish matchday content",
      "Schedule pre-match posts across club channels.",
      "Lineups go live an hour before kick-off.",
      "Use the home kit photo.",
    ],
    [
      "Set up broadcast zones",
      "Check camera positions, power and the interview area.",
      "Camera two needs a longer cable.",
    ],
    [
      "Confirm event security plan",
      "Review staffing and access control with the security team.",
    ],
    [
      "Approve matchday kit setup",
      "Check shirts, squad numbers and equipment for both teams.",
      "Spare shirts are ready.",
      "Keeper kit still needs approval.",
    ],
    [
      "Review fan zone setup",
      "Check the layout and sponsor stands before sign-off.",
      "Leave a clear path to gate C.",
    ],
    [
      "Approve VIP hospitality plan",
      "Review the guest list and catering arrangements.",
    ],
    [
      "Confirm matchday schedule",
      "Share final timings with all operations leads.",
      "Kick-off confirmed.",
      "Calendar invitations sent.",
    ],
    [
      "Allocate matchday staff",
      "Confirm shifts and access passes for all event staff.",
      "All shifts covered.",
    ],
    [
      "Send matchday briefing",
      "Send the final briefing to team leads and partners.",
      "Sent to the club list.",
    ],
  ];
  const rows = tasks.map(([title, description], i): Task => {
    const created_at = new Date(Date.now() - (24 + i) * 3600000).toISOString();
    return {
      ...blank(columns[Math.floor(i / 3)]),
      title,
      description,
      created_at,
      activity: [{ body: "Created task", created_at }],
      priority: (
        [
          "high",
          "normal",
          "low",
          "normal",
          "high",
          "normal",
          "normal",
          "low",
          "normal",
          "low",
          "normal",
          "low",
        ] as const
      )[i],
      due_date: date([-1, 3, 5, 1, -2, 4, 2, 5, 6, -3, -3, -4][i]),
      cover: i === 0 ? "stadium" : i === 6 ? "kit" : null,
      assignees: [
        team[[0, 1, 2, 3, 0, 2, 1, 0, 3, 2, 1, 0][i]].id,
        ...(i === 3 || i === 10 ? [team[2].id] : []),
      ],
      labels: [labels[i].id],
    };
  });
  return {
    name: "Matchday operations",
    revision: 0,
    team,
    labels,
    tasks: rows,
    comments: tasks.flatMap((row, i) =>
      row
        .slice(2)
        .map((body, j) => ({
          id: id(),
          body,
          task_id: rows[i].id,
          created_at: new Date(
            Date.now() - (i + 2 - j) * 3600000,
          ).toISOString(),
        })),
    ),
  };
}
