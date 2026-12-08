-- ============================================================
-- Patch 15 — Employment sector on members and applications
--
-- Adds a sector column so the coverage map can show both
-- government and private deployment distributions. This lets
-- the Society present separate arguments to the Ministry
-- (deployment gaps) and to investors (market gaps).
--
-- Safe to run more than once. Additive only.
-- ============================================================

alter table public.members
  add column if not exists employment_sector text
    check (employment_sector is null or employment_sector in (
      'government', 'private', 'ngo', 'self_employed', 'student', 'unemployed'
    ));

alter table public.applications
  add column if not exists employment_sector text
    check (employment_sector is null or employment_sector in (
      'government', 'private', 'ngo', 'self_employed', 'student', 'unemployed'
    ));

-- Allow members to update their own sector (Address tab uses this).
grant update (employment_sector) on public.members to authenticated;

-- Copy sector into members on registration confirmation.
create or replace function public.confirm_payment(p_id uuid, p_tracking text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  p payments;
  a applications;
  target_member_id uuid;
begin
  select * into p from payments where id = p_id for update;
  if not found or p.status = 'completed' then return; end if;

  if p.purpose = 'registration' then
    target_member_id := coalesce(p.applicant_id, p.member_id);
    if target_member_id is null then raise exception 'Registration payment has no applicant'; end if;
    select * into a from applications where id = target_member_id;
    if not found then raise exception 'Registration application was not found'; end if;

    insert into members as existing_member (
      id, email, title, full_name, member_type, designation, ahpc_no,
      reg_no, phone, workplace, paid_through_year,
      district, city_town, address_line, country, employment_sector
    )
    values (
      a.id, a.email, a.title, a.full_name, a.member_type, a.designation, a.ahpc_no,
      a.reg_no, a.phone, a.workplace, p.year,
      a.district, a.city_town, a.address_line, coalesce(a.country, 'Uganda'), a.employment_sector
    )
    on conflict (id) do update set
      email             = excluded.email,
      title             = excluded.title,
      full_name         = excluded.full_name,
      member_type       = excluded.member_type,
      designation       = excluded.designation,
      ahpc_no           = excluded.ahpc_no,
      reg_no            = excluded.reg_no,
      phone             = excluded.phone,
      workplace         = excluded.workplace,
      district          = excluded.district,
      city_town         = excluded.city_town,
      address_line      = excluded.address_line,
      country           = excluded.country,
      employment_sector = excluded.employment_sector,
      paid_through_year = greatest(coalesce(existing_member.paid_through_year, 0), excluded.paid_through_year);
  else
    target_member_id := p.member_id;
    if target_member_id is null then raise exception 'Renewal payment has no member'; end if;
    update members
      set paid_through_year = greatest(coalesce(paid_through_year, 0), p.year)
      where id = target_member_id;
    if not found then raise exception 'Member for renewal payment was not found'; end if;
  end if;

  update payments
    set member_id         = target_member_id,
        status            = 'completed',
        confirmed_at      = now(),
        order_tracking_id = p_tracking
    where id = p_id;
end $$;

-- Sector-aware district stats: returns total + government + private.
-- The map uses all three to color the sub-region polygons and to
-- show the government/private split in the tooltip.
drop function if exists public.district_stats();
create or replace function public.district_stats()
returns table (
  district text,
  total int,
  government int,
  private int,
  ngo int,
  other int
)
language sql stable security definer set search_path = public as $$
  select
    m.district,
    count(*)::int as total,
    count(*) filter (where m.employment_sector = 'government')::int as government,
    count(*) filter (where m.employment_sector = 'private')::int as private,
    count(*) filter (where m.employment_sector = 'ngo')::int as ngo,
    count(*) filter (where m.employment_sector in ('self_employed','student','unemployed') or m.employment_sector is null)::int as other
  from members m
  where coalesce(m.country, 'Uganda') = 'Uganda'
    and m.paid_through_year is not null
    and m.district is not null
    and length(trim(m.district)) > 0
  group by m.district
  order by count(*) desc
$$;

grant execute on function public.district_stats() to anon, authenticated;

notify pgrst, 'reload schema';