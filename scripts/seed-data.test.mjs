import assert from 'node:assert/strict';
import test from 'node:test';
import { maintainDemo } from './seed-data.mjs';

// In-memory demo API. Never contact a live host during script tests.
function demo(t) {
  const me = { email: 'demo@mediatracker.app' };
  const library = [];
  const lists = [];
  const writes = [];
  let nextId = 0;
  function route(path, method, data) {
    if (path === '/api/auth/login') return { accessToken: 'demo' };
    if (method !== 'GET') writes.push(`${method} ${path}`);
    if (path === '/api/users/me') return Object.assign(me, data);
    const [, , resource, id, sub, itemId] = path.split('/');
    const rows = resource === 'library' ? library : resource === 'lists' ? lists : null;
    if (!rows) throw new Error('Unexpected resource');
    if (method === 'GET') return rows;
    if (method === 'POST') {
      const created = { id: String(++nextId), ...data };
      if (sub) rows.find(row => row.id === id).items.push(created);
      else {
        if (resource === 'lists') created.items = [];
        rows.push(created);
      }
      return created;
    }
    const row = rows.find(row => row.id === id);
    if (sub === 'review') return Object.assign(row, { rating: data.rating, reviewBody: data.body });
    if (itemId === 'order') {
      row.items = data.itemIds.map(key => row.items.find(item => item.id === key));
      return row;
    }
    const collection = itemId ? row.items : rows;
    const target = collection.find(entry => entry.id === (itemId || id));
    if (method === 'PATCH') {
      // Like the API: null leaves these unchanged unless explicitly cleared or the title is not started.
      const { clearSeasonNumber, clearProgressTotal, ...fields } = data;
      if (clearSeasonNumber) target.seasonNumber = null;
      if (clearProgressTotal) target.progressTotal = null;
      if (fields.status === 'PLANNED') target.progressUnit = null;
      for (const field of ['seasonNumber', 'progressTotal', 'progressUnit']) {
        if (fields[field] === null) delete fields[field];
      }
      return Object.assign(target, fields);
    }
    if (method === 'DELETE' && target) {
      collection.splice(collection.indexOf(target), 1);
      return null;
    }
    throw new Error('Unexpected request');
  }
  t.mock.method(globalThis, 'fetch', async (url, { method = 'GET', body }) =>
    Response.json(route(new URL(url).pathname, method, body && JSON.parse(body))));
  return { me, library, lists, writes };
}

test('reset restores profile, reviews, progress and ordered list, then repeats without writes', async t => {
  const state = demo(t);
  const { me, library, lists, writes } = state;
  await maintainDemo('--reset-demo');
  assert.equal(library.length, 13);
  assert.equal(lists.length, 1);
  assert.equal(lists[0].items.length, 4);
  assert.equal(me.displayName, 'Media Tracker Demo');
  const titled = title => library.find(row => row.title === title);
  assert.equal(library.filter(row => row.status === 'IN_PROGRESS').length, 3);
  assert.equal(titled('Severance').rating, null);
  assert.equal(titled('Severance').seasonNumber, 2);
  assert.equal(titled('Dune').progressUnit, 'PAGES');
  assert.equal(titled('Hollow Knight').progressTotal, null);
  const byId = () => library.toSorted((a, b) => `${a.kind}${a.externalId}`.localeCompare(`${b.kind}${b.externalId}`));
  const snapshot = () => JSON.stringify({ me, library: byId(), lists }, (key, value) => key === 'id' ? undefined : value);
  const baseline = snapshot();

  Object.assign(me, { displayName: 'Visitor', bio: 'Edited' });
  library.push({ ...library[0], id: 'visitor', externalId: 'other' });
  Object.assign(library[0], { privateEntry: true, rating: 1, reviewBody: 'Visitor review', status: 'PLANNED' });
  library.splice(12, 1);
  // A visitor finishes one title, starts another, and a third still has an outdated cover.
  Object.assign(titled('Severance'), { status: 'COMPLETED', progressCurrent: 10, completedAt: '2026-01-01', rating: 2, reviewBody: 'Visitor review' });
  Object.assign(titled('Arcane'), { status: 'IN_PROGRESS', startedAt: '2026-01-01', progressCurrent: 3 });
  titled('Breaking Bad').seasonNumber = 3;
  titled('Hollow Knight').progressTotal = 40;
  titled('1984').posterUrl = 'https://covers.openlibrary.org/b/id/1-L.jpg';
  lists.push({ id: 'extra', name: 'Visitor list', items: [] });
  lists[0].privateList = false;
  lists[0].items.reverse();
  lists[0].items.pop();
  lists[0].items[0].note = 'Changed';
  lists[0].items.push({ id: 'other-item', externalId: 'other', kind: 'MOVIE' });
  await maintainDemo('--reset-demo');
  assert.equal(snapshot(), baseline);
  writes.length = 0;
  await maintainDemo('--reset-demo');
  assert.deepEqual(writes, []);
});

test('wrong identity, unsupported API and invalid modes never trigger a full seed', async t => {
  const { me, writes, library } = demo(t);
  await assert.rejects(maintainDemo('--typo'), /Unknown demo action/);
  library.push({ id: 'old-api' });
  await assert.rejects(maintainDemo('--reset-demo'), /externalId/);
  me.email = 'personal@example.com';
  for (const mode of ['--reset-demo', '--demo-list-only']) {
    await assert.rejects(maintainDemo(mode), /non-demo/);
  }
  assert.deepEqual(writes, []);
});

test('list-only preserves edits and other data, failed verification prevents pruning', async t => {
  const { library, lists, writes } = demo(t);
  library.push({ kind: 'BOOK', id: 'other', externalId: 'other', seasonNumber: null, progressUnit: null });
  lists.push({ id: 'extra', name: 'Visitor list', items: [] });
  await maintainDemo('--demo-list-only');
  lists[1].items[0].note = 'Custom note';
  writes.length = 0;
  await maintainDemo('--demo-list-only');
  assert.deepEqual(writes, []);
  assert.equal(lists[1].items[0].note, 'Custom note');
  const fetch = globalThis.fetch;
  t.mock.method(globalThis, 'fetch', async (url, options) =>
    options.method === 'POST' && url.endsWith('/api/library') ? Response.json({}) : fetch(url, options));
  await assert.rejects(maintainDemo('--reset-demo'), /verification failed/);
  assert.equal(writes.some(write => write.startsWith('DELETE')), false);
});
