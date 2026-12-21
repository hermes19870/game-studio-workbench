window.GSW = window.GSW || {};

(function () {
  const AI_CFG_KEY = 'gsw_ai_cfg_v1';

  const PRESET_PROVIDERS = {
    deepseek: { label: 'DeepSeek', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
    openai: { label: 'OpenAI', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
    gemini: { label: 'Gemini (OpenAI 兼容)', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-2.5-flash' },
    openrouter: { label: 'OpenRouter', baseUrl: 'https://openrouter.ai/api/v1', model: 'deepseek/deepseek-chat' },
    custom: { label: '自定义兼容接口', baseUrl: '', model: '' }
  };

  function loadConfig() {
    try {
      return Object.assign({
        provider: 'deepseek',
        baseUrl: 'https://api.deepseek.com/v1',
        model: 'deepseek-chat',
        apiKey: ''
      }, JSON.parse(localStorage.getItem(AI_CFG_KEY) || '{}'));
    } catch {
      return { provider: 'deepseek', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat', apiKey: '' };
    }
  }

  function saveConfig(cfg) {
    localStorage.setItem(AI_CFG_KEY, JSON.stringify(cfg));
  }

  function buildProjectContext(project) {
    const evalInfo = window.GSW.Store.evaluateProject(project);
    const pillars = project.concept.pillars.filter(p => p.title.trim()).map(p => `- ${p.title}: ${p.desc}`).join('\n');
    const antiGoals = project.concept.antiGoals.filter(x => x.trim()).map(x => `- ${x}`).join('\n');
    const loop = project.concept.coreLoop.map(s => `${s.title}(${s.desc})`).join(' -> ');
    const gddTitles = project.gdd.map(g => `[${g.category}] ${g.title}`).join('；');
    const iaa = Array.isArray(project.iaaPlacements) && project.iaaPlacements.length
      ? project.iaaPlacements.map(a => `${a.name}(${a.trigger})`).join('；')
      : '无';
    return [
      `项目名称：${project.name}（品类：${project.genre}）`,
      `引擎/平台/周期：${project.concept.engine} / ${project.concept.platform} / ${project.concept.timeline}${project.packageLimitMB ? `（首包红线 ≤ ${project.packageLimitMB}MB）` : ''}`,
      `当前阶段门：${evalInfo.currentGate.num} ${evalInfo.currentGate.name}（门禁达成 ${evalInfo.currentGate.passedCount}/${evalInfo.currentGate.totalCount}）`,
      `电梯简报：${project.concept.pitch || '（尚未填写）'}`,
      `前 30 秒钩子：${project.hook30s || '（未填）'}`,
      `IAA 激励视频卡点：${iaa}`,
      `设计支柱：\n${pillars || '（未填）'}`,
      `绝对不做清单（Anti-Goals）：\n${antiGoals || '（未填）'}`,
      `核心循环：${loop || '（未填）'}`,
      `已有 GDD 元素(${project.gdd.length})：${gddTitles || '无'}`,
      `生产统计：任务 ${evalInfo.doneTasks}/${evalInfo.totalTasks} 完成；资产 ${project.assets.length} 项（其中占位/概念 ${evalInfo.placeholderAssets} 项）；未关闭严重 Bug ${evalInfo.openBlockers} 项。`
    ].join('\n');
  }

  function getPresetPrompt(presetKey, project) {
    const evalInfo = window.GSW.Store.evaluateProject(project);
    switch (presetKey) {
      case 'pitch':
        return '请基于当前项目，帮我打磨一句更有感染力和差异化卖点的“电梯简报”，给出 3 条锐利的设计支柱（每条附“设计取舍原则”），并补充 2 条最该写进 Anti-Goals 的防蔓延红线。';
      case 'scope':
        return '请作为资深独立游戏制作人，对当前项目做一次“范围膨胀体检（Scope Creep Audit）”。指出最容易拖垮开发周期的 3 个隐患，并给出可立即执行的“砍功能/降规格”建议。';
      case 'tasks':
        return `请针对当前阶段「${evalInfo.currentGate.num} ${evalInfo.currentGate.name}」与已有 GDD 元素，拆解 5 条可直接放进五学科看板的高价值任务。请在回复末尾附一个 JSON 代码块，格式严格为：[{"title":"任务名","discipline":"design|code|art|audio|qa","priority":"high|medium|low","estimate":"4h"}]，方便我一键导入看板。`;
      case 'loop':
        return '请审视当前核心循环（Core Loop）是否存在枯燥空窗或正反馈不足的问题，并针对我们的品类给出关键数值平衡公式与防数值崩坏建议。';
      case 'store':
        return '请为本项目撰写一份高转化率的 Steam / TapTap 商店页文案草案：包含 1 句短简介（Hook）、3–4 个核心卖点段落，以及适合放进 45 秒实机预告片的前 5 秒镜头脚本建议。';
      default:
        return '';
    }
  }

  function extractTasksFromReply(text) {
    const match = text.match(/```json\s*([\s\S]*?)```/i) || text.match(/(\[\s*\{[\s\S]*?"title"[\s\S]*?\}\s*\])/);
    if (!match) return [];
    try {
      const arr = JSON.parse(match[1]);
      if (!Array.isArray(arr)) return [];
      const validDisc = new Set(['design', 'code', 'art', 'audio', 'qa']);
      const validPrio = new Set(['high', 'medium', 'low']);
      return arr.filter(x => x && typeof x.title === 'string' && x.title.trim()).map(x => ({
        title: x.title.trim(),
        discipline: validDisc.has(x.discipline) ? x.discipline : 'design',
        priority: validPrio.has(x.priority) ? x.priority : 'medium',
        estimate: typeof x.estimate === 'string' ? x.estimate : '4h'
      }));
    } catch {
      return [];
    }
  }

  async function chat(messages, project) {
    const cfg = loadConfig();
    if (!cfg.apiKey || !cfg.apiKey.trim()) {
      throw new Error('请先点击右上角 ⚙ 填写你的 API Key（支持 DeepSeek / OpenAI / Gemini 兼容接口，Key 仅保存在本地浏览器）。');
    }
    const base = (cfg.baseUrl || '').replace(/\/+$/, '');
    const endpoint = base.endsWith('/chat/completions') ? base : `${base}/chat/completions`;
    const systemPrompt = [
      '你是一位拥有 10 年以上实战经验的独立游戏制作人与首席系统策划，擅长精益研发、范围控制、核心循环验证、数值平衡与 Steam 发行。',
      '回答要求：务实、犀利、结构清晰、拒绝空话套话，紧扣当前项目的实际上下文给可执行建议。',
      '',
      '【当前项目实时上下文】',
      buildProjectContext(project)
    ].join('\n');

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${cfg.apiKey.trim()}`
      },
      body: JSON.stringify({
        model: cfg.model || 'deepseek-chat',
        temperature: 0.65,
        messages: [{ role: 'system', content: systemPrompt }, ...messages]
      })
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`AI 请求失败 (${res.status}): ${errText.slice(0, 240)}`);
    }
    const data = await res.json();
    const reply = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!reply) throw new Error('模型返回为空，请检查模型名称与接口配置');
    return reply;
  }

  window.GSW.AI = {
    PRESET_PROVIDERS,
    loadConfig,
    saveConfig,
    getPresetPrompt,
    extractTasksFromReply,
    chat
  };
})();
