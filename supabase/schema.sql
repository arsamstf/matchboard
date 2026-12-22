create table public.boards (
 user_id uuid primary key default auth.uid() references auth.users on delete cascade,
 name text not null, team jsonb not null, labels jsonb not null,
 revision integer not null default 1
);
create table public.tasks (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references public.boards on delete cascade,
 title text not null check (length(trim(title)) between 1 and 180),
 description text not null default '',
 status text not null check(status in ('todo','in_progress','in_review','done')),
 priority text not null check(priority in ('low','normal','high')),
 due_date date, assignees uuid[] not null, labels uuid[] not null,
 cover text, activity jsonb not null,
 created_at timestamptz not null default now(),
 unique(user_id,id)
);
create table public.comments (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid(),
 task_id uuid not null, body text not null check(length(trim(body)) between 1 and 3000),
 created_at timestamptz not null default now(),
 foreign key(user_id,task_id) references public.tasks(user_id,id) on delete cascade
);
create index comments_by_task on public.comments(user_id,task_id,created_at);
do $$
declare t text;
begin
 foreach t in array array['boards','tasks','comments'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon, authenticated',t);
 execute format('grant select,insert,update,delete on public.%I to authenticated',t);
 execute format('create policy own_data on public.%I to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()))',t);
 end loop;
end $$;

-- All changes within one user action commit together. Reject stale tabs.
create function public.save_board(board jsonb, changed jsonb, added jsonb, removed uuid[])
returns void language plpgsql security invoker set search_path = public,pg_temp as $$
begin
 if (board->>'revision')::int=0 then
 insert into boards(name,team,labels) values(board->>'name',board->'team',board->'labels');
 else
 update boards set name=board->>'name',team=board->'team',labels=board->'labels',
 revision=revision+1 where user_id=auth.uid() and revision=(board->>'revision')::int;
 if not found then raise exception 'Board changed in another tab. Reload before editing.'; end if;
 end if;
 delete from tasks where user_id=auth.uid() and id=any(removed);
 insert into tasks(id,title,description,status,priority,due_date,assignees,labels,cover,activity,created_at)
 select id,title,description,status,priority,due_date,assignees,labels,cover,activity,created_at
 from jsonb_populate_recordset(null::tasks,changed)
 on conflict(id) do update set title=excluded.title, description=excluded.description,
 status=excluded.status, priority=excluded.priority, due_date=excluded.due_date,
 assignees=excluded.assignees, labels=excluded.labels, cover=excluded.cover, activity=excluded.activity;
 insert into comments(id,task_id,body,created_at)
 select id,task_id,body,created_at from jsonb_populate_recordset(null::comments,added);
end $$;
revoke execute on function public.save_board from public, anon;
grant execute on function public.save_board to authenticated;
