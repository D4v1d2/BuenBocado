-- Ejecutar después de 001_moderate_recommendations.sql.
-- Añade información práctica enviada por la comunidad y la copia al aprobar.
begin;

alter table public.recommendations
  add column if not exists specialty text check (specialty is null or char_length(specialty) <= 300),
  add column if not exists hours_text text check (hours_text is null or char_length(hours_text) <= 500),
  add column if not exists phone text check (phone is null or char_length(phone) <= 40),
  add column if not exists website_url text check (
    website_url is null or (char_length(website_url) <= 2048 and website_url ~* '^https?://')
  );

alter table public.places
  add column if not exists phone text check (phone is null or char_length(phone) <= 40),
  add column if not exists website_url text check (
    website_url is null or (char_length(website_url) <= 2048 and website_url ~* '^https?://')
  );

create or replace function public.moderate_recommendation(
  p_recommendation_id uuid,
  p_decision text,
  p_place_slug text default null,
  p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  recommendation_row public.recommendations%rowtype;
  new_place_id uuid;
begin
  if not (select public.is_staff()) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_decision is null or p_decision not in ('approve', 'reject') then
    raise exception 'invalid decision' using errcode = '22023';
  end if;
  if p_decision = 'reject' and char_length(trim(coalesce(p_note, ''))) < 3 then
    raise exception 'rejection note required' using errcode = '22023';
  end if;

  select * into recommendation_row
  from public.recommendations
  where id = p_recommendation_id
  for update;
  if not found or recommendation_row.status <> 'pending' then
    raise exception 'recommendation is not pending' using errcode = 'P0002';
  end if;

  if p_decision = 'reject' then
    update public.recommendations
    set status = 'rejected',
        moderation_note = nullif(left(trim(coalesce(p_note, '')), 1000), ''),
        moderated_by = (select auth.uid()), moderated_at = now()
    where id = p_recommendation_id;
    return null;
  end if;

  if p_place_slug is null or p_place_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    raise exception 'invalid place slug' using errcode = '22023';
  end if;

  insert into public.places (
    submitted_by, source_recommendation_id, category_id, name, slug,
    description, specialty, neighborhood, address, phone, website_url,
    city, price_level, hours_text, status, is_active, approved_at, approved_by
  ) values (
    recommendation_row.user_id, recommendation_row.id, recommendation_row.category_id,
    recommendation_row.name, p_place_slug, left(recommendation_row.review, 3000),
    recommendation_row.specialty, recommendation_row.neighborhood,
    recommendation_row.address, recommendation_row.phone, recommendation_row.website_url,
    recommendation_row.city, recommendation_row.price_level, recommendation_row.hours_text,
    'approved', true, now(), (select auth.uid())
  ) returning id into new_place_id;

  if recommendation_row.rating is not null
     and char_length(trim(recommendation_row.review)) >= 10 then
    insert into public.reviews (
      place_id, user_id, rating, body, status, moderated_by, moderated_at
    ) values (
      new_place_id, recommendation_row.user_id, recommendation_row.rating,
      left(trim(recommendation_row.review), 2000), 'approved', (select auth.uid()), now()
    );
  end if;

  update public.recommendations
  set status = 'approved', moderation_note = null,
      moderated_by = (select auth.uid()), moderated_at = now()
  where id = p_recommendation_id;
  return new_place_id;
end;
$$;

revoke all on function public.moderate_recommendation(uuid, text, text, text) from public;
grant execute on function public.moderate_recommendation(uuid, text, text, text) to authenticated;

commit;
