'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { browser } from '@/lib/browser';
import { fmt } from '@/components/ui';
import Icon from '@/components/Icon';
import Breadcrumbs from '@/components/Breadcrumbs';

type PublicProfile = {
  id: string;
  title: string | null;
  full_name: string;
  designation: string | null;
  member_type: string;
  workplace: string | null;
  bio: string | null;
  avatar_path: string | null;
  is_active: boolean;
};

type CareerEntry = {
  id: string;
  kind: 'education' | 'employment';
  organisation: string;
  title: string;
  from_year: number;
  to_year: number | null;
};

type CpdSummary = { total_points: number; entry_count: number };
type Article = { id: number; title: string; body: string; created_at: string };

function initials(name: string) {
  return name.replace(/[^A-Za-z ]/g, ' ').trim().split(/\s+/).slice(-2).map(w => w[0]).join('').toUpperCase();
}

function duration(from: number, to: number | null) {
  const now = new Date().getFullYear();
  const end = to ?? now;
  const yrs = end - from;
  if (yrs <= 0) return '< 1 yr';
  return yrs + (yrs === 1 ? ' yr' : ' yrs');
}

export default function ProfileView({ id }: { id: string }) {
  const sb = useMemo(() => browser(), []);
  const pub = (p: string) => sb.storage.from('public-media').getPublicUrl(p).data.publicUrl;
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [career, setCareer] = useState<CareerEntry[]>([]);
  const [cpd, setCpd] = useState<CpdSummary | null>(null);
  const [articles, setArticles] = useState<Article[]>([]);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      const [p, c, cpdRes, a] = await Promise.all([
        sb.from('public_profiles').select('id,title,full_name,designation,member_type,workplace,bio,avatar_path,is_active').eq('id', id).maybeSingle(),
        sb.from('public_career_entries').select('id,kind,organisation,title,from_year,to_year').eq('member_id', id).order('from_year', { ascending: false }),
        sb.from('public_cpd_summary').select('total_points,entry_count').eq('member_id', id).maybeSingle(),
        sb.from('articles').select('id,title,body,created_at').eq('author_id', id).eq('status', 'approved').order('created_at', { ascending: false }),
      ]);
      if (!active) return;
      const firstError = p.error ?? c.error ?? a.error;
      if (firstError) {
        console.error('Profile load error:', firstError);
        setError('Could not load this profile. Please try again.');
      } else {
        setProfile(p.data as PublicProfile | null);
        setCareer((c.data ?? []) as CareerEntry[]);
        setCpd((cpdRes.data ?? null) as CpdSummary | null);
        setArticles((a.data ?? []) as Article[]);
      }
      setDone(true);
    })();
    return () => { active = false; };
  }, [sb, id]);

  const breadcrumbs = <Breadcrumbs items={[{ label: 'Members' }, { label: profile?.full_name ?? 'Profile' }]} className="mb-4" />;

  if (!done) {
    return (
      <main className="mx-auto min-h-[60vh] max-w-4xl px-4 py-6 sm:px-6">
        {breadcrumbs}
        <div className="animate-pulse overflow-hidden rounded-2xl border border-gray-200 bg-white">
          <div className="h-32 bg-gray-100 sm:h-44" />
          <div className="space-y-4 p-6">
            <div className="h-5 w-48 rounded bg-gray-100" />
            <div className="h-3 w-32 rounded bg-gray-100" />
            <div className="h-3 w-40 rounded bg-gray-100" />
          </div>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto min-h-[60vh] max-w-4xl px-4 py-6 sm:px-6">
        {breadcrumbs}
        <div role="alert" className="rounded-xl border border-red-200 bg-white p-4 text-sm text-red-800">{error}</div>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="mx-auto min-h-[60vh] max-w-4xl px-4 py-6 sm:px-6">
        {breadcrumbs}
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
          <p className="font-serif text-xl font-semibold">Profile not found</p>
          <p className="mt-2 text-sm text-gray-600">This profile may no longer be available.</p>
          <Link href="/" className="mt-4 inline-flex rounded-lg bg-gray-900 px-3 py-2 text-sm font-medium text-white hover:bg-black">Back to home</Link>
        </div>
      </main>
    );
  }

  const headline = [profile.designation, profile.member_type.replace(/^./, c => c.toUpperCase()) + ' member'].filter(Boolean).join(' \u00B7 ');
  const employment = career.filter(c => c.kind === 'employment');
  const education = career.filter(c => c.kind === 'education');

  return (
    <main className="mx-auto max-w-4xl space-y-3 px-3 py-4 sm:px-6 sm:py-6">
      {breadcrumbs}

      {/* HERO */}
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
        <div className="relative h-32 bg-gradient-to-br from-[#0f1b1a] via-[#1a2f2a] to-[#0f1b1a] sm:h-44">
          <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'radial-gradient(circle at 25% 25%, rgba(20, 184, 166, 0.35) 0%, transparent 45%), radial-gradient(circle at 75% 75%, rgba(20, 184, 166, 0.15) 0%, transparent 55%)' }} />
        </div>
        <div className="relative z-10 px-4 pb-5 sm:px-6 sm:pb-6">
          <div className="-mt-12 flex flex-col gap-4 sm:-mt-16 sm:flex-row sm:items-end sm:gap-5">
            <div className="relative z-20 shrink-0">
              {profile.avatar_path ? (
                <img src={pub(profile.avatar_path)} alt={profile.full_name} className="h-24 w-24 rounded-2xl border-4 border-white object-cover shadow-lg sm:h-32 sm:w-32" />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-white bg-gradient-to-br from-teal-900 to-slate-900 font-serif text-3xl font-semibold text-white shadow-lg sm:h-32 sm:w-32 sm:text-4xl">
                  {initials(profile.full_name)}
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1 sm:pb-1">
              <h1 className="font-serif text-2xl font-semibold leading-tight sm:text-3xl">
                {profile.title ? profile.title + ' ' : ''}{profile.full_name}
              </h1>
              <p className="mt-1 text-sm text-gray-700 sm:text-base">{headline}</p>
              {profile.workplace && <p className="mt-1 text-sm text-gray-600">{profile.workplace}</p>}
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${profile.is_active ? 'bg-green-50 text-green-800 ring-1 ring-inset ring-green-700/20' : 'bg-red-50 text-red-800 ring-1 ring-inset ring-red-700/20'}`}>
              <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${profile.is_active ? 'bg-green-600' : 'bg-red-600'}`} />
              Status: {profile.is_active ? 'Active' : 'Expired'}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">
              <Icon name="shield" className="h-3.5 w-3.5" />
              {profile.member_type.replace(/^./, c => c.toUpperCase())} member
            </span>
            {cpd && cpd.total_points > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">
                {cpd.total_points} verified CPD points
              </span>
            )}
          </div>
        </div>
      </section>

      {profile.bio && (
        <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
          <h2 className="font-serif text-lg font-semibold sm:text-xl">About</h2>
          <p className="mt-3 whitespace-pre-line text-sm leading-6 text-gray-700 sm:text-base sm:leading-7">{profile.bio}</p>
        </section>
      )}

      {employment.length > 0 && (
        <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
          <h2 className="font-serif text-lg font-semibold sm:text-xl">Experience</h2>
          <ul className="mt-4 divide-y divide-gray-100">
            {employment.map(c => (
              <li key={c.id} className="flex gap-3 py-4 first:pt-0 last:pb-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-700">
                  <Icon name="users" className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold sm:text-base">{c.title}</h3>
                  <p className="text-sm text-gray-700">{c.organisation}</p>
                  <p className="mt-0.5 text-xs text-gray-500">{c.from_year} to {c.to_year ?? 'Present'} - {duration(c.from_year, c.to_year)}</p>
                  <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-[11px] font-semibold text-green-800">
                    <Icon name="shield" className="h-3 w-3" />
                    Verified by SRU
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {education.length > 0 && (
        <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
          <h2 className="font-serif text-lg font-semibold sm:text-xl">Education</h2>
          <ul className="mt-4 divide-y divide-gray-100">
            {education.map(c => (
              <li key={c.id} className="flex gap-3 py-4 first:pt-0 last:pb-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-700">
                  <Icon name="article" className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold sm:text-base">{c.title}</h3>
                  <p className="text-sm text-gray-700">{c.organisation}</p>
                  <p className="mt-0.5 text-xs text-gray-500">{c.from_year} to {c.to_year ?? 'Present'} - {duration(c.from_year, c.to_year)}</p>
                  <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-[11px] font-semibold text-green-800">
                    <Icon name="shield" className="h-3 w-3" />
                    Verified by SRU
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {articles.length > 0 && (
        <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
          <h2 className="font-serif text-lg font-semibold sm:text-xl">Published writing</h2>
          <ul className="mt-4 divide-y divide-gray-100">
            {articles.map(a => (
              <li key={a.id} className="py-3 first:pt-0 last:pb-0">
                <Link href={`/article?id=${a.id}`} className="block">
                  <h3 className="text-sm font-semibold hover:underline sm:text-base">{a.title}</h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-5 text-gray-600 sm:text-sm">{a.body}</p>
                  <p className="mt-1 text-[11px] text-gray-500">{fmt(a.created_at)}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!profile.bio && employment.length === 0 && education.length === 0 && articles.length === 0 && (
        <section className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-600">
          This member has not added any public details yet.
        </section>
      )}
    </main>
  );
}
