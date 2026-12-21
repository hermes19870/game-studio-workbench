window.GSW = window.GSW || {};

window.GSW.STAGES = [
  {
    id: 'concept',
    num: '01',
    name: '立项定界',
    en: 'Concept & Scope',
    goal: '用一句话讲清游戏卖点，确立 3 条设计支柱并锁死“绝对不做”边界，防止范围膨胀。',
    criteria: [
      { id: 'c_pitch', label: '已填写清晰的电梯简报（≥15字）', auto: p => (p.concept.pitch || '').trim().length >= 15 },
      { id: 'c_pillars', label: '已确立至少 3 条核心设计支柱', auto: p => p.concept.pillars.filter(x => x.title.trim()).length >= 3 },
      { id: 'c_antigoals', label: '已写明至少 3 条“绝对不做”清单（Anti-Goals）', auto: p => p.concept.antiGoals.filter(x => x.trim()).length >= 3 },
      { id: 'c_engine', label: '已确定引擎、目标平台与开发周期红线', auto: p => Boolean(p.concept.engine.trim() && p.concept.platform.trim() && p.concept.timeline.trim()) },
      { id: 'c_loop', label: '已梳理至少 3 个核心循环（Core Loop）节点', auto: p => p.concept.coreLoop.length >= 3 }
    ]
  },
  {
    id: 'prototype',
    num: '02',
    name: '白盒原型',
    en: 'Prototype',
    goal: '不上正式美术，只用方块/占位图跑通 30 秒核心玩法循环，验证“到底好不好玩”。',
    criteria: [
      { id: 'p_playable', label: '白盒可玩版本已跑通核心操作与胜负闭环' },
      { id: 'p_playtest', label: '已完成至少 1 次试玩测试并记录反馈日志', auto: p => p.playtests.length >= 1 },
      { id: 'p_fun_confirm', label: '核心循环手感/决策乐趣已验证成立（若不成立果断止损改向）' }
    ]
  },
  {
    id: 'gdd',
    num: '03',
    name: '设计与 GDD',
    en: 'Modular GDD',
    goal: '用模块化设计元素树替代百页死文档，补齐数值平衡初表与可配置数据规范。',
    criteria: [
      { id: 'g_cards', label: '活文档 GDD 至少包含 4 个结构化设计元素', auto: p => p.gdd.length >= 4 },
      { id: 'g_balance', label: '已建立至少 1 张核心数值平衡表', auto: p => p.balanceSheets.length >= 1 && p.balanceSheets[0].rows.length >= 2 },
      { id: 'g_tasks', label: '已将核心系统拆解为跨学科可执行任务（≥5条）', auto: p => p.tasks.length >= 5 },
      { id: 'g_data_driven', label: '已约定 JSON/CSV/配置表分离数据与逻辑，避免硬编码' }
    ]
  },
  {
    id: 'vertical_slice',
    num: '04',
    name: '垂直切片',
    en: 'Vertical Slice',
    goal: '做出 5–15 分钟终版品质切片，走通“策划→程序→美术→音频→集成”完整生产管线。',
    criteria: [
      { id: 'vs_art_bible', label: '美术风格指南（Art Bible）与 UI 规范已定稿' },
      { id: 'vs_assets', label: '资产管线已建立并至少有 2 项资产达到“已集成/终版”', auto: p => p.assets.filter(a => a.stage === 'integrated' || a.stage === 'final').length >= 2 },
      { id: 'vs_slice_done', label: '5–15 分钟垂直切片可完整体验且达到发售级质感' },
      { id: 'vs_scope_check', label: '依据切片实际耗时重新校准了剩余生产排期' }
    ]
  },
  {
    id: 'production',
    num: '05',
    name: '全量生产',
    en: 'Production',
    goal: '冻结核心大改，五学科并行量产关卡/内容/资产，同时提前上线商店页积攒愿望单。',
    criteria: [
      { id: 'pr_first_playable', label: 'First Playable（从开头到通关流程打通）已达成' },
      { id: 'pr_task_rate', label: '任务看板整体完成度达到 60% 以上', auto: p => p.tasks.length > 0 && (p.tasks.filter(t => t.status === 'done').length / p.tasks.length) >= 0.6 },
      { id: 'pr_store_live', label: '商店页（Steam / TapTap / itch.io）已上线并开启愿望单', auto: p => p.release.checklist.some(i => i.id === 'r_store' && i.done) },
      { id: 'pr_devlog', label: '已对外发布至少 1 篇开发日志（Devlog）收集社区反馈', auto: p => p.release.devlogs.length >= 1 }
    ]
  },
  {
    id: 'alpha_beta',
    num: '06',
    name: '试玩与打磨',
    en: 'Alpha / Beta / QA',
    goal: 'Feature Freeze + Content Lock：清零占位素材，外部试玩/新品节验证，清零严重 Bug。',
    criteria: [
      { id: 'ab_no_placeholder', label: 'Content Lock：白盒占位资产已清零（当前=0）', auto: p => p.assets.length > 0 && p.assets.filter(a => a.stage === 'placeholder' || a.stage === 'concept').length === 0 },
      { id: 'ab_no_blocker', label: '缺陷门禁：Blocker 与 Critical 级未关闭 Bug 为 0', auto: p => p.bugs.filter(b => b.status !== 'closed' && (b.severity === 'blocker' || b.severity === 'critical')).length === 0 },
      { id: 'ab_ext_playtest', label: '已完成外部/公开试玩测试（如 Demo 或 Steam Playtest）', auto: p => p.playtests.length >= 2 },
      { id: 'ab_perf', label: '目标低配硬件帧率稳定，手柄/键位与本地化自检通过' }
    ]
  },
  {
    id: 'release',
    num: '07',
    name: '发行与运营',
    en: 'Gold & LiveOps',
    goal: 'Master Build 过审上架，宣发与评测 Key 分发到位，准备好首日补丁与社区反馈闭环。',
    criteria: [
      { id: 'rel_master', label: 'Master Build 通过平台认证（成就/云存档/合规）' },
      { id: 'rel_checklist', label: '宣发与发行清单完成度 ≥ 80%', auto: p => p.release.checklist.length > 0 && (p.release.checklist.filter(i => i.done).length / p.release.checklist.length) >= 0.8 },
      { id: 'rel_day1', label: '已准备首日补丁预案与玩家崩溃/反馈收集渠道' }
    ]
  }
];

window.GSW.DISCIPLINES = [
  { id: 'design', name: '策划', tag: 'tag-accent' },
  { id: 'code', name: '程序', tag: 'tag-cyan' },
  { id: 'art', name: '美术', tag: 'tag-violet' },
  { id: 'audio', name: '音频', tag: 'tag-amber' },
  { id: 'qa', name: '测试', tag: 'tag-emerald' }
];

window.GSW.TASK_STATUSES = [
  { id: 'backlog', name: '待办池' },
  { id: 'sprint', name: '本迭代' },
  { id: 'in_progress', name: '制作中' },
  { id: 'review', name: '验收中' },
  { id: 'done', name: '已完成' }
];

window.GSW.GDD_CATEGORIES = [
  { id: 'core', name: '核心玩法' },
  { id: 'systems', name: '系统机制' },
  { id: 'entities', name: '角色与敌人' },
  { id: 'world', name: '关卡与世界' },
  { id: 'narrative', name: '叙事与 UI' },
  { id: 'tech', name: '技术与配置' }
];

window.GSW.ASSET_CATEGORIES = [
  { id: 'character', name: '角色/动画' },
  { id: 'env', name: '场景/地图' },
  { id: 'ui', name: 'UI/图标' },
  { id: 'vfx', name: '特效 VFX' },
  { id: 'bgm', name: '音乐 BGM' },
  { id: 'sfx', name: '音效 SFX' },
  { id: 'l10n', name: '文案/本地化' }
];

window.GSW.ASSET_STAGES = [
  { id: 'concept', name: '概念设计', tag: 'tag' },
  { id: 'placeholder', name: '白盒占位', tag: 'tag-amber' },
  { id: 'wip', name: '正式制作中', tag: 'tag-cyan' },
  { id: 'integrated', name: '已集成进引擎', tag: 'tag-accent' },
  { id: 'final', name: '终版锁定', tag: 'tag-emerald' }
];

window.GSW.BUG_SEVERITIES = [
  { id: 'blocker', name: 'Blocker 阻断', tag: 'tag-rose' },
  { id: 'critical', name: 'Critical 严重', tag: 'tag-amber' },
  { id: 'major', name: 'Major 一般', tag: 'tag-cyan' },
  { id: 'minor', name: 'Minor 轻微', tag: 'tag' }
];

function uid(prefix) {
  return prefix + '_' + Math.random().toString(36).slice(2, 9);
}

window.GSW.uid = uid;

function defaultReleaseChecklist() {
  return [
    { id: 'r_store', category: '商店页', label: '创建 Steam / TapTap / itch.io 商店页并公开上线', done: false },
    { id: 'r_capsule', category: '商店页', label: '准备高清主视觉 Capsule 封面图（非截图拼接）与 5+ 实机截图', done: false },
    { id: 'r_trailer', category: '宣发', label: '剪辑 45–60 秒实机玩法预告片（前 5 秒直接展示核心玩法）', done: false },
    { id: 'r_demo', category: '试玩', label: '打包 15–30 分钟可玩 Demo 并报名新品节（Steam Next Fest）', done: false },
    { id: 'r_presskit', category: '宣发', label: '整理 PressKit（Logo/GIF/简介/评测 Key 分发名单）', done: false },
    { id: 'r_l10n', category: '合规', label: '完成中/英等多语言文本校对与字体溢出排查', done: false },
    { id: 'r_cloud', category: '技术', label: '接入云存档、基础成就与崩溃日志上报', done: false },
    { id: 'r_compliance', category: '合规', label: '确认分级问卷、收款税务信息与隐私条款', done: false }
  ];
}

window.GSW.createProjectFromTemplate = function createProjectFromTemplate(templateId, customName) {
  const now = new Date().toISOString();
  const base = {
    id: uid('proj'),
    name: customName || '未命名独立游戏',
    genre: '独立游戏',
    templateId: templateId || 'blank',
    createdAt: now,
    updatedAt: now,
    currentStage: 'concept',
    gateChecks: {},
    concept: {
      pitch: '',
      audience: '',
      engine: 'Godot 4',
      platform: 'PC (Steam)',
      timeline: '6 个月（MVP 垂直切片 2 个月）',
      budget: '个人/微型团队低成本自研',
      pillars: [
        { id: uid('pil'), title: '', desc: '' },
        { id: uid('pil'), title: '', desc: '' },
        { id: uid('pil'), title: '', desc: '' }
      ],
      antiGoals: [
        '不做多人联机与实时服务器同步（专注单人体验）',
        '不做开放世界大地图（采用紧凑关卡/房间制）',
        '首发不做工坊/Mod 编辑器（留待 1.1 后评估）'
      ],
      coreLoop: [
        { id: uid('lp'), title: '探索/遭遇', desc: '进入场景发现目标或威胁' },
        { id: uid('lp'), title: '操作/决策', desc: '使用核心机制应对挑战' },
        { id: uid('lp'), title: '即时反馈', desc: '打击感、视听与局内战利品' },
        { id: uid('lp'), title: '构筑/成长', desc: '强化能力并进入下一轮循环' }
      ]
    },
    gdd: [],
    tasks: [],
    assets: [],
    balanceSheets: [
      {
        id: uid('bs'),
        name: '核心数值表',
        columns: ['名称', '类别', '基础数值', '成长系数', '备注'],
        rows: [
          ['示例条目 A', '基础', '100', '1.15', '待校准'],
          ['示例条目 B', '进阶', '180', '1.25', '待校准']
        ]
      }
    ],
    playtests: [],
    bugs: [],
    release: {
      targetDate: '',
      wishlistTarget: 5000,
      wishlistCurrent: 0,
      storeUrl: '',
      checklist: defaultReleaseChecklist(),
      devlogs: []
    }
  };

  if (templateId === 'roguelike') {
    const g1 = uid('gdd'), g2 = uid('gdd'), g3 = uid('gdd'), g4 = uid('gdd');
    base.name = customName || '余烬地牢：回响（示例·肉鸽动作）';
    base.genre = '2D 俯视角动作肉鸽';
    base.currentStage = 'vertical_slice';
    base.gateChecks = {
      p_playable: true, p_fun_confirm: true, g_data_driven: true, vs_art_bible: true
    };
    base.concept = {
      pitch: '一款 15 分钟一局的快节奏 2D 俯视角动作肉鸽：玩家用“余烬弹反”把敌人弹幕转化为近战附魔，在不断坍塌的钟楼地牢中杀出血路。',
      audience: '喜爱《Hades》《挺进地牢》的硬核与轻度动作肉鸽玩家（PC / Steam Deck）。',
      engine: 'Godot 4.3 (GDScript)',
      platform: 'PC (Steam) + Steam Deck',
      timeline: '8 个月（切片 2 个月 + 生产 4 个月 + 打磨 2 个月）',
      budget: '单人全栈 + 音频/封面外包（预算 2 万元内）',
      pillars: [
        { id: uid('pil'), title: '以攻代守的弹反爽感', desc: '精准格挡不是躲避，而是抢夺敌人弹药并触发顿帧与爆发反击。' },
        { id: uid('pil'), title: '短局高密度构筑', desc: '单局 15 分钟内完成 2 次核心流派质变，拒绝冗长刷图。' },
        { id: uid('pil'), title: '高可读性像素战场', desc: '背景低饱和、弹幕高对比，任何时刻 0.2 秒内看清危险来源。' }
      ],
      antiGoals: [
        '绝对不做联机合作与 PVP 排行榜',
        '绝对不做超过 3 种主角武器（把 3 把武器做到极致差异化）',
        '绝对不做长篇过场剧情演出（用碎片道具描述讲世界观）'
      ],
      coreLoop: [
        { id: uid('lp'), title: '进入钟楼房间', desc: '观察敌人组合与地形陷阱，规划走位路线' },
        { id: uid('lp'), title: '弹反吸能连击', desc: '精准弹反弹幕充能，触发顿帧与爆发反打' },
        { id: uid('lp'), title: '三选一余烬祝福', desc: '清房获得遗物/附魔，形成流派协同' },
        { id: uid('lp'), title: '挑战层主与局外解锁', desc: '击败 Boss 或带回余烬解锁新遗物池' }
      ]
    };
    base.gdd = [
      { id: g1, category: 'core', status: 'locked', title: '余烬弹反与顿帧手感规范', tags: ['核心机制', '战斗'], content: '## 判定窗口\n- 完美弹反：按下后 140ms 内命中弹幕/近战判定框。\n- 反馈：Hitstop 顿帧 65ms + 屏幕微震 4px + 清脆金属鸣音。\n- 奖励：立即返还 100% 冲刺冷却，并为下次斩击附加 180% 火焰溅射。' },
      { id: g2, category: 'systems', status: 'wip', title: '三流派构筑与词条协同', tags: ['肉鸽', '构筑'], content: '## 核心流派\n1. **灼烧引爆流**：叠层后弹反一次性引爆。\n2. **雷链弹射流**：反弹弹幕在敌人间 3 次链式弹跳。\n3. **时停残影流**：完美闪避/弹反留下 1.5s 延迟斩击残影。' },
      { id: g3, category: 'entities', status: 'wip', title: '第一层敌人生态与 Boss（发条守墓人）', tags: ['敌人', 'AI'], content: '## 小怪（4种）\n- 齿轮杂兵（近战突刺，教玩家基础格挡）\n- 提灯射手（慢速红球，教玩家弹反弹幕）\n- 撞钟力士（范围冲击波，逼迫位移）\n- 维修工蜂（给友军上护盾，优先集火目标）' },
      { id: g4, category: 'tech', status: 'locked', title: 'JSON 配置驱动与伤害管线架构', tags: ['架构', '数据驱动'], content: '## 数据分离\n- 所有武器、敌人、词条参数放在 `data/*.json`，禁止写死在脚本内。\n- 伤害管线采用 Modifier 链：`基础伤害 → 加法词条 → 乘法词条 → 暴击 → 减伤`。' }
    ];
    base.tasks = [
      { id: uid('t'), title: '实现完美弹反判定盒与 65ms 顿帧手感', discipline: 'code', status: 'done', priority: 'high', stage: 'prototype', gddId: g1, estimate: '8h' },
      { id: uid('t'), title: '配置第一层 12 张战斗房间白盒模板', discipline: 'design', status: 'done', priority: 'high', stage: 'vertical_slice', gddId: g3, estimate: '6h' },
      { id: uid('t'), title: '主角 8 方向待机/冲刺/弹反像素帧动画', discipline: 'art', status: 'in_progress', priority: 'high', stage: 'vertical_slice', gddId: g1, estimate: '12h' },
      { id: uid('t'), title: '设计金属弹反、火焰引爆与受击 10 组核心 SFX', discipline: 'audio', status: 'sprint', priority: 'medium', stage: 'vertical_slice', gddId: g1, estimate: '5h' },
      { id: uid('t'), title: '搭建 JSON 词条表热重载与数值测试靶场', discipline: 'code', status: 'review', priority: 'medium', stage: 'gdd', gddId: g4, estimate: '4h' },
      { id: uid('t'), title: '录制 30 秒垂直切片 GIF 筹备首篇 Devlog', discipline: 'qa', status: 'backlog', priority: 'low', stage: 'vertical_slice', gddId: '', estimate: '3h' }
    ];
    base.assets = [
      { id: uid('a'), name: '主角像素精灵表（待机/移动/攻击/弹反）', category: 'character', stage: 'integrated', owner: '主美', notes: '32x32 规格，待补受击闪白帧' },
      { id: uid('a'), name: '第一层钟楼地砖与墙壁 TileSet', category: 'env', stage: 'final', owner: '主美', notes: '低饱和灰蓝基调已锁定' },
      { id: uid('a'), name: '提灯射手与发条守墓人 Boss 动画', category: 'character', stage: 'placeholder', owner: '主美', notes: '目前为红蓝方块占位' },
      { id: uid('a'), name: '完美弹反金属鸣音 + 顿帧低频冲击', category: 'sfx', stage: 'final', owner: '音频', notes: '已做 3 组音高随机变体' },
      { id: uid('a'), name: '第一层战斗循环 BGM（工业弦乐）', category: 'bgm', stage: 'wip', owner: '音频', notes: '128 BPM 无缝循环版本制作中' },
      { id: uid('a'), name: '战斗 HUD（血条/余烬槽/遗物图标）', category: 'ui', stage: 'integrated', owner: '策划/UI', notes: '已适配 16:9 与 Steam Deck' }
    ];
    base.balanceSheets = [
      {
        id: uid('bs'),
        name: '武器与弹反数值表',
        columns: ['武器名称', '基础伤害', '攻速(次/秒)', 'DPS', '弹反倍率', '定位'],
        rows: [
          ['余烬短剑', '18', '2.4', '43.2', '1.8', '高频敏捷'],
          ['钟锤大斧', '48', '0.9', '43.2', '2.4', '重击破盾'],
          ['链锯长矛', '28', '1.5', '42.0', '2.0', '中距离拉扯']
        ]
      },
      {
        id: uid('bs'),
        name: '第一层敌人数值表',
        columns: ['敌人名称', '生命值', '单次伤害', '弹速(px/s)', '掉落余烬'],
        rows: [
          ['齿轮杂兵', '60', '10', '0', '5'],
          ['提灯射手', '45', '12', '220', '7'],
          ['撞钟力士', '140', '20', '0', '14'],
          ['发条守墓人(Boss)', '950', '25', '260', '100']
        ]
      }
    ];
    base.playtests = [
      {
        id: uid('pt'),
        date: '2026-12-10',
        version: 'v0.2-whitebox',
        testers: '内部 + 3 位独立游戏群友',
        highlights: '弹反成功时的 65ms 顿帧和反打爆发获得一致好评，平均复玩 4 局。',
        painPoints: '提灯射手红色子弹在暗红地砖上不够明显；新手第一局不知道弹反能刷新冲刺。',
        actions: '地砖整体降饱和改灰蓝；加入首房强制教学弹幕提示。'
      }
    ];
    base.bugs = [
      { id: uid('bug'), title: '连续弹反 2 颗重叠弹幕时冲刺冷却偶发不重置', severity: 'critical', status: 'fixing', version: 'v0.3-vs', steps: '站在两只提灯射手正中同时按下格挡键。' },
      { id: uid('bug'), title: '分辨率切到 1280x800 时遗物悬浮提示超出右边界', severity: 'minor', status: 'open', version: 'v0.3-vs', steps: 'Steam Deck 分辨率下悬停最右侧遗物图标。' }
    ];
    base.release.devlogs = [
      { id: uid('dl'), date: '2026-12-15', channel: '机核 / 小黑盒 / Reddit', title: 'Devlog #1：我是如何把 65ms 顿帧调到让人上瘾的', link: '' }
    ];
  } else if (templateId === 'rpg') {
    const g1 = uid('gdd'), g2 = uid('gdd'), g3 = uid('gdd');
    base.name = customName || '星砂商旅（示例·RPG探索）';
    base.genre = '2.5D 俯视角商贸探索 RPG';
    base.currentStage = 'gdd';
    base.gateChecks = { p_playable: true, p_fun_confirm: true };
    base.concept = {
      pitch: '一款在沙漠浮空群岛间驾驶风帆商船的轻量化 RPG：低买高卖、招募性格各异的船员，在风暴与盗匪中揭开古代星图之谜。',
      audience: '喜欢《大航海时代》《渔帆暗涌》《八方旅人》的慢节奏探索与经营玩家。',
      engine: 'Unity 6 (C#)',
      platform: 'PC (Steam)',
      timeline: '12 个月（垂直切片 3 个月）',
      budget: '2–3 人小团队',
      pillars: [
        { id: uid('pil'), title: '高回报的航线博弈', desc: '安全航线利润微薄，穿越沙暴捷径可能一夜暴富或损毁货舱。' },
        { id: uid('pil'), title: '有血肉的船员羁绊', desc: '每位船员既是数值加成也是支线任务触发器。' },
        { id: uid('pil'), title: '克制的轻数值成长', desc: '无繁琐刷级，靠商船改装与情报差破局。' }
      ],
      antiGoals: [
        '不做复杂动作即时战斗（采用简洁回合/半即时炮击指令）',
        '不做超过 8 座港口城市（确保每座城市有独特特产与事件）',
        '不做实时多人拍卖行'
      ],
      coreLoop: [
        { id: uid('lp'), title: '港口采购与打听情报', desc: '低价囤货并收集风暴与行情传闻' },
        { id: uid('lp'), title: '航行与随机事件', desc: '消耗补给穿越沙海，应对风暴/遇敌' },
        { id: uid('lp'), title: '高价交割与任务结算', desc: '赚取星币并触发港口声望事件' },
        { id: uid('lp'), title: '改装商船与招募船员', desc: '扩大货舱与航程，解锁更远危险岛屿' }
      ]
    };
    base.gdd = [
      { id: g1, category: 'systems', status: 'locked', title: '动态物价与供需波动模型', tags: ['经济', '核心'], content: '每个港口拥有特产（0.6x基准价）、紧缺品（1.5x基准价）及每周随机事件扰动。' },
      { id: g2, category: 'world', status: 'wip', title: '8 座浮空港口分布与航线危险度', tags: ['地图', '关卡'], content: '划分为内环安全区（3港）、中环沙暴区（3港）、外环遗迹区（2港）。' },
      { id: g3, category: 'entities', status: 'wip', title: '核心 6 位可招募船员设定', tags: ['角色', '叙事'], content: '航海士、火炮手、机械师、翻译官、厨师、星象学者，各带 1 个主动技能与 1 条个人任务线。' }
    ];
    base.tasks = [
      { id: uid('t'), title: '搭建港口买卖与价格波动模拟脚本', discipline: 'code', status: 'done', priority: 'high', stage: 'prototype', gddId: g1, estimate: '10h' },
      { id: uid('t'), title: '梳理 8 座港口 24 种商品基准价格表', discipline: 'design', status: 'in_progress', priority: 'high', stage: 'gdd', gddId: g1, estimate: '6h' },
      { id: uid('t'), title: '绘制风帆商船与沙海波浪概念图', discipline: 'art', status: 'sprint', priority: 'medium', stage: 'vertical_slice', gddId: g2, estimate: '14h' }
    ];
    base.assets = [
      { id: uid('a'), name: '主角风帆商船 3D 低模与材质', category: 'character', stage: 'placeholder', owner: '美术', notes: '白盒木块测试航行物理中' },
      { id: uid('a'), name: '港口交易界面 UI 原型', category: 'ui', stage: 'wip', owner: 'UI', notes: '突出涨跌箭头与利润预估' }
    ];
    base.balanceSheets = [
      {
        id: uid('bs'),
        name: '核心商品基准价表',
        columns: ['商品', '占地格数', '产区买价', '销区卖价', '单格净利润'],
        rows: [
          ['赤铁矿', '2', '40', '85', '22.5'],
          ['星砂香料', '1', '120', '210', '90'],
          ['古代发条', '1', '260', '440', '180']
        ]
      }
    ];
  } else if (templateId === 'avg') {
    const g1 = uid('gdd'), g2 = uid('gdd'), g3 = uid('gdd');
    base.name = customName || '雨夜来电（示例·悬疑 AVG）';
    base.genre = '剧情向悬疑互动小说 / AVG';
    base.currentStage = 'gdd';
    base.gateChecks = { p_playable: true, p_fun_confirm: true };
    base.concept = {
      pitch: '一款 3 小时流程的密室悬疑文字冒险：你在深夜值班室接到 7 通来自不同时间线的求救电话，每次追问与隐瞒都将改写黎明前的真相。',
      audience: '喜爱《逆转裁判》《428：被封锁的涩谷》《黑相集》叙事推理玩家。',
      engine: "Ren'Py 8 / Godot Dialogic",
      platform: 'PC (Steam) + 移动端',
      timeline: '4 个月（单人剧本+程序，立绘与配音外包）',
      budget: '3 万元内（重点投入立绘 CG 与配音）',
      pillars: [
        { id: uid('pil'), title: '强紧迫感的通话质询', desc: '玩家不是被动点下一句，而是通过指证通话录音矛盾推动真相。' },
        { id: uid('pil'), title: '有意义的紧凑分支', desc: '全篇 5 万字精炼剧本、4 个差异化结局，拒绝灌水选项。' },
        { id: uid('pil'), title: '电影感雨夜声景', desc: '电话电流声、雨滴与心跳音效营造极致沉浸。' }
      ],
      antiGoals: [
        '不做养成数值刷好感小游戏',
        '不做超过 5 位主要出场角色（控制立绘与配音成本）',
        '不做全篇 Live2D 动态（关键 CG 用微动效即可）'
      ],
      coreLoop: [
        { id: uid('lp'), title: '接听异常来电', desc: '记录证词与时间线异常点' },
        { id: uid('lp'), title: '比对录音与档案', desc: '在桌面翻查通话记录寻找矛盾' },
        { id: uid('lp'), title: '关键质询与抉择', desc: '出示证据或选择隐瞒，改变信任值' },
        { id: uid('lp'), title: '解锁新时间线分支', desc: '拼合完整真相并导向对应结局' }
      ]
    };
    base.gdd = [
      { id: g1, category: 'narrative', status: 'locked', title: '全篇 7 通电话时间线与 4 结局总纲', tags: ['剧本', '分支'], content: '采用“收束式钻石结构”：第 1–3 通建立疑团，第 4–5 通分支分歧，第 6–7 通依据证据完备度决定 4 种结局。' },
      { id: g2, category: 'core', status: 'wip', title: '录音比对与矛盾指证交互', tags: ['核心玩法', 'UI'], content: '玩家点击对话历史中的高亮词句，拖拽或绑定到档案条目触发质询演出。' },
      { id: g3, category: 'entities', status: 'wip', title: '5 位主要角色立绘差分与声线表', tags: ['角色', '美术', '配音'], content: '每位角色标准 6 种表情差分（平静/紧张/撒谎/震惊/崩溃/微笑），严格控量。' }
    ];
    base.tasks = [
      { id: uid('t'), title: '完成第 1–2 通电话可玩白盒剧本与指证演示', discipline: 'design', status: 'done', priority: 'high', stage: 'prototype', gddId: g1, estimate: '12h' },
      { id: uid('t'), title: '实现录音回放条与证词高亮指证组件', discipline: 'code', status: 'in_progress', priority: 'high', stage: 'vertical_slice', gddId: g2, estimate: '8h' },
      { id: uid('t'), title: '发包 5 位主角半身立绘 + 6 表情差分', discipline: 'art', status: 'sprint', priority: 'high', stage: 'production', gddId: g3, estimate: '20h' }
    ];
    base.assets = [
      { id: uid('a'), name: '主角与关键证人立绘（5人 × 6表情）', category: 'character', stage: 'wip', owner: '外包画师', notes: '线稿已确认，上色中' },
      { id: uid('a'), name: '深夜值班室背景（晴/暴雨/停电3版）', category: 'env', stage: 'integrated', owner: '外包画师', notes: '已导入引擎并挂雨滴滤镜' },
      { id: uid('a'), name: '电话拨号/忙音/电流杂音/窗外暴雨声景', category: 'sfx', stage: 'final', owner: '音频', notes: '沉浸氛围已验收' }
    ];
    base.balanceSheets = [
      {
        id: uid('bs'),
        name: '章节字数与分支资产预算表',
        columns: ['章节', '目标字数', '出场角色数', 'CG张数', '关键分支数'],
        rows: [
          ['序章：第一通来电', '6000', '2', '1', '2'],
          ['中章：失真录音', '22000', '5', '4', '6'],
          ['终章：黎明之前', '20000', '5', '4', '4']
        ]
      }
    ];
  }

  return base;
};
