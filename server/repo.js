/**
 * The family-scoped data layer. Every function takes the family ID first and every statement
 * filters on it; IDs that come from a request are only ever used together with that family ID,
 * so another family's IDs behave like IDs that don't exist. Routes never write SQL themselves.
 */
const config = require('./config');
const { seedStarter } = require('./db');
const { sha, randomToken } = require('./sessions');

const now = () => new Date().toISOString();

// One-time device codes: 10 characters from an alphabet without look-alikes (no 0/O, 1/I/L).
const CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
function newCode() {
  // randomInt is uniform (no modulo bias, which `byte % 31` would have).
  const { randomInt } = require('node:crypto');
  return Array.from({ length: 10 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');
}
/** Normalizes a typed code: upper case, no spaces or dashes. */
const normalizeCode = (code) =>
  String(code || '')
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '');

function createRepo(db) {
  const tx = (fn) => {
    db.exec('BEGIN');
    try {
      const result = fn();
      db.exec('COMMIT');
      return result;
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  };

  // --- Families -------------------------------------------------------------------------
  const family = (fid) => db.prepare('SELECT * FROM families WHERE id=?').get(fid);

  function updateFamily(fid, { name, timezone, weekStart, language, penalties, warnings }) {
    db.prepare(
      'UPDATE families SET name=?, timezone=?, week_start=?, language=?, penalties=?, warnings=? WHERE id=?',
    ).run(name, timezone, weekStart, language, penalties ? 1 : 0, warnings ? 1 : 0, fid);
  }

  /** Creates a family with its owner and first child; optionally the starter list, in its language. */
  function createFamily({
    name,
    timezone,
    weekStart = 1,
    language = 'en',
    penalties = true,
    warnings = true,
    ownerId,
    childName,
    starter,
  }) {
    return tx(() => {
      const fid = Number(
        db
          .prepare(
            'INSERT INTO families(name,timezone,week_start,language,penalties,warnings,created,last_active) VALUES(?,?,?,?,?,?,?,?)',
          )
          .run(
            name,
            timezone,
            weekStart,
            language,
            penalties ? 1 : 0,
            warnings ? 1 : 0,
            now(),
            now(),
          ).lastInsertRowid,
      );
      db.prepare('INSERT INTO memberships(family_id,user_id,role,created) VALUES(?,?,?,?)').run(
        fid,
        ownerId,
        'owner',
        now(),
      );
      db.prepare('INSERT INTO children(family_id,name,sort,created) VALUES(?,?,0,?)').run(
        fid,
        childName,
        now(),
      );
      if (starter) seedStarter(db, fid, language);
      return fid;
    });
  }

  /** The oldest family with no parents (data migrated from a single-family install), if any. */
  const unclaimedFamily = () =>
    db
      .prepare(
        'SELECT f.id FROM families f WHERE NOT EXISTS (SELECT 1 FROM memberships m WHERE m.family_id=f.id) ORDER BY f.id LIMIT 1',
      )
      .get()?.id ?? null;

  // --- Parents --------------------------------------------------------------------------
  /** Creates or refreshes a user from a sign-in identity; returns the user row. */
  function upsertUser(identity) {
    const t = now();
    db.prepare(
      `INSERT INTO users(provider,subject,email,login,domain,name,created,last_seen) VALUES(?,?,?,?,?,?,?,?)
       ON CONFLICT(provider,subject) DO UPDATE SET email=excluded.email, login=excluded.login,
       domain=excluded.domain, name=excluded.name, last_seen=excluded.last_seen`,
    ).run(
      identity.provider,
      identity.subject,
      identity.email ?? null,
      identity.login ?? null,
      identity.domain ?? null,
      identity.name,
      t,
      t,
    );
    return db
      .prepare('SELECT * FROM users WHERE provider=? AND subject=?')
      .get(identity.provider, identity.subject);
  }

  const user = (userId) => db.prepare('SELECT id, name FROM users WHERE id=?').get(userId) ?? null;

  /** A user as an identity for allowlist checks: { provider, email, login, domain }. */
  const identityOf = (userId) =>
    db.prepare('SELECT provider, email, login, domain FROM users WHERE id=?').get(userId) ?? null;

  const membershipOf = (userId) =>
    db.prepare('SELECT family_id, role FROM memberships WHERE user_id=?').get(userId) ?? null;

  const role = (fid, userId) =>
    db.prepare('SELECT role FROM memberships WHERE family_id=? AND user_id=?').get(fid, userId)
      ?.role ?? null;

  function addMember(fid, userId, memberRole) {
    db.prepare('INSERT INTO memberships(family_id,user_id,role,created) VALUES(?,?,?,?)').run(
      fid,
      userId,
      memberRole,
      now(),
    );
  }

  const parents = (fid) =>
    db
      .prepare(
        `SELECT u.id, u.name, u.provider, COALESCE(u.email, u.login) AS label, m.role
         FROM memberships m JOIN users u ON u.id=m.user_id WHERE m.family_id=? ORDER BY m.created, u.id`,
      )
      .all(fid);

  /** Removes a parent (not the owner) and ends their sessions in this family. */
  function removeParent(fid, userId) {
    return tx(() => {
      const r = db
        .prepare("DELETE FROM memberships WHERE family_id=? AND user_id=? AND role='parent'")
        .run(fid, userId);
      db.prepare("DELETE FROM sessions WHERE family_id=? AND user_id=? AND kind='parent'").run(
        fid,
        userId,
      );
      return r.changes > 0;
    });
  }

  /** Hands ownership to another parent of the same family; the old owner stays a parent. */
  function transferOwner(fid, fromUserId, toUserId) {
    return tx(() => {
      const to = db
        .prepare(
          "UPDATE memberships SET role='owner' WHERE family_id=? AND user_id=? AND role='parent'",
        )
        .run(fid, toUserId);
      if (!to.changes) return false;
      db.prepare("UPDATE memberships SET role='parent' WHERE family_id=? AND user_id=?").run(
        fid,
        fromUserId,
      );
      return true;
    });
  }

  // --- Invites (co-parents) ---------------------------------------------------------------
  function createInvite(fid, userId, ms) {
    const token = randomToken(24);
    const expires = new Date(Date.now() + ms).toISOString();
    db.prepare(
      'INSERT INTO invites(family_id,token_hash,created_by,created,expires) VALUES(?,?,?,?,?)',
    ).run(fid, sha(token), userId, now(), expires);
    return { token, expires };
  }

  const invites = (fid) =>
    db
      .prepare(
        'SELECT id, created, expires FROM invites WHERE family_id=? AND used_at IS NULL AND expires>? ORDER BY id',
      )
      .all(fid, now());

  const revokeInvite = (fid, id) =>
    db.prepare('DELETE FROM invites WHERE family_id=? AND id=?').run(fid, id).changes > 0;

  /** A usable invite by its token (not used, not expired), with the family name. */
  const findInvite = (token) =>
    typeof token === 'string' && token.length >= 16
      ? (db
          .prepare(
            `SELECT i.id, i.family_id, f.name AS family_name FROM invites i JOIN families f ON f.id=i.family_id
             WHERE i.token_hash=? AND i.used_at IS NULL AND i.expires>?`,
          )
          .get(sha(token), now()) ?? null)
      : null;

  const useInvite = (inviteId) =>
    db.prepare('UPDATE invites SET used_at=? WHERE id=? AND used_at IS NULL').run(now(), inviteId)
      .changes > 0;

  // --- Family invites (operator, SIGNUP_MODE=invite) ----------------------------------------
  // Installation-wide like the operator's counts: no family ID to scope them by. Only the
  // operator routes and sign-in reach them.
  function createFamilyInvite(userId, ms) {
    const token = randomToken(24);
    const expires = new Date(Date.now() + ms).toISOString();
    db.prepare(
      'INSERT INTO family_invites(token_hash,created_by,created,expires) VALUES(?,?,?,?)',
    ).run(sha(token), userId, now(), expires);
    return { token, expires };
  }

  /** Invites not used yet and not expired, oldest first. */
  const familyInvites = () =>
    db
      .prepare(
        'SELECT id, created, expires FROM family_invites WHERE used_at IS NULL AND expires>? ORDER BY id',
      )
      .all(now());

  const revokeFamilyInvite = (id) =>
    db.prepare('DELETE FROM family_invites WHERE id=? AND used_at IS NULL').run(id).changes > 0;

  /** A usable family invite by its token (not used, not expired), or null. */
  const findFamilyInvite = (token) =>
    typeof token === 'string' && token.length >= 16
      ? (db
          .prepare(
            'SELECT id FROM family_invites WHERE token_hash=? AND used_at IS NULL AND expires>?',
          )
          .get(sha(token), now()) ?? null)
      : null;

  /** Uses an invite up for this parent; true when it was still free. */
  const useFamilyInvite = (inviteId, userId) =>
    db
      .prepare('UPDATE family_invites SET used_by=?, used_at=? WHERE id=? AND used_at IS NULL')
      .run(userId, now(), inviteId).changes > 0;

  /** Whether this parent holds a used invite whose family is not created yet. */
  const holdsFamilyInvite = (userId) =>
    !!db.prepare('SELECT 1 FROM family_invites WHERE used_by=? AND family_id IS NULL').get(userId);

  /** Marks the parent's invite as spent on the family they just created. */
  const spendFamilyInvite = (userId, fid) =>
    db
      .prepare(
        'UPDATE family_invites SET family_id=? WHERE id=(SELECT id FROM family_invites WHERE used_by=? AND family_id IS NULL ORDER BY id LIMIT 1)',
      )
      .run(fid, userId);

  /** How many real families the installation holds (for LIMIT_FAMILIES). */
  const familyCount = () => db.prepare('SELECT COUNT(*) n FROM families').get().n;

  /**
   * Deletes families no device has used since `before` (an ISO time), with everything they own.
   * Families without parents (unclaimed, migrated data) wait for their owner and are kept.
   * Returns how many were deleted.
   */
  function deleteIdleFamilies(before) {
    const ids = db
      .prepare(
        `SELECT f.id FROM families f WHERE COALESCE(f.last_active, f.created) < ?
           AND EXISTS (SELECT 1 FROM memberships m WHERE m.family_id = f.id)`,
      )
      .all(before)
      .map((r) => r.id);
    for (const fid of ids) deleteFamily(fid);
    return ids.length;
  }

  /** True when LIMIT_FAMILIES is set and reached: no new family can be created. */
  const familiesFull = () => config.familyLimit != null && familyCount() >= config.familyLimit;

  // --- Children -----------------------------------------------------------------------------
  const children = (fid) =>
    db
      .prepare(
        'SELECT id, name, emoji, notify, own_emoji FROM children WHERE family_id=? ORDER BY sort, id',
      )
      .all(fid);

  const child = (fid, cid) =>
    db
      .prepare('SELECT id, name, emoji, notify, own_emoji FROM children WHERE family_id=? AND id=?')
      .get(fid, cid) ?? null;

  function addChild(fid, name, emoji = '') {
    const sort = db
      .prepare('SELECT COALESCE(MAX(sort),0)+1 s FROM children WHERE family_id=?')
      .get(fid).s;
    return Number(
      db
        .prepare('INSERT INTO children(family_id,name,sort,created,emoji) VALUES(?,?,?,?,?)')
        .run(fid, name, sort, now(), emoji).lastInsertRowid,
    );
  }

  /** Renames a child; `emoji` (when given) changes theirs too ('' removes it). */
  const renameChild = (fid, cid, name, emoji) =>
    (emoji === undefined
      ? db.prepare('UPDATE children SET name=? WHERE family_id=? AND id=?').run(name, fid, cid)
      : db
          .prepare('UPDATE children SET name=?, emoji=? WHERE family_id=? AND id=?')
          .run(name, emoji, fid, cid)
    ).changes > 0;

  /** Deletes a child with their history, devices and codes. Never the last child. */
  function deleteChild(fid, cid) {
    if (children(fid).length <= 1) return false;
    return db.prepare('DELETE FROM children WHERE family_id=? AND id=?').run(fid, cid).changes > 0;
  }

  // --- Behaviors, penalties, challenges -------------------------------------------------------
  // --- Who an item or reward is for: null = every child, else a list of child IDs ---------
  /** { id: [childId, …] } for the limited rows of `table` ('item' or 'reward') in a family. */
  function forMap(fid, table) {
    const map = {};
    const rows = db
      .prepare(`SELECT ${table}_id AS id, child_id FROM ${table}_children WHERE family_id=?`)
      .all(fid);
    for (const r of rows) {
      map[r.id] ??= [];
      map[r.id].push(r.child_id);
    }
    return map;
  }
  const withFor = (fid, table, rows) => {
    const map = forMap(fid, table);
    return rows.map(({ for_all, ...r }) => ({ ...r, for: for_all ? null : map[r.id] || [] }));
  };

  /**
   * Sets who a row is for: `children` null (or every child) means everyone; otherwise only those
   * of this family's children. IDs from another family are dropped.
   */
  function setFor(fid, table, id, children) {
    const own = new Set(
      db
        .prepare('SELECT id FROM children WHERE family_id=?')
        .all(fid)
        .map((c) => c.id),
    );
    const chosen = Array.isArray(children)
      ? [...new Set(children.map(Number))].filter((c) => own.has(c))
      : null;
    const everyone = !chosen || chosen.length === own.size;
    db.prepare(`UPDATE ${table}s SET for_all=? WHERE family_id=? AND id=?`).run(
      everyone ? 1 : 0,
      fid,
      id,
    );
    db.prepare(`DELETE FROM ${table}_children WHERE family_id=? AND ${table}_id=?`).run(fid, id);
    if (everyone) return;
    const add = db.prepare(
      `INSERT INTO ${table}_children(${table}_id,child_id,family_id) VALUES(?,?,?)`,
    );
    for (const c of chosen) add.run(id, c, fid);
  }

  /** Whether this family's item applies to the child (for everyone, or for them). */
  const itemAppliesTo = (fid, itemId, cid) =>
    !!db
      .prepare(
        `SELECT 1 FROM items i WHERE i.family_id=? AND i.id=? AND (i.for_all=1 OR EXISTS
           (SELECT 1 FROM item_children ic WHERE ic.family_id=i.family_id AND ic.item_id=i.id AND ic.child_id=?))`,
      )
      .get(fid, itemId, cid);

  const items = (fid) =>
    withFor(
      fid,
      'item',
      db.prepare('SELECT * FROM items WHERE family_id=? AND active=1 ORDER BY sort, id').all(fid),
    );

  const item = (fid, id) =>
    db.prepare('SELECT * FROM items WHERE family_id=? AND id=?').get(fid, id) ?? null;

  function saveItem(fid, { id, kind, name, note, pmin, pmax, children, emoji }) {
    if (id) {
      const ok =
        db
          .prepare(
            'UPDATE items SET name=?,note=?,pmin=?,pmax=? WHERE family_id=? AND id=? AND kind=? AND active=1',
          )
          .run(name, note, pmin, pmax, fid, id, kind).changes > 0;
      if (ok && children !== undefined) setFor(fid, 'item', id, children);
      if (ok && emoji !== undefined)
        db.prepare('UPDATE items SET emoji=? WHERE family_id=? AND id=?').run(emoji, fid, id);
      return ok;
    }
    const sort = db
      .prepare('SELECT COALESCE(MAX(sort),0)+1 s FROM items WHERE family_id=?')
      .get(fid).s;
    db.prepare(
      'INSERT INTO items(family_id,kind,name,note,pmin,pmax,sort,active) VALUES(?,?,?,?,?,?,?,1)',
    ).run(fid, kind, name, note, pmin, pmax, sort);
    const newId = Number(db.prepare('SELECT last_insert_rowid() id').get().id);
    if (children !== undefined) setFor(fid, 'item', newId, children);
    if (emoji)
      db.prepare('UPDATE items SET emoji=? WHERE family_id=? AND id=?').run(emoji, fid, newId);
    return true;
  }

  /** Hides an item; its history stays. */
  const deleteItem = (fid, id) =>
    db.prepare('UPDATE items SET active=0 WHERE family_id=? AND id=?').run(fid, id).changes > 0;

  // --- Rewards ------------------------------------------------------------------------------
  const rewards = (fid) =>
    withFor(
      fid,
      'reward',
      db
        .prepare(
          'SELECT id, name, emoji, stars, points, sort, for_all FROM rewards WHERE family_id=? ORDER BY sort, id',
        )
        .all(fid),
    );

  function saveReward(fid, { id, name, stars, points, children, emoji }) {
    if (id) {
      const ok =
        db
          .prepare('UPDATE rewards SET name=?,stars=?,points=? WHERE family_id=? AND id=?')
          .run(name, stars, points, fid, id).changes > 0;
      if (ok && children !== undefined) setFor(fid, 'reward', id, children);
      if (ok && emoji !== undefined)
        db.prepare('UPDATE rewards SET emoji=? WHERE family_id=? AND id=?').run(emoji, fid, id);
      return ok;
    }
    const sort = db
      .prepare('SELECT COALESCE(MAX(sort),0)+1 s FROM rewards WHERE family_id=?')
      .get(fid).s;
    db.prepare('INSERT INTO rewards(family_id,name,stars,points,sort) VALUES(?,?,?,?,?)').run(
      fid,
      name,
      stars,
      points,
      sort,
    );
    const newId = Number(db.prepare('SELECT last_insert_rowid() id').get().id);
    if (children !== undefined) setFor(fid, 'reward', newId, children);
    if (emoji)
      db.prepare('UPDATE rewards SET emoji=? WHERE family_id=? AND id=?').run(emoji, fid, newId);
    return true;
  }

  function deleteReward(fid, id) {
    const ok =
      db.prepare('DELETE FROM rewards WHERE family_id=? AND id=?').run(fid, id).changes > 0;
    if (ok) {
      db.prepare("DELETE FROM child_emoji WHERE family_id=? AND kind='reward' AND ref_id=?").run(
        fid,
        id,
      );
    }
    return ok;
  }

  /** Moves an item (within its kind) or a reward one place up (dir < 0) or down. */
  function move(fid, table, id, dir) {
    const list =
      table === 'rewards'
        ? db.prepare('SELECT id FROM rewards WHERE family_id=? ORDER BY sort, id').all(fid)
        : (() => {
            const row = item(fid, id);
            if (!row) return [];
            return db
              .prepare(
                'SELECT id FROM items WHERE family_id=? AND active=1 AND kind=? ORDER BY sort, id',
              )
              .all(fid, row.kind);
          })();
    const from = list.findIndex((x) => x.id === id);
    const to = from + dir;
    if (from < 0 || to < 0 || to >= list.length) return;
    list.splice(to, 0, list.splice(from, 1)[0]);
    const update = db.prepare(
      `UPDATE ${table === 'rewards' ? 'rewards' : 'items'} SET sort=? WHERE family_id=? AND id=?`,
    );
    tx(() => {
      list.forEach((x, k) => {
        update.run(k + 1, fid, x.id);
      });
    });
  }

  // --- Entries (per child) ----------------------------------------------------------------------
  /** A child's live entries in time order, with item names. */
  const entries = (fid, cid) =>
    db
      .prepare(
        `SELECT e.*, i.name AS iname, i.emoji AS iemoji FROM entries e LEFT JOIN items i ON i.id=e.item_id AND i.family_id=e.family_id
         WHERE e.family_id=? AND e.child_id=? AND e.undone=0 ORDER BY e.ts, e.id`,
      )
      .all(fid, cid);

  const firstEntryDay = (fid, cid) =>
    db.prepare('SELECT MIN(day) d FROM entries WHERE family_id=? AND child_id=?').get(fid, cid).d;

  /** Records an entry; `ts` defaults to now (the demo's made-up history passes past times). */
  function addEntry(fid, cid, { itemId, kind, points, note, day, userId, who, ts }) {
    db.prepare(
      'INSERT INTO entries(family_id,child_id,item_id,kind,points,note,day,ts,user_id,who) VALUES(?,?,?,?,?,?,?,?,?,?)',
    ).run(fid, cid, itemId, kind, points, note || '', day, ts || now(), userId ?? null, who);
  }

  /** Replaces a child's mark for an item and day. */
  function replaceMark(fid, cid, itemId, day, mark, userId, who, ts) {
    tx(() => {
      db.prepare(
        "UPDATE entries SET undone=1 WHERE family_id=? AND child_id=? AND kind='mark' AND item_id=? AND day=?",
      ).run(fid, cid, itemId, day);
      addEntry(fid, cid, { itemId, kind: 'mark', points: 0, note: mark, day, userId, who, ts });
    });
  }

  const undoEntry = (fid, id) =>
    db.prepare('UPDATE entries SET undone=1 WHERE family_id=? AND id=?').run(fid, id).changes > 0;
  /** Sets a parent's note on points or a warning (a mark's `note` holds the mark itself). */
  const setNote = (fid, id, note) =>
    db
      .prepare("UPDATE entries SET note=? WHERE family_id=? AND id=? AND kind IN ('points','warn')")
      .run(note, fid, id).changes > 0;

  // --- Encouragement: one message per child -------------------------------------------------
  /** Sets (or, with an empty text, clears) a child's message; false when the child isn't here. */
  function setMessage(fid, cid, text, userId, who) {
    if (!child(fid, cid)) return false;
    db.prepare('DELETE FROM messages WHERE family_id=? AND child_id=?').run(fid, cid);
    if (text) {
      db.prepare(
        'INSERT INTO messages(child_id,family_id,text,user_id,who,created) VALUES(?,?,?,?,?,?)',
      ).run(cid, fid, text, userId, who, now());
    }
    return true;
  }

  const message = (fid, cid) =>
    db
      .prepare('SELECT text, who, created FROM messages WHERE family_id=? AND child_id=?')
      .get(fid, cid) ?? null;

  // --- Evening reminders (Web Push), one subscription per parent device -------------------
  function setPush(fid, sessionId, { endpoint, p256dh, auth, time, kind = 'parent' }) {
    db.prepare('DELETE FROM push_subscriptions WHERE family_id=? AND session_id=?').run(
      fid,
      sessionId,
    );
    db.prepare(
      'INSERT INTO push_subscriptions(session_id,family_id,endpoint,p256dh,auth,time,kind,created) VALUES(?,?,?,?,?,?,?,?)',
    ).run(sessionId, fid, endpoint, p256dh, auth, time, kind, now());
  }

  // --- A child's own emoji (the hidden picker on their device) ------------------------------
  /** Lets a child pick their own emoji, or stops it; stopping clears what they picked. */
  function setOwnEmoji(fid, cid, on) {
    const ok =
      db
        .prepare('UPDATE children SET own_emoji=? WHERE family_id=? AND id=?')
        .run(on ? 1 : 0, fid, cid).changes > 0;
    if (ok && !on)
      db.prepare('DELETE FROM child_emoji WHERE family_id=? AND child_id=?').run(fid, cid);
    return ok;
  }

  /** { item: { id: emoji }, reward: { id: emoji } }: what one child picked. */
  function childEmoji(fid, cid) {
    const out = { item: {}, reward: {} };
    const rows = db
      .prepare('SELECT kind, ref_id, emoji FROM child_emoji WHERE family_id=? AND child_id=?')
      .all(fid, cid);
    for (const r of rows) out[r.kind][r.ref_id] = r.emoji;
    return out;
  }

  /** Saves a child's emoji for an item or reward of their family ('' goes back to the family's). */
  function setChildEmoji(fid, cid, kind, refId, emoji) {
    if (!emoji) {
      db.prepare(
        'DELETE FROM child_emoji WHERE family_id=? AND child_id=? AND kind=? AND ref_id=?',
      ).run(fid, cid, kind, refId);
      return;
    }
    db.prepare(
      `INSERT INTO child_emoji(child_id,family_id,kind,ref_id,emoji) VALUES(?,?,?,?,?)
       ON CONFLICT(child_id,kind,ref_id) DO UPDATE SET emoji=excluded.emoji`,
    ).run(cid, fid, kind, refId, emoji);
  }

  // --- Notices on a child's device -------------------------------------------------------
  /** Allows (or stops) notices for one child; stopping removes their devices' subscriptions. */
  function setNotify(fid, cid, on) {
    const ok =
      db
        .prepare('UPDATE children SET notify=? WHERE family_id=? AND id=?')
        .run(on ? 1 : 0, fid, cid).changes > 0;
    if (ok && !on) {
      db.prepare(
        `DELETE FROM push_subscriptions WHERE family_id=? AND kind='child'
           AND session_id IN (SELECT id FROM sessions WHERE family_id=? AND child_id=?)`,
      ).run(fid, fid, cid);
    }
    return ok;
  }

  /** The subscriptions of a child's devices. */
  const childPush = (fid, cid) =>
    db
      .prepare(
        `SELECT p.session_id, p.endpoint, p.p256dh, p.auth FROM push_subscriptions p
           JOIN sessions s ON s.id = p.session_id
         WHERE p.family_id=? AND p.kind='child' AND s.child_id=?`,
      )
      .all(fid, cid);

  /** Records that a notice was sent; false when it already had been (each one goes once). */
  const noticeOnce = (fid, cid, key) =>
    db
      .prepare('INSERT OR IGNORE INTO child_notices(child_id,family_id,key,sent) VALUES(?,?,?,?)')
      .run(cid, fid, key, now()).changes > 0;
  const clearPush = (fid, sessionId) =>
    db
      .prepare('DELETE FROM push_subscriptions WHERE family_id=? AND session_id=?')
      .run(fid, sessionId);
  const pushOf = (fid, sessionId) =>
    db
      .prepare('SELECT time FROM push_subscriptions WHERE family_id=? AND session_id=?')
      .get(fid, sessionId) ?? null;

  /** Whether some child still has a challenge (meant for them) without a mark on `day`. */
  function unmarked(fid, day) {
    const challenges = items(fid).filter((i) => i.kind === 'challenge');
    const marked = new Set(
      db
        .prepare(
          "SELECT child_id || '|' || item_id AS k FROM entries WHERE family_id=? AND kind='mark' AND day=? AND undone=0",
        )
        .all(fid, day)
        .map((r) => r.k),
    );
    return db
      .prepare('SELECT id FROM children WHERE family_id=?')
      .all(fid)
      .some(({ id: cid }) =>
        challenges.some(
          (c) => (c.for === null || c.for.includes(cid)) && !marked.has(`${cid}|${c.id}`),
        ),
      );
  }

  // Installation-wide, for the reminder scheduler (like the operator's counts): every
  // subscription with its family's time zone and language.
  const allPush = () =>
    db
      .prepare(
        `SELECT p.session_id, p.family_id, p.endpoint, p.p256dh, p.auth, p.time, p.last_day,
                f.timezone, f.language FROM push_subscriptions p JOIN families f ON f.id = p.family_id
         WHERE p.kind = 'parent'`,
      )
      .all();
  const pushSent = (sessionId, day) =>
    db.prepare('UPDATE push_subscriptions SET last_day=? WHERE session_id=?').run(day, sessionId);
  const dropPush = (sessionId) =>
    db.prepare('DELETE FROM push_subscriptions WHERE session_id=?').run(sessionId);

  /** The installation's VAPID keys, made on first use and kept in the database. */
  function vapid(make) {
    const row = db.prepare("SELECT value FROM app_settings WHERE key='vapid'").get();
    if (row) return JSON.parse(row.value);
    const keys = make();
    db.prepare("INSERT INTO app_settings(key,value) VALUES('vapid',?)").run(JSON.stringify(keys));
    return keys;
  }

  // --- Devices --------------------------------------------------------------------------------
  const sessions = (fid) =>
    db
      .prepare(
        `SELECT s.id, s.kind, s.device, s.created, s.last_seen, s.user_id, s.child_id,
                COALESCE(u.name, c.name) AS who
         FROM sessions s LEFT JOIN users u ON u.id=s.user_id LEFT JOIN children c ON c.id=s.child_id
         WHERE s.family_id=? ORDER BY s.last_seen DESC, s.id DESC`,
      )
      .all(fid);

  const revokeSession = (fid, id) =>
    db.prepare('DELETE FROM sessions WHERE family_id=? AND id=?').run(fid, id).changes > 0;

  /** A one-time code that pairs a device to one child. Returns the code and when it expires. */
  function createPairing(fid, cid, userId, ms) {
    const code = newCode();
    const expires = new Date(Date.now() + ms).toISOString();
    db.prepare(
      'INSERT INTO pairings(family_id,child_id,code_hash,created_by,created,expires) VALUES(?,?,?,?,?,?)',
    ).run(fid, cid, sha(code), userId, now(), expires);
    return { code, expires };
  }

  /**
   * Uses a code once: returns { familyId, childId }, or null if unknown, used or expired.
   * `accept(familyId)` may refuse (e.g. the family is at its device limit): then the code is
   * left unused and { familyId, refused: true } is returned.
   */
  function redeemPairing(code, accept = () => true) {
    const normalized = normalizeCode(code);
    if (normalized.length !== 10) return null;
    return tx(() => {
      const p = db
        .prepare('SELECT * FROM pairings WHERE code_hash=? AND used_at IS NULL AND expires>?')
        .get(sha(normalized), now());
      if (!p) return null;
      if (!accept(p.family_id)) return { familyId: p.family_id, refused: true };
      db.prepare('UPDATE pairings SET used_at=? WHERE id=?').run(now(), p.id);
      return { familyId: p.family_id, childId: p.child_id };
    });
  }

  // --- Change tracking, limits, export, deletion, operator counts ------------------------------
  /** Marks a family as changed (its state's ETag changes). */
  const bump = (fid) => {
    if (fid != null) db.prepare('UPDATE families SET version=version+1 WHERE id=?').run(fid);
  };

  /** How many of something a family has, for the per-family limits. */
  function count(fid, what, day) {
    const sql = {
      children: 'SELECT COUNT(*) n FROM children WHERE family_id=?',
      parents: 'SELECT COUNT(*) n FROM memberships WHERE family_id=?',
      items: 'SELECT COUNT(*) n FROM items WHERE family_id=? AND active=1',
      rewards: 'SELECT COUNT(*) n FROM rewards WHERE family_id=?',
      devices: 'SELECT COUNT(*) n FROM sessions WHERE family_id=?',
      entriesPerDay: 'SELECT COUNT(*) n FROM entries WHERE family_id=? AND day=?',
    }[what];
    return db.prepare(sql).get(...(what === 'entriesPerDay' ? [fid, day] : [fid])).n;
  }

  /** Everything a family has, for the owner to download. No tokens or hashes. */
  function exportFamily(fid) {
    const f = family(fid);
    return {
      format: 'little-wins-export',
      version: 1,
      exported: now(),
      family: { name: f.name, timezone: f.timezone, weekStart: f.week_start, created: f.created },
      parents: parents(fid).map((p) => ({
        name: p.name,
        provider: p.provider,
        account: p.label,
        role: p.role,
      })),
      children: db
        .prepare(
          'SELECT id, name, emoji, own_emoji, created FROM children WHERE family_id=? ORDER BY sort, id',
        )
        .all(fid),
      items: db
        .prepare(
          'SELECT id, kind, name, note, emoji, pmin, pmax, active, for_all FROM items WHERE family_id=? ORDER BY sort, id',
        )
        .all(fid),
      rewards: db
        .prepare(
          'SELECT id, name, emoji, stars, points, for_all FROM rewards WHERE family_id=? ORDER BY sort, id',
        )
        .all(fid),
      entries: db
        .prepare(
          `SELECT id, child_id, item_id, kind, points, note, day, ts, who, undone FROM entries
           WHERE family_id=? ORDER BY ts, id`,
        )
        .all(fid),
      messages: db
        .prepare(
          'SELECT child_id, text, who, created FROM messages WHERE family_id=? ORDER BY child_id',
        )
        .all(fid),
      // Emoji a child picked for themselves (shown on that child's devices only).
      childEmoji: db
        .prepare(
          'SELECT child_id, kind, ref_id, emoji FROM child_emoji WHERE family_id=? ORDER BY child_id, kind, ref_id',
        )
        .all(fid),
      // Items and rewards for some children only (for_all is 0 on those rows).
      itemsFor: db
        .prepare('SELECT item_id, child_id FROM item_children WHERE family_id=? ORDER BY 1, 2')
        .all(fid),
      rewardsFor: db
        .prepare('SELECT reward_id, child_id FROM reward_children WHERE family_id=? ORDER BY 1, 2')
        .all(fid),
    };
  }

  /**
   * Deletes a family and everything in it (rows cascade). Parents who belong to no other
   * family are deleted too, so no account details are kept for them.
   */
  function deleteFamily(fid) {
    return tx(() => {
      const userIds = db
        .prepare('SELECT user_id FROM memberships WHERE family_id=?')
        .all(fid)
        .map((r) => r.user_id);
      db.prepare('DELETE FROM families WHERE id=?').run(fid);
      const drop = db.prepare(
        'DELETE FROM users WHERE id=? AND NOT EXISTS (SELECT 1 FROM memberships WHERE user_id=?)',
      );
      for (const id of userIds) drop.run(id, id);
      return true;
    });
  }

  /** Aggregate numbers for the operator page. Never names or content. */
  function operatorStats() {
    const n = (sql, ...args) => db.prepare(sql).get(...args).n;
    const monthAgo = new Date(Date.now() - 30 * 864e5).toISOString();
    return {
      families: n('SELECT COUNT(*) n FROM families'),
      unclaimedFamilies: n(
        'SELECT COUNT(*) n FROM families f WHERE NOT EXISTS (SELECT 1 FROM memberships m WHERE m.family_id=f.id)',
      ),
      parents: n('SELECT COUNT(*) n FROM memberships'),
      children: n('SELECT COUNT(*) n FROM children'),
      devices: n('SELECT COUNT(*) n FROM sessions'),
      activeDevices30d: n('SELECT COUNT(*) n FROM sessions WHERE last_seen>?', monthAgo),
      entries: n('SELECT COUNT(*) n FROM entries'),
      dbBytes: db
        .prepare('SELECT page_count * page_size AS n FROM pragma_page_count(), pragma_page_size()')
        .get().n,
    };
  }

  /**
   * The operator dashboard's numbers: counts only, never a name, email or anything a family
   * recorded. Installation-wide (like operatorStats), so no family ID.
   */
  function dashboardStats(idleFamilyDays) {
    const n = (sql, ...args) => db.prepare(sql).get(...args).n;
    const ago = (days) => new Date(Date.now() - days * 864e5).toISOString();
    // New families per week, for the last 12 weeks (week 0 is the current 7 days).
    const weeks = Array.from({ length: 12 }, (_, i) => ({
      from: ago(7 * (i + 1)).slice(0, 10),
      families: n(
        'SELECT COUNT(*) n FROM families WHERE created>=? AND created<?',
        ago(7 * (i + 1)),
        ago(7 * i),
      ),
    })).reverse();
    return {
      ...operatorStats(),
      parentDevices: n("SELECT COUNT(*) n FROM sessions WHERE kind='parent'"),
      childDevices: n("SELECT COUNT(*) n FROM sessions WHERE kind='child'"),
      activeDevices1d: n('SELECT COUNT(*) n FROM sessions WHERE last_seen>?', ago(1)),
      activeDevices7d: n('SELECT COUNT(*) n FROM sessions WHERE last_seen>?', ago(7)),
      activeFamilies7d: n('SELECT COUNT(*) n FROM families WHERE last_active>?', ago(7)),
      activeFamilies30d: n('SELECT COUNT(*) n FROM families WHERE last_active>?', ago(30)),
      newFamilies30d: n('SELECT COUNT(*) n FROM families WHERE created>?', ago(30)),
      entries7d: n('SELECT COUNT(*) n FROM entries WHERE ts>?', ago(7)),
      reminders: n("SELECT COUNT(*) n FROM push_subscriptions WHERE kind='parent'"),
      childNotices: n("SELECT COUNT(*) n FROM push_subscriptions WHERE kind='child'"),
      openFamilyInvites: n(
        'SELECT COUNT(*) n FROM family_invites WHERE used_at IS NULL AND expires>?',
        new Date().toISOString(),
      ),
      // Families that will be deleted as idle within 30 days unless a device opens the app.
      idleSoon: idleFamilyDays
        ? n(
            'SELECT COUNT(*) n FROM families f WHERE COALESCE(last_active, created)<? AND EXISTS (SELECT 1 FROM memberships m WHERE m.family_id=f.id)',
            ago(idleFamilyDays - 30),
          )
        : 0,
      languages: db
        .prepare('SELECT language, COUNT(*) n FROM families GROUP BY language ORDER BY n DESC')
        .all()
        .map((r) => ({ language: r.language, families: r.n })),
      weeks,
    };
  }

  // Settings changed on the operator dashboard (server/settings.js). Installation-wide.
  const settings = () => db.prepare('SELECT key, value, updated FROM settings ORDER BY key').all();
  function setSetting(key, value, userId) {
    db.prepare(
      'INSERT INTO settings(key, value, updated, updated_by) VALUES(?,?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated=excluded.updated, updated_by=excluded.updated_by',
    ).run(key, value, new Date().toISOString(), userId ?? null);
  }
  const clearSetting = (key) => db.prepare('DELETE FROM settings WHERE key=?').run(key);

  return {
    tx,
    bump,
    count,
    exportFamily,
    deleteFamily,
    operatorStats,
    dashboardStats,
    settings,
    setSetting,
    clearSetting,
    createFamilyInvite,
    familyInvites,
    revokeFamilyInvite,
    findFamilyInvite,
    useFamilyInvite,
    holdsFamilyInvite,
    spendFamilyInvite,
    familyCount,
    familiesFull,
    deleteIdleFamilies,
    identityOf,
    family,
    updateFamily,
    createFamily,
    unclaimedFamily,
    upsertUser,
    user,
    membershipOf,
    role,
    addMember,
    parents,
    removeParent,
    transferOwner,
    createInvite,
    invites,
    revokeInvite,
    findInvite,
    useInvite,
    children,
    child,
    addChild,
    renameChild,
    deleteChild,
    items,
    item,
    saveItem,
    deleteItem,
    rewards,
    saveReward,
    deleteReward,
    setOwnEmoji,
    childEmoji,
    setChildEmoji,
    move,
    entries,
    firstEntryDay,
    addEntry,
    replaceMark,
    undoEntry,
    setPush,
    setNotify,
    childPush,
    noticeOnce,
    clearPush,
    pushOf,
    unmarked,
    allPush,
    pushSent,
    dropPush,
    vapid,
    itemAppliesTo,
    setMessage,
    message,
    setNote,
    sessions,
    revokeSession,
    createPairing,
    redeemPairing,
  };
}

module.exports = { createRepo, normalizeCode, CODE_ALPHABET };
