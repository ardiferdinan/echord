create table if not exists songs (
  id serial primary key,
  slug text unique not null,
  title text not null,
  artist text,
  category text not null default 'rohani',
  original_key text,
  bpm int,
  content text not null, -- ChordPro: {start_of_verse: Verse 1} ... [G]lyrics
  created_at timestamptz not null default now()
);

-- public submissions wait for review, only 'published' songs are listed
alter table songs add column if not exists status text not null default 'published';
alter table songs add column if not exists submitted_by text;
-- page a song was imported from (scripts/import.mts); unique so re-runs skip it
alter table songs add column if not exists source_url text unique;
-- metadata from iTunes Search / Deezer (scripts/enrich.mts); enriched_at set even when nothing matched
alter table songs add column if not exists album text;
alter table songs add column if not exists release_year int;
alter table songs add column if not exists artwork_url text;
alter table songs add column if not exists preview_url text;
alter table songs add column if not exists apple_url text;
alter table songs add column if not exists enriched_at timestamptz;
-- fallback when iTunes has no match: Deezer track (embed player; its preview links expire)
alter table songs add column if not exists deezer_id bigint;

-- music genre (lib/genres.ts, filled by scripts/genre.mts; new songs get one on insert)
alter table songs add column if not exists genre text;
create index if not exists songs_genre on songs (genre);

-- another source's chords for the same song (e.g. PsalmNote next to JRChord): status 'version', hidden from lists
alter table songs add column if not exists version_of int references songs(id) on delete cascade;
create index if not exists songs_version_of on songs (version_of);

-- shared setlist snapshots; token lets the creator update the same link
create table if not exists shared_setlists (
  id text primary key,
  token text not null,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- accounts (lib/users.ts creates these on first login too); only the super admin creates accounts
create table if not exists users (
  id serial primary key,
  username text unique not null,
  email text unique,
  password_hash text not null, -- scrypt$salt$hash
  role text not null default 'member', -- 'superadmin' | 'member'
  created_at timestamptz not null default now()
);
-- each account's setlists, synced from the browser (components/SetlistSync.tsx)
create table if not exists user_setlists (
  user_id int primary key references users(id) on delete cascade,
  data jsonb not null default '[]',
  updated_at timestamptz not null default now()
);

-- each account's Echord Learn progress (components/LearnSync.tsx); also created on first use (lib/users.ts)
create table if not exists user_learn (
  user_id int primary key references users(id) on delete cascade,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

-- forgotten password links (lib/reset.ts): sha256 of the token, one-time, 30 minutes
create table if not exists password_resets (
  token_hash text primary key, user_id int not null references users(id) on delete cascade,
  created_at timestamptz not null default now(), expires_at timestamptz not null);

-- artist photos from Deezer (scripts/artist-photos.mts); url null = checked, no match
create table if not exists artist_photos (artist text primary key, url text, checked_at timestamptz not null default now());
