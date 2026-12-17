(function () {
  var DIMENSIONS = ['业务执行', '团队建设', '沟通协作', '跨文化适应', '职业素养'];
  var SECTION_LABELS = {
    targets: '被评估人',
    evaluators: '评估人',
    assignments: '评价分配',
    questions: '问卷'
  };
  var ROLES = ['leader', 'subordinate', 'peer', 'hrbp'];
  var ROLE_LABELS = {
    leader: '直属领导',
    subordinate: '下属评价',
    peer: '跨部门同事',
    hrbp: 'HRBP',
    penalty: '惩罚板块'
  };
  var ADMIN_ROLE_INFO = {
    host: { zh: 'HRBP', th: 'HRBP ผู้ดูแลระบบ', cls: 'role-host' },
    admin: { zh: 'HR 管理员', th: 'ผู้ดูแลระบบ HR', cls: 'role-admin' },
    viewer: { zh: '只读观察员', th: 'ผู้ดูข้อมูลอย่างเดียว', cls: 'role-viewer' },
    employee: { zh: '普通员工', th: 'พนักงานทั่วไป', cls: 'role-active' }
  };
  var ROLE_AUDIT_LABELS = {
    role_change: '角色变更',
    member_create: '新增成员',
    member_update: '成员更新',
    member_enable: '启用账号',
    member_disable: '停用账号',
    member_delete: '移除成员',
    host_config: '宿主配置',
    wecom_login: 'WeCom扫码登录',
    logout: '退出登录'
  };
  var DEFAULT_OPTIONS = [
    { id: '1', score: 1, zh: '完全不符合', th: 'ไม่ตรงเลย' },
    { id: '2', score: 2, zh: '较不符合', th: 'ไม่ค่อยตรง' },
    { id: '3', score: 3, zh: '基本符合', th: 'ตรงในระดับพื้นฐาน' },
    { id: '4', score: 4, zh: '比较符合', th: 'ค่อนข้างตรง' },
    { id: '5', score: 5, zh: '非常符合', th: 'ตรงอย่างมาก' }
  ];
  var MANAGE_FIELDS = {
    targets: [
      { key: 'id', label: '被评估人工号', width: 20 },
      { key: 'name', label: '中文姓名', width: 24 },
      { key: 'name_en', label: '英文姓名', width: 28 },
      { key: 'dept', label: '部门中文', width: 26 },
      { key: 'dept_th', label: '部门泰语', width: 32 },
      { key: 'job', label: '职位中文', width: 26 },
      { key: 'job_en', label: '职位英文', width: 32 }
    ],
    evaluators: [
      { key: 'id', label: '评估人工号', width: 20 },
      { key: 'name', label: '姓名', width: 28 }
    ],
    assignments: [
      { key: 'evaluator', label: '评估人工号', width: 22 },
      { key: 'target', label: '被评估人工号', width: 22 },
      { key: 'role', label: '评价角度', width: 20 }
    ],
    questions: [
      { key: 'role', label: '评价角度', width: 20 },
      { key: 'number', label: '题号', width: 9 },
      { key: 'dimension', label: '维度', width: 18 },
      { key: 'zh', label: '中文题目', width: 55 },
      { key: 'th', label: '泰语题目', width: 65 }
    ]
  };
  var OPTION_FIELDS = [
    { key: 'role', label: '评价角度', width: 20 },
    { key: 'number', label: '题号', width: 9 },
    { key: 'option_number', label: '选项序号', width: 12 },
    { key: 'score', label: '分值', width: 10 },
    { key: 'zh', label: '中文选项', width: 40 },
    { key: 'th', label: '泰语选项', width: 60 }
  ];
  var ACTION_LABELS = {
    import: '名单导入',
    cycle_settings: '周期设置',
    penalty_update: '纪律记录更新',
    penalty_import: '纪律记录批量导入',
    manual_score: 'HR代录评价得分',
    rotate_link: '个人链接更新',
    configuration_update: '评估资料更新'
  };

  var ADMIN_TH_DICT = [
    ['HAERS 360评估管理中心', 'ศูนย์จัดการ HAERS 360°'],
    ['HAERS 360° 绩效评估管理中心', 'ศูนย์บริหารจัดการประเมิน 360° HAERS'],
    ['配置企业微信 CorpID、AgentID 及扫码回调策略，仅 HRBP 账号可修改。', 'ตั้งค่า WeCom CorpID, AgentID และ URL ตอบกลับ (เฉพาะ HRBP)'],
    ['当前数据源：', 'แหล่งข้อมูลปัจจุบัน: '],
    ['部署到 GitHub Pages 后可填写 Supabase 配置实现多人实时同步。', 'เมื่อใช้งานบน GitHub Pages สามารถเชื่อม Supabase เพื่อซิงค์ข้อมูลแบบเรียลไทม์'],
    ['分配企业微信成员角色：HRBP（全部权限+权限台）、HR 管理员（业务管理）、只读观察员（仅查看与导出）。', 'กำหนดบทบาทสมาชิก: HRBP (สิทธิ์สูงสุด), ผู้ดูแลระบบ HR (จัดการข้อมูลและส่งออก), ผู้ดูอย่างเดียว (ดูข้อมูลเท่านั้น)'],
    ['永久记录每一次角色调整、权限启停、宿主配置修改及 WeCom 扫码登录日志。', 'บันทึกประวัติการปรับบทบาท การเปิด-ปิดสิทธิ์ และการเข้าสู่ระบบ WeCom ไว้ทั้งหมด'],
    ['没有匹配的授权成员。', 'ไม่พบสมาชิกที่ตรงกับการค้นหา'],
    ['企业微信 CorpID', 'WeCom CorpID'],
    ['应用 AgentID', 'WeCom AgentID'],
    ['应用 Secret（CorpSecret）', 'App Secret (CorpSecret)'],
    ['留空或保持掩码则不修改现有密钥', 'เว้นว่างหรือคงค่าเดิมไว้หากไม่ต้องการเปลี่ยน Secret'],
    ['扫码认证模式', 'โหมดสแกนยืนยันตัวตน'],
    ['本地扫码演示模式（内网/开发测试）', 'โหมดสแกนภายในระบบ / ทดสอบ'],
    ['企业微信官方 OAuth 扫码登录', 'WeCom Official OAuth QR Login'],
    ['企业微信回调地址 (Redirect URI)', 'WeCom Redirect URI'],
    ['主 HRBP 账号 UserID', 'UserID บัญชี HRBP หลัก'],
    ['HRBP 专属配置', 'ตั้งค่าเฉพาะ HRBP'],
    ['已连接', 'เชื่อมต่อแล้ว'],
    ['启用账号', 'เปิดใช้งานบัญชี'],
    ['停用账号', 'ปิดใช้งานบัญชี'],
    ['移除成员', 'ลบสมาชิก'],
    ['没有匹配的记录。', 'ไม่พบประวัติที่ตรงกัน'],
    ['搜索操作人、目标成员或说明', 'ค้นหาผู้ดำเนินการ เป้าหมาย หรือรายละเอียด'],
    ['搜索成员姓名、WeCom UserID 或部门', 'ค้นหาชื่อสมาชิก WeCom UserID หรือแผนก'],
    ['角色 / 状态变更', 'การเปลี่ยนบทบาท / สถานะ'],
    ['时间（泰国）', 'เวลา (ไทย)'],
    ['事件类型', 'ประเภทเหตุการณ์'],
    ['操作人', 'ผู้ดำเนินการ'],
    ['目标对象', 'เป้าหมาย'],
    ['认证方式', 'วิธีเข้าสู่ระบบ'],
    ['说明', 'รายละเอียด'],
    ['角色变更', 'เปลี่ยนบทบาท'],
    ['新增成员', 'เพิ่มสมาชิก'],
    ['成员更新', 'อัปเดตสมาชิก'],
    ['宿主配置', 'ตั้งค่าเชื่อมต่อ'],
    ['WeCom扫码登录', 'สแกน WeCom เข้าสู่ระบบ'],
    ['角色权限与登录审计历史', 'ประวัติสิทธิ์และเข้าสู่ระบบ'],
    ['隐藏', 'ซ่อน'],
    ['显示', 'แสดง'],
    ['权限与 HRBP 管理', 'จัดการสิทธิ์และ HRBP'],
    ['360° 管理中心', 'ศูนย์จัดการ 360°'],
    ['评估管理', 'จัดการการประเมิน'],
    ['总览与得分', 'ภาพรวมและคะแนน'],
    ['评估资料管理', 'จัดการข้อมูลประเมิน'],
    ['填写进度', 'ความคืบหน้าการกรอก'],
    ['专属链接', 'ลิงก์ส่วนตัว'],
    ['纪律记录', 'บันทึกวินัย'],
    ['周期设置', 'ตั้งค่ารอบประเมิน'],
    ['WeCom 企业微信已认证', 'ยืนยันตัวตน WeCom แล้ว'],
    ['员工端首页', 'หน้าพนักงาน'],
    ['退出登录', 'ออกจากระบบ'],
    ['HR 管理员', 'ผู้ดูแลระบบ HR'],
    ['只读观察员', 'ผู้ดูข้อมูลอย่างเดียว'],
    ['普通员工', 'พนักงานทั่วไป'],
    ['人力资源部', 'ฝ่ายทรัพยากรบุคคล'],
    ['开放填写', 'เปิดให้กรอก'],
    ['已关闭', 'ปิดแล้ว'],
    ['未开放', 'ยังไม่เปิด'],
    ['尚未开放', 'ยังไม่เปิด'],
    ['关闭填写', 'ปิดรับการกรอก'],
    ['刷新数据', 'รีเฟรชข้อมูล'],
    ['更新中…', 'กำลังอัปเดต…'],
    ['被评估人 / 部门', 'ผู้ถูกประเมิน / แผนก'],
    ['履职表现得分（100分）', 'คะแนนปฏิบัติงาน (100)'],
    ['评估得分（5分）', 'คะแนนประเมิน (5)'],
    ['已完成评价', 'ประเมินเสร็จแล้ว'],
    ['被评估人', 'ผู้ถูกประเมิน'],
    ['评估人', 'ผู้ประเมิน'],
    ['完成率', 'อัตราสำเร็จ'],
    ['完成问卷', 'แบบประเมินที่เสร็จ'],
    ['直属领导', 'หัวหน้าโดยตรง'],
    ['下属评价', 'ผู้ใต้บังคับบัญชา'],
    ['跨部门同事', 'เพื่อนร่วมงานต่างแผนก'],
    ['跨部门', 'ต่างแผนก'],
    ['下属', 'ลูกน้อง'],
    ['惩罚板块', 'หมวดวินัย'],
    ['惩罚', 'วินัย'],
    ['评估人不便在线填写时，可由HR代录该次评价的总分。', 'กรณีผู้ประเมินไม่สะดวกกรอกออนไลน์ HR สามารถบันทึกคะแนนรวมแทนได้'],
    ['HR代录评价得分', 'HR บันทึกคะแนนแทน'],
    ['履职表现得分汇总', 'สรุปคะแนนผลการปฏิบัติงาน'],
    ['评估得分满分5分 · 履职表现得分满分100分 · 点击姓名查看评分依据', 'คะแนนประเมินเต็ม 5 · คะแนนปฏิบัติงานเต็ม 100 · คลิกชื่อเพื่อดูรายละเอียด'],
    ['导出评分汇总', 'ส่งออกสรุปคะแนน'],
    ['无分配人、整块无人提交的权重，按原权重比例分配给其余有效板块（含惩罚板块）。未填写不记0分。', 'หมวดที่ไม่มีผู้ประเมินหรือยังไม่ส่ง จะกระจายน้ำหนักตามสัดส่วนไปยังหมวดที่มีคะแนน (รวมหมวดวินัย) ไม่กรอกไม่นับเป็น 0'],
    ['搜索姓名、工号或部门', 'ค้นหาชื่อ รหัส หรือแผนก'],
    ['搜索姓名或部门', 'ค้นหาชื่อหรือแผนก'],
    ['存在缺失板块', 'ยังขาดบางหมวด'],
    ['板块齐全', 'ครบทุกหมวด'],
    ['尚无问卷', 'ยังไม่มีแบบประเมิน'],
    ['评价数据仅供授权HR查看', 'ข้อมูลการประเมินสำหรับ HR ที่ได้รับสิทธิ์เท่านั้น'],
    ['哈尔斯（泰国）有限公司', 'บริษัท ฮาเออร์ส (ประเทศไทย) จำกัด'],
    ['下载空白模板', 'ดาวน์โหลดเทมเพลตเปล่า'],
    ['导出本期资料', 'ส่งออกข้อมูลรอบนี้'],
    ['合并更新，保留未列出的资料', 'ผสานข้อมูล (เก็บรายการเดิมที่ไม่ได้ระบุไว้)'],
    ['全部替换本期四类资料', 'แทนที่ข้อมูลทั้ง 4 หมวดของรอบนี้ทั้งหมด'],
    ['导入Excel', 'นำเข้า Excel'],
    ['处理中…', 'กำลังดำเนินการ…'],
    ['评价分配', 'การมอบหมายประเมิน'],
    ['问卷', 'แบบสอบถาม'],
    ['全部评价角度', 'ทุกมุมมองการประเมิน'],
    ['手动添加分配', 'เพิ่มการมอบหมาย'],
    ['手动添加题目', 'เพิ่มคำถาม'],
    ['手动添加被评估人', 'เพิ่มผู้ถูกประเมิน'],
    ['手动添加评估人', 'เพิ่มผู้ประเมิน'],
    ['评分选项', 'ตัวเลือกคะแนน'],
    ['操作', 'จัดการ'],
    ['编辑', 'แก้ไข'],
    ['移除', 'ลบ'],
    ['评价任务明细', 'รายละเอียดงานประเมิน'],
    ['未完成人员名单', 'รายชื่อผู้ที่ยังไม่เสร็จ'],
    ['刷新名单', 'รีเฟรชรายชื่อ'],
    ['导出全部未完成人员', 'ส่งออกรายชื่อค้างส่งทั้งหมด'],
    ['导出明细及逐题得分', 'ส่งออกรายละเอียดรายข้อ'],
    ['全部任务', 'งานทั้งหมด'],
    ['待填写', 'รอประเมิน'],
    ['已提交', 'ส่งแล้ว'],
    ['按评估人合并待办，包含待完成评价角度，可导出后由HR自行发邮件催办。', 'รวมรายการค้างส่งตามผู้ประเมิน พร้อมส่งออกให้ HR ติดตามงานได้ทันที'],
    ['评估人 / 工号', 'ผู้ประเมิน / รหัสพนักงาน'],
    ['已完成 / 应完成', 'เสร็จแล้ว / ทั้งหมด'],
    ['待完成数量', 'จำนวนค้างส่ง'],
    ['待完成评价角度', 'มุมมองที่ค้างส่ง'],
    ['待评估人员', 'ผู้รอรับการประเมิน'],
    ['复制个人链接', 'คัดลอกลิงก์ส่วนตัว'],
    ['复制链接', 'คัดลอกลิงก์'],
    ['更新链接', 'อัปเดตลิงก์'],
    ['个人专属链接', 'ลิงก์ส่วนตัวรายบุคคล'],
    ['导出全部链接 CSV', 'ส่งออกลิงก์ทั้งหมด CSV'],
    ['书面警告记录', 'บันทึกคำเตือนลายลักษณ์อักษร'],
    ['下载通用纪律记录模板', 'ดาวน์โหลดเทมเพลตบันทึกวินัย'],
    ['导出本期纪律记录', 'ส่งออกบันทึกวินัยรอบนี้'],
    ['已确认', 'ยืนยันแล้ว'],
    ['待确认', 'รอยืนยัน'],
    ['书面警告次数', 'จำนวนใบเตือน'],
    ['记录依据', 'หมายเหตุ/หลักฐาน'],
    ['保存设置', 'บันทึกการตั้งค่า'],
    ['保存', 'บันทึก'],
    ['本期评估设置', 'ตั้งค่ารอบประเมินปัจจุบัน'],
    ['评估名称', 'ชื่อรอบประเมิน'],
    ['填写状态', 'สถานะการกรอก'],
    ['截止时间（泰国时间，可留空）', 'เวลาปิดรับ (เวลาไทย เว้นว่างได้)'],
    ['计分口径', 'หลักเกณฑ์การคิดคะแนน'],
    ['本期操作记录', 'ประวัติการทำงานรอบนี้'],
    ['查看记录', 'ดูรายละเอียด'],
    ['HRBP 账号', 'บัญชี HRBP'],
    ['已停用账号', 'บัญชีที่ปิดใช้งาน'],
    ['HRBP 与企业微信 (WeCom) 扫码配置', 'ตั้งค่า HRBP และ WeCom QR'],
    ['数据库引擎与云端绑定 (Database)', 'ฐานข้อมูลและการเชื่อมต่อคลาวด์ (Database)'],
    ['测试并同步云端数据', 'ทดสอบและซิงค์ข้อมูลคลาวด์'],
    ['保存数据库绑定', 'บันทึกการเชื่อมต่อฐานข้อมูล'],
    ['保存接入配置', 'บันทึกการตั้งค่า'],
    ['成员角色与权限管理 (Role RBAC)', 'จัดการบทบาทและสิทธิ์สมาชิก (Role RBAC)'],
    ['+ 新增授权成员', '+ เพิ่มสมาชิก'],
    ['全部角色', 'ทุกบทบาท'],
    ['成员 / WeCom UserID', 'สมาชิก / WeCom UserID'],
    ['所属部门', 'แผนก'],
    ['当前角色 (Role)', 'บทบาท (Role)'],
    ['状态', 'สถานะ'],
    ['权限备注', 'หมายเหตุสิทธิ์'],
    ['最后更新时间', 'อัปเดตล่าสุด'],
    ['启用中', 'เปิดใช้งาน'],
    ['已停用', 'ปิดใช้งาน'],
    ['停用', 'ปิดใช้งาน'],
    ['启用', 'เปิดใช้งาน'],
    ['角色变更与扫码登录历史', 'ประวัติการเปลี่ยนสิทธิ์และเข้าสู่ระบบ WeCom'],
    ['导出审计历史 CSV', 'ส่งออกประวัติ CSV'],
    ['全部事件类型', 'ทุกประเภทเหตุการณ์'],
    ['SQLite 已连接', 'เชื่อมต่อ SQLite แล้ว'],
    ['Cloud DB 已连接', 'เชื่อมต่อ Cloud DB แล้ว'],
    ['单机/静态模式', 'โหมดสแตติก/เครื่องเดียว'],
    ['关闭', 'ปิด'],
    ['取消', 'ยกเลิก'],
    ['应用筛选', 'ใช้ตัวกรอง'],
    ['人尚未全部完成，共', 'คนยังทำไม่ครบ รวมทั้งหมด'],
    ['份待完成评价。', 'รายการที่รอประเมิน'],
    ['清除此列筛选', 'ล้างตัวกรองคอลัมน์นี้']
  ].sort(function (a, b) { return b[0].length - a[0].length; });

  function translateTextStr(str) {
    if (!str || !/[\u4e00-\u9fff]/.test(str)) return str;
    var trimmed = str.trim();
    if (trimmed === '人') return str.replace('人', 'คน');
    if (trimmed === '份') return str.replace('份', 'ชุด');
    if (trimmed === '条') return str.replace('条', 'รายการ');
    var out = str;
    for (var i = 0; i < ADMIN_TH_DICT.length; i++) {
      var pair = ADMIN_TH_DICT[i];
      if (out.indexOf(pair[0]) !== -1) {
        out = out.split(pair[0]).join(pair[1]);
      }
    }
    return out;
  }

  function applyAdminLocale(container) {
    if (state.loginLang !== 'th' || !container) return;
    try {
      var walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, null);
      var node;
      while ((node = walker.nextNode())) {
        var parentTag = node.parentNode && node.parentNode.tagName;
        if (parentTag === 'SCRIPT' || parentTag === 'STYLE' || parentTag === 'PRE') continue;
        var val = node.nodeValue;
        if (val && /[\u4e00-\u9fff]/.test(val)) {
          var next = translateTextStr(val);
          if (next !== val) node.nodeValue = next;
        }
      }
      container.querySelectorAll('[placeholder], [aria-label], [title]').forEach(function (el) {
        ['placeholder', 'aria-label', 'title'].forEach(function (attr) {
          var v = el.getAttribute(attr);
          if (v && /[\u4e00-\u9fff]/.test(v)) {
            var nv = translateTextStr(v);
            if (nv !== v) el.setAttribute(attr, nv);
          }
        });
      });
    } catch (e) {}
  }

  var state = {
    loginLang: (function () { try { return localStorage.getItem('haers_admin_lang') || 'zh'; } catch (e) { return 'zh'; } })(),
    qrData: null,
    qrState: 'waiting', // waiting | scanned | expired
    qrTimerText: '05:00',
    qrLoading: false,
    showUserIdLogin: false,
    userIdInput: '',
    userIdError: '',
    toasts: [],
    data: null,
    error: '',
    loading: true,
    tab: 'overview',
    search: '',
    taskFilter: 'all',
    links: [],
    detailRow: null,
    notice: '',
    tasksView: 'details',
    cycleId: '',
    settingsLabel: '',
    settingsStatus: 'draft',
    settingsDeadline: '',
    // Column filters
    colFilters: {},
    filterModalCol: null,
    filterDraft: { query: '', selected: null, min: '', max: '' },
    filterValueSearch: '',
    // Manage state
    manageData: null,
    manageTab: 'targets',
    manageSearch: '',
    manageLoading: false,
    manageError: '',
    manageNotice: '',
    manageModal: null,
    manageEdit: false,
    managePreview: null,
    manageMode: 'merge',
    newCycleModal: false,
    newCycleLabel: '',
    newCycleCopy: true,
    // Pending state
    pendingData: null,
    pendingLoading: false,
    pendingError: '',
    pendingSearch: '',
    pendingNotice: '',
    // Penalty Excel import
    penaltyBusy: false,
    penaltyError: '',
    penaltyNotice: '',
    penaltyPreview: null,
    // Manual score modal
    manualModal: false,
    manualTarget: '',
    manualRole: 'leader',
    manualTaskId: '',
    manualScore: '',
    manualNote: '',
    manualConfirm: false,
    manualSaving: false,
    manualError: '',
    manualNotice: '',
    // Host & Role management
    hostData: null,
    hostLoading: false,
    hostError: '',
    hostSearch: '',
    hostRoleFilter: 'all',
    auditSearch: '',
    auditActionFilter: 'all',
    showSecret: false,
    memberModal: null,
    memberEdit: false
  };

  var qrCountdownInterval = null;
  var qrPollInterval = null;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg, isError) {
    var id = 't-' + Date.now() + '-' + Math.random().toString(16).slice(2);
    state.toasts.push({ id: id, msg: msg, isError: !!isError });
    renderToasts();
    setTimeout(function () {
      state.toasts = state.toasts.filter(function (t) { return t.id !== id; });
      renderToasts();
    }, 3400);
  }

  function renderToasts() {
    var el = document.getElementById('toast-root');
    if (!el) return;
    el.innerHTML = '<div class="toast-stack">' +
      state.toasts.map(function (t) {
        return '<div class="toast-item ' + (t.isError ? 'error' : '') + '">' + esc(t.msg) + '</div>';
      }).join('') +
    '</div>';
  }

  function fmtNum(val, digits) {
    if (digits === void 0) digits = 2;
    return typeof val === 'number' ? val.toFixed(digits) : '—';
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleString('zh-CN', { timeZone: 'Asia/Bangkok' });
    } catch (e) {
      return String(iso);
    }
  }

  function dimLabel(d) {
    return typeof d === 'number' ? (DIMENSIONS[d] || '') : String(d == null ? '' : d).trim();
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
    return DEFAULT_OPTIONS.map(function (o) { return Object.assign({}, o); });
  }

  function downloadCsv(filename, rows) {
    function cell(v) {
      var s = String(v == null ? '' : v).replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""');
      return '"' + s + '"';
    }
    var csv = '\uFEFF' + rows.map(function (r) { return r.map(cell).join(','); }).join('\r\n');
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename + '.csv';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  // ---- Offline / Static Server Fallback Store ----
  var STORAGE_KEY = 'haers_enterprise_store_v2';
  var SESSION_KEY = 'haers_wecom_user_id';
  var localStore = null;
  var staticSeedPromise = null;

  function makeStaticToken(evId, cycleId) {
    try {
      var json = JSON.stringify({ e: evId, c: cycleId, v: 2 });
      var b64 = btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      return b64 + '.static';
    } catch (e) {
      return evId + '.static';
    }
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

  function staticBaseUrl() {
    return window.location.href.replace(/[^/]*([?#].*)?$/, '');
  }

  function rebuildRawQuestions(cycle, fallbackRaw) {
    var out = {};
    ROLES.forEach(function (r) { out[r] = []; });
    (cycle && Array.isArray(cycle.questions) ? cycle.questions : []).slice().sort(function (a, b) {
      return Number(a.number || 0) - Number(b.number || 0);
    }).forEach(function (q) {
      if (!q || !q.role) return;
      if (!out[q.role]) out[q.role] = [];
      out[q.role].push({
        code: q.code || '',
        dimension: q.dimension,
        zh: q.zh || '',
        th: q.th || '',
        options: getOptions(q)
      });
    });
    var hasAny = ROLES.some(function (r) { return out[r].length > 0; });
    return hasAny ? out : (fallbackRaw || out);
  }

  function mergeCycleTasksWithSubs(tasks, subs) {
    var subById = {};
    var subByKey = {};
    (subs || []).forEach(function (r) {
      subById[r.task_id] = r;
      subByKey[(r.evaluator_id || '') + '|' + r.target_id + '|' + r.role] = r;
    });
    (tasks || []).forEach(function (t) {
      var hit = subById[t.id] || subByKey[(t.evaluator_id || '') + '|' + t.target + '|' + t.role];
      if (hit && (!t.submitted_at || (hit.submitted_at && hit.submitted_at >= t.submitted_at))) {
        t.submitted_at = hit.submitted_at;
        t.score = hit.score != null ? Number(hit.score) : t.score;
        t.source = hit.source || t.source;
        t.recorded_by = hit.recorded_by || t.recorded_by;
        t.manual_note = hit.manual_note || t.manual_note;
        t.answers = hit.answers != null ? (typeof hit.answers === 'string' ? hit.answers : JSON.stringify(hit.answers)) : t.answers;
      }
    });
  }

  function mergeCyclePenalties(penaltiesObj, cloudPens) {
    if (!penaltiesObj) return {};
    (cloudPens || []).forEach(function (p) {
      var existing = penaltiesObj[p.target_id];
      if (!existing || !existing.updated_at || (p.updated_at && p.updated_at >= existing.updated_at)) {
        penaltiesObj[p.target_id] = {
          warnings: Number(p.warnings),
          note: p.note || '',
          updated_at: p.updated_at
        };
      }
    });
    return penaltiesObj;
  }

  async function persistCloudCycles(store) {
    store.seed360Loaded = true;
    store.userModified = true;
    store.cloudUpdatedAt = new Date().toISOString();
    saveLocalStore();
    if (window.HaersCloudDB && window.HaersCloudDB.isConfigured()) {
      try {
        await window.HaersCloudDB.saveAppState('cycles_v1', {
          updatedAt: store.cloudUpdatedAt,
          cycles: store.cycles,
          rawQuestions: store.rawQuestions
        });
      } catch (e) {}
    }
  }

  async function ensureStaticSeedLoaded() {
    if (staticSeedPromise) return staticSeedPromise;
    staticSeedPromise = (async function () {
      var store = loadLocalStore();
      var firstKey = Object.keys(store.cycles)[0];
      var cyc = store.cycles[firstKey];
      if (!store.seed360Loaded && !store.userModified && (!cyc || cyc.targets.length <= 3)) {
        try {
          var sr = await fetch('./data/seed-360.json', { cache: 'no-store' });
          if (sr.ok) {
            var seed = await sr.json();
            var cycleId = firstKey;
            var targets = (seed.targets || []).map(function (t) {
              return { id: t[0], name: t[1], name_en: t[2] || '', dept: t[3] || '', dept_th: t[4] || '', job: t[5] || '', job_en: t[6] || '' };
            });
            var evaluators = (seed.evaluators || []).map(function (e) {
              return { id: e[0], name: e[1], employee_id: e[0], token: makeStaticToken(e[0], cycleId) };
            });
            var assignments = (seed.assignments || []).map(function (a) {
              return { evaluator: a[0], target: a[1], role: a[2] };
            });
            var tgMap = {};
            targets.forEach(function (t) { tgMap[t.id] = t; });
            var evMap = {};
            evaluators.forEach(function (e) { evMap[e.id] = e; });

            cyc.targets = targets;
            cyc.evaluators = evaluators;
            cyc.assignments = assignments;
            cyc.tasks = assignments.map(function (a) {
              var ev = evMap[a.evaluator] || { id: a.evaluator, name: a.evaluator };
              var tg = tgMap[a.target] || { id: a.target, name: a.target, dept: '' };
              return {
                id: simpleTaskHash(cycleId + '|' + a.evaluator + '|' + a.target + '|' + a.role),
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
            cyc.config_revision = 1;
            store.seed360Loaded = true;
            saveLocalStore();
          }
        } catch (e) {}
      }

      if (window.HaersCloudDB && window.HaersCloudDB.isConfigured()) {
        try {
          var cloudCycles = await window.HaersCloudDB.loadAppState('cycles_v1');
          if (cloudCycles && cloudCycles.cycles && Object.keys(cloudCycles.cycles).length) {
            if (!store.cloudUpdatedAt || (cloudCycles.updatedAt && cloudCycles.updatedAt > store.cloudUpdatedAt)) {
              var localSnapshots = {};
              Object.keys(store.cycles || {}).forEach(function (cid) {
                var lc = store.cycles[cid];
                localSnapshots[cid] = {
                  tasks: (lc.tasks || []).filter(function (t) { return !!t.submitted_at; }),
                  penalties: lc.penalties || {}
                };
              });
              store.cycles = JSON.parse(JSON.stringify(cloudCycles.cycles));
              if (cloudCycles.rawQuestions) store.rawQuestions = cloudCycles.rawQuestions;
              store.cloudUpdatedAt = cloudCycles.updatedAt || new Date().toISOString();
              store.seed360Loaded = true;
              store.userModified = true;
              Object.keys(localSnapshots).forEach(function (cid) {
                var targetC = store.cycles[cid];
                if (!targetC) return;
                var snap = localSnapshots[cid];
                if (snap.tasks.length) {
                  var snapById = {};
                  var snapByKey = {};
                  snap.tasks.forEach(function (st) {
                    snapById[st.id] = st;
                    snapByKey[(st.evaluator_id || '') + '|' + st.target + '|' + st.role] = st;
                  });
                  (targetC.tasks || []).forEach(function (t) {
                    var hit = snapById[t.id] || snapByKey[(t.evaluator_id || '') + '|' + t.target + '|' + t.role];
                    if (hit && (!t.submitted_at || (hit.submitted_at && hit.submitted_at > t.submitted_at))) {
                      t.submitted_at = hit.submitted_at;
                      t.score = hit.score;
                      t.source = hit.source;
                      t.recorded_by = hit.recorded_by;
                      t.manual_note = hit.manual_note;
                      t.answers = hit.answers;
                    }
                  });
                }
                targetC.penalties = targetC.penalties || {};
                Object.keys(snap.penalties).forEach(function (tid) {
                  var lp = snap.penalties[tid];
                  var cp = targetC.penalties[tid];
                  if (!cp || (lp.updated_at && (!cp.updated_at || lp.updated_at > cp.updated_at))) {
                    targetC.penalties[tid] = lp;
                  }
                });
              });
            } else {
              Object.keys(cloudCycles.cycles).forEach(function (cid) {
                if (!store.cycles[cid]) store.cycles[cid] = JSON.parse(JSON.stringify(cloudCycles.cycles[cid]));
              });
            }
          }

          var allSubs = await window.HaersCloudDB.loadSubmissions();
          var subsByCycle = {};
          (allSubs || []).forEach(function (r) {
            if (!subsByCycle[r.cycle_id]) subsByCycle[r.cycle_id] = [];
            subsByCycle[r.cycle_id].push(r);
          });
          Object.keys(store.cycles || {}).forEach(function (cid) {
            mergeCycleTasksWithSubs(store.cycles[cid].tasks, subsByCycle[cid] || []);
          });

          var allPens = await window.HaersCloudDB.loadPenalties();
          var pensByCycle = {};
          (allPens || []).forEach(function (p) {
            if (!pensByCycle[p.cycle_id]) pensByCycle[p.cycle_id] = [];
            pensByCycle[p.cycle_id].push(p);
          });
          Object.keys(store.cycles || {}).forEach(function (cid) {
            store.cycles[cid].penalties = mergeCyclePenalties(store.cycles[cid].penalties || {}, pensByCycle[cid] || []);
          });

          var cloudMembers = await window.HaersCloudDB.loadAppState('members');
          if (Array.isArray(cloudMembers) && cloudMembers.length) store.members = cloudMembers;
          saveLocalStore();
        } catch (e) {}
      }
      return store;
    })();
    return staticSeedPromise;
  }

  function loadLocalStore() {
    if (localStore) return localStore;
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        var parsed = JSON.parse(saved);
        if (parsed && parsed.cycles && parsed.members && parsed.hostConfig) {
          localStore = parsed;
          return localStore;
        }
      }
    } catch (e) {}

    var base = window.__HAERS_TASKS_DATA__ || {
      name: 'Mr.Nattapon Trakultavee',
      cycle: { id: 'cycle-1', label: 'Q2中方人员360评估', status: 'open', deadline: null, config_revision: 3, question_revision: 0 },
      tasks: [],
      questions: {}
    };
    var flatQuestions = [];
    Object.keys(base.questions || {}).forEach(function (role) {
      (base.questions[role] || []).forEach(function (q, idx) {
        flatQuestions.push({ role: role, number: idx + 1, dimension: q.dimension, zh: q.zh, th: q.th, options: getOptions(q) });
      });
    });
    var targets = (base.tasks || []).map(function (t) {
      return { id: t.target, name: t.name, name_en: t.name_en, dept: t.dept, dept_th: t.dept_th, job: t.job, job_en: t.job_en };
    });
    var token = 'eyJlIjoiMWU3MzgyOGYtNjhkYS00MzFhLWFiZjItMzE1NDI0N2ZmYTk5IiwiYyI6ImRjYjMxODNhLTQwY2QtNGY2Ni1iNjg2LTY1ZTc4YTM3NDMyZSIsInYiOjF9.87a11fef4faa2df7a22b420afd346de67646c46a6dd7070b11868af8c757b16a';
    var evaluators = [{ id: '1e73828f', name: base.name, employee_id: 'TH-HR-01', token: token }];
    var assignments = (base.tasks || []).map(function (t) { return { evaluator: '1e73828f', target: t.target, role: t.role }; });
    var adminTasks = (base.tasks || []).map(function (t, idx) {
      return {
        id: t.id, evaluator_name: base.name, employee_id: 'TH-HR-01', target: t.target, target_name: t.name,
        dept: t.dept, role: t.role, submitted_at: t.submitted_at,
        score: idx === 0 ? 4.86 : (idx === 1 ? 4.71 : 4.57),
        source: 'employee', answers: JSON.stringify([5, 5, 5, 5, 5, 4, 5]),
        version: 0, question_revision: 0, archived: false
      };
    });
    var cycle = Object.assign({}, base.cycle, {
      targets: targets, evaluators: evaluators, assignments: assignments, questions: flatQuestions, tasks: adminTasks, penalties: {},
      audit: [
        { id: 'audit-1', at: '2026-11-10T08:00:00.000Z', actor: 'HR Admin (HAERS Thailand)', action: 'import', detail: JSON.stringify({ targets: targets.length, evaluators: evaluators.length, assignments: assignments.length, questions: flatQuestions.length }) },
        { id: 'audit-2', at: '2026-11-10T08:05:00.000Z', actor: 'HR Admin (HAERS Thailand)', action: 'cycle_settings', detail: JSON.stringify({ status: 'open', label: base.cycle.label }) }
      ]
    });
    var cycles = {};
    cycles[cycle.id] = cycle;
    localStore = {
      cycles: cycles,
      rawQuestions: base.questions || {},
      hostConfig: {
        corpId: 'ww_haers_thailand',
        agentId: '1000012',
        corpSecret: '',
        redirectUri: window.location.origin + '/api/auth/wecom/callback',
        authMode: 'local_qr',
        hostUserId: 'wecom_host_01'
      },
      members: [
        { userId: 'wecom_host_01', name: 'HRBP', dept: '人力资源部', role: 'host', active: true, note: '默认最高权限 HRBP 账号，可管理 WeCom 接入与全部角色权限', updatedAt: '2026-11-10T08:00:00.000Z' },
        { userId: 'wecom_hr_01', name: 'HR 管理员', dept: '人力资源部', role: 'admin', active: true, note: '负责 360 评估周期配置、问卷维护与结果导出', updatedAt: '2026-11-10T08:00:00.000Z' },
        { userId: 'wecom_hr_02', name: '只读观察员', dept: '人力资源部', role: 'viewer', active: true, note: '只读审计权限，可查看汇总得分与填写进度', updatedAt: '2026-11-10T08:00:00.000Z' }
      ],
      roleAudit: [
        { id: 'ra-init-1', at: '2026-11-10T08:00:00.000Z', action: 'member_create', operatorId: 'system', operatorName: 'System Init', targetId: 'wecom_host_01', targetName: 'HRBP', beforeRole: '—', afterRole: 'host', authMethod: 'System', note: '初始化 HRBP 账号' },
        { id: 'ra-init-2', at: '2026-11-10T08:01:00.000Z', action: 'member_create', operatorId: 'wecom_host_01', operatorName: 'HRBP', targetId: 'wecom_hr_01', targetName: 'HR 管理员', beforeRole: '—', afterRole: 'admin', authMethod: 'HRBP Console', note: '授予 HR 管理权限' },
        { id: 'ra-init-3', at: '2026-11-10T08:02:00.000Z', action: 'member_create', operatorId: 'wecom_host_01', operatorName: 'HRBP', targetId: 'wecom_hr_02', targetName: '只读观察员', beforeRole: '—', afterRole: 'viewer', authMethod: 'HRBP Console', note: '授予只读观察员权限' }
      ]
    };
    saveLocalStore();
    return localStore;
  }

  function saveLocalStore() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(localStore)); } catch (e) {}
  }

  function buildDeterministicMatrix(seed) {
    var size = 25;
    var mat = [];
    for (var r = 0; r < size; r++) {
      mat[r] = [];
      for (var c = 0; c < size; c++) mat[r][c] = 0;
    }
    function finder(r0, c0) {
      for (var r = 0; r < 7; r++) {
        for (var c = 0; c < 7; c++) {
          mat[r0 + r][c0 + c] = (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4)) ? 1 : 0;
        }
      }
    }
    finder(0, 0); finder(0, size - 7); finder(size - 7, 0);
    for (var i = 8; i < size - 8; i++) {
      mat[6][i] = i % 2 === 0 ? 1 : 0;
      mat[i][6] = i % 2 === 0 ? 1 : 0;
    }
    var h = 2166136261;
    for (var k = 0; k < seed.length; k++) { h ^= seed.charCodeAt(k); h = Math.imul(h, 16777619); }
    for (var r2 = 0; r2 < size; r2++) {
      for (var c2 = 0; c2 < size; c2++) {
        if ((r2 < 8 && c2 < 8) || (r2 < 8 && c2 >= size - 8) || (r2 >= size - 8 && c2 < 8) || (r2 >= 9 && r2 <= 15 && c2 >= 9 && c2 <= 15) || r2 === 6 || c2 === 6) continue;
        h ^= (r2 * 31 + c2 * 17); h = Math.imul(h, 16777619);
        mat[r2][c2] = (h >>> 0) % 2;
      }
    }
    return mat;
  }

  function computeLocalResults(cycle) {
    var rawWeights = { leader: 10, subordinate: 35, peer: 30, hrbp: 15, penalty: 10 };
    return cycle.targets.map(function (tg) {
      var tTasks = cycle.tasks.filter(function (t) { return t.target === tg.id && !t.archived; });
      var pen = cycle.penalties[tg.id] || null;
      var blockScores = {};
      ['leader', 'subordinate', 'peer', 'hrbp'].forEach(function (role) {
        var rTasks = tTasks.filter(function (t) { return t.role === role; });
        var dTasks = rTasks.filter(function (t) { return t.submitted_at && typeof t.score === 'number'; });
        var avg = dTasks.length ? dTasks.reduce(function (s, t) { return s + t.score; }, 0) / dTasks.length : null;
        blockScores[role] = { role: role, expected: rTasks.length, received: dTasks.length, score: avg };
      });
      var penScore = pen ? (pen.warnings === 0 ? 5 : 0) : null;
      blockScores.penalty = { role: 'penalty', expected: 1, received: pen ? 1 : 0, score: penScore };
      var activeWeightSum = Object.keys(blockScores).reduce(function (s, k) { return s + (blockScores[k].score !== null ? rawWeights[k] : 0); }, 0);
      var blocks = ['leader', 'subordinate', 'peer', 'hrbp', 'penalty'].map(function (role) {
        var b = blockScores[role];
        var w = b.score !== null && activeWeightSum > 0 ? (rawWeights[role] / activeWeightSum) * 100 : 0;
        return Object.assign({}, b, { weight: w });
      });
      var assessment_score = activeWeightSum > 0
        ? blocks.reduce(function (s, b) { return s + (b.score !== null ? b.score * (b.weight / 100) : 0); }, 0)
        : null;
      var finalScore = assessment_score !== null ? assessment_score * 20 : null;
      if (pen && pen.warnings >= 2) finalScore = 0;
      return {
        id: tg.id, external_id: tg.id, name: tg.name, dept: tg.dept, job: tg.job,
        completed: tTasks.filter(function (t) { return !!t.submitted_at; }).length,
        expected: tTasks.length, blocks: blocks, assessment_score: assessment_score, score: finalScore,
        missing: blocks.filter(function (b) { return b.score === null; }).map(function (b) { return b.role; }),
        penalty: pen,
        notice: pen && pen.warnings >= 2 ? '书面警告达到2次及以上，履职表现总分计为0分。' : '',
        archived: false
      };
    });
  }

  function resolveLocalLogin(store, userId) {
    var lower = String(userId || '').trim().toLowerCase();
    var m = store.members.find(function (x) { return x.userId.toLowerCase() === lower; });
    if (m) return m;
    var cyc = Object.values(store.cycles)[0];
    if (cyc && Array.isArray(cyc.evaluators)) {
      var ev = cyc.evaluators.find(function (e) {
        return String(e.id || '').toLowerCase() === lower || String(e.employee_id || '').toLowerCase() === lower;
      });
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

  async function localApi(fullPath, payload) {
    var store = loadLocalStore();
    var pathOnly = fullPath.split('?')[0];
    var qs = new URLSearchParams(fullPath.indexOf('?') !== -1 ? fullPath.slice(fullPath.indexOf('?') + 1) : '');

    if (pathOnly === 'auth/wecom/qr') {
      var ticket = 'loc-' + Date.now();
      return {
        ticket: ticket,
        expiresAt: Date.now() + 5 * 60 * 1000,
        mode: store.hostConfig.authMode,
        corpId: store.hostConfig.corpId,
        agentId: store.hostConfig.agentId,
        oauthUrl: 'https://open.work.weixin.qq.com/wwopen/sso/qrConnect?appid=' + encodeURIComponent(store.hostConfig.corpId) + '&agentid=' + encodeURIComponent(store.hostConfig.agentId),
        qrMatrix: buildDeterministicMatrix(ticket + store.hostConfig.corpId),
        demoAccounts: store.members.filter(function (m) { return m.active; }).map(function (m) { return { userId: m.userId, name: m.name, dept: m.dept, role: m.role }; })
      };
    }

    if (pathOnly === 'auth/wecom/userid-login' && payload) {
      var m = resolveLocalLogin(store, payload.userId);
      if (!m || !m.active) throw new Error('该企业微信账号未授权或已停用');
      sessionStorage.setItem(SESSION_KEY, m.userId);
      var auditRow = {
        id: 'ra-' + Date.now(), at: new Date().toISOString(), action: 'wecom_login',
        operatorId: m.userId, operatorName: m.name, targetId: m.userId, targetName: m.name,
        beforeRole: m.role, afterRole: m.role, authMethod: 'WeCom UserID', note: '通过企业微信工号验证登录'
      };
      store.roleAudit.unshift(auditRow);
      saveLocalStore();
      if (window.HaersCloudDB && window.HaersCloudDB.isConfigured()) {
        window.HaersCloudDB.insertRoleAudit(auditRow).catch(function () {});
      }
      return { ok: true, user: m };
    }

    if (pathOnly === 'auth/logout') {
      var uid = sessionStorage.getItem(SESSION_KEY);
      var lm = resolveLocalLogin(store, uid);
      if (lm) {
        store.roleAudit.unshift({
          id: 'ra-' + Date.now(), at: new Date().toISOString(), action: 'logout',
          operatorId: lm.userId, operatorName: lm.name, targetId: lm.userId, targetName: lm.name,
          beforeRole: lm.role, afterRole: lm.role, authMethod: 'Web Session', note: '安全退出管理后台'
        });
        saveLocalStore();
      }
      sessionStorage.removeItem(SESSION_KEY);
      return { ok: true };
    }

    // Admin endpoints
    var activeUid = sessionStorage.getItem(SESSION_KEY);
    var currentMember = resolveLocalLogin(store, activeUid);
    if (!currentMember || !currentMember.active) throw new Error('请使用企业微信扫码登录 / กรุณาสแกน WeCom เพื่อเข้าสู่ระบบ');
    if (currentMember.role === 'employee') throw new Error('普通员工账号无权访问管理后台');

    var isHost = currentMember.role === 'host';
    var canEdit = currentMember.role === 'host' || currentMember.role === 'admin';

    if (pathOnly.indexOf('admin/host') === 0) {
      if (!isHost) throw new Error('仅 HRBP 可访问权限管理页面');
      if (pathOnly === 'admin/host') {
        var c = store.hostConfig;
        return {
          hostConfig: { corpId: c.corpId, agentId: c.agentId, hasSecret: !!c.corpSecret, secretMask: c.corpSecret ? '••••••••' + c.corpSecret.slice(-4) : '', redirectUri: c.redirectUri, authMode: c.authMode, hostUserId: c.hostUserId },
          members: store.members,
          roleAudit: store.roleAudit
        };
      }
      if (pathOnly === 'admin/host/config' && payload) {
        var prevMode = store.hostConfig.authMode;
        store.hostConfig.corpId = String(payload.corpId || '').trim();
        store.hostConfig.agentId = String(payload.agentId || '').trim();
        if (payload.corpSecret && !String(payload.corpSecret).startsWith('••••')) store.hostConfig.corpSecret = String(payload.corpSecret).trim();
        store.hostConfig.redirectUri = String(payload.redirectUri || store.hostConfig.redirectUri).trim();
        store.hostConfig.authMode = payload.authMode === 'wecom_oauth' ? 'wecom_oauth' : 'local_qr';
        store.hostConfig.hostUserId = String(payload.hostUserId || store.hostConfig.hostUserId).trim();
        store.roleAudit.unshift({
          id: 'ra-' + Date.now(), at: new Date().toISOString(), action: 'host_config',
          operatorId: currentMember.userId, operatorName: currentMember.name,
          targetId: store.hostConfig.corpId || 'WeCom', targetName: 'WeCom (' + (store.hostConfig.agentId || '-') + ')',
          beforeRole: prevMode, afterRole: store.hostConfig.authMode, authMethod: 'Host Console', note: '更新企业微信接入配置'
        });
        saveLocalStore();
        if (window.HaersCloudDB && window.HaersCloudDB.isConfigured()) {
          window.HaersCloudDB.saveAppState('members', store.members).catch(function () {});
        }
        return { ok: true };
      }
      if (pathOnly === 'admin/host/members/save' && payload) {
        var uid2 = String(payload.userId || '').trim();
        var ex = store.members.find(function (x) { return x.userId === uid2; });
        var newRole = ['host', 'admin', 'viewer', 'employee'].indexOf(payload.role) !== -1 ? payload.role : 'viewer';
        var activeFlag = payload.active !== false;
        if (!uid2 || !payload.name) throw new Error('企业微信 UserID 和姓名不能为空');
        if (ex) {
          var hostsAfter = store.members.filter(function (x) { return x.userId === uid2 ? (newRole === 'host' && activeFlag) : (x.role === 'host' && x.active); }).length;
          if (hostsAfter < 1) throw new Error('系统至少需要保留一位启用状态的 HRBP 账号');
          var beforeR = ex.role, beforeA = ex.active;
          ex.name = String(payload.name).trim();
          ex.dept = String(payload.dept || '').trim();
          ex.role = newRole;
          ex.active = activeFlag;
          ex.note = String(payload.note || '').trim();
          ex.updatedAt = new Date().toISOString();
          var act = beforeR !== newRole ? 'role_change' : (beforeA !== activeFlag ? (activeFlag ? 'member_enable' : 'member_disable') : 'member_update');
          store.roleAudit.unshift({
            id: 'ra-' + Date.now(), at: new Date().toISOString(), action: act,
            operatorId: currentMember.userId, operatorName: currentMember.name,
            targetId: ex.userId, targetName: ex.name,
            beforeRole: beforeR + (beforeA ? '' : ' (已停用)'), afterRole: newRole + (activeFlag ? '' : ' (已停用)'),
            authMethod: 'Host Console', note: ex.note || '角色权限更新'
          });
        } else {
          store.members.push({ userId: uid2, name: String(payload.name).trim(), dept: String(payload.dept || '').trim(), role: newRole, active: activeFlag, note: String(payload.note || '').trim(), updatedAt: new Date().toISOString() });
          store.roleAudit.unshift({
            id: 'ra-' + Date.now(), at: new Date().toISOString(), action: 'member_create',
            operatorId: currentMember.userId, operatorName: currentMember.name,
            targetId: uid2, targetName: String(payload.name).trim(),
            beforeRole: '—', afterRole: newRole, authMethod: 'Host Console', note: String(payload.note || '新增授权成员')
          });
        }
        saveLocalStore();
        if (window.HaersCloudDB && window.HaersCloudDB.isConfigured()) {
          window.HaersCloudDB.saveAppState('members', store.members).catch(function () {});
        }
        return { ok: true };
      }
      if (pathOnly === 'admin/host/members/delete' && payload) {
        var del = store.members.find(function (x) { return x.userId === payload.userId; });
        if (!del) throw new Error('成员不存在');
        var remainHosts = store.members.filter(function (x) { return x.userId !== del.userId && x.role === 'host' && x.active; }).length;
        if (remainHosts < 1) throw new Error('无法移除最后一位 HRBP 账号');
        store.members = store.members.filter(function (x) { return x.userId !== del.userId; });
        store.roleAudit.unshift({
          id: 'ra-' + Date.now(), at: new Date().toISOString(), action: 'member_delete',
          operatorId: currentMember.userId, operatorName: currentMember.name,
          targetId: del.userId, targetName: del.name, beforeRole: del.role, afterRole: '已移除', authMethod: 'Host Console', note: '从授权成员名单中移除'
        });
        saveLocalStore();
        if (window.HaersCloudDB && window.HaersCloudDB.isConfigured()) {
          window.HaersCloudDB.saveAppState('members', store.members).catch(function () {});
        }
        return { ok: true };
      }
    }

    var cycleList = Object.keys(store.cycles).map(function (k) { return store.cycles[k]; });
    var reqCycle = qs.get('cycle') || (payload && payload.cycle);
    var currentCycle = (reqCycle && store.cycles[reqCycle]) || cycleList[0];

    if (pathOnly === 'admin/data') {
      var results = computeLocalResults(currentCycle);
      var received = currentCycle.tasks.filter(function (t) { return !!t.submitted_at && !t.archived; }).length;
      return {
        actor: currentMember.name + ' (' + currentMember.userId + ')',
        user: currentMember,
        canEdit: canEdit,
        isHost: isHost,
        cycle: { id: currentCycle.id, label: currentCycle.label, status: currentCycle.status, deadline: currentCycle.deadline, config_revision: currentCycle.config_revision, question_revision: currentCycle.question_revision },
        cycles: cycleList.map(function (c) { return { id: c.id, label: c.label, status: c.status }; }),
        counts: { targets: currentCycle.targets.length, evaluators: currentCycle.evaluators.length, received: received, tasks: currentCycle.tasks.length },
        results: results, tasks: currentCycle.tasks, questions: store.rawQuestions, audit: currentCycle.audit
      };
    }
    if (pathOnly === 'admin/manage') {
      return { cycle: { id: currentCycle.id, label: currentCycle.label }, revision: currentCycle.config_revision, data: { targets: currentCycle.targets, evaluators: currentCycle.evaluators, assignments: currentCycle.assignments, questions: currentCycle.questions } };
    }
    if (pathOnly === 'admin/pending-evaluators') {
      var pendingRows = [];
      var pendingTasksTotal = 0;
      var roleNames = { leader: '直属领导', subordinate: '下属', peer: '跨部门', hrbp: 'HRBP' };
      var originBase = staticBaseUrl();
      currentCycle.evaluators.forEach(function (ev) {
        var evTasks = currentCycle.tasks.filter(function (t) { return !t.archived && (t.evaluator_id === ev.id || t.evaluator_name === ev.name); });
        var pend = evTasks.filter(function (t) { return !t.submitted_at; });
        if (pend.length) {
          pendingTasksTotal += pend.length;
          var cnt = {};
          pend.forEach(function (p) { cnt[p.role] = (cnt[p.role] || 0) + 1; });
          pendingRows.push({
            id: ev.id,
            name: ev.name,
            employee_id: ev.employee_id || ev.id,
            total: evTasks.length,
            completed: evTasks.length - pend.length,
            pending: pend.length,
            angles: Object.keys(cnt).map(function (r) { return { role: r, name: roleNames[r] || r, count: cnt[r] }; }),
            details: pend.map(function (p) { return { id: p.id, target_id: p.target, name: p.target_name, dept: p.dept, angle: roleNames[p.role] || p.role }; }),
            url: originBase + 'index.html#access=' + ev.token
          });
        }
      });
      return {
        cycle: { id: currentCycle.id, label: currentCycle.label, status: currentCycle.status, deadline: currentCycle.deadline },
        generated_at: new Date().toISOString(),
        counts: { people: pendingRows.length, tasks: pendingTasksTotal },
        rows: pendingRows
      };
    }
    if (!canEdit) throw new Error('当前为只读权限，无法执行编辑操作');
    if (pathOnly === 'admin/links') {
      var linkBase = staticBaseUrl();
      return { links: currentCycle.evaluators.map(function (ev) { return { id: ev.id, name: ev.name, employee_id: ev.employee_id, url: linkBase + 'index.html#access=' + ev.token }; }) };
    }
    if (pathOnly === 'admin/manage/preview' && payload) {
      var ch = { targets: { after: currentCycle.targets.length, added: 0, updated: 0, removed: 0 }, evaluators: { after: currentCycle.evaluators.length, added: 0, updated: 0, removed: 0 }, assignments: { after: currentCycle.assignments.length, added: 0, updated: 0, removed: 0 }, questions: { after: currentCycle.questions.length, added: 0, updated: 0, removed: 0 } };
      if (payload.remove && ch[payload.remove.section]) { ch[payload.remove.section].removed = 1; ch[payload.remove.section].after = Math.max(0, ch[payload.remove.section].after - 1); }
      else if (payload.data) {
        Object.keys(payload.data).forEach(function (sec) {
          if (ch[sec] && Array.isArray(payload.data[sec])) {
            ch[sec].added = payload.data[sec].length;
            ch[sec].after = payload.mode === 'replace' ? payload.data[sec].length : ch[sec].after + payload.data[sec].length;
          }
        });
      }
      return { changes: ch, warnings: [] };
    }
    if (pathOnly === 'admin/manage/save' && payload) {
      if (payload.remove) {
        var rSec = payload.remove.section, rKey = payload.remove.key;
        if (rSec === 'targets') currentCycle.targets = currentCycle.targets.filter(function (x) { return x.id !== rKey; });
        if (rSec === 'evaluators') currentCycle.evaluators = currentCycle.evaluators.filter(function (x) { return x.id !== rKey; });
        if (rSec === 'assignments') currentCycle.assignments = currentCycle.assignments.filter(function (x) { return JSON.stringify([x.evaluator, x.target, x.role]) !== rKey; });
        if (rSec === 'questions') currentCycle.questions = currentCycle.questions.filter(function (x) { return JSON.stringify([x.role, x.number]) !== rKey; });
      } else if (payload.data) {
        ['targets', 'evaluators', 'assignments', 'questions'].forEach(function (secName) {
          if (!Array.isArray(payload.data[secName])) return;
          if (payload.mode === 'replace') currentCycle[secName] = payload.data[secName];
          else payload.data[secName].forEach(function (item) {
            var idx = currentCycle[secName].findIndex(function (x) {
              if (secName === 'assignments') return x.evaluator === item.evaluator && x.target === item.target && x.role === item.role;
              if (secName === 'questions') return x.role === item.role && Number(x.number) === Number(item.number);
              return x.id === item.id;
            });
            if (idx >= 0) currentCycle[secName][idx] = Object.assign({}, currentCycle[secName][idx], item);
            else currentCycle[secName].push(item);
          });
        });
      }
      currentCycle.config_revision = (currentCycle.config_revision || 0) + 1;
      var tgMapSync = {};
      (currentCycle.targets || []).forEach(function (t) { tgMapSync[t.id] = t; });
      var evMapSync = {};
      (currentCycle.evaluators || []).forEach(function (e) {
        if (!e.token) e.token = makeStaticToken(e.id, currentCycle.id);
        evMapSync[e.id] = e;
      });
      var existingTaskByKey = {};
      (currentCycle.tasks || []).forEach(function (t) {
        existingTaskByKey[(t.evaluator_id || t.evaluator_name) + '|' + t.target + '|' + t.role] = t;
      });
      var activeTaskKeys = {};
      var nextTasks = [];
      (currentCycle.assignments || []).forEach(function (a) {
        var key = a.evaluator + '|' + a.target + '|' + a.role;
        activeTaskKeys[key] = true;
        var ev = evMapSync[a.evaluator] || { id: a.evaluator, name: a.evaluator, employee_id: a.evaluator };
        var tg = tgMapSync[a.target] || { id: a.target, name: a.target, dept: '' };
        var prev = existingTaskByKey[key];
        if (prev) {
          nextTasks.push(Object.assign({}, prev, {
            evaluator_id: a.evaluator,
            evaluator_name: ev.name,
            employee_id: ev.employee_id || a.evaluator,
            target_name: tg.name,
            dept: tg.dept,
            archived: false
          }));
        } else {
          nextTasks.push({
            id: simpleTaskHash(currentCycle.id + '|' + a.evaluator + '|' + a.target + '|' + a.role),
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
            question_revision: currentCycle.question_revision || 0,
            archived: false
          });
        }
      });
      (currentCycle.tasks || []).forEach(function (t) {
        var key = (t.evaluator_id || t.evaluator_name) + '|' + t.target + '|' + t.role;
        if (!activeTaskKeys[key] && t.submitted_at) {
          nextTasks.push(Object.assign({}, t, { archived: true }));
        }
      });
      currentCycle.tasks = nextTasks;
      store.rawQuestions = rebuildRawQuestions(currentCycle, store.rawQuestions);
      currentCycle.audit = currentCycle.audit || [];
      currentCycle.audit.unshift({
        id: 'audit-' + Date.now(),
        at: new Date().toISOString(),
        actor: currentMember.name,
        action: 'configuration_update',
        detail: JSON.stringify({ mode: payload.mode || 'merge' })
      });
      await persistCloudCycles(store);
      return { ok: true };
    }
    if (pathOnly === 'admin/manual-score' && payload) {
      var nowManual = new Date().toISOString();
      var manualTaskHit = null;
      currentCycle.tasks = currentCycle.tasks.map(function (t) {
        if (t.id === payload.id) {
          manualTaskHit = Object.assign({}, t, { submitted_at: nowManual, score: Number(payload.score), source: 'hr_manual', recorded_by: currentMember.name, manual_note: String(payload.note || ''), answers: null });
          return manualTaskHit;
        }
        return t;
      });
      currentCycle.audit = currentCycle.audit || [];
      currentCycle.audit.unshift({
        id: 'audit-' + Date.now(),
        at: nowManual,
        actor: currentMember.name,
        action: 'manual_score',
        detail: JSON.stringify({ id: payload.id, score: payload.score, note: payload.note })
      });
      if (manualTaskHit && window.HaersCloudDB && window.HaersCloudDB.isConfigured()) {
        try {
          await window.HaersCloudDB.upsertSubmission({
            cycle_id: currentCycle.id,
            task_id: manualTaskHit.id,
            evaluator_id: manualTaskHit.employee_id || manualTaskHit.evaluator_id || '',
            evaluator_name: manualTaskHit.evaluator_name || '',
            target_id: manualTaskHit.target,
            role: manualTaskHit.role,
            submitted_at: nowManual,
            score: Number(payload.score),
            source: 'hr_manual',
            recorded_by: currentMember.name,
            manual_note: String(payload.note || '')
          });
        } catch (e) {}
      }
      await persistCloudCycles(store);
      return { ok: true };
    }
    if (pathOnly === 'admin/penalty' && payload) {
      var penNow = new Date().toISOString();
      currentCycle.penalties = currentCycle.penalties || {};
      currentCycle.penalties[payload.target] = { warnings: Number(payload.warnings), note: String(payload.note || ''), updated_at: penNow };
      currentCycle.audit = currentCycle.audit || [];
      currentCycle.audit.unshift({
        id: 'audit-' + Date.now(),
        at: penNow,
        actor: currentMember.name,
        action: 'penalty_update',
        detail: JSON.stringify({ target: payload.target, warnings: payload.warnings, note: payload.note })
      });
      if (window.HaersCloudDB && window.HaersCloudDB.isConfigured()) {
        try {
          await window.HaersCloudDB.upsertPenalty({
            cycle_id: currentCycle.id,
            target_id: payload.target,
            warnings: Number(payload.warnings),
            note: String(payload.note || ''),
            updated_at: penNow
          });
        } catch (e) {}
      }
      await persistCloudCycles(store);
      return { ok: true };
    }
    if (pathOnly === 'admin/penalty/preview' && payload) {
      var records = [];
      var skipped = [];
      var targetById = {};
      (currentCycle.targets || []).forEach(function (t) { targetById[t.id] = t; });
      (payload.rows || []).forEach(function (r) {
        var wNum = (r.warnings === '' || r.warnings == null) ? '' : Number(r.warnings);
        if (wNum === '' || !Number.isFinite(wNum)) {
          skipped.push(r);
        } else {
          var tg = targetById[r.id];
          records.push({
            id: r.id,
            name: r.name || (tg ? tg.name : ''),
            warnings: wNum,
            note: String(r.note || ''),
            before: (currentCycle.penalties && currentCycle.penalties[r.id]) || null
          });
        }
      });
      return { records: records, skipped: skipped, stamp: String(Date.now()) };
    }
    if (pathOnly === 'admin/penalty/import' && payload) {
      var impNow = new Date().toISOString();
      var impCount = 0;
      var cloudPenRows = [];
      currentCycle.penalties = currentCycle.penalties || {};
      (payload.rows || []).forEach(function (r) {
        if (r.warnings !== '' && r.warnings != null) {
          var wNum = Number(r.warnings);
          if (!Number.isFinite(wNum)) return;
          var noteStr = String(r.note || '');
          currentCycle.penalties[r.id] = { warnings: wNum, note: noteStr, updated_at: impNow };
          cloudPenRows.push({
            cycle_id: currentCycle.id,
            target_id: r.id,
            warnings: wNum,
            note: noteStr,
            updated_at: impNow
          });
          impCount++;
        }
      });
      currentCycle.audit = currentCycle.audit || [];
      currentCycle.audit.unshift({
        id: 'audit-' + Date.now(),
        at: impNow,
        actor: currentMember.name,
        action: 'penalty_import',
        detail: JSON.stringify({ count: impCount })
      });
      if (cloudPenRows.length && window.HaersCloudDB && window.HaersCloudDB.isConfigured()) {
        try {
          await window.HaersCloudDB.upsertPenalty(cloudPenRows);
        } catch (e) {}
      }
      await persistCloudCycles(store);
      return { ok: true, count: impCount };
    }
    if (pathOnly === 'admin/settings' && payload) {
      currentCycle.label = String(payload.label || currentCycle.label);
      currentCycle.status = String(payload.status || currentCycle.status);
      currentCycle.deadline = payload.deadline || null;
      currentCycle.audit = currentCycle.audit || [];
      currentCycle.audit.unshift({
        id: 'audit-' + Date.now(),
        at: new Date().toISOString(),
        actor: currentMember.name,
        action: 'cycle_settings',
        detail: JSON.stringify({ label: currentCycle.label, status: currentCycle.status, deadline: currentCycle.deadline })
      });
      await persistCloudCycles(store);
      return { ok: true };
    }
    if (pathOnly === 'admin/rotate' && payload) {
      currentCycle.evaluators = currentCycle.evaluators.map(function (ev) { return ev.id === payload.id ? Object.assign({}, ev, { token: ev.token.split('.')[0] + '.' + Math.random().toString(16).slice(2) }) : ev; });
      await persistCloudCycles(store);
      return { ok: true };
    }
    if (pathOnly === 'admin/cycles/create' && payload) {
      var newId = 'cycle-' + Date.now();
      store.cycles[newId] = {
        id: newId, label: String(payload.label || '新评估周期'), status: 'draft', deadline: null, config_revision: 1, question_revision: 0,
        targets: payload.copyFrom ? JSON.parse(JSON.stringify(currentCycle.targets)) : [],
        evaluators: payload.copyFrom ? JSON.parse(JSON.stringify(currentCycle.evaluators)) : [],
        assignments: payload.copyFrom ? JSON.parse(JSON.stringify(currentCycle.assignments)) : [],
        questions: payload.copyFrom ? JSON.parse(JSON.stringify(currentCycle.questions)) : [],
        tasks: payload.copyFrom ? currentCycle.tasks.map(function (t) { return Object.assign({}, t, { submitted_at: null, score: null, answers: null }); }) : [],
        penalties: {}, audit: []
      };
      await persistCloudCycles(store);
      return { cycle: newId };
    }
    return { ok: true };
  }

  var useLocalApi = window.location.protocol === 'file:' || /\.github\.io$/i.test(window.location.hostname || '');

  async function requestApi(fullPath, payload) {
    if (useLocalApi) {
      await ensureStaticSeedLoaded();
      return localApi(fullPath, payload);
    }
    try {
      var opts = payload
        ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }
        : { cache: 'no-store' };
      var res = await fetch('/api/' + fullPath, opts);
      var ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        useLocalApi = true;
        await ensureStaticSeedLoaded();
        return localApi(fullPath, payload);
      }
      var json = await res.json();
      if (!res.ok) throw new Error(json.error || '请求失败');
      return json;
    } catch (err) {
      if (err && err.name === 'TypeError') {
        useLocalApi = true;
        await ensureStaticSeedLoaded();
        return localApi(fullPath, payload);
      }
      throw err;
    }
  }

  function api(endpoint, payload) {
    return requestApi('admin/' + endpoint, payload);
  }

  // ---- QR Code Lifecycle ----
  function stopQrTimers() {
    if (qrCountdownInterval) { clearInterval(qrCountdownInterval); qrCountdownInterval = null; }
    if (qrPollInterval) { clearInterval(qrPollInterval); qrPollInterval = null; }
  }

  async function initWecomQr() {
    stopQrTimers();
    state.qrLoading = true;
    state.qrState = 'waiting';
    render();
    try {
      var res = await requestApi('auth/wecom/qr');
      if (useLocalApi && !res.qrSvg) {
        var scanUrl = staticBaseUrl() + 'scan.html?ticket=' + encodeURIComponent(res.ticket);
        res.scanUrl = scanUrl;
        if (window.QRCode && typeof window.QRCode.toString === 'function') {
          res.qrSvg = await window.QRCode.toString(scanUrl, {
            type: 'svg',
            errorCorrectionLevel: 'Q',
            margin: 2,
            width: 220,
            color: { dark: '#17345c', light: '#ffffff' }
          });
        }
        if (window.HaersCloudDB && window.HaersCloudDB.isConfigured()) {
          window.HaersCloudDB.saveAppState('qr_ticket_' + res.ticket, {
            status: 'waiting',
            expiresAt: res.expiresAt,
            userId: null
          }).catch(function () {});
        }
      }
      state.qrData = res;
      state.qrState = 'waiting';
      state.qrLoading = false;
      updateQrCountdown();
      qrCountdownInterval = setInterval(updateQrCountdown, 1000);
      if (!useLocalApi) {
        qrPollInterval = setInterval(async function () {
          if (!state.qrData || state.data) return;
          try {
            var st = await requestApi('auth/wecom/status?ticket=' + encodeURIComponent(state.qrData.ticket));
            if (st.status === 'expired') {
              state.qrState = 'expired';
              stopQrTimers();
              render();
            } else if (st.status === 'scanned' && state.qrState !== 'scanned') {
              state.qrState = 'scanned';
              render();
            } else if (st.status === 'confirmed') {
              stopQrTimers();
              if (st.redirectTo && st.redirectTo !== '/admin') {
                window.location.href = st.redirectTo;
              } else {
                await loadDashboard();
              }
            }
          } catch (e) {}
        }, 1500);
      } else if (window.HaersCloudDB && window.HaersCloudDB.isConfigured()) {
        qrPollInterval = setInterval(async function () {
          if (!state.qrData || state.data) return;
          try {
            var st = await window.HaersCloudDB.loadAppState('qr_ticket_' + state.qrData.ticket);
            if (!st) return;
            if (st.expiresAt && Date.now() > st.expiresAt) {
              state.qrState = 'expired';
              stopQrTimers();
              render();
              return;
            }
            if (st.status === 'scanned' && state.qrState !== 'scanned') {
              state.qrState = 'scanned';
              render();
            } else if (st.status === 'confirmed' && st.userId) {
              stopQrTimers();
              await ensureStaticSeedLoaded();
              var store = loadLocalStore();
              var member = resolveLocalLogin(store, st.userId);
              if (!member || !member.active) return;
              if (member.role === 'employee') {
                window.location.href = './index.html#access=' + (member.employeeToken || '');
                return;
              }
              sessionStorage.setItem(SESSION_KEY, member.userId);
              var auditRow = {
                id: 'ra-' + Date.now(), at: new Date().toISOString(), action: 'wecom_login',
                operatorId: member.userId, operatorName: member.name, targetId: member.userId, targetName: member.name,
                beforeRole: member.role, afterRole: member.role, authMethod: 'WeCom Mobile Scan', note: '手机扫码确认登录'
              };
              store.roleAudit.unshift(auditRow);
              saveLocalStore();
              window.HaersCloudDB.insertRoleAudit(auditRow).catch(function () {});
              showToast('手机扫码认证成功，正在进入系统');
              await loadDashboard();
            }
          } catch (e) {}
        }, 1500);
      }
      render();
    } catch (err) {
      state.qrLoading = false;
      render();
    }
  }

  function updateQrCountdown() {
    if (!state.qrData) return;
    var rem = Math.max(0, Math.floor((state.qrData.expiresAt - Date.now()) / 1000));
    var mm = String(Math.floor(rem / 60)).padStart(2, '0');
    var ss = String(rem % 60).padStart(2, '0');
    state.qrTimerText = mm + ':' + ss;
    var el = document.getElementById('qr-countdown');
    if (el) el.textContent = state.qrTimerText;
    if (rem <= 0 && state.qrState !== 'expired') {
      state.qrState = 'expired';
      stopQrTimers();
      render();
    }
  }

  async function loginWithUserId(userId) {
    state.userIdError = '';
    try {
      var res = await requestApi('auth/wecom/userid-login', { userId: userId });
      stopQrTimers();
      showToast(state.loginLang === 'zh' ? '登录认证成功' : 'ยืนยันตัวตนสำเร็จ');
      if (res.redirectTo && res.redirectTo !== '/admin' && !useLocalApi) {
        window.location.href = res.redirectTo;
        return;
      }
      if (useLocalApi && res.user && res.user.role === 'employee') {
        window.location.href = './index.html#access=' + (res.user.employeeToken || '');
        return;
      }
      await loadDashboard();
    } catch (err) {
      state.userIdError = err.message || '登录失败';
      render();
    }
  }

  // ---- Column Filterable Table Helpers ----
  function parseNumeric(str) {
    var m = String(str || '').trim().match(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)/);
    return m ? Number(m[0]) : null;
  }

  function hasActiveFilter(f) {
    return !!f && (!!f.query.trim() || f.selected !== null || f.min !== '' || f.max !== '');
  }

  function rowMatchesFilter(cells, filters) {
    return Object.keys(filters).every(function (colKey) {
      var f = filters[colKey];
      var val = cells[Number(colKey)] || '';
      if (f.query && !val.toLowerCase().includes(f.query.trim().toLowerCase())) return false;
      if (f.selected !== null && f.selected.indexOf(val) === -1) return false;
      if (f.min !== '' || f.max !== '') {
        var num = parseNumeric(val);
        if (num === null) return false;
        if (f.min !== '' && num < Number(f.min)) return false;
        if (f.max !== '' && num > Number(f.max)) return false;
      }
      return true;
    });
  }

  function renderFilterableTable(tableId, headers, rowsData, extraClass) {
    var filters = state.colFilters[tableId] || {};
    var activeCount = Object.keys(filters).filter(function (k) { return hasActiveFilter(filters[k]); }).length;
    var filteredRows = rowsData.filter(function (r) { return rowMatchesFilter(r.cells, filters); });

    var html = '';
    if (activeCount > 0) {
      html += '<div class="column-filter-summary" role="status">已筛选 ' + activeCount + ' 列，显示 ' + filteredRows.length + ' / ' + rowsData.length + ' 行 ' +
        '<button type="button" class="quiet" data-clear-all-filters="' + esc(tableId) + '">清除全部表头筛选</button>' +
        '<small>表头筛选仅影响当前显示，导出范围仍按原功能。</small></div>';
    }

    html += '<table class="' + esc(extraClass || '') + '"><thead><tr>';
    headers.forEach(function (h, idx) {
      if (h === '操作') {
        html += '<th>操作</th>';
      } else {
        var active = hasActiveFilter(filters[idx]);
        html += '<th><span class="column-heading">' + esc(h) +
          '<button type="button" class="column-filter-button ' + (active ? 'is-filtered' : '') + '" title="筛选：' + esc(h) + '" aria-label="筛选：' + esc(h) + '" data-open-filter="' + esc(tableId) + '" data-col-idx="' + idx + '">' +
          '<svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 3h12L9 9v4l-2 1V9Z" fill="none" stroke="currentColor" stroke-width="1.5"></path></svg>' +
          '</button></span></th>';
      }
    });
    html += '</tr></thead><tbody>';
    if (filteredRows.length) {
      html += filteredRows.map(function (r) { return r.html; }).join('');
    } else {
      html += '<tr><td colspan="' + headers.length + '" class="empty">' + (rowsData.length ? '没有符合表头筛选条件的数据，请调整或清除筛选。' : '暂无数据。') + '</td></tr>';
    }
    html += '</tbody></table>';

    state._lastTableMeta = state._lastTableMeta || {};
    state._lastTableMeta[tableId] = { headers: headers, rowsData: rowsData };
    return html;
  }

  // ---- ExcelJS Export Helpers ----
  async function exportManageExcel(dataObj, isTemplate, cycleLabel) {
    if (!window.ExcelJS) throw new Error('ExcelJS 未加载');
    var wb = new window.ExcelJS.Workbook();
    wb.creator = 'HAERS';
    wb.created = new Date();
    var guide = wb.addWorksheet('填写说明');
    guide.columns = [{ width: 25 }, { width: 110 }];
    [
      ['HAERS 360评估资料模板', '工号列使用文本格式，保留前导0。请保留各表名称和第一行表头。'],
      ['1. 被评估人', '填写工号、中文与英文姓名、部门和职位。'],
      ['2. 评估人', '每人使用唯一工号，无工号可用唯一姓名代替。'],
      ['3. 评价分配', '填写评估人工号、被评估人工号、评价角度。'],
      ['4. 问卷', '每行一道题，可直接新增或删除行。'],
      ['5. 选项', '每行一个选项，填写评价角度、题号、选项序号、分值及中泰文选项。']
    ].forEach(function (r) { guide.addRow(r); });
    guide.getRow(1).font = { bold: true, size: 13, color: { argb: 'FF12675C' } };

    function addSheet(title, cols, items, tall) {
      var ws = wb.addWorksheet(title);
      ws.columns = cols.map(function (c) { return { header: c.label, key: c.key, width: c.width || 25, style: { numFmt: '@', alignment: { vertical: 'top', wrapText: true } } }; });
      ws.views = [{ state: 'frozen', ySplit: 1 }];
      ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
      ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF12675C' } };
      items.forEach(function (item) {
        var row = {};
        cols.forEach(function (c) {
          row[c.key] = c.key === 'role' ? (ROLE_LABELS[item[c.key]] || item[c.key]) : (c.key === 'dimension' ? dimLabel(item[c.key]) : String(item[c.key] != null ? item[c.key] : ''));
        });
        ws.addRow(row).height = tall ? 80 : 45;
      });
    }

    Object.keys(MANAGE_FIELDS).forEach(function (sec) {
      addSheet(SECTION_LABELS[sec], MANAGE_FIELDS[sec], isTemplate && sec !== 'questions' ? [] : (dataObj[sec] || []), sec === 'questions');
    });
    var optRows = [];
    (dataObj.questions || []).forEach(function (q) {
      getOptions(q).forEach(function (o) {
        optRows.push({ role: q.role, number: q.number, option_number: o.id, score: o.score, zh: o.zh, th: o.th });
      });
    });
    addSheet('选项', OPTION_FIELDS, optRows, false);

    var buf = await wb.xlsx.writeBuffer();
    var url = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    var a = document.createElement('a');
    a.href = url;
    a.download = (isTemplate ? '360评估资料导入模板' : cycleLabel + '_评估资料') + '.xlsx';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  async function exportPenaltyExcel(cycle, results, withData) {
    if (!window.ExcelJS) throw new Error('ExcelJS 未加载');
    var wb = new window.ExcelJS.Workbook();
    var guide = wb.addWorksheet('填写说明');
    guide.columns = [{ width: 25 }, { width: 100 }];
    [['评估周期标识', withData ? cycle.id : ''], ['来源周期（仅供参考）', cycle.label], ['填写规则', '次数填0至100整数，无警告填0；留空则跳过。']].forEach(function (r) { guide.addRow(r); });
    var ws = wb.addWorksheet('纪律记录');
    ws.columns = [
      { header: '被评估人工号', key: 'id', width: 22 },
      { header: '姓名', key: 'name', width: 28 },
      { header: '部门', key: 'dept', width: 30 },
      { header: '书面警告次数', key: 'warnings', width: 20 },
      { header: '记录依据', key: 'note', width: 60 }
    ];
    ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF12675C' } };
    results.forEach(function (r) {
      ws.addRow({ id: r.id, name: r.name, dept: r.dept, warnings: withData && r.penalty ? r.penalty.warnings : '', note: (withData && r.penalty && r.penalty.note) || '' });
    });
    var buf = await wb.xlsx.writeBuffer();
    var url = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    var a = document.createElement('a');
    a.href = url;
    a.download = (withData ? cycle.label + '_纪律记录' : '纪律记录通用导入模板') + '.xlsx';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  // ---- ExcelJS Import Helpers ----
  function cellStr(val) {
    if (val == null) return '';
    if (typeof val === 'object') {
      if (val.text != null) return String(val.text).trim();
      if (Array.isArray(val.richText)) return val.richText.map(function (r) { return r.text || ''; }).join('').trim();
      if (val.result != null) return String(val.result).trim();
    }
    return String(val).trim();
  }

  function parseRoleKey(raw) {
    var s = cellStr(raw).toLowerCase();
    if (!s) return '';
    if (s === 'leader' || s.indexOf('直属') !== -1 || s.indexOf('领导') !== -1) return 'leader';
    if (s === 'subordinate' || s.indexOf('下属') !== -1) return 'subordinate';
    if (s === 'peer' || s.indexOf('跨部门') !== -1 || s.indexOf('同事') !== -1) return 'peer';
    if (s === 'hrbp') return 'hrbp';
    return s;
  }

  function sheetToObjects(ws) {
    if (!ws) return [];
    var headers = [];
    var headerRow = ws.getRow(1);
    headerRow.eachCell({ includeEmpty: false }, function (cell, colNum) {
      headers[colNum] = cellStr(cell.value);
    });
    var rows = [];
    ws.eachRow({ includeEmpty: false }, function (row, rowNum) {
      if (rowNum === 1) return;
      var obj = {};
      var hasVal = false;
      headers.forEach(function (h, colNum) {
        if (!h) return;
        var v = cellStr(row.getCell(colNum).value);
        if (v !== '') hasVal = true;
        obj[h] = v;
      });
      if (hasVal) rows.push(obj);
    });
    return rows;
  }

  async function importManageExcel(file) {
    if (!window.ExcelJS) throw new Error('ExcelJS 未加载，无法解析 .xlsx 文件');
    state.manageLoading = true;
    state.manageError = '';
    render();
    try {
      var buf = await file.arrayBuffer();
      var wb = new window.ExcelJS.Workbook();
      await wb.xlsx.load(buf);

      var tgRows = sheetToObjects(wb.getWorksheet('被评估人'));
      var evRows = sheetToObjects(wb.getWorksheet('评估人'));
      var asRows = sheetToObjects(wb.getWorksheet('评价分配'));
      var qRows = sheetToObjects(wb.getWorksheet('问卷'));
      var optRows = sheetToObjects(wb.getWorksheet('选项'));

      var targets = tgRows.map(function (r) {
        return {
          id: r['被评估人工号'] || r['工号'] || r['id'] || '',
          name: r['中文姓名'] || r['姓名'] || r['name'] || '',
          name_en: r['英文姓名'] || r['name_en'] || '',
          dept: r['部门中文'] || r['部门'] || r['dept'] || '',
          dept_th: r['部门泰语'] || r['dept_th'] || '',
          job: r['职位中文'] || r['职位'] || r['job'] || '',
          job_en: r['职位英文'] || r['job_en'] || ''
        };
      }).filter(function (x) { return x.id || x.name; });

      var evaluators = evRows.map(function (r) {
        return {
          id: r['评估人工号'] || r['工号'] || r['id'] || '',
          name: r['姓名'] || r['中文姓名'] || r['name'] || '',
          employee_id: r['评估人工号'] || r['工号'] || r['id'] || ''
        };
      }).filter(function (x) { return x.id || x.name; });

      var assignments = asRows.map(function (r) {
        return {
          evaluator: r['评估人工号'] || r['evaluator'] || '',
          target: r['被评估人工号'] || r['target'] || '',
          role: parseRoleKey(r['评价角度'] || r['role'])
        };
      }).filter(function (x) { return x.evaluator && x.target && x.role; });

      var optByQ = {};
      optRows.forEach(function (r) {
        var role = parseRoleKey(r['评价角度'] || r['role']);
        var num = Number(r['题号'] || r['number']);
        if (!role || !num) return;
        var key = role + ':' + num;
        if (!optByQ[key]) optByQ[key] = [];
        optByQ[key].push({
          id: String(r['选项序号'] || r['option_number'] || (optByQ[key].length + 1)),
          score: Number(r['分值'] || r['score'] || 0),
          zh: r['中文选项'] || r['zh'] || '',
          th: r['泰语选项'] || r['th'] || ''
        });
      });

      var questions = qRows.map(function (r) {
        var role = parseRoleKey(r['评价角度'] || r['role']);
        var num = Number(r['题号'] || r['number']);
        var dimRaw = r['维度'] || r['dimension'] || '';
        var dimIdx = DIMENSIONS.indexOf(dimRaw);
        return {
          role: role,
          number: num,
          dimension: dimIdx !== -1 ? dimIdx : dimRaw,
          zh: r['中文题目'] || r['zh'] || '',
          th: r['泰语题目'] || r['th'] || '',
          options: optByQ[role + ':' + num] || DEFAULT_OPTIONS.map(function (o) { return Object.assign({}, o); })
        };
      }).filter(function (x) { return x.role && x.number && (x.zh || x.th); });

      var dataPayload = {};
      if (targets.length) dataPayload.targets = targets;
      if (evaluators.length) dataPayload.evaluators = evaluators;
      if (assignments.length) dataPayload.assignments = assignments;
      if (questions.length) dataPayload.questions = questions;

      if (!Object.keys(dataPayload).length) {
        throw new Error('未在 Excel 中读取到有效数据，请检查工作表名称与表头');
      }

      var payload = {
        cycle: state.cycleId,
        revision: (state.manageData && state.manageData.revision) || 0,
        mode: state.manageMode || 'merge',
        data: dataPayload
      };
      var res = await api('manage/preview', payload);
      state.managePreview = { payload: payload, changes: res.changes };
    } catch (err) {
      state.manageError = err.message || 'Excel 解析失败';
      showToast(state.manageError, true);
    } finally {
      state.manageLoading = false;
      render();
    }
  }

  function pickFirstField(row, keys) {
    for (var i = 0; i < keys.length; i++) {
      if (row[keys[i]] !== undefined && row[keys[i]] !== '') return row[keys[i]];
    }
    return '';
  }

  function findPenaltyWorksheet(wb) {
    var byName = wb.getWorksheet('纪律记录');
    if (byName) return byName;
    var headerTokens = ['被评估人工号', '工号', 'id', 'ID', 'รหัสพนักงาน', 'รหัสผู้ถูกประเมิน', '书面警告次数', '警告次数', 'warnings', 'จำนวนใบเตือน'];
    for (var i = 0; i < wb.worksheets.length; i++) {
      var candidate = wb.worksheets[i];
      var headerRow = candidate.getRow(1);
      var matched = false;
      headerRow.eachCell({ includeEmpty: false }, function (cell) {
        if (headerTokens.indexOf(cellStr(cell.value)) !== -1) matched = true;
      });
      if (matched) return candidate;
    }
    return wb.worksheets[1] || wb.worksheets[0];
  }

  async function importPenaltyExcel(file) {
    if (!window.ExcelJS) throw new Error('ExcelJS 未加载，无法解析 .xlsx 文件');
    state.penaltyBusy = true;
    state.penaltyError = '';
    state.penaltyNotice = '';
    render();
    try {
      var buf = await file.arrayBuffer();
      var wb = new window.ExcelJS.Workbook();
      await wb.xlsx.load(buf);
      var ws = findPenaltyWorksheet(wb);
      var resultsList = (state.data && state.data.results) || [];
      var parsedRows = sheetToObjects(ws).map(function (r) {
        var idVal = pickFirstField(r, ['被评估人工号', '工号', 'id', 'ID', 'รหัสผู้ถูกประเมิน', 'รหัสพนักงาน']);
        var nameVal = pickFirstField(r, ['姓名', '中文姓名', 'name', 'ชื่อ']);
        if (!idVal && nameVal) {
          var nameLower = nameVal.trim().toLowerCase();
          var nameHits = resultsList.filter(function (x) { return String(x.name || '').trim().toLowerCase() === nameLower; });
          if (nameHits.length === 1) idVal = nameHits[0].id;
        }
        var wRaw = pickFirstField(r, ['书面警告次数', '警告次数', 'warnings', 'จำนวนใบเตือน', 'จำนวนครั้ง']);
        var warningsVal = '';
        if (wRaw !== '' && wRaw != null) {
          var wNum = Number(wRaw);
          if (!Number.isFinite(wNum) || wNum < 0 || wNum > 100 || !Number.isInteger(wNum)) {
            throw new Error('警告次数必须为 0 至 100 的整数：' + (idVal || nameVal || '?') + ' (' + wRaw + ')');
          }
          warningsVal = wNum;
        }
        return {
          id: idVal,
          name: nameVal,
          warnings: warningsVal,
          note: pickFirstField(r, ['记录依据', '备注', 'note', 'หมายเหตุ/หลักฐาน', 'หมายเหตุ'])
        };
      }).filter(function (r) { return r.id; });

      if (!parsedRows.length) {
        throw new Error('未在 Excel 中读取到有效的纪律记录数据，请检查工作表与表头（需包含工号与书面警告次数）');
      }

      var res = await api('penalty/preview', { cycle: state.cycleId, rows: parsedRows });
      state.penaltyPreview = {
        rows: parsedRows,
        records: res.records || [],
        skipped: res.skipped || [],
        stamp: res.stamp
      };
    } catch (err) {
      state.penaltyError = err.message || '纪律记录导入失败';
      showToast(state.penaltyError, true);
    } finally {
      state.penaltyBusy = false;
      render();
    }
  }

  async function exportPendingExcel(pd) {
    if (!window.ExcelJS) throw new Error('ExcelJS 未加载');
    var wb = new window.ExcelJS.Workbook();
    wb.creator = 'HAERS';
    var guide = wb.addWorksheet('使用说明');
    guide.columns = [{ width: 25 }, { width: 110 }];
    [['评估周期', pd.cycle.label], ['整理时间（泰国）', fmtDate(pd.generated_at)]].forEach(function (r) { guide.addRow(r); });
    var ws = wb.addWorksheet('未完成人员汇总');
    ws.columns = [
      { header: '评估人工号', width: 20 },
      { header: '评估人姓名', width: 30 },
      { header: '已完成数量', width: 16 },
      { header: '待完成数量', width: 16 },
      { header: '个人专属链接', width: 65 }
    ];
    (pd.rows || []).forEach(function (r) { ws.addRow([r.employee_id, r.name, r.completed, r.pending, r.url]); });
    var buf = await wb.xlsx.writeBuffer();
    var url = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    var a = document.createElement('a');
    a.href = url;
    a.download = pd.cycle.label + '_未完成人员名单.xlsx';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  // ---- Data loaders ----
  async function loadDashboard(cycleOverride) {
    var targetCycle = cycleOverride !== undefined ? cycleOverride : state.cycleId;
    if (targetCycle && targetCycle !== state.cycleId) {
      state.tasksView = 'details';
      state.search = '';
      state.taskFilter = 'all';
      state.links = [];
      state.detailRow = null;
      state.notice = '';
    }
    state.loading = true;
    render();
    try {
      var d = await api('data' + (targetCycle ? '?cycle=' + encodeURIComponent(targetCycle) : ''));
      state.data = d;
      if (d.cycle) {
        state.cycleId = d.cycle.id;
        state.settingsLabel = d.cycle.label;
        state.settingsStatus = d.cycle.status;
        state.settingsDeadline = d.cycle.deadline
          ? new Date(new Date(d.cycle.deadline).getTime() + 7 * 3600000).toISOString().slice(0, 16)
          : '';
      }
      if (!d.isHost && state.tab === 'host') state.tab = 'overview';
      if (d.canEdit === false && state.tab === 'links') state.tab = 'overview';
      state.error = '';
      stopQrTimers();
      replaceAdminHistory();
      if (state.tab === 'manage' && !state.manageData) loadManage();
      if (state.tab === 'tasks' && state.tasksView === 'pending' && !state.pendingData) loadPending(false);
      if (state.tab === 'links' && (!state.links || !state.links.length)) openLinksTab(true);
      if (state.tab === 'host' && !state.hostData) loadHostConsole();
    } catch (err) {
      state.error = err.message || '请使用企业微信扫码登录';
      state.data = null;
      if (!state.qrData) initWecomQr();
    } finally {
      state.loading = false;
      render();
    }
  }

  async function loadManage() {
    if (!state.cycleId) return;
    state.manageLoading = true;
    state.manageError = '';
    render();
    try {
      state.manageData = await api('manage?cycle=' + encodeURIComponent(state.cycleId));
    } catch (err) {
      state.manageError = err.message;
    } finally {
      state.manageLoading = false;
      render();
    }
  }

  async function loadPending(exportAlso) {
    if (!state.cycleId) return;
    state.pendingLoading = true;
    state.pendingError = '';
    render();
    try {
      var res = await api('pending-evaluators?cycle=' + encodeURIComponent(state.cycleId));
      state.pendingData = res;
      if (exportAlso) await exportPendingExcel(res);
    } catch (err) {
      state.pendingError = err.message;
    } finally {
      state.pendingLoading = false;
      render();
    }
  }

  async function loadHostConsole() {
    state.hostLoading = true;
    state.hostError = '';
    render();
    try {
      state.hostData = await api('host');
    } catch (err) {
      state.hostError = err.message;
    } finally {
      state.hostLoading = false;
      render();
    }
  }

  async function openLinksTab(skipHistory) {
    state.loading = true;
    render();
    try {
      var res = await api('links?cycle=' + encodeURIComponent(state.cycleId));
      state.links = res.links || [];
      state.tab = 'links';
      state.search = '';
      if (!skipHistory) pushAdminHistory('');
    } catch (err) {
      state.error = err.message;
    } finally {
      state.loading = false;
      render();
    }
  }

  function clearAdminModals() {
    state.detailRow = null;
    state.filterModalCol = null;
    state.memberModal = null;
    state.manualModal = false;
    state.manageModal = null;
    state.managePreview = null;
    state.newCycleModal = false;
    state.penaltyPreview = null;
  }

  function adminHashUrl() {
    var h = '#tab=' + encodeURIComponent(state.tab);
    if (state.tab === 'tasks') h += '&view=' + encodeURIComponent(state.tasksView);
    if (state.tab === 'manage') h += '&sec=' + encodeURIComponent(state.manageTab);
    return window.location.pathname + window.location.search + h;
  }

  function adminHistoryState(modalName) {
    return {
      app: 'admin',
      tab: state.tab,
      tasksView: state.tasksView,
      manageTab: state.manageTab,
      modal: modalName || ''
    };
  }

  function replaceAdminHistory() {
    try {
      history.replaceState(adminHistoryState(''), '', adminHashUrl());
    } catch (e) {}
  }

  function pushAdminHistory(modalName) {
    try {
      history.pushState(adminHistoryState(modalName), '', adminHashUrl());
    } catch (e) {}
  }

  function closeModalCleanly() {
    clearAdminModals();
    if (history.state && history.state.modal) {
      history.back();
      return;
    }
    render();
  }

  function applyInitialHashState() {
    try {
      var raw = (window.location.hash || '').replace(/^#/, '');
      if (!raw) return;
      var p = new URLSearchParams(raw);
      var t = p.get('tab');
      if (t && ['overview', 'manage', 'tasks', 'links', 'penalty', 'settings', 'host'].indexOf(t) !== -1) {
        state.tab = t;
      }
      var v = p.get('view');
      if (v === 'details' || v === 'pending') state.tasksView = v;
      var s = p.get('sec');
      if (s && ['targets', 'evaluators', 'assignments', 'questions'].indexOf(s) !== -1) state.manageTab = s;
    } catch (e) {}
  }

  function matchSearch(item) {
    if (!state.search) return true;
    var q = state.search.toLowerCase();
    return [item.name, item.dept, item.evaluator_name, item.target_name, item.employee_id, item.id]
      .filter(Boolean).join(' ').toLowerCase().includes(q);
  }

  // ---- Render QR SVG ----
  function renderQrSvg(matrix) {
    if (!matrix || !matrix.length) return '';
    var size = matrix.length;
    var rects = '';
    for (var r = 0; r < size; r++) {
      for (var c = 0; c < size; c++) {
        if (matrix[r][c]) {
          rects += '<rect x="' + c + '" y="' + r + '" width="1" height="1" rx="0.18" fill="#17345c"/>';
        }
      }
    }
    return '<svg viewBox="0 0 ' + size + ' ' + size + '" aria-label="WeCom QR Code">' + rects + '</svg>';
  }

  // ---- View Renderers ----
  function renderWecomLogin() {
    var isZh = state.loginLang === 'zh';
    var L = function (zh, th) { return isZh ? zh : th; };
    var qr = state.qrData;

    var statusHtml = '';
    if (state.qrState === 'scanned') {
      statusHtml = '<div class="wecom-status-line scanned">✓ ' + L('已扫码，请在手机端点击确认登录…', 'สแกนแล้ว กรุณากดยืนยันบนมือถือ…') + '</div>';
    } else if (state.qrState === 'expired') {
      statusHtml = '<div class="wecom-status-line">' + L('二维码已过期，请刷新', 'QR Code หมดอายุแล้ว กรุณารีเฟรช') + '</div>';
    } else {
      statusHtml = '<div class="wecom-status-line"><span class="wecom-badge-dot"></span> ' + L('请使用企业微信或手机相机扫一扫登录', 'สแกน QR ด้วย WeCom หรือกล้องมือถือเพื่อเข้าสู่ระบบ') + '</div>';
    }

    return '<main class="wecom-shell">' +
      '<div class="wecom-card">' +
        '<section class="wecom-left">' +
          '<div>' +
            '<div class="wecom-left-head">' +
              '<div class="wecom-logo-pill"><img src="./haers-logo.png" width="82" height="48" alt="HAERS"></div>' +
              '<div class="wecom-lang-dark">' +
                '<button type="button" class="' + (isZh ? 'active' : '') + '" data-login-lang="zh">中文</button>' +
                '<button type="button" class="' + (!isZh ? 'active' : '') + '" data-login-lang="th">ไทย</button>' +
              '</div>' +
            '</div>' +
            '<div class="wecom-left-body">' +
              '<div class="eyebrow">HAERS THAILAND · ENTERPRISE 360°</div>' +
              '<h1>' + L('360° 绩效评估管理中心', 'ศูนย์บริหารจัดการประเมิน 360°') + '</h1>' +
              '<p>' + L('采用企业微信 (WeCom) 扫码安全认证与分权访问控制，支持管理后台与普通员工评估入口统一身份识别。', 'เข้าสู่ระบบด้วย WeCom QR Code พร้อมระบบกำหนดสิทธิ์ (HRBP / HR Admin / Viewer / พนักงาน) และบันทึกประวัติทุกขั้นตอน') + '</p>' +
              '<div class="wecom-feature-list">' +
                '<div class="wecom-feature-item"><span class="wecom-feature-dot"></span><span>' + L('标准 WeCom 二维码 · 手机扫码实时确认', 'QR Code มาตรฐานสากล · สแกนยืนยันผ่านมือถือได้จริง') + '</span></div>' +
                '<div class="wecom-feature-item"><span class="wecom-feature-dot"></span><span>' + L('HRBP 权限控制台 · 动态分配角色权限', 'หน้าจัดการ HRBP กำหนดสิทธิ์ Role ได้ทันที') + '</span></div>' +
                '<div class="wecom-feature-item"><span class="wecom-feature-dot"></span><span>' + L('普通员工可通过个人专属链接或扫码直达评价', 'พนักงานทั่วไปเข้าประเมินได้ทั้งลิงก์ส่วนตัวและสแกน QR') + '</span></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="wecom-left-foot">' +
            '<span>哈尔斯（泰国）有限公司 · HAERS (THAILAND)</span>' +
            '<a href="' + (useLocalApi ? './index.html' : '/') + '">' + L('员工评价入口 →', 'หน้าประเมินพนักงาน →') + '</a>' +
          '</div>' +
        '</section>' +
        '<section class="wecom-right">' +
          '<div class="wecom-badge"><span class="wecom-badge-dot"></span> WeCom · ' + L('企业微信认证', 'WeCom Auth') + '</div>' +
          '<h2>' + L('扫码登录管理后台', 'สแกน WeCom เพื่อเข้าสู่ระบบ') + '</h2>' +
          '<p class="wecom-sub">' + L('支持管理员与普通员工按各自权限进入系统', 'รองรับทั้งผู้ดูแลระบบและพนักงานทั่วไปตามสิทธิ์ที่กำหนด') + '</p>' +
          '<div class="wecom-qr-frame">' +
            (qr && qr.qrSvg
              ? qr.qrSvg
              : (qr ? renderQrSvg(qr.qrMatrix) : '<div class="muted">' + L('正在生成二维码…', 'กำลังสร้าง QR Code…') + '</div>')) +
            (state.qrState === 'expired'
              ? '<div class="wecom-qr-overlay"><p style="font-size:13px;font-weight:600;">' + L('二维码已失效', 'QR Code หมดอายุ') + '</p><button type="button" class="primary" id="refresh-qr-btn">' + L('刷新二维码', 'รีเฟรช QR') + '</button></div>'
              : (state.qrState === 'scanned'
                ? '<div class="wecom-qr-overlay"><p style="font-size:14px;font-weight:700;color:#0b8244;">✓ ' + L('已扫码，请在手机端确认…', 'สแกนแล้ว กรุณายืนยันบนมือถือ…') + '</p></div>'
                : '')) +
          '</div>' +
          statusHtml +
          '<div class="wecom-meta-row">' +
            '<span>' + L('有效期', 'หมดอายุใน') + ' <strong id="qr-countdown">' + esc(state.qrTimerText) + '</strong></span>' +
            '<span>·</span>' +
            '<button type="button" id="refresh-qr-btn-inline">' + L('刷新二维码', 'รีเฟรช QR') + '</button>' +
            (qr && qr.mode === 'wecom_oauth'
              ? '<span>·</span><a href="' + esc(qr.oauthUrl) + '" style="color:var(--blue);font-weight:600;text-decoration:underline;">' + L('打开企业微信官方扫码', 'เปิด WeCom OAuth') + '</a>'
              : '') +
          '</div>' +
          '<div style="width:100%;margin-top:6px;">' +
            '<button type="button" class="quiet" id="toggle-userid-login" style="font-size:12px;">' +
              (state.showUserIdLogin ? L('收起工号登录', 'ซ่อนช่องกรอกรหัส') : L('使用企业微信 UserID 登录', 'เข้าสู่ระบบด้วย WeCom UserID')) +
            '</button>' +
            (state.showUserIdLogin
              ? '<form id="userid-login-form" style="margin-top:12px;display:flex;gap:8px;text-align:left;">' +
                  '<input id="userid-login-input" style="flex:1;font-size:13px;" required value="' + esc(state.userIdInput) + '" placeholder="' + L('输入已授权的 WeCom UserID', 'กรอก WeCom UserID ที่ได้รับสิทธิ์') + '">' +
                  '<button type="submit" class="primary" style="padding:8px 14px;font-size:13px;">' + L('登录', 'เข้าสู่ระบบ') + '</button>' +
                '</form>' +
                (state.userIdError ? '<p class="error" style="margin:8px 0 0;padding:8px 12px;font-size:12px;text-align:left;">' + esc(state.userIdError) + '</p>' : '')
              : '') +
          '</div>' +
        '</section>' +
      '</div>' +
    '</main>';
  }

  function renderOverview(d, readOnly) {
    var rate = d.counts.tasks ? (d.counts.received / d.counts.tasks) * 100 : 0;
    var stats = [
      ['被评估人', d.counts.targets, '人'],
      ['评估人', d.counts.evaluators, '人'],
      ['已完成评价', d.counts.received, '/ ' + d.counts.tasks],
      ['完成率', fmtNum(rate, 1), '%']
    ];
    var rows = (d.results || []).filter(matchSearch);

    var html = '<div class="stats">' +
      stats.map(function (s) {
        return '<div class="stat panel"><p>' + s[0] + '</p><strong>' + esc(s[1]) + '<small>' + esc(s[2]) + '</small></strong></div>';
      }).join('') +
    '</div>';

    html += '<section class="panel">';
    if (!readOnly) {
      html += '<div class="sectionhead" style="margin-bottom:16px;">' +
        '<p class="muted">评估人不便在线填写时，可由HR代录该次评价的总分。</p>' +
        '<button type="button" class="quiet" id="open-manual-btn">HR代录评价得分</button>' +
      '</div>';
      if (state.manualNotice) html += '<div class="info">' + esc(state.manualNotice) + '</div>';
    }

    html += '<div class="sectionhead">' +
      '<div><h2>履职表现得分汇总</h2><p class="muted">评估得分满分5分 · 履职表现得分满分100分 · 点击姓名查看评分依据</p></div>' +
      '<button type="button" class="primary" id="export-summary-btn">导出评分汇总</button>' +
    '</div>' +
    '<div class="info compact">无分配人、整块无人提交的权重，按原权重比例分配给其余有效板块（含惩罚板块）。未填写不记0分。</div>' +
    '<input class="search" id="main-search" value="' + esc(state.search) + '" placeholder="搜索姓名、工号或部门" aria-label="搜索评分汇总">' +
    '<div class="tablewrap">' +
    renderFilterableTable(
      'overview:' + d.cycle.id,
      ['被评估人 / 部门', '完成问卷', '直属领导', '下属', '跨部门', 'HRBP', '惩罚', '评估得分（5分）', '履职表现得分（100分）'],
      rows.map(function (r) {
        var cells = [r.name + ' ' + r.dept, r.completed + ' / ' + r.expected]
          .concat(r.blocks.map(function (b) { return fmtNum(b.score) + ' ' + fmtNum(b.weight, 1) + '%'; }))
          .concat([fmtNum(r.assessment_score), fmtNum(r.score) + ' ' + (r.missing.length ? '存在缺失板块' : '板块齐全')]);
        var rowHtml = '<tr>' +
          '<td><button type="button" class="namelink" data-detail-id="' + esc(r.id) + '">' + esc(r.name) + '</button>' +
          '<small>' + esc(r.dept) + '</small>' +
          (r.archived ? '<small>已移出当前名单，保留历史记录</small>' : '') + '</td>' +
          '<td>' + r.completed + ' / ' + r.expected + '</td>' +
          r.blocks.map(function (b) { return '<td>' + fmtNum(b.score) + '<small>' + fmtNum(b.weight, 1) + '%</small></td>'; }).join('') +
          '<td><strong>' + fmtNum(r.assessment_score) + '</strong></td>' +
          '<td><strong class="score">' + fmtNum(r.score) + '</strong>' +
          '<small>' + (r.missing.length ? '存在缺失板块' : '板块齐全') + '</small>' +
          (r.completed === 0 ? '<small class="warningtext">尚无问卷</small>' : '') + '</td>' +
        '</tr>';
        return { cells: cells, html: rowHtml };
      })
    ) +
    '</div></section>';

    return html;
  }

  function renderManage(readOnly) {
    var md = state.manageData;
    if (!md) {
      return '<section class="panel"><h2>评估资料管理</h2>' +
        '<p>' + (state.manageLoading ? '正在加载资料…' : esc(state.manageError)) + '</p>' +
        '<button type="button" class="quiet" id="refresh-manage-btn">刷新资料</button></section>';
    }

    var sec = state.manageTab;
    var cols = MANAGE_FIELDS[sec];
    var rows = (md.data[sec] || []).filter(function (row) {
      if (sec === 'questions') return !state.manageSearch || row.role === state.manageSearch;
      return !state.manageSearch || Object.values(row).some(function (v) { return String(v).toLowerCase().includes(state.manageSearch.toLowerCase()); });
    });

    function fmtCell(row, key) {
      if (key === 'role') return ROLE_LABELS[row[key]] || row[key];
      if (key === 'dimension') return dimLabel(row[key]);
      if (key === 'evaluator') {
        var ev = md.data.evaluators.find(function (x) { return x.id === row[key]; });
        return row[key] + ' · ' + (ev ? ev.name : '');
      }
      if (key === 'target') {
        var tg = md.data.targets.find(function (x) { return x.id === row[key]; });
        return row[key] + ' · ' + (tg ? tg.name : '');
      }
      return row[key];
    }

    function rowKey(row) {
      if (sec === 'assignments') return JSON.stringify([row.evaluator, row.target, row.role]);
      if (sec === 'questions') return JSON.stringify([row.role, row.number]);
      return row.id;
    }

    var html = '<section class="panel">' +
      '<div class="sectionhead">' +
        '<div><h2>评估资料管理</h2>' +
        '<p class="muted">' + (readOnly ? '当前为只读权限，可查看和导出本期资料。' : '手动维护，或下载Excel模板批量导入。保存后专属链接与任务同步更新。') + '</p></div>' +
        '<button type="button" class="primary" id="open-new-cycle-btn"' + (state.manageLoading || readOnly ? ' disabled' : '') + '>新建评估周期</button>' +
      '</div>';

    if (state.manageError) html += '<div class="error" role="alert">' + esc(state.manageError) + '</div>';
    if (state.manageNotice) html += '<div class="success" role="status">' + esc(state.manageNotice) + '<button type="button" class="quiet" id="close-manage-notice">关闭</button></div>';

    html += '<div class="info">可随时新增或修改人员、分配和问卷，保存后专属链接同步刷新。同一评估人可按不同评价角度评价同一人，每个角度每期仅可提交一次。已提交答卷保留提交时的题目和得分；移出名单不会删除已提交记录。</div>';

    html += '<div class="management-tools">' +
      '<button type="button" class="quiet" id="dl-template-btn"' + (state.manageLoading ? ' disabled' : '') + '>下载空白模板</button>' +
      '<button type="button" class="quiet" id="export-manage-btn"' + (state.manageLoading ? ' disabled' : '') + '>导出本期资料</button>' +
      '<select id="manage-mode-select" aria-label="导入方式"' + (state.manageLoading || readOnly ? ' disabled' : '') + '>' +
        '<option value="merge"' + (state.manageMode === 'merge' ? ' selected' : '') + '>合并更新，保留未列出的资料</option>' +
        '<option value="replace"' + (state.manageMode === 'replace' ? ' selected' : '') + '>全部替换本期四类资料</option>' +
      '</select>' +
      '<button type="button" class="primary" id="import-manage-btn"' + (state.manageLoading || readOnly ? ' disabled' : '') + '>导入Excel</button>' +
      '<input type="file" id="manage-file-input" accept=".xlsx" hidden>' +
    '</div>' +
    '<p class="muted smalltext">模板含“被评估人、评估人、评价分配、问卷、选项”五张资料表及填写说明。问卷与选项按模板完整同步，增删行会同步增删题目和选项；人员资料按所选方式更新。</p>';

    html += '<div class="subnav">' +
      Object.entries(SECTION_LABELS).map(function (entry) {
        return '<button type="button" class="' + (sec === entry[0] ? 'active' : '') + '" data-manage-tab="' + entry[0] + '">' + entry[1] +
          '<small>' + (md.data[entry[0]] ? md.data[entry[0]].length : 0) + '</small></button>';
      }).join('') +
    '</div>';

    html += '<div class="sectionhead">';
    if (sec === 'questions') {
      html += '<select class="search" id="manage-search" aria-label="按评价角度筛选问卷">' +
        '<option value="">全部评价角度</option>' +
        ROLES.map(function (r) { return '<option value="' + r + '"' + (state.manageSearch === r ? ' selected' : '') + '>' + ROLE_LABELS[r] + '</option>'; }).join('') +
      '</select>';
    } else {
      html += '<input class="search" id="manage-search" value="' + esc(state.manageSearch) + '" placeholder="搜索' + esc(SECTION_LABELS[sec]) + '">';
    }
    html += '<button type="button" class="quiet" id="add-manage-item-btn"' + (state.manageLoading || readOnly ? ' disabled' : '') + '>手动添加' +
      (sec === 'assignments' ? '分配' : (sec === 'questions' ? '题目' : SECTION_LABELS[sec])) + '</button>';
    html += '</div>';

    var headers = cols.map(function (c) { return c.label; }).concat(sec === 'questions' ? ['评分选项', '操作'] : ['操作']);
    html += '<div class="tablewrap">' +
    renderFilterableTable(
      'manage:' + state.cycleId + ':' + sec,
      headers,
      rows.map(function (row) {
        var k = rowKey(row);
        var cells = cols.map(function (c) { return String(fmtCell(row, c.key) || '—'); });
        if (sec === 'questions') {
          var opts = getOptions(row);
          cells.push(opts.length + '个选项 ' + opts.map(function (o) { return o.score + '分：' + o.zh + ' / ' + o.th; }).join(' '));
        }
        cells.push('');
        var rowHtml = '<tr>' +
          cols.map(function (c) { return '<td>' + esc(fmtCell(row, c.key) || '—') + '</td>'; }).join('') +
          (sec === 'questions'
            ? '<td class="option-summary"><strong>' + getOptions(row).length + '个选项</strong>' +
              getOptions(row).map(function (o) { return '<small>' + o.score + '分：' + esc(o.zh) + ' / ' + esc(o.th) + '</small>'; }).join('') + '</td>'
            : '') +
          '<td><button type="button" class="quiet" data-edit-item="' + esc(k) + '"' + (state.manageLoading || readOnly ? ' disabled' : '') + '>编辑</button> ' +
          '<button type="button" class="quiet" data-remove-item="' + esc(k) + '"' + (state.manageLoading || readOnly ? ' disabled' : '') + '>移除</button></td>' +
        '</tr>';
        return { cells: cells, html: rowHtml };
      }),
      sec === 'questions' ? 'questiontable' : ''
    ) +
    '</div></section>';

    return html;
  }

  function renderTasks(d, readOnly) {
    var html = '<div class="progress-switch" role="group" aria-label="切换填写进度视图">' +
      '<button type="button" class="' + (state.tasksView === 'details' ? 'primary' : 'quiet') + '" data-tasks-view="details">评价任务明细</button>' +
      '<button type="button" class="' + (state.tasksView === 'pending' ? 'primary' : 'quiet') + '" data-tasks-view="pending">未完成人员名单</button>' +
    '</div>';

    if (state.tasksView === 'pending') {
      var pd = state.pendingData;
      var prows = (pd && pd.rows ? pd.rows : []).filter(function (r) {
        if (!state.pendingSearch) return true;
        return [r.name, r.employee_id].concat(r.angles.map(function (a) { return a.name; }), r.details.map(function (x) { return x.name; }))
          .join(' ').toLowerCase().includes(state.pendingSearch.toLowerCase());
      });

      html += '<section class="panel">' +
        '<div class="sectionhead">' +
          '<div><h2>未完成人员名单</h2><p class="muted">按评估人合并待办，包含待完成评价角度，可导出后由HR自行发邮件催办。</p></div>' +
          '<div class="actions">' +
            '<button type="button" class="quiet" id="refresh-pending-btn"' + (state.pendingLoading ? ' disabled' : '') + '>刷新名单</button>' +
            '<button type="button" class="primary" id="export-pending-btn"' + (state.pendingLoading ? ' disabled' : '') + '>' + (state.pendingLoading ? '整理中…' : '导出全部未完成人员') + '</button>' +
          '</div>' +
        '</div>';
      if (state.pendingError) html += '<div class="error">' + esc(state.pendingError) + '</div>';
      if (state.pendingNotice) html += '<div class="info">' + esc(state.pendingNotice) + '</div>';
      if (pd) {
        html += '<p><strong>' + pd.counts.people + '</strong> 人尚未全部完成，共 <strong>' + pd.counts.tasks + '</strong> 份待完成评价。<small class="muted">　整理时间：' + esc(fmtDate(pd.generated_at)) + '（泰国时间）</small></p>';
        html += '<input class="search" id="pending-search" value="' + esc(state.pendingSearch) + '" placeholder="搜索评估人姓名、工号、待评估人或评价角度">';
        var pHeaders = ['评估人 / 工号', '已完成 / 应完成', '待完成数量', '待完成评价角度', '待评估人员'].concat(!readOnly ? ['操作'] : []);
        html += '<div class="tablewrap">' +
        renderFilterableTable(
          'pending:' + d.cycle.id,
          pHeaders,
          prows.map(function (r) {
            var cells = [
              r.name + ' ' + (r.employee_id || '按姓名识别'),
              r.completed + ' / ' + r.total, String(r.pending),
              r.angles.map(function (a) { return a.name + '：' + a.count; }).join(' '),
              r.details.map(function (x) { return x.name + '（' + x.angle + '）'; }).join(' ')
            ];
            if (!readOnly) cells.push('');
            var rowHtml = '<tr>' +
              '<td>' + esc(r.name) + '<small>' + esc(r.employee_id || '按姓名识别') + '</small></td>' +
              '<td>' + r.completed + ' / ' + r.total + '</td><td>' + r.pending + '</td>' +
              '<td>' + r.angles.map(function (a) { return '<small>' + esc(a.name) + '：' + a.count + '</small>'; }).join('') + '</td>' +
              '<td>' + r.details.map(function (x) { return '<small>' + esc(x.name) + '（' + esc(x.angle) + '）</small>'; }).join('') + '</td>' +
              (!readOnly ? '<td><button type="button" class="quiet" data-copy-url="' + esc(r.url) + '" data-copy-name="' + esc(r.name) + '">复制个人链接</button></td>' : '') +
            '</tr>';
            return { cells: cells, html: rowHtml };
          })
        ) +
        '</div>';
      }
      html += '<p class="muted smalltext">已完成及HR代录完成的任务不计入待办。导出包含人员汇总和逐条待办明细，邮箱可在导出表中补充；导出全部未完成人员不受搜索条件影响。</p></section>';
      return html;
    }

    var filtered = d.tasks.filter(function (t) {
      return matchSearch(t) && (state.taskFilter === 'all' || (!!t.submitted_at) === (state.taskFilter === 'done'));
    });

    html += '<section class="panel">' +
      '<div class="sectionhead">' +
        '<div><h2>评价任务明细</h2><p class="muted">同一板块有部分人未填时，仅按已完成评价计算平均分，包含HR代录。</p></div>' +
        '<button type="button" class="primary" id="export-tasks-btn">导出明细及逐题得分</button>' +
      '</div>' +
      '<div class="toolbar">' +
        '<input class="search" id="main-search" value="' + esc(state.search) + '" placeholder="搜索评估人、被评估人或部门">' +
        '<select id="task-filter">' +
          '<option value="all"' + (state.taskFilter === 'all' ? ' selected' : '') + '>全部任务</option>' +
          '<option value="pending"' + (state.taskFilter === 'pending' ? ' selected' : '') + '>待填写</option>' +
          '<option value="done"' + (state.taskFilter === 'done' ? ' selected' : '') + '>已提交</option>' +
        '</select>' +
      '</div>' +
      '<div class="tablewrap">' +
      renderFilterableTable(
        'tasks:' + d.cycle.id,
        ['评估人', '被评估人', '评价角度', '状态', '得分（5分）', '提交时间（泰国）'],
        filtered.map(function (t) {
          var statusText = t.submitted_at ? (t.source === 'hr_manual' ? 'HR代录' : '已提交') : '待填写';
          var cells = [t.evaluator_name + ' ' + (t.employee_id || '按姓名识别'), t.target_name + ' ' + t.dept, ROLE_LABELS[t.role], statusText, fmtNum(t.score), fmtDate(t.submitted_at)];
          var rowHtml = '<tr>' +
            '<td>' + esc(t.evaluator_name) + '<small>' + esc(t.employee_id || '按姓名识别') + '</small></td>' +
            '<td>' + esc(t.target_name) + '<small>' + esc(t.dept) + '</small></td>' +
            '<td>' + esc(ROLE_LABELS[t.role]) + (t.archived ? '<small>已移除分配，保留答卷</small>' : '') + '</td>' +
            '<td><span class="status ' + (t.submitted_at ? 'green' : '') + '">' + statusText + '</span></td>' +
            '<td>' + fmtNum(t.score) + (t.source === 'hr_manual' ? '<small>录入人：' + esc(t.recorded_by) + '<br>依据：' + esc(t.manual_note) + '</small>' : '') + '</td>' +
            '<td>' + esc(fmtDate(t.submitted_at)) + '</td>' +
          '</tr>';
          return { cells: cells, html: rowHtml };
        })
      ) +
      '</div></section>';

    return html;
  }

  function renderLinks(d) {
    var rows = state.links.filter(matchSearch);
    return '<section class="panel">' +
      '<div class="sectionhead">' +
        '<div><h2>评估人专属链接</h2><p class="muted">每人一个链接，包含其全部评价任务；同一被评估人的不同角度分别填写。请分别发送，不要发送整份名单。</p></div>' +
        '<button type="button" class="primary" id="export-links-btn">导出全部链接</button>' +
      '</div>' +
      '<div class="info compact">持有链接者可代为填写，请提醒员工不要转发。链接泄露时可更新；更新链接不会恢复已提交问卷的填写次数。</div>' +
      '<input class="search" id="main-search" value="' + esc(state.search) + '" placeholder="搜索评估人姓名或工号">' +
      '<div class="tablewrap">' +
      renderFilterableTable(
        'links:' + d.cycle.id,
        ['姓名', '工号', '操作'],
        rows.map(function (l) {
          var rowHtml = '<tr>' +
            '<td>' + esc(l.name) + '</td>' +
            '<td>' + esc(l.employee_id || '按姓名识别') + '</td>' +
            '<td>' +
              '<button type="button" class="quiet" data-copy-url="' + esc(l.url) + '" data-copy-name="' + esc(l.name) + '">复制链接</button> ' +
              '<button type="button" class="quiet" data-rotate-id="' + esc(l.id) + '" data-rotate-name="' + esc(l.name) + '"' + (state.loading ? ' disabled' : '') + '>更新链接</button>' +
            '</td>' +
          '</tr>';
          return { cells: [l.name, l.employee_id || '按姓名识别', ''], html: rowHtml };
        })
      ) +
      '</div></section>';
  }

  function renderPenalty(d, readOnly) {
    var rows = (d.results || []).filter(matchSearch);
    return '<section class="panel">' +
      '<h2>书面警告记录</h2>' +
      '<div class="actions" style="justify-content:flex-start;margin:12px 0;">' +
        '<button type="button" class="quiet" id="dl-penalty-tpl-btn"' + (state.penaltyBusy ? ' disabled' : '') + '>下载通用纪律记录模板</button>' +
        '<button type="button" class="quiet" id="export-penalty-btn"' + (state.penaltyBusy ? ' disabled' : '') + '>导出本期纪律记录</button>' +
        '<button type="button" class="primary" id="import-penalty-btn"' + (state.penaltyBusy || readOnly ? ' disabled' : '') + '>' + (state.penaltyBusy ? '处理中…' : '导入Excel') + '</button>' +
        '<input type="file" id="penalty-file-input" accept=".xlsx" hidden>' +
      '</div>' +
      '<p class="muted smalltext">通用模板可跨周期使用，自动带出当前名单，也可自行增删人员行。导入到当前选择的周期：' + esc(d.cycle.label) + '。无警告填0；次数留空则跳过，保留原记录。</p>' +
      (state.penaltyError ? '<div class="error">' + esc(state.penaltyError) + '</div>' : '') +
      (state.penaltyNotice ? '<div class="info">' + esc(state.penaltyNotice) + '</div>' : '') +
      '<p class="muted" style="margin-top:12px;">0次：惩罚板块5分；1次：惩罚板块0分；2次及以上：履职表现总分0分。未确认记录不视为“无违纪”。</p>' +
      '<input class="search" id="main-search" value="' + esc(state.search) + '" placeholder="搜索姓名或部门">' +
      '<div class="penaltylist">' +
      rows.map(function (r) {
        var wVal = r.penalty ? String(r.penalty.warnings) : '';
        var nVal = (r.penalty && r.penalty.note) || '';
        return '<div class="penaltyrow" data-penalty-target="' + esc(r.id) + '">' +
          '<div><strong>' + esc(r.name) + '</strong><small>' + esc(r.dept) + '</small>' +
          '<span class="status ' + (r.penalty ? 'green' : '') + '">' + (r.penalty ? '已确认' : '待确认') + '</span></div>' +
          '<label>书面警告次数<input type="number" min="0" max="100" class="penalty-warn-input" value="' + esc(wVal) + '" placeholder="未确认"' + (state.loading || readOnly ? ' disabled' : '') + '></label>' +
          '<label>记录依据<input class="penalty-note-input" value="' + esc(nVal) + '" placeholder="有警告时必填，0次可留空"' + (state.loading || readOnly ? ' disabled' : '') + '></label>' +
          '<button type="button" class="quiet save-penalty-btn" data-target-id="' + esc(r.id) + '" data-target-name="' + esc(r.name) + '"' + (state.loading || readOnly ? ' disabled' : '') + '>保存</button>' +
        '</div>';
      }).join('') +
      '</div></section>';
  }

  function renderSettings(d, readOnly) {
    return '<section class="panel settings">' +
      '<h2>本期评估设置</h2>' +
      '<label>评估名称<input id="settings-label" value="' + esc(state.settingsLabel) + '"' + (readOnly ? ' disabled' : '') + '></label>' +
      '<label>填写状态<select id="settings-status"' + (readOnly ? ' disabled' : '') + '>' +
        '<option value="draft"' + (state.settingsStatus === 'draft' ? ' selected' : '') + '>尚未开放</option>' +
        '<option value="open"' + (state.settingsStatus === 'open' ? ' selected' : '') + '>开放填写</option>' +
        '<option value="closed"' + (state.settingsStatus === 'closed' ? ' selected' : '') + '>关闭填写</option>' +
      '</select></label>' +
      '<label>截止时间（泰国时间，可留空）<input id="settings-deadline" type="datetime-local" value="' + esc(state.settingsDeadline) + '"' + (readOnly ? ' disabled' : '') + '></label>' +
      '<button type="button" class="primary" id="save-settings-btn"' + (state.loading || readOnly ? ' disabled' : '') + '>保存设置</button>' +
      '<div class="info">关闭或到达截止时间后停止接收问卷。可在关闭后导出最终汇总；漏填板块仍按规则重新分配权重。</div>' +
    '</section>' +
    '<section class="panel rules">' +
      '<h2>计分口径</h2>' +
      '<p>问卷可使用业务执行、团队建设、沟通协作、跨文化适应、职业素养中的部分或全部维度，实际保留的维度平均分配权重，同一维度的题目先求平均。题目和选项可随时增删；各选项分值由模板设置，范围1至5分。已提交答卷保留提交时的题目、选项和得分。</p>' +
      '<p>原始权重：直属领导10%、下属35%、跨部门30%、HRBP15%、惩罚10%。有效板块得分乘原权重之和 ÷ 有效权重之和，得到5分制评估得分；再乘20得到100分制履职表现得分。书面警告达到2次时，履职表现得分为0，评估得分仍显示按公式计算的5分制结果。</p>' +
      '<p>真实的0分参与计算。没有任何有效得分时显示“—”。没有收到问卷、仅有纪律记录时，会明确标注“尚无问卷”。</p>' +
    '</section>' +
    '<section class="panel">' +
      '<h2>本期操作记录</h2>' +
      '<div class="tablewrap">' +
      renderFilterableTable(
        'audit:' + d.cycle.id,
        ['时间（泰国）', '操作人', '操作'],
        (d.audit || []).map(function (a) {
          var detailStr = a.detail;
          try { detailStr = JSON.stringify(JSON.parse(a.detail), null, 2); } catch (e) {}
          var opName = ACTION_LABELS[a.action] || a.action;
          var rowHtml = '<tr>' +
            '<td>' + esc(fmtDate(a.at)) + '</td>' +
            '<td>' + esc(a.actor) + '</td>' +
            '<td>' + esc(opName) + '<details><summary>查看记录</summary><pre>' + esc(detailStr) + '</pre></details></td>' +
          '</tr>';
          return { cells: [fmtDate(a.at), a.actor, opName], html: rowHtml };
        })
      ) +
      '</div></section>';
  }

  function renderHostConsole() {
    var hd = state.hostData;
    if (!hd) {
      return '<section class="panel"><h2>权限与宿主管理 (Host Console)</h2>' +
        '<p>' + (state.hostLoading ? '正在加载宿主控制台…' : esc(state.hostError)) + '</p>' +
        '<button type="button" class="quiet" id="refresh-host-btn">刷新</button></section>';
    }

    var cfg = hd.hostConfig;
    var members = hd.members || [];
    var hostCount = members.filter(function (m) { return m.role === 'host' && m.active; }).length;
    var adminCount = members.filter(function (m) { return m.role === 'admin' && m.active; }).length;
    var viewerCount = members.filter(function (m) { return m.role === 'viewer' && m.active; }).length;
    var disabledCount = members.filter(function (m) { return !m.active; }).length;

    var filteredMembers = members.filter(function (m) {
      if (state.hostRoleFilter !== 'all' && m.role !== state.hostRoleFilter) return false;
      if (!state.hostSearch) return true;
      var q = state.hostSearch.toLowerCase();
      return [m.userId, m.name, m.dept, m.note].join(' ').toLowerCase().includes(q);
    });

    var filteredAudit = (hd.roleAudit || []).filter(function (a) {
      if (state.auditActionFilter !== 'all' && a.action !== state.auditActionFilter) return false;
      if (!state.auditSearch) return true;
      var q = state.auditSearch.toLowerCase();
      return [a.operatorName, a.operatorId, a.targetName, a.targetId, a.note, a.beforeRole, a.afterRole].join(' ').toLowerCase().includes(q);
    });

    var html = '<div class="stats">' +
      [['HRBP 账号', hostCount, '人'], ['HR 管理员', adminCount, '人'], ['只读观察员', viewerCount, '人'], ['已停用账号', disabledCount, '人']].map(function (s) {
        return '<div class="stat panel"><p>' + s[0] + '</p><strong>' + s[1] + '<small>' + s[2] + '</small></strong></div>';
      }).join('') +
    '</div>';

    // Card 1: Host & WeCom Configuration
    html += '<section class="panel">' +
      '<div class="sectionhead">' +
        '<div><h2>HRBP 与企业微信 (WeCom) 扫码配置</h2><p class="muted">配置企业微信 CorpID、AgentID 及扫码回调策略，仅 HRBP 账号可修改。</p></div>' +
        '<span class="role-badge role-host">HRBP 专属配置</span>' +
      '</div>' +
      '<form id="host-config-form" class="host-grid">' +
        '<label>企业微信 CorpID<input id="hc-corpid" value="' + esc(cfg.corpId) + '" placeholder="例如：ww1234567890abcdef"></label>' +
        '<label>应用 AgentID<input id="hc-agentid" value="' + esc(cfg.agentId) + '" placeholder="例如：1000012"></label>' +
        '<label>应用 Secret（CorpSecret）<div style="display:flex;gap:8px;"><input id="hc-secret" style="flex:1;" type="' + (state.showSecret ? 'text' : 'password') + '" value="' + esc(cfg.secretMask || '') + '" placeholder="留空或保持掩码则不修改现有密钥"><button type="button" class="quiet" id="toggle-secret-btn">' + (state.showSecret ? '隐藏' : '显示') + '</button></div></label>' +
        '<label>扫码认证模式<select id="hc-mode">' +
          '<option value="local_qr"' + (cfg.authMode === 'local_qr' ? ' selected' : '') + '>本地扫码演示模式（内网/开发测试）</option>' +
          '<option value="wecom_oauth"' + (cfg.authMode === 'wecom_oauth' ? ' selected' : '') + '>企业微信官方 OAuth 扫码登录</option>' +
        '</select></label>' +
        '<label class="full">企业微信回调地址 (Redirect URI)<input id="hc-redirect" value="' + esc(cfg.redirectUri) + '"></label>' +
        '<label>主 HRBP 账号 UserID<input id="hc-hostid" value="' + esc(cfg.hostUserId) + '"></label>' +
        '<div style="display:flex;align-items:flex-end;justify-content:flex-end;"><button type="submit" class="primary">保存接入配置</button></div>' +
      '</form>' +
    '</section>';

    // Card 1.5: Database Engine & Cloud Supabase Binding
    var dbStats = hd.dbStats;
    var cloudCfg = window.HaersCloudDB ? window.HaersCloudDB.getConfig() : { supabaseUrl: '', supabaseAnonKey: '' };
    var cloudReady = !!(window.HaersCloudDB && window.HaersCloudDB.isConfigured());
    var dbEngineTitle = dbStats
      ? ('SQLite 本地数据库 (' + dbStats.file + ' · ' + dbStats.targets + ' 人 / ' + dbStats.tasks + ' 任务)')
      : (cloudReady ? 'Supabase Cloud PostgreSQL (已连接)' : '浏览器本地存储 + seed-360.json (GitHub Pages 静态模式)');
    html += '<section class="panel">' +
      '<div class="sectionhead">' +
        '<div><h2>数据库引擎与云端绑定 (Database)</h2><p class="muted">当前数据源：<strong>' + esc(dbEngineTitle) + '</strong>。部署到 GitHub Pages 后可填写 Supabase 配置实现多人实时同步。</p></div>' +
        '<span class="role-badge ' + (dbStats || cloudReady ? 'role-active' : 'role-viewer') + '">' + (dbStats ? 'SQLite 已连接' : (cloudReady ? 'Cloud DB 已连接' : '单机/静态模式')) + '</span>' +
      '</div>' +
      '<form id="cloud-db-form" class="host-grid">' +
        '<label>Supabase Project URL<input id="db-sb-url" value="' + esc(cloudCfg.supabaseUrl) + '" placeholder="https://your-project.supabase.co"></label>' +
        '<label>Supabase Anon Key<input id="db-sb-key" type="password" value="' + esc(cloudCfg.supabaseAnonKey) + '" placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."></label>' +
        '<div class="full" style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;">' +
          '<button type="button" class="quiet" id="test-cloud-db-btn">测试并同步云端数据</button>' +
          '<button type="submit" class="primary">保存数据库绑定</button>' +
        '</div>' +
      '</form>' +
    '</section>';

    // Card 2: Role & Member Management
    html += '<section class="panel">' +
      '<div class="sectionhead">' +
        '<div><h2>成员角色与权限管理 (Role RBAC)</h2><p class="muted">分配企业微信成员角色：HRBP（全部权限+权限台）、HR 管理员（业务管理）、只读观察员（仅查看与导出）。</p></div>' +
        '<button type="button" class="primary" id="add-member-btn">+ 新增授权成员</button>' +
      '</div>' +
      '<div class="toolbar">' +
        '<input class="search" id="host-search" value="' + esc(state.hostSearch) + '" placeholder="搜索成员姓名、WeCom UserID 或部门">' +
        '<select id="host-role-filter">' +
          '<option value="all"' + (state.hostRoleFilter === 'all' ? ' selected' : '') + '>全部角色</option>' +
          '<option value="host"' + (state.hostRoleFilter === 'host' ? ' selected' : '') + '>HRBP</option>' +
          '<option value="admin"' + (state.hostRoleFilter === 'admin' ? ' selected' : '') + '>HR 管理员</option>' +
          '<option value="viewer"' + (state.hostRoleFilter === 'viewer' ? ' selected' : '') + '>只读观察员</option>' +
          '<option value="employee"' + (state.hostRoleFilter === 'employee' ? ' selected' : '') + '>普通员工</option>' +
        '</select>' +
      '</div>' +
      '<div class="tablewrap"><table class="members-table">' +
        '<thead><tr><th>成员 / WeCom UserID</th><th>所属部门</th><th>当前角色 (Role)</th><th>状态</th><th>权限备注</th><th>最后更新时间</th><th>操作</th></tr></thead>' +
        '<tbody>' +
        (filteredMembers.length ? filteredMembers.map(function (m) {
          var rInfo = ADMIN_ROLE_INFO[m.role] || ADMIN_ROLE_INFO.viewer;
          return '<tr>' +
            '<td><strong>' + esc(m.name) + '</strong><small>' + esc(m.userId) + '</small></td>' +
            '<td>' + esc(m.dept || '—') + '</td>' +
            '<td><select class="inline-select member-role-select" data-userid="' + esc(m.userId) + '">' +
              '<option value="host"' + (m.role === 'host' ? ' selected' : '') + '>HRBP</option>' +
              '<option value="admin"' + (m.role === 'admin' ? ' selected' : '') + '>HR 管理员</option>' +
              '<option value="viewer"' + (m.role === 'viewer' ? ' selected' : '') + '>只读观察员</option>' +
              '<option value="employee"' + (m.role === 'employee' ? ' selected' : '') + '>普通员工</option>' +
            '</select></td>' +
            '<td><span class="role-badge ' + (m.active ? 'role-active' : 'role-disabled') + '">' + (m.active ? '启用中' : '已停用') + '</span></td>' +
            '<td class="role-note-cell"><small>' + esc(m.note || rInfo.zh) + '</small></td>' +
            '<td><small>' + esc(fmtDate(m.updatedAt)) + '</small></td>' +
            '<td class="role-actions-cell">' +
              '<button type="button" class="quiet" data-edit-member="' + esc(m.userId) + '">编辑</button> ' +
              '<button type="button" class="quiet" data-toggle-member="' + esc(m.userId) + '">' + (m.active ? '停用' : '启用') + '</button> ' +
              '<button type="button" class="quiet" data-delete-member="' + esc(m.userId) + '">移除</button>' +
            '</td>' +
          '</tr>';
        }).join('') : '<tr><td colspan="7" class="empty">没有匹配的授权成员。</td></tr>') +
        '</tbody>' +
      '</table></div>' +
    '</section>';

    // Card 3: Role Audit History
    html += '<section class="panel">' +
      '<div class="sectionhead">' +
        '<div><h2>角色变更与扫码登录历史</h2><p class="muted">永久记录每一次角色调整、权限启停、宿主配置修改及 WeCom 扫码登录日志。</p></div>' +
        '<button type="button" class="primary" id="export-role-audit-btn">导出审计历史 CSV</button>' +
      '</div>' +
      '<div class="toolbar">' +
        '<input class="search" id="audit-search" value="' + esc(state.auditSearch) + '" placeholder="搜索操作人、目标成员或说明">' +
        '<select id="audit-action-filter">' +
          '<option value="all"' + (state.auditActionFilter === 'all' ? ' selected' : '') + '>全部事件类型</option>' +
          Object.keys(ROLE_AUDIT_LABELS).map(function (k) {
            return '<option value="' + k + '"' + (state.auditActionFilter === k ? ' selected' : '') + '>' + esc(ROLE_AUDIT_LABELS[k]) + '</option>';
          }).join('') +
        '</select>' +
      '</div>' +
      '<div class="tablewrap">' +
      renderFilterableTable(
        'roleAudit',
        ['时间（泰国）', '事件类型', '操作人', '目标对象', '角色 / 状态变更', '认证方式', '说明'],
        filteredAudit.map(function (a) {
          var actName = ROLE_AUDIT_LABELS[a.action] || a.action;
          var changeTxt = (a.beforeRole && a.beforeRole !== a.afterRole) ? (a.beforeRole + ' → ' + a.afterRole) : (a.afterRole || '—');
          var rowHtml = '<tr>' +
            '<td><small>' + esc(fmtDate(a.at)) + '</small></td>' +
            '<td><span class="pill">' + esc(actName) + '</span></td>' +
            '<td>' + esc(a.operatorName) + '<small>' + esc(a.operatorId) + '</small></td>' +
            '<td>' + esc(a.targetName) + '<small>' + esc(a.targetId) + '</small></td>' +
            '<td><span class="role-arrow">' + esc(changeTxt) + '</span></td>' +
            '<td><small>' + esc(a.authMethod || '—') + '</small></td>' +
            '<td><small>' + esc(a.note || '—') + '</small></td>' +
          '</tr>';
          return {
            cells: [fmtDate(a.at), actName, a.operatorName, a.targetName, changeTxt, a.authMethod || '—', a.note || '—'],
            html: rowHtml
          };
        })
      ) +
      '</div></section>';

    return html;
  }

  function renderModals(d) {
    var html = '';

    if (state.filterModalCol) {
      var fm = state.filterModalCol;
      var meta = (state._lastTableMeta && state._lastTableMeta[fm.tableId]) || { headers: [], rowsData: [] };
      var colTitle = meta.headers[fm.colIdx] || '';
      var uniqueVals = Array.from(new Set(meta.rowsData.map(function (r) { return r.cells[fm.colIdx] || ''; })))
        .sort(function (a, b) { return a.localeCompare(b, undefined, { numeric: true }); });
      var shownVals = uniqueVals.filter(function (v) { return v.toLowerCase().includes(state.filterValueSearch.toLowerCase()); });
      var hasNums = uniqueVals.some(function (v) { return parseNumeric(v) !== null; });

      html += '<div class="column-filter-backdrop" id="filter-backdrop">' +
        '<section class="column-filter-dialog" role="dialog" aria-modal="true" aria-label="筛选：' + esc(colTitle) + '">' +
          '<div class="sectionhead"><h3>' + esc(colTitle) + ' · 筛选</h3><button type="button" class="quiet" id="close-filter-btn">关闭</button></div>' +
          '<label>包含文字<input id="filter-query" value="' + esc(state.filterDraft.query) + '" placeholder="例如姓名、工号或部门"></label>' +
          (hasNums ? '<div class="column-filter-range"><label>最小值<input type="number" step="any" id="filter-min" value="' + esc(state.filterDraft.min) + '"></label><label>最大值<input type="number" step="any" id="filter-max" value="' + esc(state.filterDraft.max) + '"></label></div>' : '') +
          '<label>搜索可选值<input id="filter-val-search" value="' + esc(state.filterValueSearch) + '" placeholder="缩小下方选项范围"></label>' +
          '<div class="column-filter-actions">' +
            '<button type="button" class="quiet" id="filter-select-all">全选</button>' +
            '<button type="button" class="quiet" id="filter-select-none">全不选</button>' +
            '<button type="button" class="quiet" id="filter-select-shown">仅选搜索结果</button>' +
          '</div>' +
          '<div class="column-filter-values">' +
            (shownVals.length ? shownVals.map(function (v) {
              var checked = state.filterDraft.selected === null || state.filterDraft.selected.indexOf(v) !== -1;
              return '<label><input type="checkbox" class="filter-val-cb" value="' + esc(v) + '"' + (checked ? ' checked' : '') + '><span>' + esc(v || '（空白）') + '</span></label>';
            }).join('') : '<p class="muted">没有匹配的选项。</p>') +
          '</div>' +
          '<div class="actions">' +
            '<button type="button" class="quiet" id="clear-col-filter-btn">清除此列筛选</button>' +
            '<button type="button" class="primary" id="apply-col-filter-btn">应用筛选</button>' +
          '</div>' +
        '</section></div>';
    }

    if (state.detailRow) {
      var dr = state.detailRow;
      html += '<div class="modalback" id="detail-modal-back"><section class="modal panel detail" role="dialog" aria-modal="true">' +
        '<div class="sectionhead">' +
          '<div><h2>' + esc(dr.name) + '</h2><p>' + esc(dr.dept) + ' · ' + esc(dr.job) + '</p></div>' +
          '<button type="button" class="quiet" id="close-detail-btn">关闭</button>' +
        '</div>' +
        '<div class="detailtotals">' +
          '<div class="detailtotal">评估得分 <strong>' + fmtNum(dr.assessment_score) + '</strong> / 5分</div>' +
          '<div class="detailtotal">履职表现得分 <strong>' + fmtNum(dr.score) + '</strong> / 100分</div>' +
        '</div>' +
        (dr.notice ? '<div class="info">' + esc(dr.notice) + '</div>' : '') +
        '<div class="tablewrap"><table><thead><tr><th>板块</th><th>已填/应填</th><th>板块得分</th><th>实际权重</th></tr></thead><tbody>' +
        dr.blocks.map(function (b) {
          return '<tr><td>' + esc(ROLE_LABELS[b.role]) + '</td>' +
            '<td>' + (b.role === 'penalty' ? (dr.penalty ? '已确认' : '待确认') : (b.received + '/' + b.expected)) + '</td>' +
            '<td>' + fmtNum(b.score) + '</td><td>' + fmtNum(b.weight, 2) + '%</td></tr>';
        }).join('') +
        '</tbody></table></div>' +
        '<p class="muted">缺失板块：' + esc(dr.missing.map(function (m) { return ROLE_LABELS[m]; }).join('、') || '无') + '</p>' +
      '</section></div>';
    }

    if (state.memberModal) {
      var mb = state.memberModal;
      html += '<div class="modalback"><form class="modal panel management-form" id="member-form">' +
        '<div class="sectionhead"><h2>' + (state.memberEdit ? '编辑授权成员' : '新增企业微信授权成员') + '</h2><button type="button" class="quiet" id="close-member-modal">关闭</button></div>' +
        '<div class="formgrid">' +
          '<label>企业微信 UserID<input id="mb-userid" required value="' + esc(mb.userId) + '"' + (state.memberEdit ? ' disabled' : '') + ' placeholder="例如：wecom_hr_03"></label>' +
          '<label>成员姓名<input id="mb-name" required value="' + esc(mb.name) + '" placeholder="中文或英文姓名"></label>' +
          '<label>所属部门<input id="mb-dept" value="' + esc(mb.dept) + '" placeholder="例如：人力资源部"></label>' +
          '<label>分配角色 (Role)<select id="mb-role">' +
            '<option value="host"' + (mb.role === 'host' ? ' selected' : '') + '>HRBP (最高权限)</option>' +
            '<option value="admin"' + (mb.role === 'admin' ? ' selected' : '') + '>HR 管理员 (业务配置与导出)</option>' +
            '<option value="viewer"' + (m_role_sel(mb.role, 'viewer')) + '>只读观察员 (仅查看)</option>' +
            '<option value="employee"' + (m_role_sel(mb.role, 'employee')) + '>普通员工 (360° 个人评价)</option>' +
          '</select></label>' +
          '<label class="checkboxlabel full"><input type="checkbox" id="mb-active"' + (mb.active ? ' checked' : '') + '>允许通过企业微信扫码登录后台</label>' +
          '<label class="full">备注说明<input id="mb-note" value="' + esc(mb.note) + '" placeholder="记录授权原因或职责范围（将写入审计历史）"></label>' +
        '</div>' +
        '<div class="actions"><button type="button" class="quiet" id="cancel-member-modal">取消</button><button type="submit" class="primary">保存并记录到审计历史</button></div>' +
      '</form></div>';
    }

    if (state.manualModal) {
      var pendingTasks = d.tasks.filter(function (t) { return !t.submitted_at && !t.archived; });
      var matchingTasks = pendingTasks.filter(function (t) { return t.target === state.manualTarget && t.role === state.manualRole; });
      var selectedTask = matchingTasks.find(function (t) { return t.id === state.manualTaskId; });

      html += '<div class="modalback"><form class="modal panel" id="manual-form">' +
        '<div class="sectionhead"><h2>HR代录评价得分</h2><button type="button" class="quiet" id="close-manual-btn"' + (state.manualSaving ? ' disabled' : '') + '>关闭</button></div>' +
        '<div class="info">当前周期：' + esc(d.cycle.label) + '。代录后计为该评估人的一次已完成评价。</div>' +
        (state.manualError ? '<div class="error">' + esc(state.manualError) + '</div>' : '') +
        (state.manualConfirm
          ? '<p>被评估人：<strong>' + esc(selectedTask && selectedTask.target_name) + '</strong></p>' +
            '<p>评估人：<strong>' + esc(selectedTask && selectedTask.evaluator_name) + '</strong></p>' +
            '<p>本次得分：<strong>' + esc(state.manualScore) + ' / 5分</strong></p>' +
            '<p>录入依据：' + esc(state.manualNote) + '</p>'
          : '<div class="formgrid">' +
              '<label>被评估人<select id="manual-target" required><option value="">请选择被评估人</option>' +
                d.results.filter(function (r) { return pendingTasks.some(function (t) { return t.target === r.id; }); }).map(function (r) {
                  return '<option value="' + esc(r.id) + '"' + (state.manualTarget === r.id ? ' selected' : '') + '>' + esc((r.external_id || r.id) + ' · ' + r.name + ' · ' + r.dept) + '</option>';
                }).join('') +
              '</select></label>' +
              '<label>评价板块<select id="manual-role">' + ROLES.map(function (r) { return '<option value="' + r + '"' + (state.manualRole === r ? ' selected' : '') + '>' + esc(ROLE_LABELS[r]) + '</option>'; }).join('') + '</select></label>' +
              '<label class="full">评估人<select id="manual-task" required><option value="">请选择评估人</option>' +
                matchingTasks.map(function (t) { return '<option value="' + esc(t.id) + '"' + (state.manualTaskId === t.id ? ' selected' : '') + '>' + esc((t.employee_id || '无工号') + ' · ' + t.evaluator_name) + '</option>'; }).join('') +
              '</select></label>' +
              '<label>该次评价总分（1–5分）<input id="manual-score" required type="number" min="1" max="5" step="any" value="' + esc(state.manualScore) + '"></label>' +
              '<label class="full">录入依据或原因<textarea id="manual-note" required maxlength="1000">' + esc(state.manualNote) + '</textarea></label>' +
            '</div>') +
        '<div class="actions">' +
          (state.manualConfirm ? '<button type="button" class="quiet" id="manual-back-btn">返回修改</button>' : '') +
          '<button type="submit" class="primary"' + (state.manualSaving || !selectedTask ? ' disabled' : '') + '>' + (state.manualConfirm ? '确认代录并更新得分' : '核对录入信息') + '</button>' +
        '</div>' +
      '</form></div>';
    }

    if (state.manageModal && !state.managePreview && state.manageData) {
      var mm = state.manageModal, sec = state.manageTab, fields = MANAGE_FIELDS[sec], md = state.manageData;
      html += '<div class="modalback"><form class="modal panel management-form" id="manage-item-form">' +
        '<div class="sectionhead"><h2>' + (state.manageEdit ? '编辑' : '添加') + esc(SECTION_LABELS[sec]) + '</h2><button type="button" class="quiet" id="close-manage-modal">关闭</button></div>' +
        (state.manageError ? '<div class="error">' + esc(state.manageError) + '</div>' : '') +
        '<div class="formgrid">' +
        fields.map(function (f) {
          var val = mm[f.key] != null ? mm[f.key] : '';
          var locked = state.manageEdit && (f.key === 'id' || (sec === 'assignments' && ['evaluator', 'target', 'role'].indexOf(f.key) !== -1) || (sec === 'questions' && ['role', 'number'].indexOf(f.key) !== -1));
          var ctrl = '';
          if (f.key === 'role') ctrl = '<select class="mm-input" data-field="role"' + (locked ? ' disabled' : '') + '>' + ROLES.map(function (r) { return '<option value="' + r + '"' + (val === r ? ' selected' : '') + '>' + esc(ROLE_LABELS[r]) + '</option>'; }).join('') + '</select>';
          else if (f.key === 'dimension') ctrl = '<input class="mm-input" data-field="dimension" required maxlength="100" value="' + esc(dimLabel(val)) + '">';
          else if (f.key === 'evaluator' || f.key === 'target') {
            var list = md.data[f.key === 'evaluator' ? 'evaluators' : 'targets'] || [];
            ctrl = '<select class="mm-input" data-field="' + f.key + '" required' + (locked ? ' disabled' : '') + '><option value="">请选择</option>' + list.map(function (x) { return '<option value="' + esc(x.id) + '"' + (val === x.id ? ' selected' : '') + '>' + esc(x.id + ' · ' + x.name) + '</option>'; }).join('') + '</select>';
          } else if (f.key === 'zh' || f.key === 'th') ctrl = '<textarea class="mm-input" data-field="' + f.key + '" required rows="4">' + esc(val) + '</textarea>';
          else ctrl = '<input class="mm-input" data-field="' + f.key + '" type="' + (f.key === 'number' ? 'number' : 'text') + '" value="' + esc(val) + '"' + (locked ? ' disabled' : '') + (['employee_id', 'dept_th', 'job_en'].indexOf(f.key) === -1 ? ' required' : '') + '>';
          return '<label class="' + ((f.key === 'zh' || f.key === 'th') ? 'full' : '') + '">' + esc(f.label) + ctrl + '</label>';
        }).join('') +
        '</div>' +
        (sec === 'questions'
          ? '<fieldset class="option-editor"><legend>评分选项（可新增、删除，分值为1–5分）</legend>' +
            getOptions(mm).map(function (o, idx) {
              return '<div class="option-editor-row"><strong>选项 ' + esc(o.id) + '</strong>' +
                '<label>分值<input type="number" min="1" max="5" step="any" required class="opt-score" data-opt-idx="' + idx + '" value="' + esc(o.score) + '"></label>' +
                '<label>中文选项<input required maxlength="500" class="opt-zh" data-opt-idx="' + idx + '" value="' + esc(o.zh) + '"></label>' +
                '<label>泰语选项<input required maxlength="500" class="opt-th" data-opt-idx="' + idx + '" value="' + esc(o.th) + '"></label>' +
                '<button type="button" class="quiet remove-opt-btn" data-opt-idx="' + idx + '"' + (getOptions(mm).length <= 1 ? ' disabled' : '') + '>移除选项</button></div>';
            }).join('') +
            '<button type="button" class="quiet" id="add-opt-btn">添加选项</button></fieldset>'
          : '') +
        '<div class="actions"><button type="button" class="quiet" id="cancel-manage-modal">取消</button><button type="submit" class="primary">检查并预览</button></div>' +
      '</form></div>';
    }

    if (state.managePreview && state.manageData) {
      var mp = state.managePreview;
      html += '<div class="modalback"><section class="modal panel detail" role="dialog" aria-modal="true">' +
        '<h2>确认资料变更</h2>' +
        '<div class="tablewrap"><table><thead><tr><th>资料</th><th>保存后数量</th><th>新增</th><th>更新</th><th>移除</th></tr></thead><tbody>' +
        Object.keys(mp.changes).map(function (k) {
          var c = mp.changes[k];
          return '<tr><td>' + esc(k === 'options' ? '选项' : SECTION_LABELS[k]) + '</td><td>' + c.after + '</td><td>' + c.added + '</td><td>' + c.updated + '</td><td>' + c.removed + '</td></tr>';
        }).join('') +
        '</tbody></table></div>' +
        '<div class="actions"><button type="button" class="quiet" id="cancel-preview-btn">返回修改</button><button type="button" class="primary" id="confirm-preview-btn">确认保存并同步链接</button></div>' +
      '</section></div>';
    }

    if (state.newCycleModal) {
      html += '<div class="modalback"><section class="modal panel" role="dialog" aria-modal="true">' +
        '<h2>新建评估周期</h2>' +
        '<label class="fieldlabel">评估名称<input id="new-cycle-label" value="' + esc(state.newCycleLabel) + '" placeholder="例如：2027年第一季度360评估"></label>' +
        '<label class="checkboxlabel"><input type="checkbox" id="new-cycle-copy"' + (state.newCycleCopy ? ' checked' : '') + '>复制当前周期的人员、分配和问卷</label>' +
        '<div class="actions"><button type="button" class="quiet" id="cancel-new-cycle-btn">取消</button><button type="button" class="primary" id="create-new-cycle-btn"' + (!state.newCycleLabel.trim() ? ' disabled' : '') + '>创建周期</button></div>' +
      '</section></div>';
    }

    if (state.penaltyPreview) {
      var pp = state.penaltyPreview;
      html += '<div class="modalback"><section class="modal panel detail" role="dialog" aria-modal="true">' +
        '<h2>确认导入纪律记录</h2>' +
        '<p class="muted">将写入 <strong>' + pp.records.length + '</strong> 条纪律记录，跳过空白行 <strong>' + pp.skipped.length + '</strong> 条。</p>' +
        '<div class="tablewrap"><table><thead><tr><th>工号</th><th>姓名</th><th>警告次数</th><th>记录依据</th></tr></thead><tbody>' +
        pp.records.slice(0, 50).map(function (r) {
          return '<tr><td>' + esc(r.id) + '</td><td>' + esc(r.name) + '</td><td>' + esc(r.warnings) + '</td><td>' + esc(r.note || '—') + '</td></tr>';
        }).join('') +
        '</tbody></table></div>' +
        '<div class="actions"><button type="button" class="quiet" id="cancel-penalty-preview-btn">取消</button><button type="button" class="primary" id="confirm-penalty-preview-btn"' + (!pp.records.length ? ' disabled' : '') + '>确认导入</button></div>' +
      '</section></div>';
    }

    return html;
  }

  function m_role_sel(curr, target) {
    return curr === target ? ' selected' : '';
  }

  function render() {
    var root = document.getElementById('root');
    if (!document.getElementById('toast-root')) {
      var tr = document.createElement('div');
      tr.id = 'toast-root';
      document.body.appendChild(tr);
    }

    var d = state.data;
    if (!d) {
      root.innerHTML = renderWecomLogin();
      bindEvents();
      return;
    }

    var readOnly = d.canEdit === false;
    var isHost = !!d.isHost;
    var navItems = [
      ['overview', '总览与得分'],
      ['manage', '评估资料管理'],
      ['tasks', '填写进度'],
      ['links', '专属链接'],
      ['penalty', '纪律记录'],
      ['settings', '周期设置'],
      ['host', '权限与 HRBP 管理']
    ].filter(function (item) {
      if (readOnly && item[0] === 'links') return false;
      if (!isHost && item[0] === 'host') return false;
      return true;
    });

    var activeNav = navItems.find(function (n) { return n[0] === state.tab; });
    var statusPill = d.cycle.status === 'open' ? '开放填写' : (d.cycle.status === 'closed' ? '已关闭' : '未开放');
    var roleInfo = ADMIN_ROLE_INFO[(d.user && d.user.role) || 'viewer'] || ADMIN_ROLE_INFO.viewer;
    var avatarChar = (d.user && d.user.name ? d.user.name.trim().charAt(0) : 'H').toUpperCase();

    var mainContent = '';
    if (state.tab === 'overview') mainContent = renderOverview(d, readOnly);
    else if (state.tab === 'manage') mainContent = renderManage(readOnly);
    else if (state.tab === 'tasks') mainContent = renderTasks(d, readOnly);
    else if (state.tab === 'links') mainContent = renderLinks(d);
    else if (state.tab === 'penalty') mainContent = renderPenalty(d, readOnly);
    else if (state.tab === 'settings') mainContent = renderSettings(d, readOnly);
    else if (state.tab === 'host') mainContent = renderHostConsole();

    root.innerHTML =
      '<div class="adminshell">' +
        '<aside class="sidebar">' +
          '<a class="brand" href="' + (useLocalApi ? './admin.html' : '/admin') + '" aria-label="HAERS 360评估管理中心">' +
            '<img class="company-logo" src="./haers-logo.png" width="86" height="51" alt="哈尔斯 HAERS">' +
            '<span class="brandcopy">360° 管理中心<small>HAERS THAILAND</small></span>' +
          '</a>' +
          '<div class="sidecaption">评估管理</div>' +
          '<nav>' +
            navItems.map(function (item, idx) {
              return '<button type="button" class="' + (state.tab === item[0] ? 'current' : '') + '" data-nav-tab="' + item[0] + '">' +
                '<span>0' + (idx + 1) + '</span>' + esc(item[1]) +
              '</button>';
            }).join('') +
          '</nav>' +
          '<div class="sidefoot">' +
            '<div class="sidefoot-user">' +
              '<div class="sidefoot-avatar">' + esc(avatarChar) + '</div>' +
              '<div style="min-width:0;">' +
                '<strong style="font-size:13px;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(d.user ? d.user.name : d.actor) + '</strong>' +
                '<span class="role-badge ' + roleInfo.cls + '">' + esc(roleInfo.zh) + '</span>' +
              '</div>' +
            '</div>' +
            '<small><span class="dot"></span>WeCom 企业微信已认证</small>' +
            '<div class="sidefoot-actions">' +
              '<a href="' + (useLocalApi ? './index.html' : '/') + '">员工端首页</a>' +
              '<button type="button" id="logout-btn">退出登录</button>' +
            '</div>' +
          '</div>' +
        '</aside>' +
        '<main class="adminmain">' +
          '<div class="adminheader-freeze">' +
            '<header class="adminheader">' +
              '<div>' +
                '<div class="eyebrow">HAERS THAILAND / 人力资源部</div>' +
                '<h1>' + esc(activeNav ? activeNav[1] : '') + '</h1>' +
                '<div class="cyclebar">' +
                  '<select id="cycle-select" aria-label="选择评估周期"' + (state.loading ? ' disabled' : '') + '>' +
                    d.cycles.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === d.cycle.id ? ' selected' : '') + '>' + esc(c.label) + '</option>'; }).join('') +
                  '</select>' +
                  '<span class="pill">' + statusPill + '</span>' +
                '</div>' +
              '</div>' +
              '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
                '<div class="wecom-lang-dark" role="group" aria-label="Language">' +
                  '<button type="button" class="' + (state.loginLang !== 'th' ? 'active' : '') + '" data-admin-lang="zh">中文</button>' +
                  '<button type="button" class="' + (state.loginLang === 'th' ? 'active' : '') + '" data-admin-lang="th">ไทย</button>' +
                '</div>' +
                '<button type="button" class="quiet" id="refresh-btn"' + (state.loading ? ' disabled' : '') + '>' + (state.loading ? '更新中…' : '刷新数据') + '</button>' +
              '</div>' +
            '</header>' +
          '</div>' +
          (state.error ? '<div class="error" role="alert">' + esc(state.error) + '</div>' : '') +
          (state.notice ? '<div class="success" role="status">' + esc(state.notice) + '<button type="button" class="quiet" id="close-notice-btn">关闭</button></div>' : '') +
          mainContent +
          '<footer>哈尔斯（泰国）有限公司 · 评价数据仅供授权HR查看</footer>' +
        '</main>' +
      '</div>' +
      renderModals(d);

    applyAdminLocale(root);
    bindEvents();
  }

  function bindEvents() {
    // Login & Admin language events
    document.querySelectorAll('[data-login-lang]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.loginLang = btn.getAttribute('data-login-lang');
        try { localStorage.setItem('haers_admin_lang', state.loginLang); } catch (e) {}
        render();
      });
    });
    document.querySelectorAll('[data-admin-lang]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.loginLang = btn.getAttribute('data-admin-lang');
        try { localStorage.setItem('haers_admin_lang', state.loginLang); } catch (e) {}
        render();
      });
    });
    var refQr = document.getElementById('refresh-qr-btn');
    if (refQr) refQr.addEventListener('click', initWecomQr);
    var refQrInline = document.getElementById('refresh-qr-btn-inline');
    if (refQrInline) refQrInline.addEventListener('click', initWecomQr);
    var toggleUidBtn = document.getElementById('toggle-userid-login');
    if (toggleUidBtn) {
      toggleUidBtn.addEventListener('click', function () {
        state.showUserIdLogin = !state.showUserIdLogin;
        state.userIdError = '';
        render();
      });
    }
    var uidForm = document.getElementById('userid-login-form');
    if (uidForm) {
      uidForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var val = document.getElementById('userid-login-input').value.trim();
        state.userIdInput = val;
        if (val) loginWithUserId(val);
      });
    }

    // Logout
    var logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async function () {
        try { await requestApi('auth/logout', {}); } catch (e) {}
        state.data = null;
        state.hostData = null;
        state.tab = 'overview';
        state.qrData = null;
        showToast('已安全退出登录');
        await initWecomQr();
      });
    }

    var refreshBtn = document.getElementById('refresh-btn');
    if (refreshBtn) refreshBtn.addEventListener('click', function () { staticSeedPromise = null; loadDashboard(); });
    var closeNotice = document.getElementById('close-notice-btn');
    if (closeNotice) closeNotice.addEventListener('click', function () { state.notice = ''; render(); });

    var cycleSelect = document.getElementById('cycle-select');
    if (cycleSelect) {
      cycleSelect.addEventListener('change', function () {
        state.links = []; state.detailRow = null; state.manageData = null; state.pendingData = null;
        loadDashboard(cycleSelect.value);
      });
    }

    document.querySelectorAll('[data-nav-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = btn.getAttribute('data-nav-tab');
        clearAdminModals();
        state.search = ''; state.taskFilter = 'all';
        if (next === 'links') openLinksTab(false);
        else {
          if (state.tab !== next) {
            state.tab = next;
            pushAdminHistory('');
          }
          render();
          if (next === 'manage' && !state.manageData) loadManage();
          if (next === 'tasks' && state.tasksView === 'pending' && !state.pendingData) loadPending(false);
          if (next === 'host') loadHostConsole();
        }
      });
    });

    // Host Console Events
    var refHost = document.getElementById('refresh-host-btn');
    if (refHost) refHost.addEventListener('click', loadHostConsole);

    var toggleSecretBtn = document.getElementById('toggle-secret-btn');
    if (toggleSecretBtn) {
      toggleSecretBtn.addEventListener('click', function () { state.showSecret = !state.showSecret; render(); });
    }

    var hostConfigForm = document.getElementById('host-config-form');
    if (hostConfigForm) {
      hostConfigForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        try {
          await api('host/config', {
            corpId: document.getElementById('hc-corpid').value,
            agentId: document.getElementById('hc-agentid').value,
            corpSecret: document.getElementById('hc-secret').value,
            authMode: document.getElementById('hc-mode').value,
            redirectUri: document.getElementById('hc-redirect').value,
            hostUserId: document.getElementById('hc-hostid').value
          });
          showToast('宿主与企业微信配置已保存');
          await loadHostConsole();
        } catch (err) {
          showToast(err.message, true);
        }
      });
    }

    var cloudDbForm = document.getElementById('cloud-db-form');
    if (cloudDbForm && window.HaersCloudDB) {
      cloudDbForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        window.HaersCloudDB.setConfig({
          supabaseUrl: document.getElementById('db-sb-url').value,
          supabaseAnonKey: document.getElementById('db-sb-key').value
        });
        staticSeedPromise = null;
        showToast('数据库绑定配置已保存');
        await loadHostConsole();
      });
    }
    var testCloudDbBtn = document.getElementById('test-cloud-db-btn');
    if (testCloudDbBtn && window.HaersCloudDB) {
      testCloudDbBtn.addEventListener('click', async function () {
        try {
          window.HaersCloudDB.setConfig({
            supabaseUrl: document.getElementById('db-sb-url').value,
            supabaseAnonKey: document.getElementById('db-sb-key').value
          });
          await window.HaersCloudDB.ping();
          staticSeedPromise = null;
          await ensureStaticSeedLoaded();
          showToast('Supabase Cloud Database 连接成功并已同步');
          await loadDashboard();
          await loadHostConsole();
        } catch (err) {
          showToast('连接失败: ' + err.message, true);
        }
      });
    }

    var hostSearch = document.getElementById('host-search');
    if (hostSearch) {
      hostSearch.addEventListener('input', function () {
        var pos = hostSearch.selectionStart;
        state.hostSearch = hostSearch.value;
        render();
        var el = document.getElementById('host-search');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    }
    var hostRoleFilter = document.getElementById('host-role-filter');
    if (hostRoleFilter) hostRoleFilter.addEventListener('change', function () { state.hostRoleFilter = hostRoleFilter.value; render(); });

    var auditSearch = document.getElementById('audit-search');
    if (auditSearch) {
      auditSearch.addEventListener('input', function () {
        var pos = auditSearch.selectionStart;
        state.auditSearch = auditSearch.value;
        render();
        var el = document.getElementById('audit-search');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    }
    var auditActionFilter = document.getElementById('audit-action-filter');
    if (auditActionFilter) auditActionFilter.addEventListener('change', function () { state.auditActionFilter = auditActionFilter.value; render(); });

    var exportRoleAudit = document.getElementById('export-role-audit-btn');
    if (exportRoleAudit && state.hostData) {
      exportRoleAudit.addEventListener('click', function () {
        downloadCsv('角色权限与登录审计历史', [['时间（泰国）', '事件类型', '操作人', '操作人ID', '目标成员', '目标ID', '原角色', '新角色', '认证方式', '说明']].concat(
          (state.hostData.roleAudit || []).map(function (a) {
            return [fmtDate(a.at), ROLE_AUDIT_LABELS[a.action] || a.action, a.operatorName, a.operatorId, a.targetName, a.targetId, a.beforeRole, a.afterRole, a.authMethod, a.note];
          })
        ));
      });
    }

    var addMemberBtn = document.getElementById('add-member-btn');
    if (addMemberBtn) {
      addMemberBtn.addEventListener('click', function () {
        state.memberEdit = false;
        state.memberModal = { userId: '', name: '', dept: '人力资源部', role: 'admin', active: true, note: '' };
        render();
      });
    }

    document.querySelectorAll('[data-edit-member]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var uid = btn.getAttribute('data-edit-member');
        var found = state.hostData.members.find(function (m) { return m.userId === uid; });
        if (!found) return;
        state.memberEdit = true;
        state.memberModal = Object.assign({}, found);
        pushAdminHistory('member');
        render();
      });
    });

    document.querySelectorAll('.member-role-select').forEach(function (sel) {
      sel.addEventListener('change', async function () {
        var uid = sel.getAttribute('data-userid');
        var m = state.hostData.members.find(function (x) { return x.userId === uid; });
        if (!m) return;
        try {
          await api('host/members/save', Object.assign({}, m, { role: sel.value, note: '快捷变更角色为 ' + sel.value }));
          showToast('已更新 ' + m.name + ' 的角色权限');
          await loadHostConsole();
          await loadDashboard();
        } catch (err) {
          showToast(err.message, true);
          await loadHostConsole();
        }
      });
    });

    document.querySelectorAll('[data-toggle-member]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var uid = btn.getAttribute('data-toggle-member');
        var m = state.hostData.members.find(function (x) { return x.userId === uid; });
        if (!m) return;
        try {
          await api('host/members/save', Object.assign({}, m, { active: !m.active, note: m.active ? 'HRBP 停用账号' : 'HRBP 启用账号' }));
          showToast((m.active ? '已停用 ' : '已启用 ') + m.name);
          await loadHostConsole();
        } catch (err) {
          showToast(err.message, true);
        }
      });
    });

    document.querySelectorAll('[data-delete-member]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var uid = btn.getAttribute('data-delete-member');
        if (!window.confirm('确认移除成员 ' + uid + '？此操作将记入审计历史。')) return;
        try {
          await api('host/members/delete', { userId: uid });
          showToast('已移除授权成员 ' + uid);
          await loadHostConsole();
        } catch (err) {
          showToast(err.message, true);
        }
      });
    });

    var closeMemberModal = document.getElementById('close-member-modal');
    if (closeMemberModal) closeMemberModal.addEventListener('click', closeModalCleanly);
    var cancelMemberModal = document.getElementById('cancel-member-modal');
    if (cancelMemberModal) cancelMemberModal.addEventListener('click', closeModalCleanly);
    var memberForm = document.getElementById('member-form');
    if (memberForm) {
      memberForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        try {
          await api('host/members/save', {
            userId: document.getElementById('mb-userid').value,
            name: document.getElementById('mb-name').value,
            dept: document.getElementById('mb-dept').value,
            role: document.getElementById('mb-role').value,
            active: document.getElementById('mb-active').checked,
            note: document.getElementById('mb-note').value
          });
          state.memberModal = null;
          showToast('授权成员与角色已保存');
          await loadHostConsole();
          await loadDashboard();
        } catch (err) {
          showToast(err.message, true);
        }
      });
    }

    // Column filters
    document.querySelectorAll('[data-open-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tableId = btn.getAttribute('data-open-filter');
        var colIdx = Number(btn.getAttribute('data-col-idx'));
        var existing = (state.colFilters[tableId] && state.colFilters[tableId][colIdx]) || null;
        state.filterDraft = existing
          ? { query: existing.query, selected: existing.selected ? existing.selected.slice() : null, min: existing.min, max: existing.max }
          : { query: '', selected: null, min: '', max: '' };
        state.filterValueSearch = '';
        state.filterModalCol = { tableId: tableId, colIdx: colIdx };
        render();
      });
    });
    document.querySelectorAll('[data-clear-all-filters]').forEach(function (btn) {
      btn.addEventListener('click', function () { delete state.colFilters[btn.getAttribute('data-clear-all-filters')]; render(); });
    });
    var filterBackdrop = document.getElementById('filter-backdrop');
    if (filterBackdrop) filterBackdrop.addEventListener('click', function (e) { if (e.target === filterBackdrop) closeModalCleanly(); });
    var closeFilter = document.getElementById('close-filter-btn');
    if (closeFilter) closeFilter.addEventListener('click', closeModalCleanly);
    var fq = document.getElementById('filter-query');
    if (fq) fq.addEventListener('input', function () { state.filterDraft.query = fq.value; });
    var fmin = document.getElementById('filter-min');
    if (fmin) fmin.addEventListener('input', function () { state.filterDraft.min = fmin.value; });
    var fmax = document.getElementById('filter-max');
    if (fmax) fmax.addEventListener('input', function () { state.filterDraft.max = fmax.value; });
    var fvs = document.getElementById('filter-val-search');
    if (fvs) {
      fvs.addEventListener('input', function () {
        var pos = fvs.selectionStart; state.filterValueSearch = fvs.value; render();
        var el = document.getElementById('filter-val-search'); if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    }
    var fAll = document.getElementById('filter-select-all');
    if (fAll) fAll.addEventListener('click', function () { state.filterDraft.selected = null; render(); });
    var fNone = document.getElementById('filter-select-none');
    if (fNone) fNone.addEventListener('click', function () { state.filterDraft.selected = []; render(); });
    var fShown = document.getElementById('filter-select-shown');
    if (fShown) fShown.addEventListener('click', function () { state.filterDraft.selected = Array.from(document.querySelectorAll('.filter-val-cb')).map(function (cb) { return cb.value; }); render(); });
    document.querySelectorAll('.filter-val-cb').forEach(function (cb) {
      cb.addEventListener('change', function () {
        var fm = state.filterModalCol;
        var allVals = Array.from(new Set(state._lastTableMeta[fm.tableId].rowsData.map(function (r) { return r.cells[fm.colIdx] || ''; })));
        var set = new Set(state.filterDraft.selected !== null ? state.filterDraft.selected : allVals);
        if (cb.checked) set.add(cb.value); else set.delete(cb.value);
        state.filterDraft.selected = Array.from(set);
      });
    });
    var clearColBtn = document.getElementById('clear-col-filter-btn');
    if (clearColBtn) clearColBtn.addEventListener('click', function () { if (state.colFilters[state.filterModalCol.tableId]) delete state.colFilters[state.filterModalCol.tableId][state.filterModalCol.colIdx]; state.filterModalCol = null; render(); });
    var applyColBtn = document.getElementById('apply-col-filter-btn');
    if (applyColBtn) applyColBtn.addEventListener('click', function () {
      var fm = state.filterModalCol;
      if (state.filterDraft.min !== '' && state.filterDraft.max !== '' && Number(state.filterDraft.min) > Number(state.filterDraft.max)) return;
      state.colFilters[fm.tableId] = state.colFilters[fm.tableId] || {};
      if (hasActiveFilter(state.filterDraft)) state.colFilters[fm.tableId][fm.colIdx] = state.filterDraft; else delete state.colFilters[fm.tableId][fm.colIdx];
      state.filterModalCol = null; render();
    });

    // Main search & Detail modal
    var mainSearch = document.getElementById('main-search');
    if (mainSearch) {
      mainSearch.addEventListener('input', function () {
        var pos = mainSearch.selectionStart; state.search = mainSearch.value; render();
        var el = document.getElementById('main-search'); if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    }
    document.querySelectorAll('[data-detail-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.detailRow = state.data.results.find(function (r) { return r.id === btn.getAttribute('data-detail-id'); }) || null;
        if (state.detailRow) pushAdminHistory('detail');
        render();
      });
    });
    var detailBack = document.getElementById('detail-modal-back');
    if (detailBack) detailBack.addEventListener('click', function (e) { if (e.target === detailBack) closeModalCleanly(); });
    var closeDetail = document.getElementById('close-detail-btn');
    if (closeDetail) closeDetail.addEventListener('click', closeModalCleanly);

    // CSV exports
    var exportSummary = document.getElementById('export-summary-btn');
    if (exportSummary) exportSummary.addEventListener('click', function () {
      var d = state.data;
      downloadCsv(d.cycle.label + '_评分汇总', [['工号', '姓名', '部门', '职位', '已填', '应填'].concat(['leader', 'subordinate', 'peer', 'hrbp', 'penalty'].reduce(function (a, k) { return a.concat([ROLE_LABELS[k] + '得分(5分)', ROLE_LABELS[k] + '实际权重(%)']); }, [])).concat(['评估得分(5分)', '履职表现得分(100分)', '缺失板块', '说明'])].concat(d.results.map(function (r) { return [r.id, r.name, r.dept, r.job, r.completed, r.expected].concat(r.blocks.reduce(function (a, b) { return a.concat([b.score, b.weight]); }, [])).concat([r.assessment_score, r.score, r.missing.map(function (m) { return ROLE_LABELS[m]; }).join('、'), r.notice]); })));
    });
    var exportTasks = document.getElementById('export-tasks-btn');
    if (exportTasks) exportTasks.addEventListener('click', function () {
      var d = state.data;
      downloadCsv(d.cycle.label + '_填写明细', [['评估人', '评估人工号', '被评估人', '被评估人工号', '部门', '评价角度', '问卷版本', '提交时间(UTC)', '录入方式', 'HR录入人', '录入依据', '问卷得分(5分)', 'Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q7']].concat(d.tasks.map(function (t) { var ans = []; try { if (t.answers) ans = JSON.parse(t.answers); } catch (e) {} return [t.evaluator_name, t.employee_id, t.target_name, t.target, t.dept, ROLE_LABELS[t.role], t.submitted_at ? String((t.question_revision || 0) + 1) : '', t.submitted_at, t.source === 'hr_manual' ? 'HR代录' : '员工问卷', t.recorded_by, t.manual_note, t.score].concat(ans); })));
    });
    var exportLinks = document.getElementById('export-links-btn');
    if (exportLinks) exportLinks.addEventListener('click', function () {
      downloadCsv('评估人专属链接_请勿群发', [['姓名', '工号', '专属链接']].concat(state.links.map(function (l) { return [l.name, l.employee_id, l.url]; })));
    });

    // Tasks sub-views
    document.querySelectorAll('[data-tasks-view]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var nextView = btn.getAttribute('data-tasks-view');
        if (state.tasksView !== nextView) {
          state.tasksView = nextView;
          pushAdminHistory('');
        }
        render();
        if (state.tasksView === 'pending' && !state.pendingData) loadPending(false);
      });
    });
    var taskFilter = document.getElementById('task-filter');
    if (taskFilter) taskFilter.addEventListener('change', function () { state.taskFilter = taskFilter.value; render(); });
    var refreshPending = document.getElementById('refresh-pending-btn');
    if (refreshPending) refreshPending.addEventListener('click', function () { loadPending(false); });
    var exportPendingBtn = document.getElementById('export-pending-btn');
    if (exportPendingBtn) exportPendingBtn.addEventListener('click', function () { loadPending(true); });
    var pendingSearch = document.getElementById('pending-search');
    if (pendingSearch) pendingSearch.addEventListener('input', function () {
      var pos = pendingSearch.selectionStart; state.pendingSearch = pendingSearch.value; render();
      var el = document.getElementById('pending-search'); if (el) { el.focus(); el.setSelectionRange(pos, pos); }
    });

    document.querySelectorAll('[data-copy-url]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        try { await navigator.clipboard.writeText(btn.getAttribute('data-copy-url')); showToast('已复制 ' + btn.getAttribute('data-copy-name') + ' 的专属链接'); }
        catch (e) { showToast('复制失败，请导出链接文件使用', true); }
      });
    });
    document.querySelectorAll('[data-rotate-id]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        if (!window.confirm('更新后旧链接将失效，已提交记录保持不变。确认更新 ' + btn.getAttribute('data-rotate-name') + ' 的链接？')) return;
        try { await api('rotate', { id: btn.getAttribute('data-rotate-id'), cycle: state.cycleId }); showToast('个人链接已更新'); await openLinksTab(); }
        catch (err) { showToast(err.message, true); }
      });
    });

    // Penalty & Settings
    var dlPenTpl = document.getElementById('dl-penalty-tpl-btn');
    if (dlPenTpl) dlPenTpl.addEventListener('click', function () { exportPenaltyExcel(state.data.cycle, state.data.results, false); });
    var expPen = document.getElementById('export-penalty-btn');
    if (expPen) expPen.addEventListener('click', function () { exportPenaltyExcel(state.data.cycle, state.data.results, true); });
    var impPenBtn = document.getElementById('import-penalty-btn');
    var penFileInput = document.getElementById('penalty-file-input');
    if (impPenBtn && penFileInput) {
      impPenBtn.addEventListener('click', function () { penFileInput.value = ''; penFileInput.click(); });
      penFileInput.addEventListener('change', function () {
        if (penFileInput.files && penFileInput.files[0]) importPenaltyExcel(penFileInput.files[0]);
      });
    }
    var cancelPenPrev = document.getElementById('cancel-penalty-preview-btn');
    if (cancelPenPrev) cancelPenPrev.addEventListener('click', function () { state.penaltyPreview = null; render(); });
    var confirmPenPrev = document.getElementById('confirm-penalty-preview-btn');
    if (confirmPenPrev) confirmPenPrev.addEventListener('click', async function () {
      try {
        var res = await api('penalty/import', { cycle: state.cycleId, rows: state.penaltyPreview.rows });
        state.penaltyPreview = null;
        state.penaltyNotice = '已成功导入 ' + (res.count || 0) + ' 条纪律记录';
        showToast(state.penaltyNotice);
        await loadDashboard();
      } catch (err) { showToast(err.message, true); }
    });
    document.querySelectorAll('.save-penalty-btn').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var rowEl = btn.closest('[data-penalty-target]');
        var warnings = rowEl.querySelector('.penalty-warn-input').value;
        var note = rowEl.querySelector('.penalty-note-input').value;
        if (warnings === '') return;
        try { await api('penalty', { cycle: state.cycleId, target: btn.getAttribute('data-target-id'), warnings: Number(warnings), note: note }); showToast('已保存 ' + btn.getAttribute('data-target-name') + ' 的纪律记录'); await loadDashboard(); }
        catch (err) { showToast(err.message, true); }
      });
    });

    var saveSettingsBtn = document.getElementById('save-settings-btn');
    if (saveSettingsBtn) saveSettingsBtn.addEventListener('click', async function () {
      var dl = document.getElementById('settings-deadline').value;
      try {
        await api('settings', { cycle: state.cycleId, label: document.getElementById('settings-label').value, status: document.getElementById('settings-status').value, deadline: dl ? new Date(dl + ':00+07:00').toISOString() : null });
        showToast('周期设置已保存'); await loadDashboard();
      } catch (err) { showToast(err.message, true); }
    });

    // Manage CRUD
    var refreshManage = document.getElementById('refresh-manage-btn');
    if (refreshManage) refreshManage.addEventListener('click', loadManage);
    var dlTplBtn = document.getElementById('dl-template-btn');
    if (dlTplBtn) dlTplBtn.addEventListener('click', function () { exportManageExcel(state.manageData.data, true, state.manageData.cycle.label); });
    var expManageBtn = document.getElementById('export-manage-btn');
    if (expManageBtn) expManageBtn.addEventListener('click', function () { exportManageExcel(state.manageData.data, false, state.manageData.cycle.label); });
    var impManageBtn = document.getElementById('import-manage-btn');
    var manageFileInput = document.getElementById('manage-file-input');
    if (impManageBtn && manageFileInput) {
      impManageBtn.addEventListener('click', function () { manageFileInput.value = ''; manageFileInput.click(); });
      manageFileInput.addEventListener('change', function () {
        if (manageFileInput.files && manageFileInput.files[0]) importManageExcel(manageFileInput.files[0]);
      });
    }
    var modeSel = document.getElementById('manage-mode-select');
    if (modeSel) modeSel.addEventListener('change', function () { state.manageMode = modeSel.value; });
    document.querySelectorAll('[data-manage-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var nextSec = btn.getAttribute('data-manage-tab');
        if (state.manageTab !== nextSec) {
          state.manageTab = nextSec;
          pushAdminHistory('');
        }
        state.manageSearch = ''; state.manageModal = null; render();
      });
    });
    var manageSearch = document.getElementById('manage-search');
    if (manageSearch) manageSearch.addEventListener(manageSearch.tagName === 'SELECT' ? 'change' : 'input', function () {
      state.manageSearch = manageSearch.value; render(); var el = document.getElementById('manage-search'); if (el && el.tagName === 'INPUT') el.focus();
    });
    var addManageBtn = document.getElementById('add-manage-item-btn');
    if (addManageBtn) addManageBtn.addEventListener('click', function () {
      var md = state.manageData;
      state.manageEdit = false;
      state.manageModal = {
        targets: { id: '', name: '', name_en: '', dept: '', dept_th: '', job: '', job_en: '' },
        evaluators: { id: '', name: '', employee_id: '' },
        assignments: { evaluator: (md.data.evaluators[0] && md.data.evaluators[0].id) || '', target: (md.data.targets[0] && md.data.targets[0].id) || '', role: 'leader' },
        questions: { role: 'leader', number: md.data.questions.filter(function (q) { return q.role === 'leader'; }).length + 1, dimension: 0, zh: '', th: '', options: DEFAULT_OPTIONS.map(function (o) { return Object.assign({}, o); }) }
      }[state.manageTab];
      state.manageError = ''; render();
    });
    document.querySelectorAll('[data-edit-item]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-edit-item'), sec = state.manageTab;
        var found = state.manageData.data[sec].find(function (row) { return (sec === 'assignments' ? JSON.stringify([row.evaluator, row.target, row.role]) : (sec === 'questions' ? JSON.stringify([row.role, row.number]) : row.id)) === key; });
        if (!found) return;
        state.manageEdit = true; state.manageModal = JSON.parse(JSON.stringify(found));
        if (sec === 'questions' && !Array.isArray(state.manageModal.options)) state.manageModal.options = getOptions(state.manageModal);
        render();
      });
    });
    document.querySelectorAll('[data-remove-item]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        try {
          var payload = { cycle: state.cycleId, revision: state.manageData.revision, mode: 'merge', data: {}, remove: { section: state.manageTab, key: btn.getAttribute('data-remove-item') } };
          var res = await api('manage/preview', payload);
          state.managePreview = { payload: payload, changes: res.changes }; render();
        } catch (err) { showToast(err.message, true); }
      });
    });
    var closeManageModal = document.getElementById('close-manage-modal');
    if (closeManageModal) closeManageModal.addEventListener('click', function () { state.manageModal = null; render(); });
    var cancelManageModal = document.getElementById('cancel-manage-modal');
    if (cancelManageModal) cancelManageModal.addEventListener('click', function () { state.manageModal = null; render(); });
    document.querySelectorAll('.mm-input').forEach(function (el) { el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', function () { state.manageModal[el.getAttribute('data-field')] = el.value; }); });
    document.querySelectorAll('.opt-score').forEach(function (el) { el.addEventListener('input', function () { state.manageModal.options[Number(el.getAttribute('data-opt-idx'))].score = Number(el.value); }); });
    document.querySelectorAll('.opt-zh').forEach(function (el) { el.addEventListener('input', function () { state.manageModal.options[Number(el.getAttribute('data-opt-idx'))].zh = el.value; }); });
    document.querySelectorAll('.opt-th').forEach(function (el) { el.addEventListener('input', function () { state.manageModal.options[Number(el.getAttribute('data-opt-idx'))].th = el.value; }); });
    document.querySelectorAll('.remove-opt-btn').forEach(function (btn) { btn.addEventListener('click', function () { var idx = Number(btn.getAttribute('data-opt-idx')); state.manageModal.options = state.manageModal.options.filter(function (_, i) { return i !== idx; }); render(); }); });
    var addOptBtn = document.getElementById('add-opt-btn');
    if (addOptBtn) addOptBtn.addEventListener('click', function () { var maxId = Math.max.apply(null, [0].concat(state.manageModal.options.map(function (o) { return Number(o.id) || 0; }))); state.manageModal.options.push({ id: String(maxId + 1), score: 5, zh: '', th: '' }); render(); });
    var manageForm = document.getElementById('manage-item-form');
    if (manageForm) manageForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      var dataPart = {}; dataPart[state.manageTab] = [state.manageModal];
      var payload = { cycle: state.cycleId, revision: state.manageData.revision, mode: 'merge', data: dataPart };
      var res = await api('manage/preview', payload);
      state.managePreview = { payload: payload, changes: res.changes }; render();
    });
    var cancelPreview = document.getElementById('cancel-preview-btn');
    if (cancelPreview) cancelPreview.addEventListener('click', function () { state.managePreview = null; render(); });
    var confirmPreview = document.getElementById('confirm-preview-btn');
    if (confirmPreview) confirmPreview.addEventListener('click', async function () {
      try {
        await api('manage/save', state.managePreview.payload);
        state.managePreview = null; state.manageModal = null;
        showToast('资料已保存并同步更新'); await loadManage(); await loadDashboard();
      } catch (err) { showToast(err.message, true); }
    });
    var openNewCycle = document.getElementById('open-new-cycle-btn');
    if (openNewCycle) openNewCycle.addEventListener('click', function () { state.newCycleModal = true; render(); });
    var cancelNewCycle = document.getElementById('cancel-new-cycle-btn');
    if (cancelNewCycle) cancelNewCycle.addEventListener('click', function () { state.newCycleModal = false; render(); });
    var newCycleLabel = document.getElementById('new-cycle-label');
    if (newCycleLabel) newCycleLabel.addEventListener('input', function () { state.newCycleLabel = newCycleLabel.value; var b = document.getElementById('create-new-cycle-btn'); if (b) b.disabled = !state.newCycleLabel.trim(); });
    var createNewCycle = document.getElementById('create-new-cycle-btn');
    if (createNewCycle) createNewCycle.addEventListener('click', async function () {
      try {
        var res = await api('cycles/create', { label: state.newCycleLabel, copyFrom: document.getElementById('new-cycle-copy').checked ? state.cycleId : null });
        state.newCycleModal = false; state.newCycleLabel = ''; state.manageData = null;
        showToast('新评估周期已创建'); await loadDashboard(res.cycle); await loadManage();
      } catch (err) { showToast(err.message, true); }
    });

    // Manual score modal
    var openManual = document.getElementById('open-manual-btn');
    if (openManual) openManual.addEventListener('click', function () { state.manualModal = true; state.manualTarget = ''; state.manualRole = 'leader'; state.manualTaskId = ''; state.manualScore = ''; state.manualNote = ''; state.manualConfirm = false; state.manualError = ''; pushAdminHistory('manual'); render(); });
    var closeManual = document.getElementById('close-manual-btn');
    if (closeManual) closeManual.addEventListener('click', closeModalCleanly);
    var manualBack = document.getElementById('manual-back-btn');
    if (manualBack) manualBack.addEventListener('click', function () { state.manualConfirm = false; render(); });
    var manualTarget = document.getElementById('manual-target');
    if (manualTarget) manualTarget.addEventListener('change', function () { state.manualTarget = manualTarget.value; state.manualTaskId = ''; render(); });
    var manualRole = document.getElementById('manual-role');
    if (manualRole) manualRole.addEventListener('change', function () { state.manualRole = manualRole.value; state.manualTaskId = ''; render(); });
    var manualTask = document.getElementById('manual-task');
    if (manualTask) manualTask.addEventListener('change', function () { state.manualTaskId = manualTask.value; render(); });
    var manualScore = document.getElementById('manual-score');
    if (manualScore) manualScore.addEventListener('input', function () { state.manualScore = manualScore.value; });
    var manualNote = document.getElementById('manual-note');
    if (manualNote) manualNote.addEventListener('input', function () { state.manualNote = manualNote.value; });
    var manualForm = document.getElementById('manual-form');
    if (manualForm) manualForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (!state.manualConfirm) { state.manualConfirm = true; render(); return; }
      state.manualSaving = true; render();
      try {
        await api('manual-score', { cycle: state.cycleId, revision: state.data.cycle.config_revision || 0, id: state.manualTaskId, assignment_revision: 0, role: state.manualRole, score: Number(state.manualScore), note: state.manualNote });
        state.manualModal = false; showToast('HR 代录成功，得分已更新'); await loadDashboard();
      } catch (err) { state.manualError = err.message; }
      finally { state.manualSaving = false; render(); }
    });
  }

  window.addEventListener('popstate', function (e) {
    var st = e && e.state;
    clearAdminModals();
    if (!state.data) {
      render();
      return;
    }
    if (st && st.app === 'admin') {
      if (st.tab) state.tab = st.tab;
      if (st.tasksView) state.tasksView = st.tasksView;
      if (st.manageTab) state.manageTab = st.manageTab;
    } else {
      applyInitialHashState();
    }
    if (!state.data.isHost && state.tab === 'host') state.tab = 'overview';
    if (state.data.canEdit === false && state.tab === 'links') state.tab = 'overview';
    render();
    if (state.tab === 'manage' && !state.manageData) loadManage();
    if (state.tab === 'tasks' && state.tasksView === 'pending' && !state.pendingData) loadPending(false);
    if (state.tab === 'links' && (!state.links || !state.links.length)) openLinksTab(true);
    if (state.tab === 'host' && !state.hostData) loadHostConsole();
  });

  window.addEventListener('pageshow', function (e) {
    if (e.persisted) {
      clearAdminModals();
      state.loading = false;
      render();
      loadDashboard(state.cycleId);
    }
  });

  applyInitialHashState();
  loadDashboard();
})();
