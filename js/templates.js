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
  } else if (templateId === 'wechat_iaa') {
    base.name = customName || '新微信小游戏项目';
    base.genre = '纯单机 IAA 微信小游戏';
    base.packageLimitMB = 2.0;
    base.concept.engine = 'HTML5 Canvas / 微信小游戏';
    base.concept.platform = '微信小游戏（纯单机 IAA · 无需版号）';
    base.concept.timeline = '4–6 周（白盒 1 周 + 切片 2 周 + 调优提审 2 周）';
    base.iaaPlacements = [
      { id: uid('iaa'), name: '核心激励视频位', trigger: '卡关或奖励翻倍时', effect: '恢复体力/道具破局/奖励×2', note: '待结合原型调优' }
    ];
    base.release.checklist = wechatReleaseChecklist(2.0);
  }

  return base;
};

function wechatReleaseChecklist(limitMB) {
  return [
    { id: 'r_store', category: '主体与类目', label: '完成微信小游戏主体注册与游戏类目审核（纯单机 IAA 无需版号）', done: false },
    { id: 'r_pkg', category: '首包红线', label: `首包体积压测达标（严格 ≤ ${limitMB} MB，静态资源压缩/分包就绪）`, done: false },
    { id: 'r_iaa', category: '流量主 IAA', label: '开通微信流量主并完成激励视频广告位（RewardedVideoAd）真机联调', done: false },
    { id: 'r_haptics', category: '手感兼容', label: 'wx.vibrateShort 震动反馈与 WebAudio/音频池真机兼容验收', done: false },
    { id: 'r_hook30', category: '宣发买量', label: '录制 30 秒前钩子实机短视频（适合朋友圈/短视频买量与分享卡片）', done: false },
    { id: 'r_copyright', category: '合规自审', label: '备齐软著 / 著作权自审材料、防沉迷与适龄提示配置', done: false },
    { id: 'r_perf', category: '真机验收', label: '微信开发者工具真机预览、内存泄漏与低端安卓机 60fps 核验', done: false }
  ];
}

window.GSW.createWechatPortfolioProjects = function createWechatPortfolioProjects() {
  const now = new Date().toISOString();

  // 1. 拆解强迫症（Untangle）
  const uG1 = uid('gdd'), uG2 = uid('gdd'), uG3 = uid('gdd'), uG4 = uid('gdd');
  const untangle = {
    id: 'proj_wx_untangle',
    name: '拆解强迫症（Untangle）',
    genre: '纯单机 IAA 轻度解谜（微信小游戏）',
    templateId: 'wechat_iaa',
    coverImage: 'assets/cover-untangle.jpg',
    prototypeUrl: 'prototypes/untangle_demo.html',
    packageLimitMB: 1.0,
    hook30s: '开局桌面中央就是一团真正“过底穿插”的立体乱麻——6 根高质感数码线在 14 个圆形穿线孔间互锁缠绕，拖拽插头移入空孔逐步解开交叉，每当一根线达到 0 交叉便自动丝滑抽离，在步数限制与固定端锁定的双重压力下引爆强力剪刀与续命广告转化！',
    createdAt: now,
    updatedAt: now,
    currentStage: 'prototype',
    gateChecks: { p_playable: true },
    concept: {
      pitch: '一款主打“真实过底穿插解结”的物理绳索减压微信小游戏：6 根高设计感外设线通过 Verlet 物理绳索与逐交叉点过底穿插渲染揉成一团乱麻，玩家需在步数限制内拖拽插头到空孔解开交叉，实现 0 交叉自动丝滑抽离。',
      audience: '微信小游戏轻度解压/强迫症整理/地铁碎片时间用户（无需版号纯单机 IAA）。',
      engine: '原生 HTML5 Canvas 矢量绘制 / 微信小游戏适配器',
      platform: '微信小游戏（纯单机 IAA · 首包 < 1MB）',
      timeline: '4 周（白盒已跑通 → 算法打磨 1 周 → 微信接入与调优 2 周）',
      budget: '单人全栈零美术外包（全 Canvas 矢量 + WebAudio 合成音效）',
      pillars: [
        { id: uid('pil'), title: '真实逐交叉点“过底穿插”缠绕', desc: 'Verlet 物理绳索 + 三遍渲染逐交叉点阴影，同根线此穿彼压，告别呆板堆叠。' },
        { id: uid('pil'), title: '拖拽插头解结 + 0 交叉自动抽离', desc: '拖动未锁定插头移入空孔解开交叉，交叉归零瞬间自动丝滑抽离并释放双孔。' },
        { id: uid('pil'), title: '步数限制 + 逆向打乱 100% 可解', desc: '固定端锁定制造策略深度，逆向合法移动打乱保证 100% 有解且首包 < 1MB。' }
      ],
      antiGoals: [
        '不做重度内购与版号依赖系统（坚持纯单机 IAA 变现）',
        '不引入 3D 模型或大型 PNG 贴图（防止首包突破 1MB）',
        '不做实时多人对战或复杂社交排行榜'
      ],
      coreLoop: [
        { id: uid('lp'), title: '观察最外层线条', desc: '扫视米白底色上的糖果色数据线层级与插头箭头' },
        { id: uid('lp'), title: '点击丝滑抽出', desc: '无阻挡则沿箭头飞出 + 微震；被压住则原地颤抖扣 1 滴血' },
        { id: uid('lp'), title: '残局道具破局', desc: '末尾互锁卡关时触发强力剪刀/提示/复活激励视频' },
        { id: uid('lp'), title: '爽快清屏晋级', desc: '全线清空解压通关，进入下一难度梯度的网格' }
      ]
    },
    iaaPlacements: [
      { id: 'iaa_u1', name: '强力剪刀（核心变现）', trigger: '底栏常驻道具，随时可点', effect: '直接剪断任意 1 根挡路的线', note: '第 2 关末尾 4 根互锁处转化率最高' },
      { id: 'iaa_u2', name: '满血复活', trigger: '3 滴血耗尽失败弹窗', effect: '恢复 3 滴血继续当前残局', note: '保留已抽出进度，利用沉没成本转化' },
      { id: 'iaa_u3', name: '高亮提示', trigger: '底栏提示按钮 / 连续犹豫 10 秒', effect: '高亮闪烁当前可安全抽出的 1 根线', note: '辅助轻度用户度过视觉盲区' }
    ],
    gdd: [
      { id: uG1, category: 'core', status: 'locked', title: '真实过底穿插乱麻与 6 根高设计感外设线', tags: ['IAA', '物理绳索', 'NanoBanana'], content: '## 真正缠绕而非简单堆叠\n- 采用 **Verlet 物理绳索（26 节点）** + **三遍渲染逐交叉点过底穿插**（同一根线在不同交叉点交替处于上方或下方，带局部接触投影）。\n- 6 根辨识度极高的真实外设线：珊瑚红白编织鼠标线、薄荷绿白 Type-C（带绿灯）、鹅黄螺旋航插键盘线、晴空蓝白 3.5mm 耳机、薰衣草紫扁平双磁环电源线、亮橘伞绳快充线。' },
      { id: uG2, category: 'tech', status: 'locked', title: '逆向合法打乱算法与 0 交叉自动抽离机制', tags: ['算法', '100%有解'], content: '## 生成与解结判定\n1. 在 14 个圆形穿线孔上放置 6 根无交叉弦与 2 个空孔，锁定 1~3 个外设端。\n2. 仅移动未锁定插头到空孔进行逆向打乱，确保开局 ≥ 11 处交叉且无白给免费线，同时保证 100% 可解。\n3. 玩家拖拽插头移入空孔后，一旦某根线拓扑交叉数为 0，立即触发薄荷绿高亮与蛇形丝滑抽离。' },
      { id: uG3, category: 'systems', status: 'wip', title: '3 滴血容错与错误颤抖反馈', tags: ['规则', '反馈'], content: '每关 3 滴血。点击被其他线压住/挡住的线时，该线原地弹回颤抖并扣 1 滴血；3 滴血归零后弹出「满血复活」激励视频弹窗。' },
      { id: uG4, category: 'systems', status: 'locked', title: 'IAA 激励视频三大卡点规范', tags: ['变现', 'IAA'], content: '1. **满血复活**：失败时恢复 3 滴血续关。\n2. **强力剪刀**：底栏常驻，直接剪断任意 1 根挡路线（核心变现）。\n3. **高亮提示**：闪烁提示 1 根当前安全可抽出的线。' }
    ],
    tasks: [
      { id: uid('t'), title: '完成原生 Canvas 逆向生成白盒 Demo (untangle_demo.html)', discipline: 'code', status: 'done', priority: 'high', stage: 'prototype', gddId: uG2, estimate: '8h' },
      { id: uid('t'), title: '调优第 2 关 18 根线末尾 4 根互锁视觉盲区分布', discipline: 'design', status: 'in_progress', priority: 'high', stage: 'prototype', gddId: uG1, estimate: '4h' },
      { id: uid('t'), title: '接入 wx.vibrateShort 与微信小游戏激励视频广告位', discipline: 'code', status: 'sprint', priority: 'high', stage: 'vertical_slice', gddId: uG4, estimate: '6h' },
      { id: uid('t'), title: '优化插头方向箭头高对比描边与抽出粒子拖尾', discipline: 'art', status: 'sprint', priority: 'medium', stage: 'vertical_slice', gddId: uG1, estimate: '4h' },
      { id: uid('t'), title: '真机测试 10~20 关连续游玩内存与首包体积 (< 1MB)', discipline: 'qa', status: 'backlog', priority: 'medium', stage: 'alpha_beta', gddId: '', estimate: '3h' }
    ],
    assets: [
      { id: uid('a'), name: 'Verlet 物理绳索 + 逐交叉点过底穿插渲染器', category: 'ui', stage: 'integrated', owner: '程序/Canvas', notes: '6 根外设线真实穿插、拖拽磁吸与 0 交叉蛇形抽离' },
      { id: uid('a'), name: '清脆抽出“咻”音效 & 阻塞闷响音效 (WebAudio)', category: 'sfx', stage: 'integrated', owner: '程序/音频', notes: '纯 WebAudio 合成，0KB 资源体积' },
      { id: uid('a'), name: 'wx.vibrateShort 短震动反馈封装', category: 'sfx', stage: 'placeholder', owner: '程序', notes: '待真机测试安卓/iOS 震动强度' },
      { id: uid('a'), name: 'Nano Banana “一团乱麻”主视觉封面', category: 'ui', stage: 'final', owner: 'AI/设计', notes: '已重新生成 cover-untangle.jpg（6 根外设线立体纠缠）' }
    ],
    balanceSheets: [
      {
        id: uid('bs'),
        name: '关卡难度与网格梯度表',
        columns: ['关卡', '网格大小', '总线条数', '生命值', '预期卡点与广告触发'],
        rows: [
          ['第 1 关 (教学)', '6×6', '4', '3', '无死锁，10秒爽过建立解压认知'],
          ['第 2 关 (核心钩子)', '8×8', '18', '3', '末尾 4 根视觉互锁，触发剪刀/提示'],
          ['第 3–5 关', '9×9', '24', '3', '中段交叉增多，复活+剪刀高频转化'],
          ['第 6–10 关', '10×10', '32', '3', '高密度挑战，强力剪刀核心变现区']
        ]
      }
    ],
    playtests: [
      {
        id: uid('pt'),
        date: '2026-12-21',
        version: 'untangle_demo.html',
        testers: '内部白盒实测',
        highlights: '第 1 关 4 根线秒过极度解压，WebAudio 抽出音色清脆爽快。',
        painPoints: '部分密集折线交汇处方向箭头在窄屏上略小，第 2 关有时随机度偏简单。',
        actions: '增大插头箭头比例，确保第 2 关末尾 4 根稳定形成交错视觉盲区。'
      }
    ],
    bugs: [],
    release: {
      targetDate: '',
      wishlistTarget: 10000,
      wishlistCurrent: 0,
      storeUrl: '',
      checklist: wechatReleaseChecklist(1.0),
      devlogs: []
    }
  };

  // 2. 深夜开蚝王（Oyster King）
  const oG1 = uid('gdd'), oG2 = uid('gdd'), oG3 = uid('gdd'), oG4 = uid('gdd');
  const oyster = {
    id: 'proj_wx_oyster',
    name: '深夜开蚝王（Oyster King）',
    genre: '纯单机 IAA 模拟博弈（微信小游戏）',
    templateId: 'wechat_iaa',
    coverImage: 'assets/cover-oyster.jpg',
    prototypeUrl: 'prototypes/oyster_king.html',
    packageLimitMB: 3.5,
    hook30s: '开局白送 1 只“发金光的保底蚝”，手指刮除泥沙外壳 3 秒露出极品黑珍珠，NPC 买家出价从 ￥50 狂飙到 ￥8,800，瞬间建立暴富爽感。',
    createdAt: now,
    updatedAt: now,
    currentStage: 'prototype',
    gateChecks: { p_playable: true },
    concept: {
      pitch: '夜市海鲜摊开生蚝赌珍珠的模拟博弈微信小游戏：用 Canvas 刮刮乐逐笔擦除泥沙外壳，伴随实时动态报价飙升，在“见好就收”与“继续刮赌极品珠”间体验一刀天堂、一刀地狱的极致刺激。',
      audience: '喜爱开盲盒、赌石、夜市模拟经营与短视频猎奇解压玩法的泛用户。',
      engine: '原生 HTML5 Canvas (`destination-out`) / 微信小游戏',
      platform: '微信小游戏（纯单机 IAA · 首包 < 3.5MB）',
      timeline: '5 周（白盒已跑通 → 30 张生蚝 WebP 资产 1 周 → 音效与流量主 2 周）',
      budget: '单人开发 + AI 批量生图压缩 WebP（极低成本）',
      pillars: [
        { id: uid('pil'), title: '一刀天堂一刀地狱', desc: '每次抬手实时跳动报价，刮出极品飙升、刮出裂纹瞬间暴跌 0.2x。' },
        { id: uid('pil'), title: '指尖物理擦除手感', desc: '真刮刮乐蒙版露出过程，让玩家自己亲手“揭晓宝藏”。' },
        { id: uid('pil'), title: '天生短视频传播张力', desc: '报价数字跳动 + 碎裂/暴富音效 + 神秘土豪翻倍，极易出爆款切片。' }
      ],
      antiGoals: [
        '不做真实现金交易或违规抽奖（全部为游戏内虚拟夜市金币）',
        '不做复杂海鲜摊多品类经营（聚焦“开蚝赌珠”唯一爽点）',
        '不塞入未压缩 PNG 原图（30 张图必须压为 WebP 控制首包 < 3.5MB）'
      ],
      coreLoop: [
        { id: uid('lp'), title: '选蚝 / 用透视手电', desc: '挑选带泥沙外壳的生蚝（可看广告透视提示）' },
        { id: uid('lp'), title: '手指刮开外壳', desc: '涂抹擦除泥沙，实时计算高价值区与瑕疵区露出比' },
        { id: uid('lp'), title: '报价博弈决策', desc: 'NPC 实时动态叫价：点【见好就收】还是继续刮？' },
        { id: uid('lp'), title: '成交翻倍 / 后悔药', desc: '极品召唤土豪 ×2 成交，刮废可用后悔药换新蚝' }
      ]
    },
    iaaPlacements: [
      { id: 'iaa_o1', name: '神秘土豪收购 (×2)', trigger: '刮出极品珠准备成交时弹出', effect: '召唤神秘土豪买家，最终成交价 ×2', note: '正向贪婪高潮变现点' },
      { id: 'iaa_o2', name: '老板后悔药', trigger: '刮出空壳或裂纹血亏时弹出', effect: '免费换一只同等价位的新生蚝重开', note: '止损情绪最强转化点' },
      { id: 'iaa_o3', name: '透视手电筒', trigger: '开刮前点击工具栏', effect: '高亮微弱提示该生蚝是否有极品珠', note: '开局前置决策辅助' }
    ],
    gdd: [
      { id: oG1, category: 'core', status: 'locked', title: '夜市题材定位与前 30 秒保底金光蚝', tags: ['钩子', '模拟博弈'], content: '开局白送 1 只“发金光的保底蚝”，手指在屏幕上涂抹擦除泥沙外壳，3 秒露出极品黑珍珠，下方 NPC 买家出价从 ￥50 狂飙到 ￥8,800，瞬间建立暴富爽感。' },
      { id: oG2, category: 'tech', status: 'locked', title: 'Canvas 刮刮乐蒙版与动态出价状态机', tags: ['Canvas', '公式'], content: '## 刮刮乐实现\n- 底层画生蚝内里，顶层画粗糙蚝壳/泥沙，使用 `globalCompositeOperation = \'destination-out\'` 实现手指涂抹开窗，并实时采样已擦除像素占比。\n\n## 动态出价公式\n- `实时报价 = 物品底价 × (1 + 露出高价值比例 × 2.0) × 瑕疵惩罚系数`\n- 一旦刮出空壳/裂纹，瑕疵惩罚系数瞬间跌至 `0.2`，配玻璃碎裂音效。' },
      { id: oG3, category: 'entities', status: 'wip', title: '30 张生蚝内里图资产分级规格', tags: ['WebP', 'AI生图'], content: 'AI 批量生成 30 张生蚝内里图并压缩为 WebP（单张 ≤ 80KB）：包含空壳、普通白珠、多珠、粉珠、极品黑珍珠、裂纹废珠六大品级。' },
      { id: oG4, category: 'systems', status: 'locked', title: 'IAA 激励视频三大博弈卡点', tags: ['IAA', '变现'], content: '1. **透视手电筒**：开刮前提示是否有极品珠。\n2. **老板后悔药**：刮废血亏时免费换同等价位新蚝。\n3. **神秘土豪收购**：极品成交时召唤土豪最终价 ×2。' }
    ],
    tasks: [
      { id: uid('t'), title: '完成 Canvas 刮刮乐与动态报价白盒原型 (oyster_king.html)', discipline: 'code', status: 'done', priority: 'high', stage: 'prototype', gddId: oG2, estimate: '8h' },
      { id: uid('t'), title: 'AI 批量生成 30 张生蚝内里图并批量压制为 WebP (<2.4MB)', discipline: 'art', status: 'in_progress', priority: 'high', stage: 'vertical_slice', gddId: oG3, estimate: '6h' },
      { id: uid('t'), title: '标定 6 种生蚝的底价、高价值判定蒙版与瑕疵惩罚系数', discipline: 'design', status: 'sprint', priority: 'high', stage: 'gdd', gddId: oG2, estimate: '4h' },
      { id: uid('t'), title: '配置刮壳沙沙声、金币飙升音与裂纹玻璃碎裂音效', discipline: 'audio', status: 'sprint', priority: 'medium', stage: 'vertical_slice', gddId: oG1, estimate: '4h' },
      { id: uid('t'), title: '微信分包与激励视频（手电筒/后悔药/土豪翻倍）联调', discipline: 'code', status: 'backlog', priority: 'medium', stage: 'production', gddId: oG4, estimate: '6h' }
    ],
    assets: [
      { id: uid('a'), name: '30 张生蚝内里 WebP 图集（6种品级）', category: 'env', stage: 'placeholder', owner: 'AI生图/压缩', notes: '白盒期暂用矢量绘制替代，需压至总计 ≤ 2.4MB' },
      { id: uid('a'), name: '粗糙蚝壳与泥沙刮刮乐顶层纹理', category: 'ui', stage: 'integrated', owner: '程序/Canvas', notes: '已适配 destination-out 擦除' },
      { id: uid('a'), name: '碎裂惩罚音效 & 金币暴涨成交音效', category: 'sfx', stage: 'wip', owner: '音频', notes: '玻璃碎裂瞬间掉价反差感关键' },
      { id: uid('a'), name: '深夜海鲜摊主视觉封面 (cover-oyster.jpg)', category: 'ui', stage: 'final', owner: 'Nano Banana', notes: '黑珍珠夜市质感已定稿' }
    ],
    balanceSheets: [
      {
        id: uid('bs'),
        name: '生蚝品级与动态报价数值表',
        columns: ['品级类型', '出现权重', '物品底价(￥)', '全露理论最高(￥)', '瑕疵惩罚系数', '情绪定位'],
        rows: [
          ['保底金光黑珍珠(首只)', '必出1次', '2800', '8800', '1.0', '前30秒暴富钩子'],
          ['空壳 / 泥沙废蚝', '25%', '50', '50', '0.2', '诱发老板后悔药'],
          ['普通白珠', '35%', '120', '360', '0.8', '日常保本循环'],
          ['双珠 / 多珠', '20%', '420', '1260', '0.85', '小惊喜正反馈'],
          ['粉珍珠', '12%', '950', '2850', '0.9', '中档博弈心跳'],
          ['裂纹极品珠', '5%', '1800', '5400', '0.2', '一刀地狱反差'],
          ['完美极品黑珍珠', '3%', '3000', '9000', '1.0', '触发神秘土豪×2']
        ]
      }
    ],
    playtests: [
      {
        id: uid('pt'),
        date: '2026-12-21',
        version: 'oyster_king.html',
        testers: '内部白盒实测',
        highlights: '涂抹擦除报价即时跳动很有“赌石”手痒感。',
        painPoints: '白盒占位图视觉冲击力不如真实珍珠贴图，需尽快替换 AI WebP 珍珠图。',
        actions: '优先生成 6 张代表性生蚝 WebP 图进入垂直切片验证。'
      }
    ],
    bugs: [],
    release: {
      targetDate: '',
      wishlistTarget: 15000,
      wishlistCurrent: 0,
      storeUrl: '',
      checklist: wechatReleaseChecklist(3.5),
      devlogs: []
    }
  };

  // 3. 汉字守城（Hanzi Defense）
  const hG1 = uid('gdd'), hG2 = uid('gdd'), hG3 = uid('gdd'), hG4 = uid('gdd');
  const hanzi = {
    id: 'proj_wx_hanzi',
    name: '汉字守城（Hanzi Defense）',
    genre: '纯单机 IAA 水墨肉鸽塔防（微信小游戏）',
    templateId: 'wechat_iaa',
    coverImage: 'assets/cover-hanzi.svg',
    prototypeUrl: 'prototypes/hanzi_defense_v2.html',
    packageLimitMB: 1.5,
    hook30s: '第 1 波仅刷 3 个慢速【妖】字，点“抽字”得两个【木】拖动合成爆出金色墨迹变【林】（双倍射速），15 秒割草清屏！',
    createdAt: now,
    updatedAt: now,
    currentStage: 'vertical_slice',
    gateChecks: { p_playable: true, p_fun_confirm: true, g_data_driven: true, vs_art_bible: true },
    concept: {
      pitch: '水墨宣纸风格的微信小游戏肉鸽塔防：直接用毛笔汉字当防御塔（木+木=林、木+火=焚、人+刀=侠），零角色帧动画却有 2 帧顿帧与墨迹飞溅的极爽割草打击感。',
      audience: '喜欢《向僵尸开炮》《保卫萝卜》及国风汉字文化创意的塔防肉鸽玩家。',
      engine: '原生 HTML5 Canvas + 水墨粒子系统 / 微信小游戏分包',
      platform: '微信小游戏（纯单机 IAA · 首包 < 1.5MB）',
      timeline: '6 周（v2 白盒与微信 v1 已初成 → 10 波调优与音效 2 周 → 提审上线）',
      budget: '单人全栈（毛笔字体裁切 + 墨迹粒子，零角色动画外包）',
      pillars: [
        { id: uid('pil'), title: '汉字即兵种·零动画成本', desc: '省去 100% 角色骨骼与帧动画，用汉字字形与笔意直接传达技能机制。' },
        { id: uid('pil'), title: '同字升阶 + 异字奇袭', desc: '既有木+木=林的直觉升级，也有人+刀=侠、木+火=焚的合成惊喜。' },
        { id: uid('pil'), title: '拳拳到肉的水墨打击感', desc: '命中必带 2 帧顿帧 + 受击闪白 + 微震 + 木鱼/兵刃音效。' }
      ],
      antiGoals: [
        '不做复杂迷宫造墙寻路（采用固定路径/城门防线，专注抽字合成爽感）',
        '不做超过 20 个基础字根（控制单局合成表记忆负担）',
        '不引入大型序列帧图片（坚持字体渲染 + 墨迹粒子，守住 1.5MB 首包）'
      ],
      coreLoop: [
        { id: uid('lp'), title: '花金币抽汉字', desc: '随机抽取基础字根【木/火/水/金/人/刀/日/月】' },
        { id: uid('lp'), title: '拖拽同异合成', desc: '同字升阶（林/炎）或异字奇袭（侠/焚/明）' },
        { id: uid('lp'), title: '水墨割草守城', desc: '汉字塔自动索敌，触发顿帧闪白墨迹清屏' },
        { id: uid('lp'), title: '波次肉鸽三选一', desc: '每波强化词条（可看广告“全都要”），冲刺 10 波通关' }
      ]
    },
    iaaPlacements: [
      { id: 'iaa_h1', name: '肉鸽全都要 / 刷新（高频）', trigger: '每波结束三选一界面', effect: '三个强化词条全都要 或 免费刷新一次', note: '单局触发 3~5 次，最高频变现核心' },
      { id: 'iaa_h2', name: '天降神字【雷】', trigger: '城门血量低于 20% 危急弹窗', effect: '召唤巨大【雷】字清屏并恢复城门 50% 血量', note: '第 4 波【魔】Boss 强救场点' },
      { id: 'iaa_h3', name: '开局双倍军饷', trigger: '开局前准备弹窗', effect: '初始金币翻倍，开局直接多抽 3 个字', note: '爽感起飞前置广告' }
    ],
    gdd: [
      { id: hG1, category: 'core', status: 'locked', title: '水墨宣纸视觉与 2 帧顿帧打击感规范', tags: ['国风', '打击感'], content: '## 视觉基调\n- 宣纸暖黄底色 + 粗犷毛笔字体渲染 + 粒子/墨迹飞溅特效。\n\n## 打击感硬指标\n- 攻击命中必须带 2 帧顿帧（Hitstop）、敌人受击变白闪烁、微弱屏幕震动与清脆木鱼/兵刃音效。' },
      { id: hG2, category: 'systems', status: 'locked', title: '核心合成表（同字升阶 & 异字奇袭）', tags: ['合成', '核心玩法'], content: '## 同字升阶\n- `木 + 木 = 林`（双发）\n- `火 + 火 = 炎`（范围灼烧）\n- `水 + 水 = 沝`（群体减速）\n- `金 + 金 = 鑫`（高额暴击）\n\n## 异字奇袭\n- `人 + 刀 = 侠`（高伤斩杀）\n- `木 + 火 = 焚`（大范围爆炸）\n- `日 + 月 = 明`（全屏破甲）' },
      { id: hG3, category: 'world', status: 'wip', title: '10 波节奏曲线与第 4 波【魔】首领卡点', tags: ['波次', '肉鸽'], content: '单局共 10 波（3~5 分钟）。每清完 1 波弹出肉鸽三选一。\n- 第 1~3 波爽推。\n- 第 4 波首领【魔】字登场，血量骤增，制造首次卡点。\n- 第 8 波全屏怪海制造割草高潮。' },
      { id: hG4, category: 'systems', status: 'locked', title: 'IAA 激励视频三大卡点', tags: ['IAA', '变现'], content: '1. **肉鸽全都要**：三选一全拿或免费刷新（高频）。\n2. **天降神字【雷】**：血量 < 20% 时清屏 + 回血 50%。\n3. **开局双倍军饷**：开局金币翻倍多抽 3 字。' }
    ],
    tasks: [
      { id: uid('t'), title: '完成汉字守城 v2 增强版白盒 (hanzi_defense_v2.html)', discipline: 'code', status: 'done', priority: 'high', stage: 'prototype', gddId: hG2, estimate: '12h' },
      { id: uid('t'), title: '迁移微信小游戏工程包 (hanzi_defense_wechat_v1)', discipline: 'code', status: 'done', priority: 'high', stage: 'vertical_slice', gddId: hG1, estimate: '8h' },
      { id: uid('t'), title: '调优第 4 波【魔】Boss 血量与第 8 波怪海密度', discipline: 'design', status: 'in_progress', priority: 'high', stage: 'vertical_slice', gddId: hG3, estimate: '4h' },
      { id: uid('t'), title: '补齐木鱼/兵刃/墨迹爆裂/天雷 8 组核心音效', discipline: 'audio', status: 'sprint', priority: 'high', stage: 'vertical_slice', gddId: hG1, estimate: '5h' },
      { id: uid('t'), title: '嵌入轻量化毛笔字体子集（仅含游戏用字，压至 ≤ 400KB）', discipline: 'art', status: 'sprint', priority: 'medium', stage: 'vertical_slice', gddId: hG1, estimate: '3h' },
      { id: uid('t'), title: '接入微信流量主：肉鸽全都要 / 天降【雷】 / 双倍军饷', discipline: 'code', status: 'backlog', priority: 'high', stage: 'production', gddId: hG4, estimate: '5h' }
    ],
    assets: [
      { id: uid('a'), name: '水墨宣纸底纹 + 城门防线背景', category: 'env', stage: 'integrated', owner: 'Canvas/主美', notes: '已集成进 v2 原型' },
      { id: uid('a'), name: '毛笔书法字体子集裁剪包 (WOFF2/TTF)', category: 'ui', stage: 'placeholder', owner: '程序', notes: '需用 fonttools 裁剪常用汉字保首包 < 1.5MB' },
      { id: uid('a'), name: '墨迹飞溅粒子与受击闪白 Shader/Canvas', category: 'vfx', stage: 'final', owner: '程序', notes: 'v2 打击感已到位' },
      { id: uid('a'), name: '木鱼清脆击打 + 兵刃斩杀 + 惊雷音效', category: 'sfx', stage: 'wip', owner: '音频', notes: '部分暂用 WebAudio 合成，待补真人木鱼采样' },
      { id: uid('a'), name: '国风水墨主视觉封面 (cover-hanzi.svg)', category: 'ui', stage: 'final', owner: '工作室设计', notes: '朱砂金墨护盾与【焚/魔】对峙构图' }
    ],
    balanceSheets: [
      {
        id: uid('bs'),
        name: '汉字合成与塔防数值表',
        columns: ['汉字', '合成公式', '基础伤害', '攻速(次/秒)', '特效机制', '定位'],
        rows: [
          ['木', '基础抽字', '12', '1.2', '单体墨弹', '基础前排'],
          ['林', '木 + 木', '14×2', '2.2', '双发连射', '第1波清屏核心'],
          ['炎', '火 + 火', '26', '0.9', '范围灼烧DOT', '群体清杂'],
          ['沝', '水 + 水', '15', '1.1', '群体减速40%', '控场减速'],
          ['鑫', '金 + 金', '55', '0.8', '35%暴击×2.5', '单体打Boss'],
          ['侠', '人 + 刀', '70', '1.3', '残血斩杀', '异字刺客'],
          ['焚', '木 + 火', '85', '0.7', '大范围墨爆', '异字清场王牌'],
          ['明', '日 + 月', '40', '1.0', '全屏破甲+25%易伤', '终局辅助核心']
        ]
      }
    ],
    playtests: [
      {
        id: uid('pt'),
        date: '2026-12-21',
        version: 'hanzi_defense_v2.html',
        testers: '内部白盒实测',
        highlights: '第 1 波【木+木=林】合成直观无需教程，顿帧与墨迹飞溅手感非常爽。',
        painPoints: '异字奇袭公式（如 日+月=明）玩家初玩不知道可以这样合。',
        actions: '拖拽选中字根时，可与之合成的目标字自动发出金色呼吸描边提示。'
      }
    ],
    bugs: [],
    release: {
      targetDate: '',
      wishlistTarget: 20000,
      wishlistCurrent: 0,
      storeUrl: '',
      checklist: wechatReleaseChecklist(1.5),
      devlogs: []
    }
  };

  return [untangle, oyster, hanzi];
};

