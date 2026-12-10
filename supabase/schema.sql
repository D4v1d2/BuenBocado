-- BuenBocado: esquema base para Supabase/PostgreSQL.
-- Ejecutar una vez en Supabase Dashboard > SQL Editor.
-- El catálogo ficticio de src/lib/places.js no se importa aquí.

begin;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- Perfiles: solo datos públicos; los roles viven en un esquema privado.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Comensal' check (char_length(display_name) between 1 and 80),
  avatar_url text check (avatar_url is null or char_length(avatar_url) <= 2048),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists private.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('moderator', 'admin')),
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);
alter table private.user_roles enable row level security;
revoke all on private.user_roles from public, anon, authenticated;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.user_roles where user_id = (select auth.uid()));
$$;
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from private.user_roles
    where user_id = (select auth.uid()) and role = 'admin'
  );
$$;
revoke all on function public.is_staff() from public;
revoke all on function public.is_admin() from public;
grant execute on function public.is_staff() to anon, authenticated;
grant execute on function public.is_admin() to authenticated;

create or replace function private.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function private.create_profile_for_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  requested_name text;
begin
  requested_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Comensal'
  );
  insert into public.profiles (id, display_name)
  values (new.id, left(requested_name, 80))
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists auth_user_profile_created on auth.users;
create trigger auth_user_profile_created after insert on auth.users
for each row execute function private.create_profile_for_new_user();

-- Categorías del catálogo (los registros iniciales corresponden a la interfaz actual).
create table if not exists public.place_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(trim(name)) between 1 and 60),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  symbol text not null default '🍽️' check (char_length(symbol) <= 12),
  color text not null default 'sage' check (color ~ '^[a-z0-9-]{1,30}$'),
  description text not null default '' check (char_length(description) <= 160),
  sort_order smallint not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
insert into public.place_categories (name, slug, symbol, color, description, sort_order) values
  ('Tacos', 'tacos', '🌮', 'peach', 'Siempre se antojan', 10),
  ('Comida casera', 'comida-casera', '🍲', 'sage', 'Como en casa', 20),
  ('Mariscos', 'mariscos', '🍤', 'sky', 'Sabor a costa', 30),
  ('Café y postres', 'cafe-y-postres', '☕', 'sand', 'Una pausa deliciosa', 40),
  ('Antojitos', 'antojitos', '🫓', 'lavender', 'Nuestros clásicos', 50)
on conflict (slug) do nothing;

-- Establecimientos publicados; solo el personal puede aprobar contenido.
create table if not exists public.places (
  id uuid primary key default gen_random_uuid(),
  submitted_by uuid references auth.users(id) on delete set null,
  source_recommendation_id uuid unique,
  category_id uuid not null references public.place_categories(id) on delete restrict,
  name text not null check (char_length(trim(name)) between 2 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text not null default '' check (char_length(description) <= 3000),
  specialty text check (specialty is null or char_length(specialty) <= 300),
  tip text check (tip is null or char_length(tip) <= 1000),
  neighborhood text not null check (char_length(trim(neighborhood)) between 1 and 100),
  address text check (address is null or char_length(address) <= 300),
  phone text check (phone is null or char_length(phone) <= 40),
  website_url text check (website_url is null or (char_length(website_url) <= 2048 and website_url ~* '^https?://')),
  city text not null default 'Villahermosa' check (char_length(city) between 1 and 100),
  state text not null default 'Tabasco' check (char_length(state) between 1 and 100),
  country_code char(2) not null default 'MX',
  latitude double precision check (latitude is null or latitude between -90 and 90),
  longitude double precision check (longitude is null or longitude between -180 and 180),
  price_level smallint check (price_level is null or price_level between 1 and 3),
  price_min_mxn integer check (price_min_mxn is null or price_min_mxn >= 0),
  price_max_mxn integer check (price_max_mxn is null or price_max_mxn >= 0),
  hours_text text check (hours_text is null or char_length(hours_text) <= 500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'archived')),
  is_active boolean not null default true,
  approved_at timestamptz,
  approved_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (price_min_mxn is null or price_max_mxn is null or price_min_mxn <= price_max_mxn),
  check ((latitude is null) = (longitude is null))
);
create index if not exists places_public_browse_idx
  on public.places (category_id, city, neighborhood)
  where status = 'approved' and is_active;
create index if not exists places_name_search_idx
  on public.places using gin (to_tsvector('simple', name || ' ' || coalesce(description, '')));
create index if not exists places_submitter_idx on public.places (submitted_by);

-- Horarios normalizados: hasta dos turnos por día; 0 = domingo.
create table if not exists public.place_opening_hours (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places(id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  shift smallint not null default 1 check (shift between 1 and 2),
  opens_at time,
  closes_at time,
  is_closed boolean not null default false,
  note text check (note is null or char_length(note) <= 160),
  unique (place_id, day_of_week, shift),
  check ((is_closed and opens_at is null and closes_at is null)
    or (not is_closed and opens_at is not null and closes_at is not null and opens_at <> closes_at))
);

-- Negocios propuestos por usuarios: primero quedan pendientes de moderación.
create table if not exists public.recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid not null references public.place_categories(id) on delete restrict,
  name text not null check (char_length(trim(name)) between 2 and 120),
  neighborhood text not null check (char_length(trim(neighborhood)) between 1 and 100),
  address text check (address is null or char_length(address) <= 300),
  specialty text check (specialty is null or char_length(specialty) <= 300),
  hours_text text check (hours_text is null or char_length(hours_text) <= 500),
  phone text check (phone is null or char_length(phone) <= 40),
  website_url text check (website_url is null or (char_length(website_url) <= 2048 and website_url ~* '^https?://')),
  city text not null default 'Villahermosa' check (char_length(city) between 1 and 100),
  price_level smallint check (price_level is null or price_level between 1 and 3),
  rating smallint check (rating is null or rating between 1 and 5),
  review text not null default '' check (char_length(review) <= 2000),
  photos_consent boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'withdrawn')),
  moderation_note text check (moderation_note is null or char_length(moderation_note) <= 1000),
  moderated_by uuid references auth.users(id) on delete set null,
  moderated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists recommendations_owner_idx on public.recommendations (user_id, created_at desc);
create index if not exists recommendations_queue_idx on public.recommendations (status, created_at);

alter table public.places drop constraint if exists places_source_recommendation_id_fkey;
alter table public.places add constraint places_source_recommendation_id_fkey
  foreign key (source_recommendation_id) references public.recommendations(id) on delete set null;

create table if not exists public.recommendation_photos (
  id uuid primary key default gen_random_uuid(),
  recommendation_id uuid not null references public.recommendations(id) on delete cascade,
  uploaded_by uuid not null references auth.users(id) on delete restrict,
  storage_path text not null unique,
  alt_text text not null default '' check (char_length(alt_text) <= 250),
  display_order smallint not null check (display_order between 0 and 2),
  created_at timestamptz not null default now(),
  unique (recommendation_id, display_order)
);
create index if not exists recommendation_photos_parent_idx
  on public.recommendation_photos (recommendation_id, display_order);

-- Permite leer fotos públicas sin exponer la tabla completa de recomendaciones a anon.
create or replace function public.can_view_recommendation(p_recommendation_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.recommendations r
    where r.id = p_recommendation_id
      and (r.status = 'approved' or r.user_id = (select auth.uid()) or (select public.is_staff()))
  );
$$;
revoke all on function public.can_view_recommendation(uuid) from public;
grant execute on function public.can_view_recommendation(uuid) to anon, authenticated;

create table if not exists public.place_photos (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places(id) on delete cascade,
  uploaded_by uuid not null references auth.users(id) on delete restrict,
  storage_path text not null unique,
  alt_text text not null default '' check (char_length(alt_text) <= 250),
  display_order smallint not null default 0 check (display_order between 0 and 19),
  is_cover boolean not null default false,
  created_at timestamptz not null default now(),
  unique (place_id, display_order)
);
create index if not exists place_photos_order_idx on public.place_photos (place_id, display_order);
create unique index if not exists one_cover_photo_per_place on public.place_photos (place_id) where is_cover;

-- Una reseña por cuenta y lugar; solo las aprobadas son públicas.
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  body text not null check (char_length(trim(body)) between 10 and 2000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'removed')),
  moderation_note text check (moderation_note is null or char_length(moderation_note) <= 1000),
  moderated_by uuid references auth.users(id) on delete set null,
  moderated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (place_id, user_id)
);
create index if not exists reviews_public_place_idx on public.reviews (place_id, created_at desc)
  where status = 'approved';
create index if not exists reviews_owner_idx on public.reviews (user_id, created_at desc);

create table if not exists public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  place_id uuid not null references public.places(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, place_id)
);
create index if not exists favorites_place_idx on public.favorites (place_id);

create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  place_id uuid references public.places(id) on delete cascade,
  review_id uuid references public.reviews(id) on delete cascade,
  recommendation_id uuid references public.recommendations(id) on delete cascade,
  reason text not null check (char_length(trim(reason)) between 3 and 80),
  details text check (details is null or char_length(details) <= 2000),
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  resolution_note text check (resolution_note is null or char_length(resolution_note) <= 1000),
  resolved_by uuid references auth.users(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (num_nonnulls(place_id, review_id, recommendation_id) = 1)
);
create index if not exists content_reports_queue_idx on public.content_reports (status, created_at);
create index if not exists content_reports_owner_idx on public.content_reports (reporter_id, created_at desc);

create table if not exists public.moderation_events (
  id bigint generated always as identity primary key,
  entity_type text not null check (entity_type in ('places', 'recommendations', 'reviews', 'content_reports')),
  entity_id uuid not null,
  actor_id uuid references auth.users(id) on delete set null,
  old_status text not null,
  new_status text not null,
  occurred_at timestamptz not null default now()
);
create index if not exists moderation_events_entity_idx
  on public.moderation_events (entity_type, entity_id, occurred_at desc);

create or replace function private.log_status_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.status is distinct from new.status then
    insert into public.moderation_events (entity_type, entity_id, actor_id, old_status, new_status)
    values (tg_table_name, new.id, (select auth.uid()), old.status, new.status);
  end if;
  return new;
end;
$$;

-- Resumen calculado desde reseñas aprobadas; no almacena promedios desactualizados.
create or replace view public.place_rating_summary with (security_invoker = true) as
select place_id, round(avg(rating)::numeric, 1) as average_rating, count(*)::integer as review_count
from public.reviews where status = 'approved'
group by place_id;

-- updated_at y auditoría de estados.
drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();
drop trigger if exists categories_updated_at on public.place_categories;
create trigger categories_updated_at before update on public.place_categories
  for each row execute function private.set_updated_at();
drop trigger if exists places_updated_at on public.places;
create trigger places_updated_at before update on public.places
  for each row execute function private.set_updated_at();
drop trigger if exists recommendations_updated_at on public.recommendations;
create trigger recommendations_updated_at before update on public.recommendations
  for each row execute function private.set_updated_at();
drop trigger if exists reviews_updated_at on public.reviews;
create trigger reviews_updated_at before update on public.reviews
  for each row execute function private.set_updated_at();
drop trigger if exists reports_updated_at on public.content_reports;
create trigger reports_updated_at before update on public.content_reports
  for each row execute function private.set_updated_at();

drop trigger if exists places_status_audit on public.places;
create trigger places_status_audit after update of status on public.places
  for each row execute function private.log_status_change();
drop trigger if exists recommendations_status_audit on public.recommendations;
create trigger recommendations_status_audit after update of status on public.recommendations
  for each row execute function private.log_status_change();
drop trigger if exists reviews_status_audit on public.reviews;
create trigger reviews_status_audit after update of status on public.reviews
  for each row execute function private.log_status_change();
drop trigger if exists reports_status_audit on public.content_reports;
create trigger reports_status_audit after update of status on public.content_reports
  for each row execute function private.log_status_change();

-- RLS: todas las tablas accesibles por el Data API quedan protegidas.
alter table public.profiles enable row level security;
alter table public.place_categories enable row level security;
alter table public.places enable row level security;
alter table public.place_opening_hours enable row level security;
alter table public.place_photos enable row level security;
alter table public.recommendations enable row level security;
alter table public.recommendation_photos enable row level security;
alter table public.reviews enable row level security;
alter table public.favorites enable row level security;
alter table public.content_reports enable row level security;
alter table public.moderation_events enable row level security;

grant select on public.profiles to anon, authenticated;
grant update (display_name, avatar_url) on public.profiles to authenticated;
grant select on public.place_categories to anon, authenticated;
grant insert, update, delete on public.place_categories to authenticated;
grant select on public.places, public.place_opening_hours, public.place_photos,
  public.recommendation_photos to anon, authenticated;
grant select on public.recommendations, public.reviews to authenticated;
revoke select on public.recommendations from anon;
revoke select on public.reviews from anon;
grant select (id, place_id, user_id, rating, body, status, created_at)
  on public.reviews to anon;
grant insert, update, delete on public.places, public.place_opening_hours,
  public.place_photos, public.recommendations, public.recommendation_photos,
  public.reviews to authenticated;
grant select, insert, delete on public.favorites to authenticated;
grant select, insert, update on public.content_reports to authenticated;
grant select on public.moderation_events to authenticated;
grant select on public.place_rating_summary to anon, authenticated;

-- Perfiles: solo el titular puede editar su nombre y avatar.
drop policy if exists profiles_public_read on public.profiles;
create policy profiles_public_read on public.profiles for select to anon, authenticated using (true);
drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists categories_read_active on public.place_categories;
create policy categories_read_active on public.place_categories for select to anon, authenticated
  using (is_active or (select public.is_staff()));
drop policy if exists categories_staff_manage on public.place_categories;
create policy categories_staff_manage on public.place_categories for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists places_read_public_owner_staff on public.places;
create policy places_read_public_owner_staff on public.places for select to anon, authenticated
  using ((status = 'approved' and is_active) or submitted_by = (select auth.uid()) or (select public.is_staff()));
drop policy if exists places_insert_pending_or_staff on public.places;
create policy places_insert_pending_or_staff on public.places for insert to authenticated
  with check ((submitted_by = (select auth.uid()) and status = 'pending') or (select public.is_staff()));
drop policy if exists places_update_pending_or_staff on public.places;
create policy places_update_pending_or_staff on public.places for update to authenticated
  using ((submitted_by = (select auth.uid()) and status = 'pending') or (select public.is_staff()))
  with check ((submitted_by = (select auth.uid()) and status = 'pending') or (select public.is_staff()));
drop policy if exists places_delete_admin on public.places;
create policy places_delete_admin on public.places for delete to authenticated using ((select public.is_admin()));

drop policy if exists opening_hours_read_visible on public.place_opening_hours;
create policy opening_hours_read_visible on public.place_opening_hours for select to anon, authenticated
  using (exists (select 1 from public.places p where p.id = place_id
    and ((p.status = 'approved' and p.is_active) or p.submitted_by = (select auth.uid()) or (select public.is_staff()))));
drop policy if exists opening_hours_manage_pending on public.place_opening_hours;
create policy opening_hours_manage_pending on public.place_opening_hours for all to authenticated
  using (exists (select 1 from public.places p where p.id = place_id
    and ((p.submitted_by = (select auth.uid()) and p.status = 'pending') or (select public.is_staff()))))
  with check (exists (select 1 from public.places p where p.id = place_id
    and ((p.submitted_by = (select auth.uid()) and p.status = 'pending') or (select public.is_staff()))));

drop policy if exists place_photos_read_visible on public.place_photos;
create policy place_photos_read_visible on public.place_photos for select to anon, authenticated
  using (exists (select 1 from public.places p where p.id = place_id
    and ((p.status = 'approved' and p.is_active) or p.submitted_by = (select auth.uid()) or (select public.is_staff()))));
drop policy if exists place_photos_manage_pending on public.place_photos;
create policy place_photos_manage_pending on public.place_photos for all to authenticated
  using ((uploaded_by = (select auth.uid()) and storage_path like (select auth.uid())::text || '/' || place_id::text || '/%'
    and exists (select 1 from public.places p where p.id = place_id
    and ((p.submitted_by = (select auth.uid()) and p.status = 'pending') or (select public.is_staff()))))
    or (select public.is_staff()))
  with check ((uploaded_by = (select auth.uid()) and storage_path like (select auth.uid())::text || '/' || place_id::text || '/%'
    and exists (select 1 from public.places p where p.id = place_id
    and ((p.submitted_by = (select auth.uid()) and p.status = 'pending') or (select public.is_staff()))))
    or (select public.is_staff()));

drop policy if exists recommendations_read_owner_staff on public.recommendations;
create policy recommendations_read_owner_staff on public.recommendations for select to anon, authenticated
  using (status = 'approved' or user_id = (select auth.uid()) or (select public.is_staff()));
drop policy if exists recommendations_insert_own_pending on public.recommendations;
create policy recommendations_insert_own_pending on public.recommendations for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending');
drop policy if exists recommendations_update_pending_or_staff on public.recommendations;
create policy recommendations_update_pending_or_staff on public.recommendations for update to authenticated
  using ((user_id = (select auth.uid()) and status = 'pending') or (select public.is_staff()))
  with check ((user_id = (select auth.uid()) and status = 'pending') or (select public.is_staff()));
drop policy if exists recommendations_delete_pending_or_admin on public.recommendations;
create policy recommendations_delete_pending_or_admin on public.recommendations for delete to authenticated
  using ((user_id = (select auth.uid()) and status = 'pending') or (select public.is_admin()));

drop policy if exists recommendation_photos_read_allowed on public.recommendation_photos;
create policy recommendation_photos_read_allowed on public.recommendation_photos for select to anon, authenticated
  using ((select public.can_view_recommendation(recommendation_id)));
drop policy if exists recommendation_photos_insert_consented on public.recommendation_photos;
create policy recommendation_photos_insert_consented on public.recommendation_photos for insert to authenticated
  with check (uploaded_by = (select auth.uid())
    and storage_path like (select auth.uid())::text || '/' || recommendation_id::text || '/%'
    and exists (
    select 1 from public.recommendations r where r.id = recommendation_id
      and r.user_id = (select auth.uid()) and r.status = 'pending' and r.photos_consent));
drop policy if exists recommendation_photos_delete_pending on public.recommendation_photos;
create policy recommendation_photos_delete_pending on public.recommendation_photos for delete to authenticated
  using (exists (select 1 from public.recommendations r where r.id = recommendation_id
    and r.user_id = (select auth.uid()) and r.status = 'pending') or (select public.is_admin()));

drop policy if exists reviews_read_approved_owner_staff on public.reviews;
create policy reviews_read_approved_owner_staff on public.reviews for select to anon, authenticated
  using (status = 'approved' or user_id = (select auth.uid()) or (select public.is_staff()));
drop policy if exists reviews_insert_own_pending on public.reviews;
create policy reviews_insert_own_pending on public.reviews for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending' and exists (
    select 1 from public.places p where p.id = place_id and p.status = 'approved' and p.is_active));
drop policy if exists reviews_update_pending_or_staff on public.reviews;
create policy reviews_update_pending_or_staff on public.reviews for update to authenticated
  using ((user_id = (select auth.uid()) and status = 'pending') or (select public.is_staff()))
  with check ((user_id = (select auth.uid()) and status = 'pending') or (select public.is_staff()));
drop policy if exists reviews_delete_pending_or_admin on public.reviews;
create policy reviews_delete_pending_or_admin on public.reviews for delete to authenticated
  using ((user_id = (select auth.uid()) and status = 'pending') or (select public.is_admin()));

drop policy if exists favorites_read_self on public.favorites;
create policy favorites_read_self on public.favorites for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists favorites_add_self on public.favorites;
create policy favorites_add_self on public.favorites for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.places p where p.id = place_id and p.status = 'approved' and p.is_active));
drop policy if exists favorites_delete_self on public.favorites;
create policy favorites_delete_self on public.favorites for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists reports_read_owner_staff on public.content_reports;
create policy reports_read_owner_staff on public.content_reports for select to authenticated
  using (reporter_id = (select auth.uid()) or (select public.is_staff()));
drop policy if exists reports_insert_self on public.content_reports;
create policy reports_insert_self on public.content_reports for insert to authenticated
  with check (
    reporter_id = (select auth.uid()) and status = 'open'
    and (place_id is null or exists (select 1 from public.places p
      where p.id = place_id and p.status = 'approved' and p.is_active))
    and (review_id is null or exists (select 1 from public.reviews rv
      where rv.id = review_id and rv.status = 'approved'))
    and (recommendation_id is null or exists (select 1 from public.recommendations r
      where r.id = recommendation_id and r.status = 'approved'))
  );
drop policy if exists reports_update_staff on public.content_reports;
create policy reports_update_staff on public.content_reports for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
drop policy if exists moderation_events_read_staff on public.moderation_events;
create policy moderation_events_read_staff on public.moderation_events for select to authenticated
  using ((select public.is_staff()));

-- Fotos en buckets privados. Las URLs se deben servir con createSignedUrl().
-- Rutas: <user-uuid>/<place-uuid>/<archivo> y
--        <user-uuid>/<recommendation-uuid>/<archivo>.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('place-photos', 'place-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('recommendation-photos', 'recommendation-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists place_photo_objects_read on storage.objects;
create policy place_photo_objects_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'place-photos' and exists (select 1 from public.place_photos ph where ph.storage_path = name));
drop policy if exists place_photo_objects_insert on storage.objects;
create policy place_photo_objects_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'place-photos' and (storage.foldername(name))[1] = (select auth.uid())::text and exists (
    select 1 from public.places p where p.id::text = (storage.foldername(name))[2]
      and ((p.submitted_by = (select auth.uid()) and p.status = 'pending') or (select public.is_staff()))));
drop policy if exists place_photo_objects_delete on storage.objects;
create policy place_photo_objects_delete on storage.objects for delete to authenticated using (
  bucket_id = 'place-photos' and (storage.foldername(name))[1] = (select auth.uid())::text and exists (
    select 1 from public.places p where p.id::text = (storage.foldername(name))[2]
      and ((p.submitted_by = (select auth.uid()) and p.status = 'pending') or (select public.is_staff()))));

drop policy if exists recommendation_photo_objects_read on storage.objects;
create policy recommendation_photo_objects_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'recommendation-photos' and exists (
    select 1 from public.recommendation_photos ph where ph.storage_path = name));
drop policy if exists recommendation_photo_objects_insert on storage.objects;
create policy recommendation_photo_objects_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'recommendation-photos' and (storage.foldername(name))[1] = (select auth.uid())::text and exists (
    select 1 from public.recommendations r where r.id::text = (storage.foldername(name))[2]
      and r.user_id = (select auth.uid()) and r.status = 'pending' and r.photos_consent));
drop policy if exists recommendation_photo_objects_delete on storage.objects;
create policy recommendation_photo_objects_delete on storage.objects for delete to authenticated using (
  bucket_id = 'recommendation-photos' and (storage.foldername(name))[1] = (select auth.uid())::text and exists (
    select 1 from public.recommendations r where r.id::text = (storage.foldername(name))[2]
      and r.user_id = (select auth.uid()) and r.status = 'pending'));

commit;

-- Admin inicial: registra y confirma esa cuenta primero; sustituye el correo y ejecuta
-- este bloque por separado en SQL Editor. Nunca incluyas service_role en la app.
-- insert into private.user_roles (user_id, role)
-- select id, 'admin' from auth.users where email = 'tu-correo@ejemplo.com'
-- on conflict do nothing;
