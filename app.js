(function () {
  var DEFAULT_OPTIONS = [
    { id: '1', score: 1, zh: '完全不符合', th: 'ไม่ตรงเลย' },
    { id: '2', score: 2, zh: '较不符合', th: 'ไม่ค่อยตรง' },
    { id: '3', score: 3, zh: '基本符合', th: 'ตรงในระดับพื้นฐาน' },
    { id: '4', score: 4, zh: '比较符合', th: 'ค่อนข้างตรง' },
    { id: '5', score: 5, zh: '非常符合', th: 'ตรงอย่างมาก' }
  ];

  var ROLE_ZH = {
    leader: '直属领导',
    subordinate: '下属评价',
    peer: '跨部门同事',
    hrbp: 'HRBP',
    penalty: '惩罚板块'
  };

  var ROLE_TH = {
    leader: 'ผู้บังคับบัญชาโดยตรง',
    subordinate: 'ผู้ใต้บังคับบัญชา',
    peer: 'เพื่อนร่วมงานต่างแผนก',
    hrbp: 'HRBP'
  };

  var DEFAULT_TOKEN = 'eyJlIjoiMWU3MzgyOGYtNjhkYS00MzFhLWFiZjItMzE1NDI0N2ZmYTk5IiwiYyI6ImRjYjMxODNhLTQwY2QtNGY2Ni1iNjg2LTY1ZTc4YTM3NDMyZSIsInYiOjF9.87a11fef4faa2df7a22b420afd346de67646c46a6dd7070b11868af8c757b16a';

  var state = {
    token: '',
    data: null,
    error: '',
    loading: false,
    activeTask: null,
    selections: [],
    lang: 'zh',
    confirmOpen: false,
    submitSuccess: false
  };

  function T(zh, th) {
    return state.lang === 'zh' ? zh : th;
  }

  function getName(item) {
    return (state.lang === 'th' && item.name_en) || item.name;
  }

  function getDept(item) {
    return state.lang === 'th' ? (item.dept_th || 'ไม่ระบุแผนก') : item.dept;
  }

  function getJob(item) {
    return state.lang === 'th' ? (item.job_en || 'Position not specified') : item.job;
  }

  function getOptions(q) {
    if (q && Array.isArray(q.options)) {
      return q.options.map(function (o, idx) {
        return {
          id: String(o.id != null ? o.id : (o.option_number != null ? o.option_number : idx + 1)),
          score: Number(o.score),
          zh: String(o.zh != null ? o.zh : ''),
          th: String(o.th != null ? o.th : '')
        };
      });
    }
    return DEFAULT_OPTIONS.map(function (o) {
      return {
        id: o.id,
        score: o.score,
        zh: (q && q['option' + o.score + '_zh']) || o.zh,
        th: (q && q['option' + o.score + '_th']) || o.th
      };
    });
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function cloneData(src) {
    return JSON.parse(JSON.stringify(src));
  }

  var isStaticHost = window.location.protocol === 'file:' || /\.github\.io$/i.test(window.location.hostname || '');

  function decodeTokenPayload(tok) {
    try {
      var part = String(tok || '').split('.')[0];
      if (!part) return null;
      var b64 = part.replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4) b64 += '=';
      return JSON.parse(decodeURIComponent(escape(atob(b64))));
    } catch (e) {
      return null;
    }
  }

  function decodeTokenEvaluatorId(tok) {
    var parsed = decodeTokenPayload(tok);
    return parsed && parsed.e ? String(parsed.e) : '';
  }

  function simpleTaskHash(str) {
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0; i < str.length; i++) {
      var ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
  }

  function computeSurveyScore(qs, selections) {
    var dimBuckets = {};
    var itemScores = [];
    for (var i = 0; i < qs.length; i++) {
      var q = qs[i];
      var chosenId = String(selections[i] || '');
      var opts = getOptions(q);
      var opt = opts.find(function (o) { return String(o.id) === chosenId; });
      if (!opt) return null;
      itemScores.push(Number(opt.score));
      var dimKey = String(q.dimension != null ? q.dimension : 0);
      if (!dimBuckets[dimKey]) dimBuckets[dimKey] = [];
      dimBuckets[dimKey].push(Number(opt.score));
    }
    var dimAvgs = Object.keys(dimBuckets).map(function (k) {
      var arr = dimBuckets[k];
      return arr.reduce(function (a, b) { return a + b; }, 0) / arr.length;
    });
    var avg = dimAvgs.length ? dimAvgs.reduce(function (a, b) { return a + b; }, 0) / dimAvgs.length : 0;
    return { score: Number(avg.toFixed(4)), answers: itemScores };
  }

  function buildQuestionsByRole(cycle, fallbackQuestions) {
    var qs = cycle && Array.isArray(cycle.questions) ? cycle.questions : [];
    if (!qs.length) return fallbackQuestions;
    var out = { leader: [], subordinate: [], peer: [], hrbp: [] };
    qs.slice().sort(function (a, b) {
      return Number(a.number || 0) - Number(b.number || 0);
    }).forEach(function (q) {
      if (!q || !q.role) return;
      if (!out[q.role]) out[q.role] = [];
      out[q.role].push({
        code: q.code || '',
        dimension: q.dimension,
        zh: q.zh || '',
        th: q.th || '',
        options: q.options
      });
    });
    return out;
  }

  async function loadLiveCycleStore() {
    var localSaved = null;
    try {
      localSaved = JSON.parse(localStorage.getItem('haers_enterprise_store_v2') || 'null');
    } catch (e) {}
    var cloudSaved = null;
    if (window.HaersCloudDB && window.HaersCloudDB.isConfigured()) {
      try {
        cloudSaved = await window.HaersCloudDB.loadAppState('cycles_v1');
      } catch (e) {}
    }
    var chosen = null;
    if (cloudSaved && cloudSaved.cycles && (!localSaved || !localSaved.cloudUpdatedAt || (cloudSaved.updatedAt && cloudSaved.updatedAt >= localSaved.cloudUpdatedAt))) {
      chosen = cloudSaved;
    } else if (localSaved && localSaved.cycles) {
      chosen = localSaved;
    } else if (cloudSaved && cloudSaved.cycles) {
      chosen = cloudSaved;
    }
    return chosen;
  }

  function pickCycleFromStore(storeObj, preferredCycleId) {
    if (!storeObj || !storeObj.cycles) return null;
    if (preferredCycleId && preferredCycleId !== 'seed' && storeObj.cycles[preferredCycleId]) {
      return storeObj.cycles[preferredCycleId];
    }
    var all = Object.keys(storeObj.cycles).map(function (k) { return storeObj.cycles[k]; });
    return all.find(function (c) { return c.status === 'open'; }) || all[0] || null;
  }

  async function loadStaticTasks(tok) {
    var base = cloneData(window.__HAERS_TASKS_DATA__);
    var tokPayload = decodeTokenPayload(tok);
    var evId = tokPayload && tokPayload.e ? String(tokPayload.e) : '';
    var tokCycleId = tokPayload && tokPayload.c ? String(tokPayload.c) : '';

    var dataOut = null;
    var liveStore = await loadLiveCycleStore();
    var liveCycle = pickCycleFromStore(liveStore, tokCycleId);
    if (liveCycle && evId && Array.isArray(liveCycle.evaluators)) {
      var liveEv = liveCycle.evaluators.find(function (e) {
        return String(e.id) === evId || String(e.employee_id || '') === evId;
      });
      if (liveEv) {
        var liveTgMap = {};
        (liveCycle.targets || []).forEach(function (t) { liveTgMap[t.id] = t; });
        var liveTasks = (liveCycle.assignments || []).filter(function (a) {
          return String(a.evaluator) === String(liveEv.id);
        }).map(function (a) {
          var tg = liveTgMap[a.target] || { id: a.target, name: a.target, name_en: '', dept: '', dept_th: '', job: '', job_en: '' };
          return {
            id: simpleTaskHash(liveCycle.id + '|' + a.evaluator + '|' + a.target + '|' + a.role),
            role: a.role,
            target: a.target,
            name: tg.name,
            name_en: tg.name_en || '',
            dept: tg.dept || '',
            dept_th: tg.dept_th || '',
            job: tg.job || '',
            job_en: tg.job_en || '',
            submitted_at: null,
            assignment_revision: 0
          };
        });
        dataOut = {
          name: liveEv.name,
          employee_id: liveEv.employee_id || liveEv.id,
          cycle: {
            id: liveCycle.id,
            label: liveCycle.label,
            status: liveCycle.status,
            deadline: liveCycle.deadline || null,
            question_revision: liveCycle.question_revision || 0
          },
          tasks: liveTasks,
          questions: buildQuestionsByRole(liveCycle, (liveStore && liveStore.rawQuestions) || base.questions)
        };
      }
    }

    if (!dataOut) {
      var seed = null;
      try {
        var sr = await fetch('./data/seed-360.json', { cache: 'no-store' });
        if (sr.ok) seed = await sr.json();
      } catch (e) {}

      if (seed && evId) {
        var evPair = (seed.evaluators || []).find(function (p) { return String(p[0]) === evId; });
        if (evPair) {
          var tgMap = {};
          (seed.targets || []).forEach(function (t) { tgMap[t[0]] = t; });
          var evTasks = (seed.assignments || []).filter(function (a) { return String(a[0]) === evId; }).map(function (a) {
            var tg = tgMap[a[1]] || [a[1], a[1], '', '', '', '', ''];
            return {
              id: simpleTaskHash(base.cycle.id + '|' + a[0] + '|' + a[1] + '|' + a[2]),
              role: a[2],
              target: a[1],
              name: tg[1],
              name_en: tg[2] || '',
              dept: tg[3] || '',
              dept_th: tg[4] || '',
              job: tg[5] || '',
              job_en: tg[6] || '',
              submitted_at: null,
              assignment_revision: 0
            };
          });
          dataOut = {
            name: evPair[1],
            employee_id: evPair[0],
            cycle: Object.assign({}, base.cycle),
            tasks: evTasks,
            questions: base.questions
          };
        }
      }
    }
    if (!dataOut) {
      var stored = sessionStorage.getItem('hals360-tasks-cache');
      dataOut = stored ? JSON.parse(stored) : base;
    }

    try {
      var savedStore = JSON.parse(localStorage.getItem('haers_enterprise_store_v2') || 'null');
      var cyc = savedStore && savedStore.cycles && savedStore.cycles[dataOut.cycle.id];
      if (cyc) {
        var subMap = {};
        (cyc.tasks || []).forEach(function (t) {
          if (t.submitted_at) subMap[t.target + '|' + t.role + '|' + (t.evaluator_id || t.evaluator_name)] = t.submitted_at;
          if (t.submitted_at) subMap[t.id] = t.submitted_at;
        });
        dataOut.tasks.forEach(function (t) {
          var key = t.target + '|' + t.role + '|' + (dataOut.employee_id || dataOut.name);
          if (subMap[t.id] || subMap[key]) t.submitted_at = subMap[t.id] || subMap[key];
        });
      }
    } catch (e) {}

    if (window.HaersCloudDB && window.HaersCloudDB.isConfigured()) {
      try {
        var rows = await window.HaersCloudDB.loadSubmissions(dataOut.cycle.id);
        var cloudMap = {};
        (rows || []).forEach(function (r) {
          cloudMap[r.target_id + '|' + r.role + '|' + (r.evaluator_id || '')] = r.submitted_at;
          cloudMap[r.task_id] = r.submitted_at;
        });
        dataOut.tasks.forEach(function (t) {
          var k = t.target + '|' + t.role + '|' + (dataOut.employee_id || '');
          if (cloudMap[t.id] || cloudMap[k]) t.submitted_at = cloudMap[t.id] || cloudMap[k];
        });
      } catch (e) {}
    }

    return dataOut;
  }

  async function loadTasks(tok) {
    state.loading = true;
    state.error = '';
    render();
    try {
      if (!isStaticHost) {
        try {
          var res = await fetch('/api/employee/tasks', {
            headers: { Authorization: 'Bearer ' + tok }
          });
          var ct = res.headers.get('content-type') || '';
          if (res.ok && ct.indexOf('application/json') !== -1) {
            var json = await res.json();
            state.data = json;
            state.loading = false;
            render();
            return;
          }
          if (res.status === 401 && ct.indexOf('application/json') !== -1) {
            var errJson = await res.json();
            throw new Error(errJson.error || '请使用HR提供的个人专属链接 / กรุณาใช้ลิงก์ส่วนตัวจาก HR');
          }
          if (res.status === 404 || res.status === 405 || ct.indexOf('application/json') === -1) {
            isStaticHost = true;
          }
        } catch (networkErr) {
          if (networkErr && networkErr.message && networkErr.message.indexOf('HR') !== -1) {
            throw networkErr;
          }
        }
      }

      if (!tok) {
        throw new Error('请使用HR提供的个人专属链接 / กรุณาใช้ลิงก์ส่วนตัวจาก HR');
      }
      state.data = await loadStaticTasks(tok);
    } catch (err) {
      state.error = err.message || String(err);
    } finally {
      state.loading = false;
      render();
    }
  }

  async function submitSurvey() {
    if (!state.activeTask || !state.data) return;
    state.loading = true;
    state.error = '';
    render();
    try {
      var payload = {
        id: state.activeTask.id,
        selections: state.selections,
        question_revision: state.data.cycle.question_revision || 0,
        assignment_revision: state.activeTask.assignment_revision || 0,
        role: state.activeTask.role
      };

      var handledByServer = false;
      if (!isStaticHost) {
        try {
          var res = await fetch('/api/employee/submit', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: 'Bearer ' + state.token
            },
            body: JSON.stringify(payload)
          });
          if (res.ok) {
            handledByServer = true;
          }
        } catch (e) {
          // Fallback to local / cloud persistence
        }
      }

      if (!handledByServer) {
        var nowIso = new Date().toISOString();
        var qs = (state.data.questions && state.data.questions[state.activeTask.role]) || [];
        var computed = computeSurveyScore(qs, state.selections) || { score: null, answers: [] };
        var activeTaskSnap = Object.assign({}, state.activeTask);

        state.data.tasks = state.data.tasks.map(function (t) {
          if (t.id === activeTaskSnap.id) {
            t.submitted_at = nowIso;
          }
          return t;
        });
        sessionStorage.setItem('hals360-tasks-cache', JSON.stringify(state.data));

        try {
          var savedStore = JSON.parse(localStorage.getItem('haers_enterprise_store_v2') || 'null');
          if (savedStore && savedStore.cycles && savedStore.cycles[state.data.cycle.id]) {
            var cyc = savedStore.cycles[state.data.cycle.id];
            (cyc.tasks || []).forEach(function (t) {
              if (t.id === activeTaskSnap.id || (t.target === activeTaskSnap.target && t.role === activeTaskSnap.role && (t.evaluator_id === state.data.employee_id || t.evaluator_name === state.data.name))) {
                t.submitted_at = nowIso;
                t.score = computed.score;
                t.source = 'employee';
                t.answers = JSON.stringify(computed.answers);
              }
            });
            localStorage.setItem('haers_enterprise_store_v2', JSON.stringify(savedStore));
          }
        } catch (e) {}

        if (window.HaersCloudDB && window.HaersCloudDB.isConfigured()) {
          await window.HaersCloudDB.upsertSubmission({
            cycle_id: state.data.cycle.id,
            task_id: activeTaskSnap.id,
            evaluator_id: state.data.employee_id || '',
            evaluator_name: state.data.name || '',
            target_id: activeTaskSnap.target,
            role: activeTaskSnap.role,
            submitted_at: nowIso,
            score: computed.score,
            source: 'employee',
            answers: computed.answers
          });
        }
      }

      state.activeTask = null;
      state.confirmOpen = false;
      state.submitSuccess = true;
      if (window.location.protocol !== 'file:') {
        history.replaceState({ app: 'employee', view: 'list' }, '', window.location.pathname + window.location.search);
      }
      if (handledByServer) {
        await loadTasks(state.token);
      } else {
        state.loading = false;
        render();
      }
    } catch (err) {
      state.error = err.message || String(err);
      state.confirmOpen = false;
      state.loading = false;
      render();
    }
  }

  function render() {
    var root = document.getElementById('root');
    var data = state.data;
    var token = state.token;
    var activeTask = state.activeTask;
    var doneCount = data ? data.tasks.filter(function (t) { return !!t.submitted_at; }).length : 0;
    var isClosed = !!(data && (
      data.cycle.status !== 'open' ||
      (data.cycle.deadline && Date.now() >= new Date(data.cycle.deadline).getTime())
    ));

    var html = '';

    html += '<header class="topbar">' +
      '<a class="brand" href="./" aria-label="HAERS 360评估系统">' +
      '<img class="company-logo" src="./haers-logo.png" width="86" height="51" alt="哈尔斯 HAERS">' +
      '<span class="brandcopy">360° 评估系统<small>HAERS THAILAND</small></span>' +
      '</a>' +
      '<div class="lang">' +
      '<button type="button" data-lang="zh" class="' + (state.lang === 'zh' ? 'active' : '') + '">中文</button>' +
      '<button type="button" data-lang="th" class="' + (state.lang === 'th' ? 'active' : '') + '">ไทย</button>' +
      '</div>' +
      '</header>';

    html += '<main class="employee">';

    if (!data && !token) {
      html += '<section class="welcome panel">' +
        '<div class="eyebrow">HAERS THAILAND</div>' +
        '<h1>360° 员工评估</h1>' +
        '<h2>การประเมินพนักงาน 360 องศา</h2>' +
        '<p>' + T('请输入您的工号登录，或打开 HR 发送给您的个人专属链接查看评价任务。', 'กรุณากรอกรหัสพนักงานของท่านเพื่อเข้าสู่ระบบ หรือเปิดลิงก์ส่วนตัวที่ได้รับจาก HR') + '</p>' +
        '<form id="emp-login-form" style="margin:18px auto 8px;max-width:360px;display:grid;gap:12px;text-align:left;">' +
          '<label style="display:flex;flex-direction:column;gap:6px;font-size:13px;font-weight:600;">' +
            T('员工工号 / รหัสพนักงาน', 'รหัสพนักงาน / Employee ID') +
            '<input id="emp-login-id" required autocomplete="off" value="' + esc(state.empLoginInput || '') + '" placeholder="' + T('例如：2513162', 'เช่น 2513162') + '" style="border:1px solid var(--line);border-radius:10px;padding:10px 12px;background:#fff;font-weight:500;">' +
          '</label>' +
          (state.empLoginError ? '<div class="error" style="margin:0;padding:10px 12px;font-size:13px;">' + esc(state.empLoginError) + '</div>' : '') +
          '<button type="submit" class="primary wide" id="emp-login-btn"' + (state.loading ? ' disabled' : '') + '>' +
            (state.loading ? T('正在登录…', 'กำลังตรวจสอบ…') : T('进入我的评价任务 →', 'เข้าสู่รายการประเมิน →')) +
          '</button>' +
        '</form>' +
        '<div class="info">同一周期内，对同一被评估人的每个评价角度仅可提交一次<br>ในแต่ละรอบ สามารถประเมินผู้รับการประเมินแต่ละคนได้หนึ่งครั้งต่อบทบาท</div>' +
        '<a class="textlink" href="./admin.html">' + T('HR / HRBP 管理后台 →', 'เข้าสู่ระบบจัดการ HR / HRBP →') + '</a>' +
        '</section>';
    }

    if (state.loading && !data) {
      html += '<p class="panel">正在加载 / กำลังโหลด…</p>';
    }

    if (state.error) {
      html += '<div class="error" role="alert">' + esc(state.error) +
        '<button type="button" class="quiet" id="retry-btn">' + T('重试', 'ลองใหม่') + '</button></div>';
    }

    if (data && !activeTask) {
      var pct = data.tasks.length ? (doneCount / data.tasks.length) * 100 : 0;
      html += '<section class="hero">' +
        '<div>' +
        '<div class="eyebrow">' + esc(data.cycle.label) + '</div>' +
        '<h1>' + T('我的评价任务', 'รายการประเมินของฉัน') + '</h1>' +
        '<p>' + T('你好，', 'สวัสดี ') + '<strong>' + esc(data.name) + '</strong></p>' +
        '<p class="muted">' + T('请根据实际工作表现评价，请完成问卷中的全部题目。', 'กรุณาประเมินตามพฤติกรรมการทำงานจริง กรุณาตอบให้ครบทุกข้อในแบบประเมิน') + '</p>' +
        '</div>' +
        '<div class="progresscard">' +
        '<strong>' + doneCount + '<span> / ' + data.tasks.length + '</span></strong>' +
        '<div>' + T('已完成', 'เสร็จแล้ว') + '</div>' +
        '<div class="bar"><i style="width: ' + pct + '%;"></i></div>' +
        '<button type="button" class="quiet" id="emp-switch-btn" style="margin-top:10px;width:100%;font-size:12px;padding:6px 10px;">' + T('切换工号 / 退出', 'เปลี่ยนรหัสพนักงาน') + '</button>' +
        '</div>' +
        '</section>';

      if (state.submitSuccess) {
        html += '<div class="success" role="status">' + T('提交成功，感谢你的评价。', 'ส่งสำเร็จ ขอบคุณสำหรับการประเมิน') + '</div>';
      }

      if (isClosed) {
        html += '<div class="info">' + T('本期尚未开放或已截止，暂时不能提交。', 'ยังไม่เปิดหรือสิ้นสุดการประเมินแล้ว ขณะนี้ไม่สามารถส่งได้') + '</div>';
      }

      if (data.cycle.deadline) {
        var dl = new Date(data.cycle.deadline).toLocaleString(state.lang === 'zh' ? 'zh-CN' : 'th-TH', { timeZone: 'Asia/Bangkok' });
        html += '<p class="muted">' + T('截止时间：', 'สิ้นสุด: ') + esc(dl) + ' (泰国时间 / เวลาไทย)</p>';
      }

      html += '<div class="taskgrid">';
      data.tasks.forEach(function (task) {
        var hasQuestions = !!(data.questions[task.role] && data.questions[task.role].length);
        var disabled = !!task.submitted_at || isClosed || !hasQuestions;
        var btnLabel = task.submitted_at
          ? T('已完成，不可重复提交', 'เสร็จแล้ว ไม่สามารถส่งซ้ำ')
          : (hasQuestions ? T('开始评价 →', 'เริ่มประเมิน →') : T('问卷待配置', 'ยังไม่ได้ตั้งค่าแบบประเมิน'));

        html += '<article class="task panel ' + (task.submitted_at ? 'done' : '') + '">' +
          '<div class="cardtop">' +
          '<span class="pill">' + esc(T(ROLE_ZH[task.role], ROLE_TH[task.role])) + '</span>' +
          '<span class="status ' + (task.submitted_at ? 'green' : '') + '">' +
          (task.submitted_at ? T('已提交', 'ส่งแล้ว') : T('待填写', 'รอประเมิน')) +
          '</span>' +
          '</div>' +
          '<h2>' + esc(getName(task)) + '</h2>' +
          '<p>' + esc(getDept(task)) + '</p>' +
          '<p class="muted">' + esc(getJob(task)) + '</p>' +
          '<button type="button" class="primary wide" data-start-task="' + esc(task.id) + '"' + (disabled ? ' disabled' : '') + '>' +
          esc(btnLabel) +
          '</button>' +
          '</article>';
      });
      html += '</div>';
    }

    if (data && activeTask) {
      var qs = data.questions[activeTask.role] || [];
      var answeredCount = state.selections.filter(Boolean).length;
      var allAnswered = !state.selections.some(function (s) { return !s; });

      html += '<button type="button" class="back" id="back-btn">← ' + T('返回任务列表', 'กลับไปที่รายการ') + '</button>';
      html += '<section class="surveyhead panel">' +
        '<div class="eyebrow">' + esc(T(ROLE_ZH[activeTask.role] + '问卷', ROLE_TH[activeTask.role])) + '</div>' +
        '<h1>' + esc(getName(activeTask)) + '</h1>' +
        '<p>' + esc(getDept(activeTask)) + ' · ' + esc(getJob(activeTask)) + '</p>' +
        '<div class="info">' + T('请按“符合程度”选择1–5分。所有题目均需填写，提交后不能再次填写。', 'เลือกคะแนน 1–5 ตามระดับความสอดคล้อง ต้องตอบให้ครบทุกข้อ และส่งได้ครั้งเดียว') + '</div>' +
        '</section>';

      qs.forEach(function (q, idx) {
        var opts = getOptions(q);
        html += '<fieldset class="question panel">' +
          '<legend><span>' + String(idx + 1).padStart(2, '0') + '</span> / ' + qs.length + '</legend>' +
          '<h3>' + esc(T(q.zh, q.th)) + '</h3>' +
          '<p class="translation">' + esc(T(q.th, q.zh)) + '</p>' +
          '<div class="options">';
        opts.forEach(function (opt) {
          var chosen = state.selections[idx] === opt.id;
          html += '<label class="' + (chosen ? 'chosen' : '') + '">' +
            '<input type="radio" name="q' + idx + '" value="' + esc(opt.id) + '" data-q-index="' + idx + '"' + (chosen ? ' checked' : '') + '>' +
            '<b>' + esc(opt.score) + '</b>' +
            '<span>' + esc(T(opt.zh, opt.th)) + '</span>' +
            '</label>';
        });
        html += '</div></fieldset>';
      });

      html += '<div class="submitbar">' +
        '<span>' + T('已填写', 'ตอบแล้ว') + ' <strong>' + answeredCount + ' / ' + state.selections.length + '</strong></span>' +
        '<button type="button" class="primary" id="open-confirm-btn"' + (allAnswered && !state.loading ? '' : ' disabled') + '>' +
        T('确认并提交', 'ตรวจสอบและส่ง') +
        '</button>' +
        '</div>';
    }

    html += '<footer>哈尔斯（泰国）有限公司 · HAERS (THAILAND)<br>' +
      T('个人链接仅供本人使用，请勿转发。', 'ลิงก์ส่วนตัวสำหรับคุณเท่านั้น กรุณาอย่าส่งต่อ') +
      '</footer>';
    html += '</main>';

    if (state.confirmOpen && activeTask) {
      html += '<div class="modalback">' +
        '<section class="modal panel" role="dialog" aria-modal="true">' +
        '<h2>' + T('确认提交评价？', 'ยืนยันการส่งแบบประเมิน?') + '</h2>' +
        '<p><strong>' + esc(getName(activeTask)) + '</strong> · ' + esc(T(ROLE_ZH[activeTask.role], ROLE_TH[activeTask.role])) + '</p>' +
        '<p>' + T('提交后将完成这项评价，不能重复填写。', 'เมื่อส่งแล้วจะไม่สามารถส่งแบบประเมินนี้ซ้ำได้') + '</p>' +
        '<div class="actions">' +
        '<button type="button" class="quiet" id="cancel-submit-btn"' + (state.loading ? ' disabled' : '') + '>' + T('继续检查', 'ตรวจสอบอีกครั้ง') + '</button>' +
        '<button type="button" class="primary" id="confirm-submit-btn"' + (state.loading ? ' disabled' : '') + '>' +
        (state.loading ? T('提交中…', 'กำลังส่ง…') : T('正式提交', 'ยืนยันส่ง')) +
        '</button>' +
        '</div>' +
        '</section>' +
        '</div>';
    }

    root.innerHTML = html;
    bindEvents();
  }

  function bindEvents() {
    document.querySelectorAll('[data-lang]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.lang = btn.getAttribute('data-lang');
        render();
      });
    });

    var empLoginForm = document.getElementById('emp-login-form');
    if (empLoginForm) {
      empLoginForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        var inputEl = document.getElementById('emp-login-id');
        var empId = inputEl ? inputEl.value.trim() : '';
        if (!empId) return;
        state.empLoginInput = empId;
        state.empLoginError = '';
        state.loading = true;
        render();
        try {
          var tok = '';
          if (!isStaticHost) {
            try {
              var res = await fetch('/api/auth/wecom/userid-login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: empId })
              });
              var ct = res.headers.get('content-type') || '';
              if (ct.indexOf('application/json') !== -1) {
                var dataRes = await res.json();
                if (!res.ok) throw new Error(dataRes.error || T('工号无效', 'รหัสพนักงานไม่ถูกต้อง'));
                if (dataRes.redirectTo && dataRes.redirectTo.indexOf('#access=') !== -1) {
                  tok = dataRes.redirectTo.split('#access=')[1];
                } else if (dataRes.redirectTo === '/admin') {
                  window.location.href = './admin.html';
                  return;
                }
              } else {
                isStaticHost = true;
              }
            } catch (apiErr) {
              if (!isStaticHost && apiErr && apiErr.name !== 'TypeError') throw apiErr;
              isStaticHost = true;
            }
          }

          if (!tok) {
            var liveStoreLogin = await loadLiveCycleStore();
            var liveCycleLogin = pickCycleFromStore(liveStoreLogin, '');
            if (liveCycleLogin && Array.isArray(liveCycleLogin.evaluators) && liveCycleLogin.evaluators.length) {
              var liveMatch = liveCycleLogin.evaluators.find(function (ev) {
                return String(ev.id || '').toLowerCase() === empId.toLowerCase() || String(ev.employee_id || '').toLowerCase() === empId.toLowerCase();
              });
              if (liveMatch) {
                var livePayloadJson = JSON.stringify({ e: liveMatch.id, c: liveCycleLogin.id, v: 2 });
                var liveB64 = btoa(unescape(encodeURIComponent(livePayloadJson))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
                tok = liveB64 + '.static';
              }
            }
          }

          if (!tok) {
            var sr = await fetch('./data/seed-360.json', { cache: 'no-store' });
            if (!sr.ok) throw new Error('无法加载评估人名单 / ไม่สามารถโหลดข้อมูลพนักงานได้');
            var seed = await sr.json();
            var matchEv = (seed.evaluators || []).find(function (ev) {
              return String(ev[0]).toLowerCase() === empId.toLowerCase();
            });
            if (!matchEv) {
              throw new Error(T('未找到该工号对应的评估任务，请确认工号或联系 HRBP', 'ไม่พบรหัสพนักงานนี้ในรายการประเมิน กรุณาตรวจสอบอีกครั้ง'));
            }
            var payloadJson = JSON.stringify({ e: matchEv[0], c: 'seed', v: 2 });
            var b64 = btoa(unescape(encodeURIComponent(payloadJson))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
            tok = b64 + '.static';
          }

          sessionStorage.setItem('hals360-access', tok);
          state.token = tok;
          state.empLoginError = '';
          if (window.location.protocol !== 'file:') {
            history.replaceState({ app: 'employee', view: 'list' }, '', window.location.pathname + window.location.search);
          }
          await loadTasks(tok);
        } catch (err) {
          state.loading = false;
          state.empLoginError = err.message || String(err);
          render();
        }
      });
    }

    var empSwitchBtn = document.getElementById('emp-switch-btn');
    if (empSwitchBtn) {
      empSwitchBtn.addEventListener('click', function () {
        sessionStorage.removeItem('hals360-access');
        sessionStorage.removeItem('hals360-tasks-cache');
        state.token = '';
        state.data = null;
        state.activeTask = null;
        state.confirmOpen = false;
        state.submitSuccess = false;
        state.error = '';
        state.empLoginError = '';
        if (window.location.protocol !== 'file:') {
          history.replaceState({ app: 'employee', view: 'welcome' }, '', window.location.pathname + window.location.search);
        }
        render();
      });
    }

    var retryBtn = document.getElementById('retry-btn');
    if (retryBtn) {
      retryBtn.addEventListener('click', function () {
        loadTasks(state.token);
      });
    }

    var sampleLink = document.getElementById('open-sample-link');
    if (sampleLink) {
      sampleLink.addEventListener('click', function (e) {
        e.preventDefault();
        sessionStorage.setItem('hals360-access', DEFAULT_TOKEN);
        state.token = DEFAULT_TOKEN;
        loadTasks(DEFAULT_TOKEN);
      });
    }

    document.querySelectorAll('[data-start-task]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var taskId = btn.getAttribute('data-start-task');
        var task = state.data.tasks.find(function (t) { return t.id === taskId; });
        if (!task) return;
        var qs = state.data.questions[task.role] || [];
        state.activeTask = task;
        state.selections = new Array(qs.length).fill('');
        state.confirmOpen = false;
        state.error = '';
        state.submitSuccess = false;
        if (window.location.protocol !== 'file:') {
          history.pushState({ app: 'employee', view: 'survey', taskId: task.id }, '', window.location.pathname + window.location.search + '#survey=' + encodeURIComponent(task.id));
        }
        window.scrollTo(0, 0);
        render();
      });
    });

    var backBtn = document.getElementById('back-btn');
    if (backBtn) {
      backBtn.addEventListener('click', function () {
        if (!state.selections.some(Boolean) || window.confirm(T('返回将清除本次尚未提交的选择，是否继续？', 'การกลับจะล้างคำตอบที่ยังไม่ได้ส่ง ต้องการกลับหรือไม่?'))) {
          state.activeTask = null;
          state.confirmOpen = false;
          state.error = '';
          if (window.location.protocol !== 'file:' && history.state && (history.state.view === 'survey' || history.state.view === 'confirm')) {
            history.back();
            return;
          }
          render();
        }
      });
    }

    document.querySelectorAll('input[type="radio"][data-q-index]').forEach(function (radio) {
      radio.addEventListener('change', function () {
        var qIdx = Number(radio.getAttribute('data-q-index'));
        state.selections[qIdx] = radio.value;
        render();
      });
    });

    var openConfirmBtn = document.getElementById('open-confirm-btn');
    if (openConfirmBtn) {
      openConfirmBtn.addEventListener('click', function () {
        state.confirmOpen = true;
        if (window.location.protocol !== 'file:' && state.activeTask) {
          history.pushState({ app: 'employee', view: 'confirm', taskId: state.activeTask.id }, '', window.location.pathname + window.location.search + '#confirm=' + encodeURIComponent(state.activeTask.id));
        }
        render();
      });
    }

    var cancelBtn = document.getElementById('cancel-submit-btn');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', function () {
        state.confirmOpen = false;
        if (window.location.protocol !== 'file:' && history.state && history.state.view === 'confirm') {
          history.back();
          return;
        }
        render();
      });
    }

    var confirmBtn = document.getElementById('confirm-submit-btn');
    if (confirmBtn) {
      confirmBtn.addEventListener('click', submitSurvey);
    }
  }

  function init() {
    var hashParams = new URLSearchParams(window.location.hash.slice(1));
    var queryParams = new URLSearchParams(window.location.search);
    if (queryParams.get('welcome') === '1') {
      sessionStorage.removeItem('hals360-access');
      render();
      return;
    }

    var tok = hashParams.get('access') || sessionStorage.getItem('hals360-access') || '';
    if (tok) {
      sessionStorage.setItem('hals360-access', tok);
      if (window.location.protocol !== 'file:') {
        history.replaceState({ app: 'employee', view: 'list' }, '', window.location.pathname + window.location.search);
      }
      state.token = tok;
      loadTasks(tok);
    } else {
      render();
    }
  }

  window.addEventListener('popstate', function (e) {
    var st = e && e.state;
    if (!st || st.app !== 'employee' || st.view === 'list') {
      state.confirmOpen = false;
      state.activeTask = null;
      state.error = '';
      window.scrollTo(0, 0);
      render();
      return;
    }
    if (st.view === 'survey') {
      state.confirmOpen = false;
      if (state.data && st.taskId && (!state.activeTask || state.activeTask.id !== st.taskId)) {
        var found = (state.data.tasks || []).find(function (t) { return t.id === st.taskId && !t.submitted_at; });
        if (found) {
          var qs = (state.data.questions && state.data.questions[found.role]) || [];
          state.activeTask = found;
          state.selections = new Array(qs.length).fill('');
        } else {
          state.activeTask = null;
        }
      }
      render();
      return;
    }
    if (st.view === 'confirm' && state.activeTask) {
      state.confirmOpen = true;
      render();
    }
  });

  window.addEventListener('pageshow', function (e) {
    if (e.persisted) {
      state.confirmOpen = false;
      state.loading = false;
      render();
      if (state.token) loadTasks(state.token);
    }
  });

  init();
})();
