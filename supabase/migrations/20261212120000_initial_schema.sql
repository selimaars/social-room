create type public.client_status as enum ('active', 'paused', 'completed');
create type public.task_status as enum ('todo', 'in_progress', 'review', 'done');
create type public.task_priority as enum ('low', 'medium', 'high');
create type public.content_format as enum ('reels', 'story', 'post', 'carousel', 'video');
create type public.content_status as enum (
  'idea',
  'in_progress',
  'review',
  'ready',
  'published'
);
create type public.idea_category as enum (
  'reels',
  'stories',
  'carousel',
  'post',
  'advertising'
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  niche text,
  description text,
  social_network text,
  account_url text,
  contact_name text,
  contact_info text,
  start_date date,
  status public.client_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint clients_id_owner_unique unique (id, owner_id)
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  client_id uuid,
  title text not null,
  description text,
  status public.task_status not null default 'todo',
  priority public.task_priority not null default 'medium',
  position integer not null default 0 check (position >= 0),
  deadline timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tasks_client_owner_fkey
    foreign key (client_id, owner_id)
    references public.clients (id, owner_id)
    on delete cascade
);

create table public.content_posts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  client_id uuid,
  title text not null,
  text text,
  social_network text not null,
  format public.content_format not null,
  status public.content_status not null default 'idea',
  scheduled_at timestamptz,
  materials_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_posts_id_owner_unique unique (id, owner_id),
  constraint content_posts_client_owner_fkey
    foreign key (client_id, owner_id)
    references public.clients (id, owner_id)
    on delete cascade
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  client_id uuid not null,
  period_start date not null,
  period_end date not null,
  followers integer not null check (followers >= 0),
  reach integer not null check (reach >= 0),
  views integer not null check (views >= 0),
  likes integer not null check (likes >= 0),
  comments integer not null check (comments >= 0),
  saves integer not null check (saves >= 0),
  profile_visits integer not null check (profile_visits >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reports_period_order check (period_end >= period_start),
  constraint reports_client_owner_fkey
    foreign key (client_id, owner_id)
    references public.clients (id, owner_id)
    on delete cascade,
  constraint reports_owner_client_period_unique
    unique (owner_id, client_id, period_start, period_end)
);

create table public.ideas (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  client_id uuid references public.clients (id) on delete set null,
  content_post_id uuid references public.content_posts (id) on delete set null,
  title text not null,
  description text,
  category public.idea_category not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index clients_owner_name_idx on public.clients (owner_id, name);
create index clients_owner_status_idx on public.clients (owner_id, status);
create index tasks_owner_status_position_idx
  on public.tasks (owner_id, status, position);
create index tasks_owner_deadline_idx on public.tasks (owner_id, deadline);
create index tasks_client_owner_idx
  on public.tasks (client_id, owner_id)
  where client_id is not null;
create index content_posts_owner_scheduled_idx
  on public.content_posts (owner_id, scheduled_at);
create index content_posts_owner_status_idx
  on public.content_posts (owner_id, status);
create index content_posts_client_owner_idx
  on public.content_posts (client_id, owner_id)
  where client_id is not null;
create index reports_client_owner_idx
  on public.reports (client_id, owner_id);
create index ideas_owner_category_updated_idx
  on public.ideas (owner_id, category, updated_at desc);
create index ideas_client_owner_idx
  on public.ideas (client_id, owner_id)
  where client_id is not null;
create index ideas_content_post_id_idx
  on public.ideas (content_post_id)
  where content_post_id is not null;

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger clients_set_updated_at
before update on public.clients
for each row execute function public.set_updated_at();

create trigger tasks_set_updated_at
before update on public.tasks
for each row execute function public.set_updated_at();

create trigger content_posts_set_updated_at
before update on public.content_posts
for each row execute function public.set_updated_at();

create trigger reports_set_updated_at
before update on public.reports
for each row execute function public.set_updated_at();

create trigger ideas_set_updated_at
before update on public.ideas
for each row execute function public.set_updated_at();

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.tasks enable row level security;
alter table public.content_posts enable row level security;
alter table public.reports enable row level security;
alter table public.ideas enable row level security;

create policy "profiles_select_own"
on public.profiles
for select to authenticated
using (id = (select auth.uid()));

create policy "profiles_insert_own"
on public.profiles
for insert to authenticated
with check (id = (select auth.uid()));

create policy "profiles_update_own"
on public.profiles
for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

create policy "clients_owner_all"
on public.clients
for all to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));

create policy "tasks_owner_and_client_all"
on public.tasks
for all to authenticated
using (
  owner_id = (select auth.uid())
  and (
    client_id is null
    or exists (
      select 1
      from public.clients as client
      where client.id = tasks.client_id
        and client.owner_id = (select auth.uid())
    )
  )
)
with check (
  owner_id = (select auth.uid())
  and (
    client_id is null
    or exists (
      select 1
      from public.clients as client
      where client.id = tasks.client_id
        and client.owner_id = (select auth.uid())
    )
  )
);

create policy "content_posts_owner_and_client_all"
on public.content_posts
for all to authenticated
using (
  owner_id = (select auth.uid())
  and (
    client_id is null
    or exists (
      select 1
      from public.clients as client
      where client.id = content_posts.client_id
        and client.owner_id = (select auth.uid())
    )
  )
)
with check (
  owner_id = (select auth.uid())
  and (
    client_id is null
    or exists (
      select 1
      from public.clients as client
      where client.id = content_posts.client_id
        and client.owner_id = (select auth.uid())
    )
  )
);

create policy "reports_owner_and_client_all"
on public.reports
for all to authenticated
using (
  owner_id = (select auth.uid())
  and exists (
    select 1
    from public.clients as client
    where client.id = reports.client_id
      and client.owner_id = (select auth.uid())
  )
)
with check (
  owner_id = (select auth.uid())
  and exists (
    select 1
    from public.clients as client
    where client.id = reports.client_id
      and client.owner_id = (select auth.uid())
  )
);

create policy "ideas_owner_and_links_all"
on public.ideas
for all to authenticated
using (
  owner_id = (select auth.uid())
  and (
    client_id is null
    or exists (
      select 1
      from public.clients as client
      where client.id = ideas.client_id
        and client.owner_id = (select auth.uid())
    )
  )
  and (
    content_post_id is null
    or exists (
      select 1
      from public.content_posts as content_post
      where content_post.id = ideas.content_post_id
        and content_post.owner_id = (select auth.uid())
    )
  )
)
with check (
  owner_id = (select auth.uid())
  and (
    client_id is null
    or exists (
      select 1
      from public.clients as client
      where client.id = ideas.client_id
        and client.owner_id = (select auth.uid())
    )
  )
  and (
    content_post_id is null
    or exists (
      select 1
      from public.content_posts as content_post
      where content_post.id = ideas.content_post_id
        and content_post.owner_id = (select auth.uid())
    )
  )
);

revoke all on public.profiles, public.clients, public.tasks,
  public.content_posts, public.reports, public.ideas
from anon, public;

grant select, insert, update, delete on public.profiles, public.clients,
  public.tasks, public.content_posts, public.reports, public.ideas
to authenticated;

grant all on public.profiles, public.clients, public.tasks,
  public.content_posts, public.reports, public.ideas
to service_role;
