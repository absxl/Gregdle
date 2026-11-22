-- D52: exclude wiki-bannered deprecated machines from daily answer pools.
--
-- PREREQUISITE: run `pnpm tsx pipeline/seed-supabase.ts` BEFORE applying this
-- migration. The entries table must carry attributes.deprecated (set by the
-- normalizer from the wiki "Deprecated!" banner) — the regeneration below
-- re-picks the freed dates, and without re-seeded entries it could re-pick a
-- deprecated machine.
--
-- Filtering is additive to 0004_include_today.sql (the latest definition):
-- deprecated entries are excluded from the main pick AND from the
-- exhausted-pool fallback (a deprecated answer is never acceptable; with 203
-- hard / 41 easy machines the 60-day repeat window cannot exhaust the pool).

create or replace function public.generate_daily_answers(days_ahead int default 30)
returns int
language plpgsql
security definer
as $$
declare
  rec record;
  d date;
  window_days int := 60;
  taken text[];
  pick text;
  generated int := 0;
begin
  if days_ahead < 1 or days_ahead > 365 then
    raise exception 'days_ahead out of range';
  end if;

  for rec in
    select distinct e.dataset as ds, x.diff as diff
    from public.entries e
    cross join (values ('easy'), ('hard')) as x(diff)
  loop
    for d in
      select gs::date
      from generate_series(
        current_date::timestamptz,
        (current_date + days_ahead)::timestamptz,
        interval '1 day'
      ) gs
    loop
      if exists (
        select 1 from public.daily_answers
        where date = d and dataset = rec.ds and difficulty = rec.diff
      ) then
        continue;
      end if;

      select array_agg(entry_id) into taken
      from public.daily_answers
      where dataset = rec.ds
        and difficulty = rec.diff
        and date between d - window_days and d + days_ahead;

      select e.id into pick
      from public.entries e
      where e.dataset = rec.ds
        and (rec.diff = 'hard' or e.difficulty = 'easy')
        and coalesce((e.attributes->>'deprecated')::boolean, false) = false
        and (taken is null or e.id <> all(taken))
      order by random()
      limit 1;

      if pick is null then
        select e.id into pick
        from public.entries e
        where e.dataset = rec.ds
          and (rec.diff = 'hard' or e.difficulty = 'easy')
          and coalesce((e.attributes->>'deprecated')::boolean, false) = false
        order by random()
        limit 1;
      end if;

      if pick is not null then
        insert into public.daily_answers (date, dataset, difficulty, entry_id)
        values (d, rec.ds, rec.diff, pick);
        generated := generated + 1;
      end if;
    end loop;
  end loop;

  return generated;
end;
$$;

grant execute on function public.generate_daily_answers(int) to service_role;

-- Data fix: free the future slots already booked for deprecated machines and
-- re-pick them with the filtered pool. Today (and everything past) is left
-- untouched — `date > current_date` — so live games keep their answers.
-- Idempotent: generate_daily_answers skips dates that still have rows.
delete from public.daily_answers
where date > current_date
  and entry_id in (
    'cyclotron',
    'fluid-shaper',
    'industrial-material-press',
    'mega-electric-blast-furnace',
    'mega-vacuum-freezer',
    'steam-oven'
  );

select public.generate_daily_answers(30);
