-- Ejecutar después de schema.sql si la base ya estaba creada.
-- La función hace cada aprobación/rechazo en una sola transacción.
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
        moderated_by = (select auth.uid()),
        moderated_at = now()
    where id = p_recommendation_id;
    return null;
  end if;

  if p_place_slug is null or p_place_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    raise exception 'invalid place slug' using errcode = '22023';
  end if;

  insert into public.places (
    submitted_by, source_recommendation_id, category_id, name, slug,
    description, neighborhood, address, city, price_level, status,
    is_active, approved_at, approved_by
  ) values (
    recommendation_row.user_id, recommendation_row.id, recommendation_row.category_id,
    recommendation_row.name, p_place_slug, left(recommendation_row.review, 3000),
    recommendation_row.neighborhood, recommendation_row.address, recommendation_row.city,
    recommendation_row.price_level, 'approved', true, now(), (select auth.uid())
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

create or replace function public.moderate_review(
  p_review_id uuid,
  p_decision text,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  review_status text;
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

  select status into review_status from public.reviews where id = p_review_id for update;
  if not found or review_status <> 'pending' then
    raise exception 'review is not pending' using errcode = 'P0002';
  end if;

  update public.reviews
  set status = case when p_decision = 'approve' then 'approved' else 'rejected' end,
      moderation_note = case when p_decision = 'reject'
        then nullif(left(trim(coalesce(p_note, '')), 1000), '') else null end,
      moderated_by = (select auth.uid()),
      moderated_at = now()
  where id = p_review_id;
end;
$$;

revoke all on function public.moderate_review(uuid, text, text) from public;
grant execute on function public.moderate_review(uuid, text, text) to authenticated;

-- Public reads must not expose private moderation/user columns.
create or replace function public.can_view_recommendation(p_recommendation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.recommendations r
    where r.id = p_recommendation_id
      and (r.status = 'approved' or r.user_id = (select auth.uid()) or (select public.is_staff()))
  );
$$;
revoke all on function public.can_view_recommendation(uuid) from public;
grant execute on function public.can_view_recommendation(uuid) to anon, authenticated;

revoke select on public.recommendations from anon;
revoke select on public.reviews from anon;
grant select (id, place_id, user_id, rating, body, status, created_at)
  on public.reviews to anon;

drop policy if exists recommendation_photos_read_allowed on public.recommendation_photos;
create policy recommendation_photos_read_allowed on public.recommendation_photos
  for select to anon, authenticated
  using ((select public.can_view_recommendation(recommendation_id)));
