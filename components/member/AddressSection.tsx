'use client';
import { useCallback, useEffect, useState } from 'react';
import { SB, input, btn } from './shared';
import { playUiSound } from '@/lib/ui-sound';
import WaveCard from '@/components/WaveCard';
import { UGANDA_DISTRICTS } from '@/lib/uganda-districts';

type AddressForm = {
  district: string;
  city_town: string;
  address_line: string;
  country: string;
};

const blank: AddressForm = { district: '', city_town: '', address_line: '', country: 'Uganda' };

export default function AddressSection({ sb, memberId }: { sb: SB; memberId: string }) {
  const [f, setF] = useState<AddressForm>(blank);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await sb
      .from('members')
      .select('district,city_town,address_line,country')
      .eq('id', memberId)
      .maybeSingle();
    if (error) {
      console.error('Address load failed:', error);
      setMsg('Could not load your address. ' + error.message);
      setLoaded(true);
      return;
    }
    if (data) {
      setF({
        district: data.district ?? '',
        city_town: data.city_town ?? '',
        address_line: data.address_line ?? '',
        country: data.country ?? 'Uganda',
      });
    }
    setLoaded(true);
  }, [sb, memberId]);

  useEffect(() => { load(); }, [load]);

  async function save() {
    setMsg('');
    if (!f.district) return setMsg('Choose your district.');
    if (!f.city_town.trim()) return setMsg('Enter your city or town.');
    setBusy(true);
    const { error } = await sb
      .from('members')
      .update({
        district: f.district,
        city_town: f.city_town.trim(),
        address_line: f.address_line.trim() || null,
        country: f.country.trim() || 'Uganda',
      })
      .eq('id', memberId);
    setBusy(false);
    if (error) {
      console.error('Address save failed:', error);
      return setMsg('Could not save your address: ' + error.message);
    }
    playUiSound('success');
    setMsg('Address saved.');
  }

  return (
    <section>
      <h2 className="text-xl font-semibold">My address</h2>
      <p className="mt-1 text-gray-600">
        Your district and country appear on the public profile and feed the Society&apos;s national coverage map. Street address and city stay private to you and the Secretariat.
      </p>

      <WaveCard className="surface mt-4 space-y-3 p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700" htmlFor="addr-district">District</label>
            <select
              id="addr-district"
              className={input + ' w-full'}
              value={f.district}
              onChange={e => setF({ ...f, district: e.target.value })}
              disabled={!loaded}
            >
              <option value="">Choose…</option>
              {UGANDA_DISTRICTS.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700" htmlFor="addr-city">City or town</label>
            <input
              id="addr-city"
              className={input + ' w-full'}
              value={f.city_town}
              onChange={e => setF({ ...f, city_town: e.target.value })}
              placeholder="e.g. Kampala, Mbarara"
              disabled={!loaded}
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700" htmlFor="addr-street">Street address (optional)</label>
          <input
            id="addr-street"
            className={input + ' w-full'}
            value={f.address_line}
            onChange={e => setF({ ...f, address_line: e.target.value })}
            placeholder="Plot, street, or P.O. Box"
            disabled={!loaded}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700" htmlFor="addr-country">Country</label>
          <input
            id="addr-country"
            className={input + ' w-full'}
            value={f.country}
            onChange={e => setF({ ...f, country: e.target.value })}
            disabled={!loaded}
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          {msg ? (
            <p className={'text-sm ' + (msg.startsWith('Could not') ? 'text-red-700' : 'text-gray-700')}>{msg}</p>
          ) : <span />}
          <button className={btn} disabled={busy || !loaded} onClick={save}>
            {busy ? 'Saving...' : 'Save address'}
          </button>
        </div>
      </WaveCard>
    </section>
  );
}