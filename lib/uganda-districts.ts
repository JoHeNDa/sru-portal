// Hub districts used by the registration form and the coverage map.
// The map's stylised outline places these at approximate x/y (percent of viewBox).
// "Other" catches any district not listed here so members can still register.

export type District = {
  id: string;
  name: string;
  x: number;
  y: number;
};

export const UGANDA_DISTRICTS: District[] = [
  { id: 'kampala',      name: 'Kampala',       x: 55, y: 64 },
  { id: 'wakiso',       name: 'Wakiso',        x: 51, y: 61 },
  { id: 'mukono',       name: 'Mukono',        x: 61, y: 59 },
  { id: 'entebbe',      name: 'Entebbe',       x: 49, y: 66 },
  { id: 'jinja',        name: 'Jinja',         x: 68, y: 57 },
  { id: 'mbarara',      name: 'Mbarara',       x: 28, y: 72 },
  { id: 'masaka',       name: 'Masaka',        x: 40, y: 74 },
  { id: 'mbale',        name: 'Mbale',         x: 80, y: 46 },
  { id: 'soroti',       name: 'Soroti',        x: 68, y: 40 },
  { id: 'lira',         name: 'Lira',          x: 58, y: 36 },
  { id: 'gulu',         name: 'Gulu',          x: 48, y: 26 },
  { id: 'arua',         name: 'Arua',          x: 22, y: 22 },
  { id: 'hoima',        name: 'Hoima',         x: 32, y: 48 },
  { id: 'fort-portal',  name: 'Fort Portal',   x: 20, y: 55 },
  { id: 'kabale',       name: 'Kabale',        x: 22, y: 86 },
  { id: 'moroto',       name: 'Moroto',        x: 88, y: 28 },
  { id: 'kotido',       name: 'Kotido',        x: 82, y: 20 },
  { id: 'soroti-east',  name: 'Soroti East',   x: 74, y: 42 },
  { id: 'kasese',       name: 'Kasese',        x: 22, y: 66 },
  { id: 'other',        name: 'Other district', x: 50, y: 50 },
];

export const DISTRICT_NAMES = UGANDA_DISTRICTS.map(d => d.name);

export function findDistrict(name: string | null | undefined): District | undefined {
  if (!name) return undefined;
  return UGANDA_DISTRICTS.find(d => d.name.toLowerCase() === name.toLowerCase());
}