(function () {
  var CLOUD_CFG_KEY = 'haers_cloud_db_config_v1';
  var DEFAULTS = {
    supabaseUrl: 'https://tawtnpqtaspimhgtlfhi.supabase.co',
    supabaseAnonKey: 'sb_publishable_oSooZM_LiNp_1OES9iHP2w__cU_ip-r'
  };

  function getConfig() {
    var base = Object.assign({}, DEFAULTS, window.__HAERS_CLOUD_DB__ || {});
    try {
      var saved = localStorage.getItem(CLOUD_CFG_KEY);
      if (saved) {
        var parsed = JSON.parse(saved);
        if (parsed && parsed.supabaseUrl && parsed.supabaseAnonKey) {
          base.supabaseUrl = String(parsed.supabaseUrl).trim().replace(/\/+$/, '');
          base.supabaseAnonKey = String(parsed.supabaseAnonKey).trim();
        }
      }
    } catch (e) {}
    base.supabaseUrl = String(base.supabaseUrl || '').trim().replace(/\/+$/, '');
    base.supabaseAnonKey = String(base.supabaseAnonKey || '').trim();
    return base;
  }

  function setConfig(cfg) {
    var clean = {
      supabaseUrl: String((cfg && cfg.supabaseUrl) || '').trim().replace(/\/+$/, ''),
      supabaseAnonKey: String((cfg && cfg.supabaseAnonKey) || '').trim()
    };
    try {
      if (!clean.supabaseUrl || !clean.supabaseAnonKey) {
        localStorage.removeItem(CLOUD_CFG_KEY);
      } else {
        localStorage.setItem(CLOUD_CFG_KEY, JSON.stringify(clean));
      }
    } catch (e) {}
    return clean;
  }

  function isConfigured() {
    var c = getConfig();
    return !!(c.supabaseUrl && c.supabaseAnonKey);
  }

  async function rest(tablePath, opts) {
    var c = getConfig();
    if (!c.supabaseUrl || !c.supabaseAnonKey) {
      throw new Error('尚未配置 Supabase Cloud Database');
    }
    var headers = Object.assign({
      apikey: c.supabaseAnonKey,
      Authorization: 'Bearer ' + c.supabaseAnonKey,
      'Content-Type': 'application/json'
    }, (opts && opts.headers) || {});

    var res = await fetch(c.supabaseUrl + '/rest/v1/' + tablePath, Object.assign({}, opts || {}, { headers: headers }));
    if (!res.ok) {
      var msg = await res.text();
      throw new Error('Supabase HTTP ' + res.status + ': ' + msg.slice(0, 180));
    }
    var text = await res.text();
    return text ? JSON.parse(text) : null;
  }

  async function ping() {
    await rest('haers_submissions?select=task_id&limit=1', { method: 'GET' });
    return true;
  }

  async function loadSubmissions(cycleId) {
    var q = cycleId ? 'haers_submissions?cycle_id=eq.' + encodeURIComponent(cycleId) + '&select=*' : 'haers_submissions?select=*';
    return (await rest(q, { method: 'GET' })) || [];
  }

  async function upsertSubmission(row) {
    return rest('haers_submissions?on_conflict=cycle_id,task_id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify(row)
    });
  }

  async function loadPenalties(cycleId) {
    var q = cycleId ? 'haers_penalties?cycle_id=eq.' + encodeURIComponent(cycleId) + '&select=*' : 'haers_penalties?select=*';
    return (await rest(q, { method: 'GET' })) || [];
  }

  async function upsertPenalty(row) {
    return rest('haers_penalties?on_conflict=cycle_id,target_id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify(row)
    });
  }

  async function loadAppState(key) {
    var rows = await rest('haers_app_state?key=eq.' + encodeURIComponent(key) + '&select=*', { method: 'GET' });
    return rows && rows[0] ? rows[0].payload : null;
  }

  async function saveAppState(key, payload) {
    return rest('haers_app_state?on_conflict=key', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify({ key: key, payload: payload, updated_at: new Date().toISOString() })
    });
  }

  async function insertRoleAudit(entry) {
    return rest('haers_role_audit', {
      method: 'POST',
      headers: { Prefer: 'resolution=ignore-duplicates' },
      body: JSON.stringify({
        id: entry.id,
        at: entry.at,
        action: entry.action,
        operator_id: entry.operatorId,
        operator_name: entry.operatorName,
        target_id: entry.targetId,
        target_name: entry.targetName,
        before_role: entry.beforeRole,
        after_role: entry.afterRole,
        auth_method: entry.authMethod,
        note: entry.note || ''
      })
    });
  }

  window.HaersCloudDB = {
    getConfig: getConfig,
    setConfig: setConfig,
    isConfigured: isConfigured,
    ping: ping,
    loadSubmissions: loadSubmissions,
    upsertSubmission: upsertSubmission,
    loadPenalties: loadPenalties,
    upsertPenalty: upsertPenalty,
    loadAppState: loadAppState,
    saveAppState: saveAppState,
    insertRoleAudit: insertRoleAudit
  };
})();
