'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { browser } from '@/lib/browser';
import WaveCard from '@/components/WaveCard';
import Breadcrumbs from '@/components/Breadcrumbs';
import { UGANDA_DISTRICTS } from '@/lib/uganda-districts';

type T = { code: string; registration_fee: number; renewal_fee: number };
type Designation = 'Imaging Technologist' | 'Radiographer' | 'Sonographer';
type Sector = '' | 'government' | 'private' | 'ngo' | 'self_employed' | 'student' | 'unemployed';
type JoinForm = {
  title: '' | 'Dr.' | 'Mr.' | 'Ms.';
  full_name: string;
  member_type: string;
  designation: '' | Designation;
  ahpc_no: string;
  reg_no: string;
  workplace: string;
  phone: string;
  district: string;
  city_town: string;
  address_line: string;
  country: string;
  employment_sector: Sector;
};

const SECTORS: { value: Sector; label: string }[] = [
  { value: 'government', label: 'Government (public hospital / ministry)' },
  { value: 'private', label: 'Private hospital or clinic' },
  { value: 'ngo', label: 'NGO or mission facility' },
  { value: 'self_employed', label: 'Self-employed / private practice' },
  { value: 'student', label: 'Student' },
  { value: 'unemployed', label: 'Not currently practising' },
];

const blankForm: JoinForm = {
  title: '', full_name: '', member_type: 'professional', designation: '',
  ahpc_no: '', reg_no: '', workplace: '', phone: '',
  district: '', city_town: '', address_line: '', country: 'Uganda', employment_sector: '',
};

export default function Join() {
  const sb = useMemo(() => browser(), []);
  const [email, setEmail] = useState<string | null | undefined>(undefined);
  const [already, setAlready] = useState(false);
  const [types, setTypes] = useState<T[]>([]);
  const [f, setF] = useState<JoinForm>(blankForm);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    sb.auth.getUser().then(async ({ data }) => {
      setEmail(data.user?.email ?? null);
      if (!data.user) return;
      const { data: m } = await sb.from('members')
        .select('title,full_name,member_type,designation,ahpc_no,reg_no,workplace,phone,district,city_town,address_line,country,employment_sector,paid_through_year')
        .eq('id', data.user.id)
        .maybeSingle();
      if (m?.paid_through_year != null) return setAlready(true);
      if (m) {
        setF({
          title: m.title ?? '', full_name: m.full_name, member_type: m.member_type,
          designation: m.designation ?? '', ahpc_no: m.ahpc_no ?? '', reg_no: m.reg_no ?? '',
          workplace: m.workplace ?? '', phone: m.phone ?? '', district: m.district ?? '',
          city_town: m.city_town ?? '', address_line: m.address_line ?? '', country: m.country ?? 'Uganda',
          employment_sector: (m.employment_sector ?? '') as Sector,
        });
        return;
      }
      const { data: a } = await sb.from('applications')
        .select('title,full_name,member_type,designation,ahpc_no,reg_no,workplace,phone,district,city_town,address_line,country,employment_sector')
        .eq('id', data.user.id)
        .maybeSingle();
      if (a) {
        setF({
          title: a.title ?? '', full_name: a.full_name, member_type: a.member_type,
          designation: a.designation ?? '', ahpc_no: a.ahpc_no ?? '', reg_no: a.reg_no ?? '',
          workplace: a.workplace ?? '', phone: a.phone ?? '', district: a.district ?? '',
          city_town: a.city_town ?? '', address_line: a.address_line ?? '', country: a.country ?? 'Uganda',
          employment_sector: (a.employment_sector ?? '') as Sector,
        });
      }
    });
    sb.from('membership_types').select('code,registration_fee,renewal_fee').then(({ data }) => setTypes(data ?? []));
  }, [sb]);

  const signIn = () => sb.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${location.origin}/auth/callback?next=/join`, queryParams: { prompt: 'select_account' } },
  });
  async function switchAccount() { await sb.auth.signOut(); location.reload(); }

  async function pay() {
    setBusy(true); setMsg('');
    const { data: { user } } = await sb.auth.getUser();
    if (!user) { setBusy(false); return; }
    if (!f.title) { setMsg('Choose a title.'); setBusy(false); return; }
    if (!f.full_name.trim()) { setMsg('Enter your full name.'); setBusy(false); return; }
    if (!f.designation) { setMsg('Choose your professional designation.'); setBusy(false); return; }
    if (!f.district) { setMsg('Choose your district.'); setBusy(false); return; }
    if (!f.city_town.trim()) { setMsg('Enter your city or town.'); setBusy(false); return; }
    if (!f.employment_sector) { setMsg('Choose your employment sector.'); setBusy(false); return; }

    const { error } = await sb.from('applications').upsert({
      id: user.id, email: user.email, ...f,
      ahpc_no: f.ahpc_no.trim() || null, reg_no: f.reg_no.trim() || null,
      workplace: f.workplace.trim() || null, phone: f.phone.trim() || null,
      city_town: f.city_town.trim(), address_line: f.address_line.trim() || null,
      full_name: f.full_name.trim(),
    });
    if (error) { console.error('Application save failed:', error); setMsg(`Could not save your details: ${error.message}`); setBusy(false); return; }

    try {
      const r = await fetch('/api/pay/start', { method: 'POST' });
      const j = await r.json();
      if (!r.ok || !j.redirect_url) { setMsg(j.error ?? 'Payment could not be started.'); setBusy(false); return; }
      location.href = j.redirect_url;
    } catch (error) {
      console.error('Payment request failed:', error);
      setMsg('Could not connect to the payment service. Please try again.'); setBusy(false);
    }
  }

  const fee = types.find(t => t.code === f.member_type);
  const input = 'w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border focus:border-[#111318] focus:outline-none focus:ring-0';
  const label = 'mb-1 block text-xs font-medium text-gray-700';
  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <Breadcrumbs items={[{ label: 'Join SRU' }]} className="mb-4" />
      <WaveCard className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-gray-600">Society membership</p>
      <h1 className="mt-2 font-semibold text-2xl sm:text-3xl">Become a member</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-600">Enter your professional and contact details to apply. Membership runs from 1 January to 31 December and begins only after payment is confirmed.</p>
      {email === undefined ? null : email === null ? (
        <button onClick={signIn} className="mt-6 rounded bg-teal-800 px-4 py-2 text-white">Continue with Google</button>
      ) : already ? (
        <p className="mt-6">You are already a member. <Link className="underline" href="/member">Go to your workspace</Link></p>
      ) : (
        <form className="mt-6 space-y-4" onSubmit={e => { e.preventDefault(); pay(); }}>
          <div>
            <label className={label} htmlFor="join-email">Signed in as</label>
            <div className="flex items-center justify-between rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm">
              <span className="truncate">{email}</span>
              <button type="button" onClick={switchAccount} className="ml-3 shrink-0 text-xs font-medium text-gray-600 underline">Switch</button>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className={label} htmlFor="join-title">Title</label>
              <select id="join-title" className={input} value={f.title} onChange={e => setF({ ...f, title: e.target.value as JoinForm['title'] })}>
                <option value="">Choose…</option><option value="Dr.">Dr.</option><option value="Mr.">Mr.</option><option value="Ms.">Ms.</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className={label} htmlFor="join-full-name">Full name</label>
              <input id="join-full-name" className={input} value={f.full_name} onChange={e => setF({ ...f, full_name: e.target.value })} placeholder="As it appears on your AHPC certificate" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="join-type">Membership type</label>
              <select id="join-type" className={input} value={f.member_type} onChange={e => setF({ ...f, member_type: e.target.value })}>
                {types.map(t => <option key={t.code} value={t.code}>{t.code}</option>)}
              </select>
              {fee && <p className="mt-1 text-xs text-gray-500">Registration fee: UGX {fee.registration_fee.toLocaleString('en-US')}</p>}
            </div>
            <div>
              <label className={label} htmlFor="join-designation">Professional designation</label>
              <select id="join-designation" className={input} value={f.designation} onChange={e => setF({ ...f, designation: e.target.value as JoinForm['designation'] })}>
                <option value="">Choose…</option><option value="Radiographer">Radiographer</option><option value="Imaging Technologist">Imaging Technologist</option><option value="Sonographer">Sonographer</option>
              </select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="join-ahpc">AHPC number</label>
              <input id="join-ahpc" className={input} value={f.ahpc_no} onChange={e => setF({ ...f, ahpc_no: e.target.value })} placeholder="Allied Health Professionals Council number" />
            </div>
            <div>
              <label className={label} htmlFor="join-reg">SRU registration number</label>
              <input id="join-reg" className={input} value={f.reg_no} onChange={e => setF({ ...f, reg_no: e.target.value })} placeholder="If already registered with SRU" />
            </div>
          </div>
          <div>
            <label className={label} htmlFor="join-workplace">Workplace or school</label>
            <input id="join-workplace" className={input} value={f.workplace} onChange={e => setF({ ...f, workplace: e.target.value })} placeholder="Hospital, clinic, or training institution" />
          </div>

          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-600">Employment</p>
            <label className={label} htmlFor="join-sector">Employment sector *</label>
            <select id="join-sector" className={input} value={f.employment_sector} onChange={e => setF({ ...f, employment_sector: e.target.value as Sector })} required>
              <option value="">Choose…</option>
              {SECTORS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            <p className="mt-1 text-xs text-gray-500">Used to show deployment patterns — government vs. private — for policy and investment decisions.</p>
          </div>

          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-600">Address</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={label} htmlFor="join-district">District *</label>
                <select id="join-district" className={input} value={f.district} onChange={e => setF({ ...f, district: e.target.value })} required>
                  <option value="">Choose…</option>
                  {UGANDA_DISTRICTS.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
                </select>
              </div>
              <div>
                <label className={label} htmlFor="join-city">City or town *</label>
                <input id="join-city" className={input} value={f.city_town} onChange={e => setF({ ...f, city_town: e.target.value })} placeholder="e.g. Kampala, Mbarara" required />
              </div>
            </div>
            <div className="mt-3">
              <label className={label} htmlFor="join-address">Street address (optional)</label>
              <input id="join-address" className={input} value={f.address_line} onChange={e => setF({ ...f, address_line: e.target.value })} placeholder="Plot, street, or P.O. Box" />
            </div>
            <div className="mt-3">
              <label className={label} htmlFor="join-country">Country</label>
              <input id="join-country" className={input} value={f.country} onChange={e => setF({ ...f, country: e.target.value })} />
            </div>
          </div>

          <div>
            <label className={label} htmlFor="join-phone">Phone</label>
            <input id="join-phone" type="tel" className={input} value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} placeholder="+256 …" />
          </div>

          {msg && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{msg}</p>}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <p className="text-xs text-gray-500">Payment is handled securely by Pesapal. Membership activates after payment confirmation.</p>
            <button type="submit" disabled={busy} className="button-primary rounded-lg px-5 py-2.5 text-sm font-semibold disabled:opacity-50">
              {busy ? 'Starting payment…' : 'Continue to payment'}
            </button>
          </div>
        </form>
      )}
      </WaveCard>
    </main>
  );
}
