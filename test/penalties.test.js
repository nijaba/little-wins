// Penalties and warnings as a family's choice (families.penalties, migration 14).
// See docs/design.md, "Penalties and warnings: a family's choice".
const { test, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { jar, startServer, item, tmpDir, removeDir } = require('./helpers');

// Sign-in is limited to 10 a minute per server process, so each test gets a server of its own.
let srv;
beforeEach(async () => {
  srv = await startServer({ signup: 'open', allowlist: '*', env: { DEMO_FAMILIES: '1' } });
});
afterEach(() => srv.close());

const state = async (f) => (await srv.api(f.jar, '/api/state')).json;

/** A family with penalties off, the balance at 20 and one past penalty and one past warning. */
async function pastFamily() {
  const f = await srv.newFamily({ child: 'Pen', penalties: true });
  const target = item(f.state, 'target', 'Reading 20 min');
  const fixed = f.state.items.find((i) => i.kind === 'target' && i.pmin === i.pmax && i.pmin >= 10);
  const pen = item(f.state, 'penalty');
  const body = (i) => ({ child_id: f.childId, item_id: i.id });
  await srv.api(f.jar, '/api/add', body(fixed));
  await srv.api(f.jar, '/api/add', body(fixed));
  await srv.api(f.jar, '/api/add', body(pen));
  await srv.api(f.jar, '/api/warn', body(target));
  const off = await srv.api(f.jar, '/api/family/save', {
    name: 'Test Family',
    timezone: 'UTC',
    penalties: false,
  });
  assert.equal(off.json.family.penalties, false);
  return { f, target, fixed, pen, body, before: off.json };
}

test('PN-01 setup stores the choice: false, true, and true when the field is missing', async () => {
  const off = await srv.newFamily({ penalties: false });
  assert.equal(off.state.family.penalties, false);
  assert.equal((await state(off)).family.penalties, false);
  const on = await srv.newFamily({ penalties: true });
  assert.equal(on.state.family.penalties, true);
  const older = await srv.newFamily({});
  assert.equal(older.state.family.penalties, true, 'an older page sends no field: on');
});

test('PN-02 setup refuses a switch that is not a boolean, and creates nothing', async () => {
  const j = jar();
  const who = { sub: `pn02-${process.pid}`, email: 'pn02@example.test', name: 'P' };
  assert.ok((await srv.signIn(j, 'google', who)).ok);
  for (const bad of ['no', 0, 1, 'false', {}]) {
    const r = await srv.api(j, '/api/setup', {
      family_name: 'X',
      child_name: 'Y',
      timezone: 'UTC',
      penalties: bad,
    });
    assert.equal(r.status, 400, JSON.stringify(bad));
    assert.equal(r.json.code, 'badRequest');
    assert.equal((await srv.api(j, '/api/state')).json.setup, true, 'still not set up');
  }
});

test('PN-03 while off, a warning or a penalty is refused with penaltiesOff; points and marks work', async () => {
  const f = await srv.newFamily({ child: 'Off', penalties: false });
  const target = item(f.state, 'target', 'Reading 20 min');
  const pen = item(f.state, 'penalty');
  const challenge = item(f.state, 'challenge');
  const body = (i) => ({ child_id: f.childId, item_id: i.id });
  let r = await srv.api(f.jar, '/api/warn', body(target));
  assert.equal(r.status, 403);
  assert.equal(r.json.code, 'penaltiesOff');
  r = await srv.api(f.jar, '/api/add', body(pen));
  assert.equal(r.status, 403);
  assert.equal(r.json.code, 'penaltiesOff');
  const before = await state(f);
  assert.equal(before.hist.length, 0, 'nothing was recorded');
  assert.equal(before.balance, 0);
  r = await srv.api(f.jar, '/api/add', body(target));
  assert.equal(r.status, 200);
  assert.ok(r.json.balance > 0);
  r = await srv.api(f.jar, '/api/mark', { ...body(challenge), mark: 'perfect' });
  assert.equal(r.status, 200);
  // A refusal for an item that doesn't exist is still a 404, not a hint about the switch.
  r = await srv.api(f.jar, '/api/warn', { child_id: f.childId, item_id: 999999 });
  assert.equal(r.status, 404);
});

test('PN-04 while off, past penalties and warnings stay in History and the balance, and can be undone and noted', async () => {
  const { f, before } = await pastFamily();
  const kinds = before.hist.map((e) => e.kind);
  assert.ok(kinds.includes('warn'), 'the warning stays in History');
  assert.ok(
    before.hist.some((e) => e.kind === 'points' && e.points < 0),
    'the penalty stays',
  );
  const sum = before.hist.reduce((n, e) => n + e.points, 0);
  assert.equal(before.balance, Math.max(0, sum), 'the penalty still counts in the balance');
  const penEntry = before.hist.find((e) => e.points < 0);
  const warnEntry = before.hist.find((e) => e.kind === 'warn');
  let r = await srv.api(f.jar, '/api/entry/note', { id: warnEntry.id, note: 'for the record' });
  assert.equal(r.status, 200);
  assert.equal(r.json.hist.find((e) => e.id === warnEntry.id).note, 'for the record');
  r = await srv.api(f.jar, '/api/undo', { id: penEntry.id });
  assert.equal(r.status, 200);
  assert.ok(r.json.balance > before.balance, 'undoing the penalty gives the points back');
  r = await srv.api(f.jar, '/api/undo', { id: warnEntry.id });
  assert.equal(r.status, 200);
  assert.ok(!r.json.hist.some((e) => e.kind === 'warn'));
});

test('PN-05 turning it back on lets penalties and warnings be recorded again, and keeps the list', async () => {
  const { f, pen, target, body, before } = await pastFamily();
  assert.equal(before.items.filter((i) => i.kind === 'penalty').length > 0, true, 'list kept');
  const on = await srv.api(f.jar, '/api/family/save', {
    name: 'Test Family',
    timezone: 'UTC',
    penalties: true,
  });
  assert.equal(on.json.family.penalties, true);
  assert.equal((await srv.api(f.jar, '/api/add', body(pen))).status, 200);
  assert.equal((await srv.api(f.jar, '/api/warn', body(target))).status, 200);
});

test('PN-06 family/save switches it, keeps it when the field is missing, and refuses a non-boolean', async () => {
  const f = await srv.newFamily({ penalties: false });
  const save = (extra) =>
    srv.api(f.jar, '/api/family/save', { name: 'Test Family', timezone: 'UTC', ...extra });
  let r = await save({});
  assert.equal(r.json.family.penalties, false, 'missing field keeps off');
  r = await save({ penalties: true });
  assert.equal(r.json.family.penalties, true);
  r = await save({ name: 'Renamed' });
  assert.equal(r.json.family.penalties, true, 'missing field keeps on');
  for (const bad of ['yes', 0, 1, 'false', {}]) {
    r = await save({ penalties: bad });
    assert.equal(r.status, 400, JSON.stringify(bad));
    assert.equal(r.json.code, 'badRequest');
  }
  assert.equal((await state(f)).family.penalties, true, 'a refused save changed nothing');
  r = await save({ penalties: false });
  assert.equal(r.json.family.penalties, false);
});

test("PN-07 a child's device can't change the switch, or record a warning", async () => {
  const f = await srv.newFamily({ penalties: false });
  const dev = await srv.pairChild(f.jar, f.childId);
  const r = await srv.api(dev.jar, '/api/family/save', {
    name: 'Test Family',
    timezone: 'UTC',
    penalties: true,
  });
  assert.equal(r.status, 403);
  assert.equal((await state(f)).family.penalties, false);
  // A child's device can't record a warning either way.
  const target = item(f.state, 'target', 'Reading 20 min');
  const w = await srv.api(dev.jar, '/api/warn', { child_id: f.childId, item_id: target.id });
  assert.equal(w.status, 403);
});

test("PN-08 one family's switch never changes another's", async () => {
  const a = await srv.newFamily({ penalties: false });
  const b = await srv.newFamily({ penalties: true });
  await srv.api(a.jar, '/api/family/save', { name: 'A', timezone: 'UTC', penalties: true });
  await srv.api(b.jar, '/api/family/save', { name: 'B', timezone: 'UTC', penalties: false });
  assert.equal((await state(a)).family.penalties, true);
  assert.equal((await state(b)).family.penalties, false);
  // B, off, can't record a penalty; A, on, can, even with B's ids refused as unknown.
  const pen = item(a.state, 'penalty');
  assert.equal(
    (await srv.api(a.jar, '/api/add', { child_id: a.childId, item_id: pen.id })).status,
    200,
  );
  assert.equal(
    (await srv.api(b.jar, '/api/add', { child_id: a.childId, item_id: pen.id })).status,
    404,
  );
});

test('PN-09 a database from before migration 14 keeps penalties on for its families', () => {
  const dir = tmpDir('pen-migrate');
  try {
    const file = path.join(dir, 'v13.db');
    const db = require('../server/db').open(file);
    db.exec(`
      ALTER TABLE families DROP COLUMN penalties;
      PRAGMA user_version = 13;
      INSERT INTO families(name, timezone, created) VALUES('Old', 'UTC', '2026-01-01');
    `);
    db.close();
    const again = require('../server/db').open(file);
    assert.deepEqual(
      again
        .prepare('SELECT penalties FROM families')
        .all()
        .map((r) => r.penalties),
      [1],
    );
    assert.ok(again.prepare('PRAGMA user_version').get().user_version >= 14);
    again.close();
  } finally {
    removeDir(dir);
  }
});

test('PN-10 the column defaults to on in the database, and setup writes what was asked', async () => {
  const off = await srv.newFamily({ name: 'Pen off', penalties: false });
  const on = await srv.newFamily({ name: 'Pen on' });
  const col = srv.sql((db) =>
    db
      .prepare(
        "SELECT dflt_value, \"notnull\" FROM pragma_table_info('families') WHERE name='penalties'",
      )
      .get(),
  );
  assert.equal(col.dflt_value, '1');
  assert.equal(col.notnull, 1);
  const name = (f) => f.state.family.name;
  const get = (n) =>
    srv.sql((db) => db.prepare('SELECT penalties FROM families WHERE name=?').all(n).at(-1));
  assert.equal(get(name(off)).penalties, 0);
  assert.equal(get(name(on)).penalties, 1);
});

test('PN-11 a demo family has penalties and warnings on', async () => {
  const j = jar();
  const start = await srv.api(j, '/api/demo/start', {
    timezone: 'America/Chicago',
    language: 'en',
  });
  assert.equal(start.status, 200);
  const S = (await srv.api(j, '/api/state')).json;
  assert.equal(S.family.penalties, true);
  const pen = item(S, 'penalty');
  const r = await srv.api(j, '/api/add', { child_id: S.childId, item_id: pen.id });
  assert.equal(r.status, 200);
});
