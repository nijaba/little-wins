// Penalties and warnings as a family's choice (families.penalties and families.warnings,
// migrations 14 and 15).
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

/** A family with both off (a save sending only penalties covers both), the balance at 20 and one past penalty and one past warning. */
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
  assert.equal(off.json.family.warnings, false);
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
  assert.equal(older.state.family.warnings, true, 'an older page sends no field: on');
  assert.equal(off.state.family.warnings, false, 'only penalties sent: warnings follow it');
  assert.equal(on.state.family.warnings, true);
  const both = await srv.newFamily({ penalties: true, warnings: false });
  assert.deepEqual(
    [both.state.family.penalties, both.state.family.warnings],
    [true, false],
    'both sent: each as asked',
  );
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

test('PN-03 with both off, a penalty is refused with penaltiesOff and a warning with warningsOff; points and marks work', async () => {
  const f = await srv.newFamily({ child: 'Off', penalties: false });
  const target = item(f.state, 'target', 'Reading 20 min');
  const pen = item(f.state, 'penalty');
  const challenge = item(f.state, 'challenge');
  const body = (i) => ({ child_id: f.childId, item_id: i.id });
  let r = await srv.api(f.jar, '/api/warn', body(target));
  assert.equal(r.status, 403);
  assert.equal(r.json.code, 'warningsOff');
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
  assert.equal(on.json.family.warnings, true, 'a page sending only penalties covers warnings too');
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

test('PN-09 a database from before migration 14 keeps penalties and warnings on for its families', () => {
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
        .prepare('SELECT penalties, warnings FROM families')
        .all()
        .map((r) => [r.penalties, r.warnings]),
      [[1, 1]],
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
  assert.equal(S.family.warnings, true);
  const pen = item(S, 'penalty');
  const r = await srv.api(j, '/api/add', { child_id: S.childId, item_id: pen.id });
  assert.equal(r.status, 200);
});

const save = (f, extra) =>
  srv.api(f.jar, '/api/family/save', { name: 'Test Family', timezone: 'UTC', ...extra });

test('PN-12 penalties off with warnings on records warnings but not penalties', async () => {
  const f = await srv.newFamily({ penalties: false, warnings: true });
  assert.equal(f.state.family.penalties, false);
  assert.equal(f.state.family.warnings, true);
  const target = item(f.state, 'target', 'Reading 20 min');
  const pen = item(f.state, 'penalty');
  const body = (i) => ({ child_id: f.childId, item_id: i.id });
  let r = await srv.api(f.jar, '/api/add', body(pen));
  assert.equal(r.status, 403);
  assert.equal(r.json.code, 'penaltiesOff');
  r = await srv.api(f.jar, '/api/warn', body(target));
  assert.equal(r.status, 200);
  assert.ok((await state(f)).hist.some((e) => e.kind === 'warn'));
});

test('PN-13 warnings off with penalties on records penalties but not warnings', async () => {
  const f = await srv.newFamily({ penalties: true, warnings: false });
  assert.equal(f.state.family.penalties, true);
  assert.equal(f.state.family.warnings, false);
  const target = item(f.state, 'target', 'Reading 20 min');
  const pen = item(f.state, 'penalty');
  const body = (i) => ({ child_id: f.childId, item_id: i.id });
  let r = await srv.api(f.jar, '/api/warn', body(target));
  assert.equal(r.status, 403);
  assert.equal(r.json.code, 'warningsOff');
  r = await srv.api(f.jar, '/api/add', body(pen));
  assert.equal(r.status, 200);
  assert.ok((await state(f)).hist.some((e) => e.points < 0));
});

test('PN-14 family/save sets each switch alone, and a page sending only penalties sets both', async () => {
  const f = await srv.newFamily({ penalties: true, warnings: true });
  let r = await save(f, { warnings: false });
  assert.deepEqual([r.json.family.penalties, r.json.family.warnings], [true, false]);
  r = await save(f, { name: 'Renamed' });
  assert.deepEqual([r.json.family.penalties, r.json.family.warnings], [true, false], 'kept');
  r = await save(f, { penalties: false, warnings: true });
  assert.deepEqual([r.json.family.penalties, r.json.family.warnings], [false, true]);
  r = await save(f, { penalties: true });
  assert.deepEqual([r.json.family.penalties, r.json.family.warnings], [true, true], 'old page');
  r = await save(f, { penalties: false });
  assert.deepEqual([r.json.family.penalties, r.json.family.warnings], [false, false], 'old page');
  assert.equal((await state(f)).family.warnings, false);
});

test('PN-15 setup and save refuse a warnings switch that is not a boolean', async () => {
  const j = jar();
  const who = { sub: `pn15-${process.pid}`, email: 'pn15@example.test', name: 'P' };
  assert.ok((await srv.signIn(j, 'google', who)).ok);
  for (const bad of ['no', 0, 1, 'false', {}]) {
    const r = await srv.api(j, '/api/setup', {
      family_name: 'X',
      child_name: 'Y',
      timezone: 'UTC',
      warnings: bad,
    });
    assert.equal(r.status, 400, JSON.stringify(bad));
    assert.equal(r.json.code, 'badRequest');
    assert.equal((await srv.api(j, '/api/state')).json.setup, true, 'still not set up');
  }
  const f = await srv.newFamily({ penalties: true, warnings: true });
  for (const bad of ['yes', 0, 1, 'false', {}]) {
    const r = await save(f, { warnings: bad });
    assert.equal(r.status, 400, JSON.stringify(bad));
    assert.equal(r.json.code, 'badRequest');
  }
  assert.equal((await state(f)).family.warnings, true, 'a refused save changed nothing');
});

test("PN-16 migration 15 copies each family's penalties into warnings", () => {
  const dir = tmpDir('pen-migrate15');
  try {
    const file = path.join(dir, 'v14.db');
    const db = require('../server/db').open(file);
    db.exec(`
      ALTER TABLE families DROP COLUMN warnings;
      PRAGMA user_version = 14;
      INSERT INTO families(name, timezone, penalties, created) VALUES('Off', 'UTC', 0, '2026-01-01');
      INSERT INTO families(name, timezone, penalties, created) VALUES('On', 'UTC', 1, '2026-01-01');
    `);
    db.close();
    const again = require('../server/db').open(file);
    assert.deepEqual(
      again
        .prepare('SELECT name, penalties, warnings FROM families ORDER BY id')
        .all()
        .map((r) => [r.name, r.penalties, r.warnings]),
      [
        ['Off', 0, 0],
        ['On', 1, 1],
      ],
    );
    assert.ok(again.prepare('PRAGMA user_version').get().user_version >= 15);
    again.close();
  } finally {
    removeDir(dir);
  }
});

test('PN-17 the warnings column defaults to on in the database, and setup writes what was asked', async () => {
  await srv.newFamily({ name: 'Warn off', penalties: true, warnings: false });
  await srv.newFamily({ name: 'Warn on' });
  const col = srv.sql((db) =>
    db
      .prepare(
        "SELECT dflt_value, \"notnull\" FROM pragma_table_info('families') WHERE name='warnings'",
      )
      .get(),
  );
  assert.equal(col.dflt_value, '1');
  assert.equal(col.notnull, 1);
  const get = (n) =>
    srv.sql((db) =>
      db.prepare('SELECT penalties, warnings FROM families WHERE name=?').all(n).at(-1),
    );
  assert.deepEqual({ ...get('Warn off') }, { penalties: 1, warnings: 0 });
  assert.deepEqual({ ...get('Warn on') }, { penalties: 1, warnings: 1 });
});
