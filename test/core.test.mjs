// Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '../lib/core.mjs';

const DAY = 864e5;
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);

function setup() {
  const mem = new Map();
  const store = {
    get: async (k) => (mem.has(k) ? structuredClone(mem.get(k)) : null),
    set: async (k, v) => { mem.set(k, structuredClone(v)); },
    del: async (k) => { mem.delete(k); },
    list: async (p) => [...mem.keys()].filter((k) => k.startsWith(p)),
  };
  const call = (method, path, body, key) => core.handle({ method, path, key, body: body === undefined ? '' : JSON.stringify(body) }, store);
  const create = async (event = {}, guests = []) => {
    const r = await call('POST', 'events', { event, guests });
    const { id, adminKey } = r.body;
    return { id, key: adminKey, guests: (await call('GET', 'events/' + id, undefined, adminKey)).body.guests };
  };
  return { mem, store, call, create };
}

test('host and guest round trip, seats capped, wrong key refused', async () => {
  const { call, create } = setup();
  const e = await create({ title: 'Party', meals: 'Fish, Veg' }, [{ name: 'Rivera', seats: 2 }]);
  const path = `invite/${e.id}/${e.guests[0].id}`;
  const people = [{ name: 'A', meal: 'Fish' }, { name: 'B', meal: 'Nope' }, { name: 'C' }];
  const r = await call('POST', path, { att: 'yes', people });
  assert.equal(r.body.rsvp.people.length, 2);
  assert.equal(r.body.rsvp.people[1].meal, '');
  assert.equal((await call('GET', 'events/' + e.id, undefined, 'wrong')).status, 404);
  assert.equal((await call('GET', 'events/' + e.id, undefined, e.key)).body.rsvps[e.guests[0].id].att, 'yes');
});

test('closed events refuse replies; removing a guest erases their reply', async () => {
  const { mem, call, create } = setup();
  const e = await create({ title: 'P' }, [{ name: 'G' }]);
  const path = `invite/${e.id}/${e.guests[0].id}`;
  await call('POST', path, { att: 'no' });
  await call('PUT', 'events/' + e.id, { event: { title: 'P', closed: true } }, e.key);
  assert.equal((await call('POST', path, { att: 'no' })).status, 403);
  await call('PUT', 'events/' + e.id, { guests: [] }, e.key);
  assert.equal([...mem.keys()].filter((k) => k.startsWith('rsvp/')).length, 0);
});

test('a JSON body that is not an object is rejected, not a crash', async () => {
  const { call } = setup();
  for (const b of [null, 5, 'x', []]) assert.equal((await call('POST', 'events', b)).status, 400);
});

test('impossible dates and times are dropped', async () => {
  const { call, create } = setup();
  const e = await create({ title: 'P', date: '2027-99-99', time: '25:61', deadline: '2027-02-30' });
  const ev = (await call('GET', 'events/' + e.id, undefined, e.key)).body.event;
  assert.deepEqual([ev.date, ev.time, ev.deadline], ['', '', '']);
});

test('mistyping an old year does not erase a new event', async () => {
  const { call, create } = setup();
  const e = await create({ title: 'P', date: '2016-05-01' });
  assert.equal((await call('GET', 'events/' + e.id, undefined, e.key)).status, 200);
});

test('expired events are erased by the daily clean-up, without anyone opening them', async () => {
  const { mem, store, create } = setup();
  const old = await create({ title: 'Old' }, [{ name: 'G' }]);
  const live = await create({ title: 'Live', date: iso(Date.now() + 30 * DAY) });
  const rec = mem.get('event/' + old.id);
  rec.created = new Date(Date.now() - 500 * DAY).toISOString();
  rec.event.date = iso(Date.now() - 400 * DAY);
  mem.set(`rsvp/${old.id}/${old.guests[0].id}`, { att: 'no' });
  assert.equal(typeof core.purgeExpired, 'function');
  assert.equal(await core.purgeExpired(store), 1);
  assert.deepEqual([...mem.keys()], ['event/' + live.id]);
});

test('phone numbers are normalised and never shown to guests', async () => {
  const { call, create } = setup();
  const e = await create({ title: 'P', waInvite: 'Private wording' }, [
    { name: 'A', phone: '+44 (0)7700 900123', email: 'a@example.com' }, { name: 'B', phone: '0049 151 23456789' }, { name: 'C', phone: '07700 900123' }]);
  assert.deepEqual(e.guests.map((g) => g.phone), ['+447700900123', '+4915123456789', '']);
  const seen = JSON.stringify((await call('GET', `invite/${e.id}/${e.guests[0].id}`)).body);
  assert.ok(!/7700900123|a@example|Private wording/.test(seen));
});
