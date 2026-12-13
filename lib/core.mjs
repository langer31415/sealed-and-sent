// Storage-agnostic API for Sealed & Sent.
// `store` must provide: get(key) -> object|null, set(key, obj), del(key), list(prefix) -> [keys]
import crypto from 'node:crypto';

const newId = (bytes = 9) => crypto.randomBytes(bytes).toString('base64url');
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
const RETAIN_DAYS = 365;             // event data is deleted this long after the event date
const MAX_BODY = 200_000;            // bytes
const MAX_GUESTS = 1000;
const TEMPLATES = ['garden', 'arch', 'minimal', 'confetti', 'deco', 'night'];

const str = (v, max = 300) => (typeof v === 'string' ? v : v == null ? '' : String(v)).trim().slice(0, max);
const int = (v, lo, hi, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
const color = (v, d) => (/^#[0-9a-f]{6}$/i.test(v || '') ? v : d);
const day = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v : '');
const time = (v) => (/^\d{2}:\d{2}$/.test(v || '') ? v : '');

function cleanEvent(e = {}) {
  return {
    template: TEMPLATES.includes(e.template) ? e.template : 'garden',
    accent: color(e.accent, '#b5476a'),
    envelope: color(e.envelope, '#efe6da'),
    liner: ['none', 'dots', 'stripes', 'check', 'waves'].includes(e.liner) ? e.liner : 'dots',
    mono: str(e.mono, 3),
    pre: str(e.pre, 120),
    title: str(e.title, 120),
    hosts: str(e.hosts, 160),
    date: day(e.date), time: time(e.time), end: time(e.end),
    venue: str(e.venue, 160), addr: str(e.addr, 240),
    msg: str(e.msg, 1200),
    deadline: day(e.deadline),
    meals: str(e.meals, 300),
    question: str(e.question, 200),
    diet: e.diet === false || e.diet === '0' ? false : true,
    closed: !!e.closed,
  };
}

function cleanGuests(list) {
  if (!Array.isArray(list)) return [];
  return list.slice(0, MAX_GUESTS).map((g) => ({
    id: /^[\w-]{8,24}$/.test(g?.id || '') ? g.id : newId(),
    name: str(g?.name, 120),
    email: str(g?.email, 200),
    seats: int(g?.seats, 1, 50, 1),
  })).filter((g) => g.name);
}

function cleanRsvp(r = {}, guest, event) {
  const att = r.att === 'yes' ? 'yes' : r.att === 'no' ? 'no' : null;
  if (!att) return { error: 'Choose accept or decline.' };
  const meals = event.meals.split(',').map((s) => s.trim()).filter(Boolean);
  let people = [];
  if (att === 'yes') {
    people = (Array.isArray(r.people) ? r.people : []).slice(0, guest.seats).map((p) => ({
      name: str(p?.name, 120),
      meal: meals.includes(p?.meal) ? p.meal : '',
      diet: event.diet ? str(p?.diet, 200) : '',
    }));
    if (!people.length || people.some((p) => !p.name)) return { error: "Enter each guest's name." };
  }
  return { att, people, answer: str(r.answer, 500), note: str(r.note, 1000), at: new Date().toISOString() };
}

const ok = (body, status = 200) => ({ status, body });
const fail = (status, error) => ({ status, body: { error } });

function expired(ev) {
  if (!ev.event.date) return Date.now() - Date.parse(ev.created) > RETAIN_DAYS * 864e5 * 2;
  return Date.now() - Date.parse(ev.event.date + 'T00:00:00Z') > RETAIN_DAYS * 864e5;
}

async function loadEvent(store, id) {
  if (!/^[\w-]{8,24}$/.test(id || '')) return null;
  const ev = await store.get('event/' + id);
  if (!ev) return null;
  if (expired(ev)) { await purge(store, id); return null; }
  return ev;
}

async function purge(store, id) {
  for (const k of await store.list('rsvp/' + id + '/')) await store.del(k);
  await store.del('event/' + id);
}

function isAdmin(ev, key) {
  if (!key) return false;
  const a = Buffer.from(sha(key)), b = Buffer.from(ev.keyHash);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function allRsvps(store, id) {
  const out = {};
  for (const k of await store.list('rsvp/' + id + '/')) out[k.split('/').pop()] = await store.get(k);
  return out;
}

export async function handle({ method, path, key, body }, store) {
  if (body && body.length > MAX_BODY) return fail(413, 'Request too large.');
  let data = {};
  if (body) { try { data = JSON.parse(body); } catch { return fail(400, 'Invalid JSON.'); } }
  const [res, id, gid] = path.replace(/^\/+|\/+$/g, '').split('/');

  // Create an event: returns its id and a secret admin key (only shown once).
  if (res === 'events' && !id && method === 'POST') {
    if (data.website) return fail(400, 'Rejected.'); // honeypot for bots
    const eid = newId(), adminKey = newId(18);
    const ev = { id: eid, keyHash: sha(adminKey), created: new Date().toISOString(),
      event: cleanEvent(data.event), guests: cleanGuests(data.guests) };
    await store.set('event/' + eid, ev);
    return ok({ id: eid, adminKey }, 201);
  }

  if (res === 'events' && id) {
    const ev = await loadEvent(store, id);
    if (!ev || !isAdmin(ev, key)) return fail(404, 'Event not found or wrong key.');
    if (method === 'GET') return ok({ id, created: ev.created, event: ev.event, guests: ev.guests, rsvps: await allRsvps(store, id) });
    if (method === 'PUT') {
      if (data.event) ev.event = cleanEvent(data.event);
      if (data.guests) {
        ev.guests = cleanGuests(data.guests);
        const keep = new Set(ev.guests.map((g) => g.id));
        for (const k of await store.list('rsvp/' + id + '/')) if (!keep.has(k.split('/').pop())) await store.del(k);
      }
      await store.set('event/' + id, ev);
      return ok({ event: ev.event, guests: ev.guests });
    }
    if (method === 'DELETE') { await purge(store, id); return ok({ deleted: true }); }
    return fail(405, 'Method not allowed.');
  }

  // Guest-facing: only the guest's own party and response are ever returned.
  if (res === 'invite' && id && gid) {
    const ev = await loadEvent(store, id);
    const guest = ev?.guests.find((g) => g.id === gid);
    if (!guest) return fail(404, 'Invitation not found.');
    const rkey = 'rsvp/' + id + '/' + gid;
    if (method === 'GET') {
      return ok({ event: ev.event, guest: { name: guest.name, seats: guest.seats }, rsvp: await store.get(rkey) });
    }
    if (method === 'POST') {
      if (ev.event.closed) return fail(403, 'RSVPs for this event are closed.');
      const r = cleanRsvp(data, guest, ev.event);
      if (r.error) return fail(400, r.error);
      await store.set(rkey, r);
      return ok({ rsvp: r });
    }
    return fail(405, 'Method not allowed.');
  }
  return fail(404, 'Not found.');
}
