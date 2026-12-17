const http = require('http');
const https = require('https');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const QRCode = require('qrcode');
const { createSqliteStorage } = require('./db');

const PORT = Number(process.env.PORT || 3000);
const ROOT = __dirname;
const STORE_PATH = path.join(ROOT, 'data', 'store.json');
const DB_PATH = path.join(ROOT, 'data', 'haers360.db');
const sqliteStore = createSqliteStorage(DB_PATH);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml'
};

const ROLE_LABELS = { leader: '直属领导', subordinate: '下属', peer: '跨部门', hrbp: 'HRBP', penalty: '惩罚' };
const TOKEN_SECRET = 'haers-thailand-360-seed-v2';

function makeEmployeeToken(evId, cycleId) {
  const payload = Buffer.from(JSON.stringify({ e: evId, c: cycleId, v: 2 })).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

function makeTaskId(cycleId, evaluatorId, targetId, role) {
  return crypto.createHash('sha1').update(`${cycleId}|${evaluatorId}|${targetId}|${role}`).digest('hex').slice(0, 16);
}

function getLanIp() {
  const ifaces = os.networkInterfaces();
  const candidates = [];
  for (const name of Object.keys(ifaces)) {
    for (const net of ifaces[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        candidates.push({ name, address: net.address });
      }
    }
  }
  const preferred = candidates.find((c) => /^(wi-?fi|wlan|ethernet|eth)/i.test(c.name));
  if (preferred) return preferred.address;
  const nonVirtual = candidates.find((c) => !/(vethernet|virtual|vmware|vbox|loopback|local area connection\*)/i.test(c.name));
  if (nonVirtual) return nonVirtual.address;
  return candidates[0] ? candidates[0].address : '127.0.0.1';
}

function getBaseOrigin(req) {
  const host = (req && req.headers && req.headers.host) || '';
  if (host && !host.startsWith('127.0.0.1') && !host.startsWith('localhost')) {
    return 'http://' + host;
  }
  return `http://${getLanIp()}:${PORT}`;
}

function loadInitialEmployeeData() {
  const raw = fs.readFileSync(path.join(ROOT, 'data.js'), 'utf8');
  const jsonText = raw.replace(/^window\.__HAERS_TASKS_DATA__\s*=\s*/, '').replace(/;\s*$/, '');
  return JSON.parse(jsonText);
}

const employeeData = loadInitialEmployeeData();
const DEFAULT_EMP_TOKEN = 'eyJlIjoiMWU3MzgyOGYtNjhkYS00MzFhLWFiZjItMzE1NDI0N2ZmYTk5IiwiYyI6ImRjYjMxODNhLTQwY2QtNGY2Ni1iNjg2LTY1ZTc4YTM3NDMyZSIsInYiOjF9.87a11fef4faa2df7a22b420afd346de67646c46a6dd7070b11868af8c757b16a';

function createInitialStore() {
  const flatQuestions = [];
  for (const [role, list] of Object.entries(employeeData.questions || {})) {
    list.forEach((q, idx) => {
      flatQuestions.push({
        role,
        number: idx + 1,
        code: q.code || '',
        dimension: q.dimension,
        zh: q.zh,
        th: q.th,
        options: q.options
      });
    });
  }

  const seedPath = path.join(ROOT, 'data', 'seed-360.json');
  const seed = JSON.parse(fs.readFileSync(seedPath, 'utf8'));
  const cycleId = employeeData.cycle.id;

  const targets = seed.targets.map(([id, name, name_en, dept, dept_th, job, job_en]) => ({
    id,
    name,
    name_en: name_en || '',
    dept,
    dept_th: dept_th || '',
    job: job || '',
    job_en: job_en || ''
  }));

  const evaluators = seed.evaluators.map(([id, name]) => ({
    id,
    name,
    employee_id: id,
    token: makeEmployeeToken(id, cycleId)
  }));

  const assignments = seed.assignments.map(([evaluator, target, role]) => ({
    evaluator,
    target,
    role
  }));

  const targetMap = new Map(targets.map((t) => [t.id, t]));
  const evaluatorMap = new Map(evaluators.map((e) => [e.id, e]));

  const adminTasks = assignments.map((a) => {
    const ev = evaluatorMap.get(a.evaluator) || { id: a.evaluator, name: a.evaluator };
    const tg = targetMap.get(a.target) || { id: a.target, name: a.target, dept: '' };
    return {
      id: makeTaskId(cycleId, a.evaluator, a.target, a.role),
      evaluator_id: a.evaluator,
      evaluator_name: ev.name,
      employee_id: ev.employee_id || a.evaluator,
      target: a.target,
      target_name: tg.name,
      dept: tg.dept,
      role: a.role,
      submitted_at: null,
      score: null,
      source: 'employee',
      answers: null,
      version: 0,
      question_revision: 0,
      archived: false
    };
  });

  const cycle = {
    ...employeeData.cycle,
    config_revision: 1,
    targets,
    evaluators,
    assignments,
    questions: flatQuestions,
    tasks: adminTasks,
    penalties: {},
    audit: [
      {
        id: 'audit-1',
        at: '2026-11-10T08:00:00.000Z',
        actor: 'HR Admin (HAERS Thailand)',
        action: 'import',
        detail: JSON.stringify({ targets: targets.length, evaluators: evaluators.length, assignments: assignments.length, questions: flatQuestions.length })
      },
      {
        id: 'audit-2',
        at: '2026-11-10T08:05:00.000Z',
        actor: 'HR Admin (HAERS Thailand)',
        action: 'cycle_settings',
        detail: JSON.stringify({ status: 'open', label: employeeData.cycle.label })
      }
    ]
  };

  return {
    seedVersion: '360-v2',
    cycles: { [cycle.id]: cycle },
    hostConfig: {
      corpId: 'ww_haers_thailand',
      agentId: '1000012',
      corpSecret: '',
      redirectUri: `http://${getLanIp()}:${PORT}/api/auth/wecom/callback`,
      authMode: 'local_qr',
      hostUserId: 'wecom_host_01'
    },
    members: [
      {
        userId: 'wecom_host_01',
        name: 'HRBP',
        dept: '人力资源部',
        role: 'host',
        active: true,
        note: '默认最高权限 HRBP 账号，可管理 WeCom 接入与全部角色权限',
        updatedAt: '2026-11-10T08:00:00.000Z'
      },
      {
        userId: 'wecom_hr_01',
        name: 'HR 管理员',
        dept: '人力资源部',
        role: 'admin',
        active: true,
        note: '负责 360 评估周期配置、问卷维护与结果导出',
        updatedAt: '2026-11-10T08:00:00.000Z'
      },
      {
        userId: 'wecom_hr_02',
        name: '只读观察员',
        dept: '人力资源部',
        role: 'viewer',
        active: true,
        note: '只读审计权限，可查看汇总得分与填写进度',
        updatedAt: '2026-11-10T08:00:00.000Z'
      },
      {
        userId: 'TH-HR-01',
        name: 'Mr.Nattapon Trakultavee',
        dept: 'ฝ่ายทรัพยากรบุคคล',
        role: 'employee',
        active: true,
        employeeToken: DEFAULT_EMP_TOKEN,
        note: '普通员工账号，扫码后直接进入个人 360° 评价任务',
        updatedAt: '2026-11-10T08:00:00.000Z'
      }
    ],
    roleAudit: [
      {
        id: 'ra-init-1',
        at: '2026-11-10T08:00:00.000Z',
        action: 'member_create',
        operatorId: 'system',
        operatorName: 'System Init',
        targetId: 'wecom_host_01',
        targetName: 'HRBP',
        beforeRole: '—',
        afterRole: 'host',
        authMethod: 'System',
        note: '初始化 HRBP 账号'
      },
      {
        id: 'ra-init-2',
        at: '2026-11-10T08:01:00.000Z',
        action: 'member_create',
        operatorId: 'wecom_host_01',
        operatorName: 'HRBP',
        targetId: 'wecom_hr_01',
        targetName: 'HR 管理员',
        beforeRole: '—',
        afterRole: 'admin',
        authMethod: 'HRBP Console',
        note: '授予 HR 管理权限'
      },
      {
        id: 'ra-init-3',
        at: '2026-11-10T08:02:00.000Z',
        action: 'member_create',
        operatorId: 'wecom_host_01',
        operatorName: 'HRBP',
        targetId: 'TH-HR-01',
        targetName: 'Mr.Nattapon Trakultavee',
        beforeRole: '—',
        afterRole: 'employee',
        authMethod: 'HRBP Console',
        note: '普通员工 360° 评价入口账号'
      }
    ]
  };
}

function sanitizeLegacyMemberNames(parsed) {
  const nameFixes = {
    wecom_host_01: { old: '系统宿主 (Host Owner)', next: 'HRBP', dept: '人力资源部', note: '默认最高权限 HRBP 账号，可管理 WeCom 接入与全部角色权限' },
    wecom_hr_01: { old: '宋阳臣 (HR 管理员)', next: 'HR 管理员' },
    wecom_hr_02: { old: '赵英男 (只读观察员)', next: '只读观察员' }
  };
  let dirty = false;
  (parsed.members || []).forEach((m) => {
    const fix = nameFixes[m.userId];
    if (fix && (m.name === fix.old || /宋阳臣|赵英男|Host Owner|系统宿主/.test(m.name || ''))) {
      m.name = fix.next;
      if (fix.dept) m.dept = fix.dept;
      if (fix.note) m.note = fix.note;
      dirty = true;
    }
  });
  if (Array.isArray(parsed.roleAudit)) {
    parsed.roleAudit.forEach((a) => {
      if (/初始化系统宿主账号/.test(a.note || '')) { a.note = '初始化 HRBP 账号'; dirty = true; }
      if (/系统宿主 \(Host Owner\)/.test(a.operatorName || '')) { a.operatorName = 'HRBP'; dirty = true; }
      if (/系统宿主 \(Host Owner\)/.test(a.targetName || '')) { a.targetName = 'HRBP'; dirty = true; }
      if (/宋阳臣/.test(a.operatorName || '')) { a.operatorName = 'HR 管理员'; dirty = true; }
      if (/宋阳臣/.test(a.targetName || '')) { a.targetName = 'HR 管理员'; dirty = true; }
      if (/赵英男/.test(a.operatorName || '')) { a.operatorName = '只读观察员'; dirty = true; }
      if (/赵英男/.test(a.targetName || '')) { a.targetName = '只读观察员'; dirty = true; }
    });
  }
  return dirty;
}

function loadStore() {
  try {
    const fromDb = sqliteStore.readStore('360-v2');
    if (fromDb) {
      if (sanitizeLegacyMemberNames(fromDb)) saveStore(fromDb);
      return fromDb;
    }
  } catch (e) {
    console.error('SQLite read failed, checking JSON/seed:', e.message);
  }
  try {
    if (fs.existsSync(STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
      if (parsed && parsed.seedVersion === '360-v2' && parsed.cycles && parsed.members && parsed.hostConfig) {
        sanitizeLegacyMemberNames(parsed);
        saveStore(parsed);
        return parsed;
      }
    }
  } catch (e) {}
  const initial = createInitialStore();
  saveStore(initial);
  return initial;
}

function saveStore(s) {
  try {
    sqliteStore.writeStore(s);
  } catch (e) {
    console.error('Failed to persist store to SQLite:', e.message);
  }
}

let store = loadStore();
const qrTickets = new Map();
const sessions = new Map();

function appendRoleAudit(entry) {
  store.roleAudit.unshift({
    id: 'ra-' + Date.now() + '-' + crypto.randomBytes(2).toString('hex'),
    at: new Date().toISOString(),
    ...entry
  });
  if (store.roleAudit.length > 500) store.roleAudit.length = 500;
  saveStore(store);
}

function parseCookies(req) {
  const out = {};
  const raw = req.headers.cookie || '';
  raw.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  });
  return out;
}

function getPrimaryCycle() {
  const all = Object.values(store.cycles || {});
  return all.find((c) => c.status === 'open') || all[0];
}

function resolveLoginMember(userId) {
  const raw = String(userId || '').trim();
  if (!raw) return null;
  const lower = raw.toLowerCase();
  const member = store.members.find((m) => m.userId.toLowerCase() === lower);
  if (member) return member;
  const cyc = getPrimaryCycle();
  if (cyc && Array.isArray(cyc.evaluators)) {
    const ev = cyc.evaluators.find(
      (e) => String(e.id || '').toLowerCase() === lower || String(e.employee_id || '').toLowerCase() === lower
    );
    if (ev) {
      return {
        userId: ev.employee_id || ev.id,
        name: ev.name,
        dept: 'HAERS 360° 评估人',
        role: 'employee',
        active: true,
        employeeToken: ev.token
      };
    }
  }
  return null;
}

function getSessionUser(req) {
  const cookies = parseCookies(req);
  const sid = cookies.haers_sid;
  if (!sid) return null;
  const sess = sessions.get(sid);
  if (!sess) return null;
  const member = resolveLoginMember(sess.userId);
  if (!member || !member.active) return null;
  return { sid, member };
}

function buildQuestionsByRole(cycle) {
  const grouped = { leader: [], subordinate: [], peer: [], hrbp: [] };
  const list = (cycle && Array.isArray(cycle.questions) ? cycle.questions : [])
    .slice()
    .sort((a, b) => Number(a.number || 0) - Number(b.number || 0));
  list.forEach((q) => {
    if (!grouped[q.role]) grouped[q.role] = [];
    grouped[q.role].push({
      code: q.code || (String(q.role || 'Q')[0].toUpperCase() + String(q.number).padStart(2, '0')),
      dimension: q.dimension != null ? q.dimension : 0,
      zh: q.zh,
      th: q.th,
      options: q.options
    });
  });
  return grouped;
}

function syncCycleTasksFromAssignments(cycle) {
  const targetMap = new Map((cycle.targets || []).map((t) => [t.id, t]));
  const evalMap = new Map((cycle.evaluators || []).map((e) => [e.id, e]));
  (cycle.evaluators || []).forEach((e) => {
    if (!e.token) e.token = makeEmployeeToken(e.id, cycle.id);
  });

  const activeKeys = new Set();
  const nextTasks = [];
  const existingByKey = new Map();
  (cycle.tasks || []).forEach((t) => {
    const key = `${t.evaluator_id || t.evaluator_name}|${t.target}|${t.role}`;
    existingByKey.set(key, t);
  });

  (cycle.assignments || []).forEach((a) => {
    const key = `${a.evaluator}|${a.target}|${a.role}`;
    activeKeys.add(key);
    const ev = evalMap.get(a.evaluator) || { id: a.evaluator, name: a.evaluator, employee_id: a.evaluator };
    const tg = targetMap.get(a.target) || { id: a.target, name: a.target, dept: '' };
    const prev = existingByKey.get(key);
    if (prev) {
      nextTasks.push({
        ...prev,
        evaluator_id: a.evaluator,
        evaluator_name: ev.name,
        employee_id: ev.employee_id || a.evaluator,
        target_name: tg.name,
        dept: tg.dept,
        archived: false
      });
    } else {
      nextTasks.push({
        id: makeTaskId(cycle.id, a.evaluator, a.target, a.role),
        evaluator_id: a.evaluator,
        evaluator_name: ev.name,
        employee_id: ev.employee_id || a.evaluator,
        target: a.target,
        target_name: tg.name,
        dept: tg.dept,
        role: a.role,
        submitted_at: null,
        score: null,
        source: 'employee',
        answers: null,
        version: 0,
        question_revision: cycle.question_revision || 0,
        archived: false
      });
    }
  });

  (cycle.tasks || []).forEach((t) => {
    const key = `${t.evaluator_id || t.evaluator_name}|${t.target}|${t.role}`;
    if (!activeKeys.has(key) && t.submitted_at) {
      nextTasks.push({ ...t, archived: true });
    }
  });

  cycle.tasks = nextTasks;
}

function fetchJsonHttps(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (resp) => {
      let data = '';
      resp.on('data', (chunk) => { data += chunk; });
      resp.on('end', () => {
        try { resolve(JSON.parse(data)); } catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

function computeResults(cycle) {
  const rawWeights = { leader: 10, subordinate: 35, peer: 30, hrbp: 15, penalty: 10 };
  return cycle.targets.map((tg) => {
    const tTasks = cycle.tasks.filter((t) => t.target === tg.id && !t.archived);
    const pen = cycle.penalties[tg.id] || null;

    const blockScores = {};
    ['leader', 'subordinate', 'peer', 'hrbp'].forEach((role) => {
      const roleTasks = tTasks.filter((t) => t.role === role);
      const doneTasks = roleTasks.filter((t) => t.submitted_at && typeof t.score === 'number');
      const avg = doneTasks.length ? doneTasks.reduce((s, t) => s + t.score, 0) / doneTasks.length : null;
      blockScores[role] = { role, expected: roleTasks.length, received: doneTasks.length, score: avg };
    });

    const penScore = pen ? (pen.warnings === 0 ? 5 : 0) : null;
    blockScores.penalty = { role: 'penalty', expected: 1, received: pen ? 1 : 0, score: penScore };

    const activeRoles = Object.values(blockScores).filter((b) => b.score !== null);
    const activeWeightSum = activeRoles.reduce((s, b) => s + rawWeights[b.role], 0);
    const blocks = ['leader', 'subordinate', 'peer', 'hrbp', 'penalty'].map((role) => {
      const b = blockScores[role];
      const weight = b.score !== null && activeWeightSum > 0 ? (rawWeights[role] / activeWeightSum) * 100 : 0;
      return { ...b, weight };
    });

    const assessment_score = activeWeightSum > 0
      ? blocks.reduce((s, b) => s + (b.score !== null ? b.score * (b.weight / 100) : 0), 0)
      : null;

    let finalScore = assessment_score !== null ? assessment_score * 20 : null;
    if (pen && pen.warnings >= 2) finalScore = 0;

    const completed = tTasks.filter((t) => !!t.submitted_at).length;
    const expected = tTasks.length;
    const missing = blocks.filter((b) => b.score === null).map((b) => b.role);

    return {
      id: tg.id,
      external_id: tg.id,
      name: tg.name,
      dept: tg.dept,
      job: tg.job,
      completed,
      expected,
      blocks,
      assessment_score,
      score: finalScore,
      missing,
      penalty: pen,
      notice: pen && pen.warnings >= 2 ? '书面警告达到2次及以上，履职表现总分计为0分。' : '',
      archived: false
    };
  });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      try { resolve(JSON.parse(body || '{}')); } catch (e) { reject(e); }
    });
  });
}

function sendJson(res, status, data, extraHeaders) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...(extraHeaders || {}) });
  res.end(JSON.stringify(data));
}

function getRedirectTargetForMember(member) {
  if (member.role === 'employee') {
    const tok = member.employeeToken || DEFAULT_EMP_TOKEN;
    return '/#access=' + tok;
  }
  return '/admin';
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  const urlPath = parsedUrl.pathname;

  if (urlPath === '/api/health' && req.method === 'GET') {
    return sendJson(res, 200, { ok: true, db: sqliteStore.getStats() });
  }

  // ---- Real Scannable WeCom QR Authentication Routes ----
  if (urlPath === '/api/auth/wecom/qr' && req.method === 'GET') {
    const ticket = crypto.randomBytes(16).toString('hex');
    const expiresAt = Date.now() + 5 * 60 * 1000;
    const cfg = store.hostConfig;
    const lanOrigin = getBaseOrigin(req);

    const oauthUrl =
      'https://open.work.weixin.qq.com/wwopen/sso/qrConnect?appid=' +
      encodeURIComponent(cfg.corpId || '') +
      '&agentid=' + encodeURIComponent(cfg.agentId || '') +
      '&redirect_uri=' + encodeURIComponent(cfg.redirectUri || (lanOrigin + '/api/auth/wecom/callback')) +
      '&state=' + encodeURIComponent(ticket);

    const scanUrl = cfg.authMode === 'wecom_oauth'
      ? oauthUrl
      : `${lanOrigin}/scan?ticket=${encodeURIComponent(ticket)}`;

    const qrSvg = await QRCode.toString(scanUrl, {
      type: 'svg',
      errorCorrectionLevel: 'Q',
      margin: 2,
      width: 220,
      color: { dark: '#17345c', light: '#ffffff' }
    });

    qrTickets.set(ticket, { status: 'waiting', expiresAt, userId: null, sid: null });
    return sendJson(res, 200, {
      ticket,
      expiresAt,
      mode: cfg.authMode,
      corpId: cfg.corpId,
      agentId: cfg.agentId,
      scanUrl,
      oauthUrl,
      qrSvg
    });
  }

  if (urlPath === '/api/auth/wecom/mark-scanned' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      const rec = qrTickets.get(String(body.ticket || ''));
      if (!rec || Date.now() > rec.expiresAt) {
        return sendJson(res, 404, { error: '二维码已过期，请刷新电脑端二维码' });
      }
      if (rec.status === 'waiting') rec.status = 'scanned';
      return sendJson(res, 200, {
        ok: true,
        accounts: store.members.filter((m) => m.active).map((m) => ({
          userId: m.userId,
          name: m.name,
          role: m.role
        }))
      });
    } catch (e) {
      return sendJson(res, 400, { error: 'Invalid request' });
    }
  }

  if (urlPath === '/api/auth/wecom/confirm' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      const ticket = String(body.ticket || '').trim();
      const userId = String(body.userId || '').trim();
      const rec = qrTickets.get(ticket);
      if (!rec || Date.now() > rec.expiresAt) {
        return sendJson(res, 404, { error: '二维码已过期，请重新扫码' });
      }
      const member = resolveLoginMember(userId);
      if (!member) return sendJson(res, 403, { error: '该企业微信 UserID 未获得授权，请联系 HRBP' });
      if (!member.active) return sendJson(res, 403, { error: '该账号已被停用，请联系 HRBP' });

      const sid = crypto.randomBytes(24).toString('hex');
      sessions.set(sid, { userId: member.userId, createdAt: Date.now() });
      rec.status = 'confirmed';
      rec.userId = member.userId;
      rec.sid = sid;

      appendRoleAudit({
        action: 'wecom_login',
        operatorId: member.userId,
        operatorName: member.name,
        targetId: member.userId,
        targetName: member.name,
        beforeRole: member.role,
        afterRole: member.role,
        authMethod: 'WeCom Mobile Scan',
        note: '手机扫码确认登录'
      });
      return sendJson(res, 200, { ok: true });
    } catch (e) {
      return sendJson(res, 400, { error: 'Invalid confirm payload' });
    }
  }

  if (urlPath === '/api/auth/wecom/status' && req.method === 'GET') {
    const ticket = parsedUrl.searchParams.get('ticket') || '';
    const rec = qrTickets.get(ticket);
    if (!rec) return sendJson(res, 404, { status: 'expired', error: '二维码不存在或已失效' });
    if (Date.now() > rec.expiresAt) {
      rec.status = 'expired';
      return sendJson(res, 200, { status: 'expired' });
    }
    if (rec.status === 'confirmed' && rec.sid) {
      const member = resolveLoginMember(rec.userId);
      const redirectTo = member ? getRedirectTargetForMember(member) : '/admin';
      const sid = rec.sid;
      qrTickets.delete(ticket);
      return sendJson(
        res,
        200,
        { status: 'confirmed', userId: rec.userId, redirectTo },
        { 'Set-Cookie': `haers_sid=${sid}; Path=/; HttpOnly; SameSite=Lax` }
      );
    }
    return sendJson(res, 200, { status: rec.status });
  }

  if (urlPath === '/api/auth/wecom/userid-login' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      const userId = String(body.userId || '').trim();
      const member = resolveLoginMember(userId);
      if (!member) return sendJson(res, 403, { error: '该企业微信 UserID 未获得授权，请联系 HRBP' });
      if (!member.active) return sendJson(res, 403, { error: '该账号已被停用，请联系 HRBP' });

      const sid = crypto.randomBytes(24).toString('hex');
      sessions.set(sid, { userId: member.userId, createdAt: Date.now() });
      appendRoleAudit({
        action: 'wecom_login',
        operatorId: member.userId,
        operatorName: member.name,
        targetId: member.userId,
        targetName: member.name,
        beforeRole: member.role,
        afterRole: member.role,
        authMethod: 'WeCom UserID',
        note: '通过企业微信工号验证登录'
      });
      return sendJson(
        res,
        200,
        { ok: true, redirectTo: getRedirectTargetForMember(member) },
        { 'Set-Cookie': `haers_sid=${sid}; Path=/; HttpOnly; SameSite=Lax` }
      );
    } catch (e) {
      return sendJson(res, 400, { error: 'Invalid login payload' });
    }
  }

  if (urlPath === '/api/auth/wecom/callback' && req.method === 'GET') {
    const code = parsedUrl.searchParams.get('code') || '';
    const cfg = store.hostConfig;
    if (!code || !cfg.corpId || !cfg.corpSecret) {
      res.writeHead(302, { Location: '/admin?auth_error=wecom_not_configured' });
      res.end();
      return;
    }
    try {
      const tokenRes = await fetchJsonHttps(
        `https://qyapi.weixin.qq.com/cgi-bin/gettoken?corpid=${encodeURIComponent(cfg.corpId)}&corpsecret=${encodeURIComponent(cfg.corpSecret)}`
      );
      if (!tokenRes.access_token) throw new Error(tokenRes.errmsg || 'WeCom token error');
      const userRes = await fetchJsonHttps(
        `https://qyapi.weixin.qq.com/cgi-bin/auth/getuserinfo?access_token=${encodeURIComponent(tokenRes.access_token)}&code=${encodeURIComponent(code)}`
      );
      const userId = userRes.userid || userRes.UserId;
      const member = resolveLoginMember(userId);
      if (!member || !member.active) {
        res.writeHead(302, { Location: '/admin?auth_error=unauthorized_wecom_user' });
        res.end();
        return;
      }
      const sid = crypto.randomBytes(24).toString('hex');
      sessions.set(sid, { userId: member.userId, createdAt: Date.now() });
      appendRoleAudit({
        action: 'wecom_login',
        operatorId: member.userId,
        operatorName: member.name,
        targetId: member.userId,
        targetName: member.name,
        beforeRole: member.role,
        afterRole: member.role,
        authMethod: 'WeCom OAuth QR',
        note: '通过企业微信官方 OAuth 扫码登录'
      });
      res.writeHead(302, {
        'Set-Cookie': `haers_sid=${sid}; Path=/; HttpOnly; SameSite=Lax`,
        Location: getRedirectTargetForMember(member)
      });
      res.end();
    } catch (err) {
      res.writeHead(302, { Location: '/admin?auth_error=wecom_callback_failed' });
      res.end();
    }
    return;
  }

  if ((urlPath === '/api/auth/logout' && req.method === 'POST') || urlPath === '/logout') {
    const auth = getSessionUser(req);
    if (auth) {
      sessions.delete(auth.sid);
      appendRoleAudit({
        action: 'logout',
        operatorId: auth.member.userId,
        operatorName: auth.member.name,
        targetId: auth.member.userId,
        targetName: auth.member.name,
        beforeRole: auth.member.role,
        afterRole: auth.member.role,
        authMethod: 'Web Session',
        note: '安全退出管理后台'
      });
    }
    if (urlPath === '/logout') {
      res.writeHead(302, {
        'Set-Cookie': 'haers_sid=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax',
        Location: '/admin'
      });
      res.end();
      return;
    }
    return sendJson(res, 200, { ok: true }, { 'Set-Cookie': 'haers_sid=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax' });
  }

  // ---- Employee 360 APIs ----
  if (urlPath === '/api/employee/tasks' && req.method === 'GET') {
    const auth = req.headers.authorization || '';
    const token = auth.replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      return sendJson(res, 401, { error: '请使用HR提供的个人专属链接 / กรุณาใช้ลิงก์ส่วนตัวจาก HR' });
    }
    for (const cycle of Object.values(store.cycles || {})) {
      const ev = (cycle.evaluators || []).find((e) => e.token === token);
      if (ev) {
        const targetMap = new Map((cycle.targets || []).map((t) => [t.id, t]));
        const evTasks = (cycle.tasks || [])
          .filter((t) => !t.archived && (t.evaluator_id === ev.id || (!t.evaluator_id && t.evaluator_name === ev.name)))
          .map((t) => {
            const tg = targetMap.get(t.target) || {};
            return {
              id: t.id,
              role: t.role,
              target: t.target,
              name: tg.name || t.target_name || t.target,
              name_en: tg.name_en || '',
              dept: tg.dept || t.dept || '',
              dept_th: tg.dept_th || '',
              job: tg.job || '',
              job_en: tg.job_en || '',
              submitted_at: t.submitted_at || null,
              assignment_revision: t.version || 0
            };
          });
        return sendJson(res, 200, {
          name: ev.name,
          employee_id: ev.employee_id || ev.id,
          cycle: {
            id: cycle.id,
            label: cycle.label,
            status: cycle.status,
            deadline: cycle.deadline || null,
            question_revision: cycle.question_revision || 0
          },
          tasks: evTasks,
          questions: buildQuestionsByRole(cycle)
        });
      }
    }
    if (token === DEFAULT_EMP_TOKEN) {
      return sendJson(res, 200, employeeData);
    }
    return sendJson(res, 401, { error: '个人专属链接无效或已更新，请联系HR获取最新链接 / ลิงก์ไม่ถูกต้องหรือหมดอายุ' });
  }

  if (urlPath === '/api/employee/submit' && req.method === 'POST') {
    try {
      const auth = req.headers.authorization || '';
      const token = auth.replace(/^Bearer\s+/i, '').trim();
      const parsed = await readBody(req);
      let matched = false;

      for (const cycle of Object.values(store.cycles || {})) {
        const ev = (cycle.evaluators || []).find((e) => e.token === token);
        const task = (cycle.tasks || []).find((t) => t.id === parsed.id && !t.archived);
        if (task && (!ev || task.evaluator_id === ev.id || task.evaluator_name === ev.name)) {
          if (cycle.status !== 'open' || (cycle.deadline && Date.now() >= new Date(cycle.deadline).getTime())) {
            return sendJson(res, 400, { error: '本期评价尚未开放或已截止' });
          }
          if (task.submitted_at) {
            return sendJson(res, 400, { error: '该评价任务已提交，不可重复提交' });
          }
          const qs = buildQuestionsByRole(cycle)[task.role] || [];
          const selections = Array.isArray(parsed.selections) ? parsed.selections : [];
          if (!qs.length || selections.length !== qs.length) {
            return sendJson(res, 400, { error: '请完成全部题目后再提交' });
          }
          const dimBuckets = new Map();
          const itemScores = [];
          for (let i = 0; i < qs.length; i++) {
            const q = qs[i];
            const chosenId = String(selections[i] || '');
            const opt = (q.options || []).find((o) => String(o.id) === chosenId);
            if (!opt) {
              return sendJson(res, 400, { error: '存在未作答或无效的选项' });
            }
            const val = Number(opt.score);
            itemScores.push(val);
            const dimKey = String(q.dimension != null ? q.dimension : 0);
            if (!dimBuckets.has(dimKey)) dimBuckets.set(dimKey, []);
            dimBuckets.get(dimKey).push(val);
          }
          const dimAvgs = Array.from(dimBuckets.values()).map((arr) => arr.reduce((a, b) => a + b, 0) / arr.length);
          const avgScore = dimAvgs.length ? dimAvgs.reduce((a, b) => a + b, 0) / dimAvgs.length : 0;

          task.submitted_at = new Date().toISOString();
          task.score = Number(avgScore.toFixed(4));
          task.source = 'employee';
          task.answers = JSON.stringify(itemScores);
          cycle.audit.unshift({
            id: 'audit-' + Date.now() + '-' + crypto.randomBytes(2).toString('hex'),
            at: task.submitted_at,
            actor: task.evaluator_name,
            action: 'employee_submit',
            detail: JSON.stringify({ id: task.id, target: task.target, target_name: task.target_name, role: task.role, score: Number(avgScore.toFixed(2)) })
          });
          saveStore(store);
          matched = true;
          break;
        }
      }

      if (!matched && token === DEFAULT_EMP_TOKEN) {
        employeeData.tasks = employeeData.tasks.map((t) =>
          t.id === parsed.id ? { ...t, submitted_at: new Date().toISOString() } : t
        );
        matched = true;
      }

      if (!matched) {
        return sendJson(res, 404, { error: '未找到对应的评价任务 / ไม่พบรายการประเมิน' });
      }
      return sendJson(res, 200, { ok: true });
    } catch (err) {
      return sendJson(res, 400, { error: 'Invalid submission payload' });
    }
  }

  // ---- Admin & Host APIs ----
  if (urlPath.startsWith('/api/admin/')) {
    const auth = getSessionUser(req);
    if (!auth) {
      return sendJson(res, 401, { error: '请使用企业微信扫码登录 / กรุณาสแกน WeCom เพื่อเข้าสู่ระบบ' });
    }
    const currentMember = auth.member;
    if (currentMember.role === 'employee') {
      return sendJson(res, 403, { error: '普通员工账号无权访问管理后台，请前往员工评价页面', redirectTo: getRedirectTargetForMember(currentMember) });
    }
    const isHost = currentMember.role === 'host';
    const canEdit = currentMember.role === 'host' || currentMember.role === 'admin';

    if (urlPath.startsWith('/api/admin/host')) {
      if (!isHost) {
        return sendJson(res, 403, { error: '仅 HRBP 可访问权限管理页面' });
      }
      if (urlPath === '/api/admin/host' && req.method === 'GET') {
        const cfg = store.hostConfig;
        return sendJson(res, 200, {
          hostConfig: {
            corpId: cfg.corpId,
            agentId: cfg.agentId,
            hasSecret: !!cfg.corpSecret,
            secretMask: cfg.corpSecret ? '••••••••' + cfg.corpSecret.slice(-4) : '',
            redirectUri: cfg.redirectUri,
            authMode: cfg.authMode,
            hostUserId: cfg.hostUserId
          },
          members: store.members,
          roleAudit: store.roleAudit,
          dbStats: sqliteStore.getStats()
        });
      }
      if (urlPath === '/api/admin/host/config' && req.method === 'POST') {
        const body = await readBody(req);
        const cfg = store.hostConfig;
        const prevMode = cfg.authMode;
        cfg.corpId = String(body.corpId || '').trim();
        cfg.agentId = String(body.agentId || '').trim();
        if (body.corpSecret && !String(body.corpSecret).startsWith('••••')) {
          cfg.corpSecret = String(body.corpSecret).trim();
        }
        cfg.redirectUri = String(body.redirectUri || cfg.redirectUri).trim();
        cfg.authMode = body.authMode === 'wecom_oauth' ? 'wecom_oauth' : 'local_qr';
        cfg.hostUserId = String(body.hostUserId || cfg.hostUserId).trim();
        saveStore(store);

        appendRoleAudit({
          action: 'host_config',
          operatorId: currentMember.userId,
          operatorName: currentMember.name,
          targetId: cfg.corpId || 'WeCom',
          targetName: `WeCom (${cfg.agentId || '-'})`,
          beforeRole: prevMode,
          afterRole: cfg.authMode,
          authMethod: 'Host Console',
          note: `更新企业微信接入配置 (${cfg.authMode})`
        });
        return sendJson(res, 200, { ok: true });
      }
      if (urlPath === '/api/admin/host/members/save' && req.method === 'POST') {
        const body = await readBody(req);
        const userId = String(body.userId || '').trim();
        const name = String(body.name || '').trim();
        const dept = String(body.dept || '').trim();
        const role = ['host', 'admin', 'viewer', 'employee'].includes(body.role) ? body.role : 'viewer';
        const active = body.active !== false;
        const note = String(body.note || '').trim();
        if (!userId || !name) return sendJson(res, 400, { error: '企业微信 UserID 和姓名不能为空' });

        const existing = store.members.find((m) => m.userId === userId);
        if (existing) {
          const activeHostsAfter = store.members.filter((m) => (m.userId === userId ? (role === 'host' && active) : (m.role === 'host' && m.active))).length;
          if (activeHostsAfter < 1) {
            return sendJson(res, 400, { error: '系统至少需要保留一位启用状态的 HRBP 账号' });
          }
          const beforeRole = existing.role;
          const beforeActive = existing.active;
          existing.name = name;
          existing.dept = dept;
          existing.role = role;
          existing.active = active;
          existing.note = note;
          existing.updatedAt = new Date().toISOString();
          saveStore(store);

          let action = 'member_update';
          if (beforeRole !== role) action = 'role_change';
          else if (beforeActive !== active) action = active ? 'member_enable' : 'member_disable';

          appendRoleAudit({
            action,
            operatorId: currentMember.userId,
            operatorName: currentMember.name,
            targetId: userId,
            targetName: name,
            beforeRole: beforeRole + (beforeActive ? '' : ' (已停用)'),
            afterRole: role + (active ? '' : ' (已停用)'),
            authMethod: 'Host Console',
            note: note || (beforeRole !== role ? `变更角色：${beforeRole} → ${role}` : '更新成员资料')
          });
        } else {
          store.members.push({
            userId,
            name,
            dept,
            role,
            active,
            note,
            updatedAt: new Date().toISOString()
          });
          saveStore(store);
          appendRoleAudit({
            action: 'member_create',
            operatorId: currentMember.userId,
            operatorName: currentMember.name,
            targetId: userId,
            targetName: name,
            beforeRole: '—',
            afterRole: role,
            authMethod: 'Host Console',
            note: note || `新增企业微信授权成员 (${role})`
          });
        }
        return sendJson(res, 200, { ok: true });
      }
      if (urlPath === '/api/admin/host/members/delete' && req.method === 'POST') {
        const body = await readBody(req);
        const userId = String(body.userId || '').trim();
        const existing = store.members.find((m) => m.userId === userId);
        if (!existing) return sendJson(res, 404, { error: '成员不存在' });
        const activeHostsAfter = store.members.filter((m) => m.userId !== userId && m.role === 'host' && m.active).length;
        if (activeHostsAfter < 1) {
          return sendJson(res, 400, { error: '无法移除最后一位 HRBP 账号' });
        }
        store.members = store.members.filter((m) => m.userId !== userId);
        saveStore(store);
        appendRoleAudit({
          action: 'member_delete',
          operatorId: currentMember.userId,
          operatorName: currentMember.name,
          targetId: existing.userId,
          targetName: existing.name,
          beforeRole: existing.role,
          afterRole: '已移除',
          authMethod: 'Host Console',
          note: '从授权成员名单中移除'
        });
        return sendJson(res, 200, { ok: true });
      }
      return sendJson(res, 404, { error: 'Unknown host endpoint' });
    }

    const cycleList = Object.values(store.cycles);
    const requestedCycleId = parsedUrl.searchParams.get('cycle');
    const currentCycle = (requestedCycleId && store.cycles[requestedCycleId]) || cycleList[0];

    if (urlPath === '/api/admin/data' && req.method === 'GET') {
      const results = computeResults(currentCycle);
      const received = currentCycle.tasks.filter((t) => !!t.submitted_at && !t.archived).length;
      return sendJson(res, 200, {
        actor: `${currentMember.name} (${currentMember.userId})`,
        user: { userId: currentMember.userId, name: currentMember.name, dept: currentMember.dept, role: currentMember.role },
        canEdit,
        isHost,
        cycle: {
          id: currentCycle.id,
          label: currentCycle.label,
          status: currentCycle.status,
          deadline: currentCycle.deadline,
          config_revision: currentCycle.config_revision,
          question_revision: currentCycle.question_revision
        },
        cycles: cycleList.map((c) => ({ id: c.id, label: c.label, status: c.status })),
        counts: {
          targets: currentCycle.targets.length,
          evaluators: currentCycle.evaluators.length,
          received,
          tasks: currentCycle.tasks.length
        },
        results,
        tasks: currentCycle.tasks,
        questions: buildQuestionsByRole(currentCycle),
        audit: currentCycle.audit
      });
    }

    if (urlPath === '/api/admin/manage' && req.method === 'GET') {
      return sendJson(res, 200, {
        cycle: { id: currentCycle.id, label: currentCycle.label },
        revision: currentCycle.config_revision,
        data: {
          targets: currentCycle.targets,
          evaluators: currentCycle.evaluators,
          assignments: currentCycle.assignments,
          questions: currentCycle.questions
        }
      });
    }

    if (urlPath === '/api/admin/pending-evaluators' && req.method === 'GET') {
      const lanOrigin = getBaseOrigin(req);
      const rows = [];
      let pendingTasks = 0;
      currentCycle.evaluators.forEach((ev) => {
        const evTasks = currentCycle.tasks.filter(
          (t) => !t.archived && (t.evaluator_id === ev.id || (!t.evaluator_id && t.evaluator_name === ev.name))
        );
        const pending = evTasks.filter((t) => !t.submitted_at);
        if (pending.length) {
          pendingTasks += pending.length;
          const angleCounts = {};
          pending.forEach((p) => { angleCounts[p.role] = (angleCounts[p.role] || 0) + 1; });
          const angles = Object.keys(angleCounts).map((role) => ({
            role,
            name: ROLE_LABELS[role] || role,
            count: angleCounts[role]
          }));
          rows.push({
            id: ev.id,
            name: ev.name,
            employee_id: ev.employee_id,
            total: evTasks.length,
            completed: evTasks.length - pending.length,
            pending: pending.length,
            angles,
            details: pending.map((p) => ({ id: p.id, target_id: p.target, name: p.target_name, dept: p.dept, angle: ROLE_LABELS[p.role] || p.role })),
            url: `${lanOrigin}/#access=${ev.token}`
          });
        }
      });
      return sendJson(res, 200, {
        cycle: { id: currentCycle.id, label: currentCycle.label, status: currentCycle.status, deadline: currentCycle.deadline },
        generated_at: new Date().toISOString(),
        counts: { people: rows.length, tasks: pendingTasks },
        rows
      });
    }

    if (!canEdit) {
      return sendJson(res, 403, { error: '当前为只读权限，无法执行编辑操作' });
    }

    if (urlPath === '/api/admin/links' && req.method === 'GET') {
      const lanOrigin = getBaseOrigin(req);
      return sendJson(res, 200, {
        links: currentCycle.evaluators.map((ev) => ({
          id: ev.id,
          name: ev.name,
          employee_id: ev.employee_id,
          url: `${lanOrigin}/#access=${ev.token}`
        }))
      });
    }

    if (urlPath === '/api/admin/manual-score' && req.method === 'POST') {
      const body = await readBody(req);
      const targetCycle = store.cycles[body.cycle] || currentCycle;
      targetCycle.tasks = targetCycle.tasks.map((t) =>
        t.id === body.id
          ? {
              ...t,
              submitted_at: new Date().toISOString(),
              score: Number(body.score),
              source: 'hr_manual',
              recorded_by: currentMember.name,
              manual_note: String(body.note || ''),
              answers: null
            }
          : t
      );
      targetCycle.audit.unshift({
        id: 'audit-' + Date.now(),
        at: new Date().toISOString(),
        actor: currentMember.name,
        action: 'manual_score',
        detail: JSON.stringify({ id: body.id, score: body.score, note: body.note })
      });
      saveStore(store);
      return sendJson(res, 200, { ok: true });
    }

    if (urlPath === '/api/admin/manage/preview' && req.method === 'POST') {
      const body = await readBody(req);
      const targetCycle = store.cycles[body.cycle] || currentCycle;
      const changes = {
        targets: { after: targetCycle.targets.length, added: 0, updated: 0, removed: 0 },
        evaluators: { after: targetCycle.evaluators.length, added: 0, updated: 0, removed: 0 },
        assignments: { after: targetCycle.assignments.length, added: 0, updated: 0, removed: 0 },
        questions: { after: targetCycle.questions.length, added: 0, updated: 0, removed: 0 }
      };
      if (body.remove) {
        const sec = body.remove.section;
        if (changes[sec]) {
          changes[sec].removed = 1;
          changes[sec].after = Math.max(0, changes[sec].after - 1);
        }
      } else if (body.data) {
        Object.keys(body.data).forEach((sec) => {
          if (!changes[sec] || !Array.isArray(body.data[sec])) return;
          const items = body.data[sec];
          if (body.mode === 'replace') {
            changes[sec].after = items.length;
            changes[sec].added = items.length;
          } else {
            changes[sec].added = items.length;
            changes[sec].after += items.length;
          }
        });
      }
      return sendJson(res, 200, { changes, warnings: [] });
    }

    if (urlPath === '/api/admin/manage/save' && req.method === 'POST') {
      const body = await readBody(req);
      const targetCycle = store.cycles[body.cycle] || currentCycle;
      if (body.remove) {
        const { section, key } = body.remove;
        if (section === 'targets') targetCycle.targets = targetCycle.targets.filter((x) => x.id !== key);
        if (section === 'evaluators') targetCycle.evaluators = targetCycle.evaluators.filter((x) => x.id !== key);
        if (section === 'assignments') targetCycle.assignments = targetCycle.assignments.filter((x) => JSON.stringify([x.evaluator, x.target, x.role]) !== key);
        if (section === 'questions') targetCycle.questions = targetCycle.questions.filter((x) => JSON.stringify([x.role, x.number]) !== key);
      } else if (body.data) {
        ['targets', 'evaluators', 'assignments', 'questions'].forEach((sec) => {
          if (!Array.isArray(body.data[sec])) return;
          if (body.mode === 'replace') {
            targetCycle[sec] = body.data[sec];
          } else {
            body.data[sec].forEach((item) => {
              const idx = targetCycle[sec].findIndex((x) => {
                if (sec === 'assignments') return x.evaluator === item.evaluator && x.target === item.target && x.role === item.role;
                if (sec === 'questions') return x.role === item.role && Number(x.number) === Number(item.number);
                return x.id === item.id;
              });
              if (idx >= 0) targetCycle[sec][idx] = { ...targetCycle[sec][idx], ...item };
              else targetCycle[sec].push(item);
            });
          }
        });
      }
      targetCycle.config_revision = (targetCycle.config_revision || 0) + 1;
      syncCycleTasksFromAssignments(targetCycle);
      targetCycle.audit.unshift({
        id: 'audit-' + Date.now(),
        at: new Date().toISOString(),
        actor: currentMember.name,
        action: 'configuration_update',
        detail: JSON.stringify({ mode: body.mode || 'merge' })
      });
      saveStore(store);
      return sendJson(res, 200, { ok: true });
    }

    if (urlPath === '/api/admin/penalty' && req.method === 'POST') {
      const body = await readBody(req);
      const targetCycle = store.cycles[body.cycle] || currentCycle;
      targetCycle.penalties[body.target] = {
        warnings: Number(body.warnings),
        note: String(body.note || ''),
        updated_at: new Date().toISOString()
      };
      targetCycle.audit.unshift({
        id: 'audit-' + Date.now(),
        at: new Date().toISOString(),
        actor: currentMember.name,
        action: 'penalty_update',
        detail: JSON.stringify({ target: body.target, warnings: body.warnings, note: body.note })
      });
      saveStore(store);
      return sendJson(res, 200, { ok: true });
    }

    if (urlPath === '/api/admin/penalty/preview' && req.method === 'POST') {
      const body = await readBody(req);
      const targetCycle = store.cycles[body.cycle] || currentCycle;
      const records = [];
      const skipped = [];
      const targetById = new Map((targetCycle.targets || []).map((t) => [t.id, t]));
      (body.rows || []).forEach((r) => {
        const wNum = (r.warnings === '' || r.warnings == null) ? '' : Number(r.warnings);
        if (wNum === '' || !Number.isFinite(wNum)) skipped.push(r);
        else {
          const tg = targetById.get(r.id);
          records.push({ id: r.id, name: r.name || (tg && tg.name) || '', warnings: wNum, note: r.note || '', before: targetCycle.penalties[r.id] || null });
        }
      });
      return sendJson(res, 200, { records, skipped, stamp: String(Date.now()) });
    }

    if (urlPath === '/api/admin/penalty/import' && req.method === 'POST') {
      const body = await readBody(req);
      const targetCycle = store.cycles[body.cycle] || currentCycle;
      let count = 0;
      (body.rows || []).forEach((r) => {
        const wNum = (r.warnings === '' || r.warnings == null) ? NaN : Number(r.warnings);
        if (Number.isFinite(wNum)) {
          targetCycle.penalties[r.id] = { warnings: wNum, note: String(r.note || ''), updated_at: new Date().toISOString() };
          count++;
        }
      });
      targetCycle.audit.unshift({
        id: 'audit-' + Date.now(),
        at: new Date().toISOString(),
        actor: currentMember.name,
        action: 'penalty_import',
        detail: JSON.stringify({ count })
      });
      saveStore(store);
      return sendJson(res, 200, { ok: true, count });
    }

    if (urlPath === '/api/admin/settings' && req.method === 'POST') {
      const body = await readBody(req);
      const targetCycle = store.cycles[body.cycle] || currentCycle;
      targetCycle.label = String(body.label || targetCycle.label);
      targetCycle.status = String(body.status || targetCycle.status);
      targetCycle.deadline = body.deadline || null;
      targetCycle.audit.unshift({
        id: 'audit-' + Date.now(),
        at: new Date().toISOString(),
        actor: currentMember.name,
        action: 'cycle_settings',
        detail: JSON.stringify({ label: targetCycle.label, status: targetCycle.status, deadline: targetCycle.deadline })
      });
      saveStore(store);
      return sendJson(res, 200, { ok: true });
    }

    if (urlPath === '/api/admin/rotate' && req.method === 'POST') {
      const body = await readBody(req);
      const targetCycle = store.cycles[body.cycle] || currentCycle;
      targetCycle.evaluators = targetCycle.evaluators.map((ev) =>
        ev.id === body.id ? { ...ev, token: ev.token.split('.')[0] + '.' + Math.random().toString(16).slice(2) } : ev
      );
      targetCycle.audit.unshift({
        id: 'audit-' + Date.now(),
        at: new Date().toISOString(),
        actor: currentMember.name,
        action: 'rotate_link',
        detail: JSON.stringify({ evaluator: body.id })
      });
      saveStore(store);
      return sendJson(res, 200, { ok: true });
    }

    if (urlPath === '/api/admin/cycles/create' && req.method === 'POST') {
      const body = await readBody(req);
      const newId = 'cycle-' + Date.now();
      const src = body.copyFrom && store.cycles[body.copyFrom] ? store.cycles[body.copyFrom] : currentCycle;
      store.cycles[newId] = {
        id: newId,
        label: String(body.label || '新评估周期'),
        status: 'draft',
        deadline: null,
        config_revision: 1,
        question_revision: 0,
        targets: body.copyFrom ? JSON.parse(JSON.stringify(src.targets)) : [],
        evaluators: body.copyFrom ? JSON.parse(JSON.stringify(src.evaluators)) : [],
        assignments: body.copyFrom ? JSON.parse(JSON.stringify(src.assignments)) : [],
        questions: body.copyFrom ? JSON.parse(JSON.stringify(src.questions)) : [],
        tasks: body.copyFrom ? src.tasks.map((t) => ({ ...t, submitted_at: null, score: null, answers: null })) : [],
        penalties: {},
        audit: []
      };
      saveStore(store);
      return sendJson(res, 200, { cycle: newId });
    }

    return sendJson(res, 404, { error: 'Unknown admin endpoint' });
  }

  let mapped = urlPath;
  if (urlPath === '/') mapped = 'index.html';
  else if (urlPath === '/admin') mapped = 'admin.html';
  else if (urlPath === '/scan') mapped = 'scan.html';

  let filePath = path.join(ROOT, mapped);
  if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(ROOT, 'index.html');
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running at http://127.0.0.1:${PORT}/ (LAN: http://${getLanIp()}:${PORT}/)`);
});
