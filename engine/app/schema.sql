create extension if not exists vector;
create extension if not exists unaccent;

create table if not exists users (
  id serial primary key, email text unique not null, name text not null,
  role text not null check (role in ('technician','manager')), password text not null,
  lang text not null default 'fr', created_at timestamptz not null default now());
create table if not exists sessions (
  token_hash text primary key, user_id int not null references users on delete cascade, expires_at timestamptz not null);

create table if not exists machines (
  id serial primary key, name text not null, model text not null, serial text not null unique, location text not null,
  status text not null default 'running' check (status in ('running','watch','stopped')),
  criticality int not null default 2 check (criticality between 1 and 3),
  image text, token text not null unique, commissioned date, created_at timestamptz not null default now());

create table if not exists documents (
  id serial primary key, model text not null, title text not null, lang text not null, revision text not null default 'A',
  filename text not null, sha256 text not null, pages int not null default 0, ocr_pages int not null default 0,
  status text not null default 'processing' check (status in ('processing','ready','failed')), error text,
  superseded_by int references documents on delete set null, uploaded_by int references users on delete set null,
  created_at timestamptz not null default now());

create table if not exists sections (
  id serial primary key, document_id int not null references documents on delete cascade,
  no text, title text not null, page int not null, ord int not null, embedding vector(384));
create table if not exists chunks (
  id serial primary key, document_id int not null references documents on delete cascade,
  section_id int not null references sections on delete cascade,
  kind text not null check (kind in ('paragraph','step','danger','warning','notice','fault','row')),
  ord int not null, page int not null, bbox real[] not null, text text not null, data jsonb,
  code text, embedding vector(384), tsv tsvector);
create index if not exists chunks_tsv on chunks using gin(tsv);
create index if not exists chunks_doc on chunks(document_id, ord);
create index if not exists chunks_code on chunks(code);

create table if not exists notes (
  id serial primary key, model text not null, title text not null, symptom text not null, fix text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  author_id int references users on delete set null, reviewer_id int references users on delete set null,
  work_order_id int, review_comment text, embedding vector(384), created_at timestamptz not null default now(), reviewed_at timestamptz);

create table if not exists questions (
  id serial primary key, machine_id int not null references machines on delete cascade, user_id int references users on delete set null,
  text text not null, lang text not null, outcome text not null check (outcome in ('fault','procedure','info','none')),
  score real not null default 0, answer jsonb not null, feedback smallint, escalated boolean not null default false,
  resolved_note_id int references notes on delete set null, ms int, created_at timestamptz not null default now());

create table if not exists work_orders (
  id serial primary key, machine_id int not null references machines on delete cascade, question_id int references questions on delete set null,
  title text not null, fault_code text, priority int not null default 2 check (priority between 1 and 3),
  status text not null default 'open' check (status in ('open','in_progress','done')),
  assignee_id int references users on delete set null, created_by int references users on delete set null,
  opened_at timestamptz not null default now(), started_at timestamptz, done_at timestamptz,
  cause text, resolution text, parts text);
create table if not exists work_steps (
  id serial primary key, work_order_id int not null references work_orders on delete cascade, ord int not null,
  phase text not null check (phase in ('lockout','repair')), text text not null,
  document_id int references documents on delete set null, page int, bbox real[],
  note text, done_by int references users on delete set null, done_at timestamptz);

create table if not exists audit (
  id bigserial primary key, user_id int references users on delete set null, action text not null, detail text, created_at timestamptz not null default now());
create table if not exists quality (id serial primary key, result jsonb not null, created_at timestamptz not null default now());
