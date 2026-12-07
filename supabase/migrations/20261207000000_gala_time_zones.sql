-- Earlier versions exported all gala times as Manila time.
alter table public.galas
  add column event_time_zone text not null default 'Asia/Manila',
  add column meetup_at timestamptz generated always as
    ((event_date + call_time) at time zone event_time_zone) stored,
  add column starts_at timestamptz generated always as
    (((event_date + case when gc_time < call_time then 1 else 0 end) + gc_time)
      at time zone event_time_zone) stored;
