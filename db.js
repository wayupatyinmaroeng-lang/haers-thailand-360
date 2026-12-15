const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

function createSqliteStorage(dbPath) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = OFF;

    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT
    );

    CREATE TABLE IF NOT EXISTS host_config (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      corp_id TEXT,
      agent_id TEXT,
      corp_secret TEXT,
      redirect_uri TEXT,
      auth_mode TEXT,
      host_user_id TEXT
    );

    CREATE TABLE IF NOT EXISTS members (
      user_id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      dept TEXT,
      role TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      employee_token TEXT,
      note TEXT,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS role_audit (
      id TEXT PRIMARY KEY,
      sort_idx INTEGER NOT NULL,
      at TEXT,
      action TEXT,
      operator_id TEXT,
      operator_name TEXT,
      target_id TEXT,
      target_name TEXT,
      before_role TEXT,
      after_role TEXT,
      auth_method TEXT,
      note TEXT
    );

    CREATE TABLE IF NOT EXISTS cycles (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      status TEXT NOT NULL,
      deadline TEXT,
      imported INTEGER DEFAULT 1,
      config_revision INTEGER DEFAULT 1,
      question_revision INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS targets (
      cycle_id TEXT NOT NULL,
      id TEXT NOT NULL,
      name TEXT NOT NULL,
      name_en TEXT,
      dept TEXT,
      dept_th TEXT,
      job TEXT,
      job_en TEXT,
      PRIMARY KEY (cycle_id, id)
    );

    CREATE TABLE IF NOT EXISTS evaluators (
      cycle_id TEXT NOT NULL,
      id TEXT NOT NULL,
      name TEXT NOT NULL,
      employee_id TEXT,
      token TEXT,
      PRIMARY KEY (cycle_id, id)
    );

    CREATE TABLE IF NOT EXISTS assignments (
      cycle_id TEXT NOT NULL,
      evaluator TEXT NOT NULL,
      target TEXT NOT NULL,
      role TEXT NOT NULL,
      PRIMARY KEY (cycle_id, evaluator, target, role)
    );

    CREATE TABLE IF NOT EXISTS questions (
      cycle_id TEXT NOT NULL,
      role TEXT NOT NULL,
      number INTEGER NOT NULL,
      code TEXT,
      dimension INTEGER,
      zh TEXT,
      th TEXT,
      options_json TEXT,
      PRIMARY KEY (cycle_id, role, number)
    );

    CREATE TABLE IF NOT EXISTS tasks (
      cycle_id TEXT NOT NULL,
      id TEXT NOT NULL,
      evaluator_id TEXT,
      evaluator_name TEXT,
      employee_id TEXT,
      target TEXT NOT NULL,
      target_name TEXT,
      dept TEXT,
      role TEXT NOT NULL,
      submitted_at TEXT,
      score REAL,
      source TEXT,
      recorded_by TEXT,
      manual_note TEXT,
      answers TEXT,
      version INTEGER DEFAULT 0,
      question_revision INTEGER DEFAULT 0,
      archived INTEGER DEFAULT 0,
      PRIMARY KEY (cycle_id, id)
    );

    CREATE TABLE IF NOT EXISTS penalties (
      cycle_id TEXT NOT NULL,
      target_id TEXT NOT NULL,
      warnings INTEGER NOT NULL,
      note TEXT,
      updated_at TEXT,
      PRIMARY KEY (cycle_id, target_id)
    );

    CREATE TABLE IF NOT EXISTS cycle_audit (
      id TEXT PRIMARY KEY,
      cycle_id TEXT NOT NULL,
      sort_idx INTEGER NOT NULL,
      at TEXT,
      actor TEXT,
      action TEXT,
      detail TEXT
    );
  `);

  function readStore(expectedSeedVersion) {
    const verRow = db.prepare('SELECT value FROM meta WHERE key = ?').get('seedVersion');
    if (!verRow || verRow.value !== expectedSeedVersion) return null;

    const cfgRow = db.prepare('SELECT * FROM host_config WHERE id = 1').get();
    if (!cfgRow) return null;

    const hostConfig = {
      corpId: cfgRow.corp_id || '',
      agentId: cfgRow.agent_id || '',
      corpSecret: cfgRow.corp_secret || '',
      redirectUri: cfgRow.redirect_uri || '',
      authMode: cfgRow.auth_mode || 'local_qr',
      hostUserId: cfgRow.host_user_id || 'wecom_host_01'
    };

    const members = db.prepare('SELECT * FROM members').all().map((r) => ({
      userId: r.user_id,
      name: r.name,
      dept: r.dept || '',
      role: r.role,
      active: !!r.active,
      ...(r.employee_token ? { employeeToken: r.employee_token } : {}),
      note: r.note || '',
      updatedAt: r.updated_at || ''
    }));

    const roleAudit = db.prepare('SELECT * FROM role_audit ORDER BY sort_idx ASC').all().map((r) => ({
      id: r.id,
      at: r.at,
      action: r.action,
      operatorId: r.operator_id,
      operatorName: r.operator_name,
      targetId: r.target_id,
      targetName: r.target_name,
      beforeRole: r.before_role,
      afterRole: r.after_role,
      authMethod: r.auth_method,
      note: r.note || ''
    }));

    const cycleRows = db.prepare('SELECT * FROM cycles').all();
    const cycles = {};
    const qTargets = db.prepare('SELECT * FROM targets WHERE cycle_id = ?');
    const qEval = db.prepare('SELECT * FROM evaluators WHERE cycle_id = ?');
    const qAssn = db.prepare('SELECT * FROM assignments WHERE cycle_id = ?');
    const qQuest = db.prepare('SELECT * FROM questions WHERE cycle_id = ? ORDER BY role, number');
    const qTasks = db.prepare('SELECT * FROM tasks WHERE cycle_id = ?');
    const qPen = db.prepare('SELECT * FROM penalties WHERE cycle_id = ?');
    const qAudit = db.prepare('SELECT * FROM cycle_audit WHERE cycle_id = ? ORDER BY sort_idx ASC');

    cycleRows.forEach((cr) => {
      const penalties = {};
      qPen.all(cr.id).forEach((p) => {
        penalties[p.target_id] = {
          warnings: Number(p.warnings),
          note: p.note || '',
          updated_at: p.updated_at
        };
      });

      cycles[cr.id] = {
        id: cr.id,
        label: cr.label,
        status: cr.status,
        deadline: cr.deadline || null,
        imported: cr.imported != null ? Number(cr.imported) : 1,
        config_revision: Number(cr.config_revision || 1),
        config_lock: null,
        question_revision: Number(cr.question_revision || 0),
        targets: qTargets.all(cr.id).map((t) => ({
          id: t.id,
          name: t.name,
          name_en: t.name_en || '',
          dept: t.dept || '',
          dept_th: t.dept_th || '',
          job: t.job || '',
          job_en: t.job_en || ''
        })),
        evaluators: qEval.all(cr.id).map((e) => ({
          id: e.id,
          name: e.name,
          employee_id: e.employee_id || e.id,
          token: e.token || ''
        })),
        assignments: qAssn.all(cr.id).map((a) => ({
          evaluator: a.evaluator,
          target: a.target,
          role: a.role
        })),
        questions: qQuest.all(cr.id).map((q) => ({
          role: q.role,
          number: Number(q.number),
          code: q.code || '',
          dimension: q.dimension != null ? Number(q.dimension) : 0,
          zh: q.zh || '',
          th: q.th || '',
          options: q.options_json ? JSON.parse(q.options_json) : []
        })),
        tasks: qTasks.all(cr.id).map((t) => ({
          id: t.id,
          evaluator_id: t.evaluator_id || '',
          evaluator_name: t.evaluator_name || '',
          employee_id: t.employee_id || '',
          target: t.target,
          target_name: t.target_name || '',
          dept: t.dept || '',
          role: t.role,
          submitted_at: t.submitted_at || null,
          score: t.score != null ? Number(t.score) : null,
          source: t.source || 'employee',
          ...(t.recorded_by ? { recorded_by: t.recorded_by } : {}),
          ...(t.manual_note ? { manual_note: t.manual_note } : {}),
          answers: t.answers || null,
          version: Number(t.version || 0),
          question_revision: Number(t.question_revision || 0),
          archived: !!t.archived
        })),
        penalties,
        audit: qAudit.all(cr.id).map((a) => ({
          id: a.id,
          at: a.at,
          actor: a.actor,
          action: a.action,
          detail: a.detail || ''
        }))
      };
    });

    if (!Object.keys(cycles).length) return null;
    return {
      seedVersion: expectedSeedVersion,
      cycles,
      hostConfig,
      members,
      roleAudit
    };
  }

  function writeStore(s) {
    const insMeta = db.prepare('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)');
    const insHost = db.prepare(`
      INSERT OR REPLACE INTO host_config (id, corp_id, agent_id, corp_secret, redirect_uri, auth_mode, host_user_id)
      VALUES (1, ?, ?, ?, ?, ?, ?)
    `);
    const insMember = db.prepare(`
      INSERT OR REPLACE INTO members (user_id, name, dept, role, active, employee_token, note, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insRoleAudit = db.prepare(`
      INSERT OR REPLACE INTO role_audit (id, sort_idx, at, action, operator_id, operator_name, target_id, target_name, before_role, after_role, auth_method, note)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insCycle = db.prepare(`
      INSERT OR REPLACE INTO cycles (id, label, status, deadline, imported, config_revision, question_revision)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const insTarget = db.prepare(`
      INSERT OR REPLACE INTO targets (cycle_id, id, name, name_en, dept, dept_th, job, job_en)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insEval = db.prepare(`
      INSERT OR REPLACE INTO evaluators (cycle_id, id, name, employee_id, token)
      VALUES (?, ?, ?, ?, ?)
    `);
    const insAssn = db.prepare(`
      INSERT OR REPLACE INTO assignments (cycle_id, evaluator, target, role)
      VALUES (?, ?, ?, ?)
    `);
    const insQuest = db.prepare(`
      INSERT OR REPLACE INTO questions (cycle_id, role, number, code, dimension, zh, th, options_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insTask = db.prepare(`
      INSERT OR REPLACE INTO tasks (cycle_id, id, evaluator_id, evaluator_name, employee_id, target, target_name, dept, role, submitted_at, score, source, recorded_by, manual_note, answers, version, question_revision, archived)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insPen = db.prepare(`
      INSERT OR REPLACE INTO penalties (cycle_id, target_id, warnings, note, updated_at)
      VALUES (?, ?, ?, ?, ?)
    `);
    const insCycleAudit = db.prepare(`
      INSERT OR REPLACE INTO cycle_audit (id, cycle_id, sort_idx, at, actor, action, detail)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    db.exec('BEGIN IMMEDIATE');
    try {
      db.exec(`
        DELETE FROM host_config;
        DELETE FROM members;
        DELETE FROM role_audit;
        DELETE FROM cycles;
        DELETE FROM targets;
        DELETE FROM evaluators;
        DELETE FROM assignments;
        DELETE FROM questions;
        DELETE FROM tasks;
        DELETE FROM penalties;
        DELETE FROM cycle_audit;
      `);

      insMeta.run('seedVersion', String(s.seedVersion || '360-v2'));
      const cfg = s.hostConfig || {};
      insHost.run(
        String(cfg.corpId || ''),
        String(cfg.agentId || ''),
        String(cfg.corpSecret || ''),
        String(cfg.redirectUri || ''),
        String(cfg.authMode || 'local_qr'),
        String(cfg.hostUserId || 'wecom_host_01')
      );

      (s.members || []).forEach((m) => {
        insMember.run(
          String(m.userId),
          String(m.name || ''),
          String(m.dept || ''),
          String(m.role || 'viewer'),
          m.active ? 1 : 0,
          m.employeeToken ? String(m.employeeToken) : null,
          String(m.note || ''),
          String(m.updatedAt || '')
        );
      });

      (s.roleAudit || []).forEach((a, idx) => {
        insRoleAudit.run(
          String(a.id),
          idx,
          String(a.at || ''),
          String(a.action || ''),
          String(a.operatorId || ''),
          String(a.operatorName || ''),
          String(a.targetId || ''),
          String(a.targetName || ''),
          String(a.beforeRole || ''),
          String(a.afterRole || ''),
          String(a.authMethod || ''),
          String(a.note || '')
        );
      });

      Object.values(s.cycles || {}).forEach((c) => {
        insCycle.run(
          String(c.id),
          String(c.label || ''),
          String(c.status || 'open'),
          c.deadline || null,
          c.imported != null ? Number(c.imported) : 1,
          Number(c.config_revision || 1),
          Number(c.question_revision || 0)
        );
        (c.targets || []).forEach((t) => {
          insTarget.run(String(c.id), String(t.id), String(t.name || ''), String(t.name_en || ''), String(t.dept || ''), String(t.dept_th || ''), String(t.job || ''), String(t.job_en || ''));
        });
        (c.evaluators || []).forEach((e) => {
          insEval.run(String(c.id), String(e.id), String(e.name || ''), String(e.employee_id || e.id), String(e.token || ''));
        });
        (c.assignments || []).forEach((a) => {
          insAssn.run(String(c.id), String(a.evaluator), String(a.target), String(a.role));
        });
        (c.questions || []).forEach((q) => {
          insQuest.run(String(c.id), String(q.role), Number(q.number), String(q.code || ''), Number(q.dimension != null ? q.dimension : 0), String(q.zh || ''), String(q.th || ''), JSON.stringify(q.options || []));
        });
        (c.tasks || []).forEach((t) => {
          insTask.run(
            String(c.id),
            String(t.id),
            String(t.evaluator_id || ''),
            String(t.evaluator_name || ''),
            String(t.employee_id || ''),
            String(t.target),
            String(t.target_name || ''),
            String(t.dept || ''),
            String(t.role),
            t.submitted_at || null,
            typeof t.score === 'number' ? t.score : null,
            String(t.source || 'employee'),
            t.recorded_by ? String(t.recorded_by) : null,
            t.manual_note ? String(t.manual_note) : null,
            t.answers != null ? String(t.answers) : null,
            Number(t.version || 0),
            Number(t.question_revision || 0),
            t.archived ? 1 : 0
          );
        });
        Object.entries(c.penalties || {}).forEach(([tgId, p]) => {
          insPen.run(String(c.id), String(tgId), Number(p.warnings || 0), String(p.note || ''), String(p.updated_at || ''));
        });
        (c.audit || []).forEach((a, idx) => {
          insCycleAudit.run(String(a.id), String(c.id), idx, String(a.at || ''), String(a.actor || ''), String(a.action || ''), String(a.detail || ''));
        });
      });

      db.exec('COMMIT');
    } catch (err) {
      try { db.exec('ROLLBACK'); } catch (e2) {}
      throw err;
    }
  }

  function getStats() {
    const fileSize = fs.existsSync(dbPath) ? fs.statSync(dbPath).size : 0;
    const targets = db.prepare('SELECT COUNT(*) AS n FROM targets').get().n;
    const evaluators = db.prepare('SELECT COUNT(*) AS n FROM evaluators').get().n;
    const assignments = db.prepare('SELECT COUNT(*) AS n FROM assignments').get().n;
    const tasks = db.prepare('SELECT COUNT(*) AS n FROM tasks').get().n;
    const submitted = db.prepare('SELECT COUNT(*) AS n FROM tasks WHERE submitted_at IS NOT NULL').get().n;
    return { engine: 'SQLite (node:sqlite)', file: path.basename(dbPath), sizeBytes: fileSize, targets, evaluators, assignments, tasks, submitted };
  }

  return { db, readStore, writeStore, getStats };
}

module.exports = { createSqliteStorage };
