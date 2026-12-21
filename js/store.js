window.GSW = window.GSW || {};

(function () {
  const STATE_KEY = 'gsw_workbench_state_v1';
  const LOCK_KEY = 'gsw_security_lock_v1';

  // Fallback SHA-256 for non-secure contexts (e.g. file://)
  function fallbackHash(str) {
    let h1 = 0xdeadbeef ^ str.length;
    let h2 = 0x41c6ce57 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
  }

  function bytesToB64(bytes) {
    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  }

  function b64ToBytes(b64) {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  async function deriveKey(password, saltBytes) {
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw', enc.encode(password), 'PBKDF2', false, ['deriveBits', 'deriveKey']
    );
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: saltBytes, iterations: 120000, hash: 'SHA-256' },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      true,
      ['encrypt', 'decrypt']
    );
  }

  async function hashPassword(password, saltB64) {
    if (window.crypto && window.crypto.subtle) {
      const salt = b64ToBytes(saltB64);
      const enc = new TextEncoder();
      const keyMaterial = await crypto.subtle.importKey(
        'raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']
      );
      const bits = await crypto.subtle.deriveBits(
        { name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' },
        keyMaterial,
        256
      );
      return bytesToB64(new Uint8Array(bits));
    }
    return 'fb_' + fallbackHash(saltB64 + ':' + password);
  }

  function randomSaltB64() {
    const arr = new Uint8Array(16);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(arr);
    } else {
      for (let i = 0; i < 16; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    return bytesToB64(arr);
  }

  // Optional AES-GCM encrypt/decrypt for GitHub cloud sync privacy
  async function encryptText(plainText, password) {
    if (!(window.crypto && window.crypto.subtle)) {
      throw new Error('当前环境不支持 WebCrypto AES-GCM（请使用 HTTPS 或 localhost 访问）');
    }
    const salt = new Uint8Array(16);
    const iv = new Uint8Array(12);
    crypto.getRandomValues(salt);
    crypto.getRandomValues(iv);
    const key = await deriveKey(password, salt);
    const cipherBuf = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      new TextEncoder().encode(plainText)
    );
    return JSON.stringify({
      encrypted: true,
      alg: 'AES-256-GCM-PBKDF2',
      salt: bytesToB64(salt),
      iv: bytesToB64(iv),
      data: bytesToB64(new Uint8Array(cipherBuf))
    }, null, 2);
  }

  async function decryptText(envelopeText, password) {
    const env = JSON.parse(envelopeText);
    if (!env || !env.encrypted) return envelopeText;
    if (!(window.crypto && window.crypto.subtle)) {
      throw new Error('当前环境不支持解密，请在 HTTPS 页面打开');
    }
    const key = await deriveKey(password, b64ToBytes(env.salt));
    const plainBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: b64ToBytes(env.iv) },
      key,
      b64ToBytes(env.data)
    );
    return new TextDecoder().decode(plainBuf);
  }

  function loadLockConfig() {
    try {
      return JSON.parse(localStorage.getItem(LOCK_KEY) || 'null');
    } catch {
      return null;
    }
  }

  function saveLockConfig(cfg) {
    if (!cfg) localStorage.removeItem(LOCK_KEY);
    else localStorage.setItem(LOCK_KEY, JSON.stringify(cfg));
  }

  function createInitialState() {
    const wechatProjects = window.GSW.createWechatPortfolioProjects();
    return {
      version: 1,
      schemaVersion: 2,
      activeProjectId: wechatProjects[0].id,
      updatedAt: new Date().toISOString(),
      projects: wechatProjects
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STATE_KEY);
      if (!raw) {
        const init = createInitialState();
        saveState(init);
        return init;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.projects) || parsed.projects.length === 0) {
        const init = createInitialState();
        saveState(init);
        return init;
      }
      // Schema v2 migration: merge the 3 WeChat mini-games if missing
      if ((parsed.schemaVersion || 1) < 2) {
        const wechatProjects = window.GSW.createWechatPortfolioProjects();
        const existingIds = new Set(parsed.projects.map(p => p.id));
        const toPrepend = wechatProjects.filter(wp => !existingIds.has(wp.id));
        if (toPrepend.length) {
          parsed.projects = [...toPrepend, ...parsed.projects];
        }
        if (parsed.projects.some(p => p.id === 'proj_wx_untangle')) {
          parsed.activeProjectId = 'proj_wx_untangle';
        }
        parsed.schemaVersion = 2;
        saveState(parsed);
      }
      return parsed;
    } catch {
      const init = createInitialState();
      saveState(init);
      return init;
    }
  }

  function saveState(state) {
    state.updatedAt = new Date().toISOString();
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  }

  // Evaluate 7 stage gates & project health metrics
  function evaluateProject(project) {
    const stages = window.GSW.STAGES.map(stage => {
      const items = stage.criteria.map(c => {
        const isAuto = typeof c.auto === 'function';
        const passed = isAuto ? Boolean(c.auto(project)) : Boolean(project.gateChecks && project.gateChecks[c.id]);
        return { ...c, isAuto, passed };
      });
      const passedCount = items.filter(i => i.passed).length;
      return {
        ...stage,
        items,
        passedCount,
        totalCount: items.length,
        allPassed: passedCount === items.length,
        pct: Math.round((passedCount / Math.max(1, items.length)) * 100)
      };
    });

    const currentIdx = Math.max(0, stages.findIndex(s => s.id === project.currentStage));
    const currentGate = stages[currentIdx] || stages[0];

    const totalTasks = project.tasks.length;
    const doneTasks = project.tasks.filter(t => t.status === 'done').length;
    const placeholderAssets = project.assets.filter(a => a.stage === 'placeholder' || a.stage === 'concept').length;
    const finalAssets = project.assets.filter(a => a.stage === 'final' || a.stage === 'integrated').length;
    const openBlockers = project.bugs.filter(b => b.status !== 'closed' && (b.severity === 'blocker' || b.severity === 'critical')).length;
    const openBugs = project.bugs.filter(b => b.status !== 'closed').length;

    // Scope creep heuristic signals
    const warnings = [];
    if (project.concept.antiGoals.filter(x => x.trim()).length < 3) {
      warnings.push('“绝对不做清单（Anti-Goals）”不足 3 条，极易发生范围蔓延。');
    }
    if (currentIdx >= 4 && placeholderAssets > 0) {
      warnings.push(`已进入生产/打磨期，但仍有 ${placeholderAssets} 项概念或白盒占位资产未替换。`);
    }
    if (currentIdx >= 5 && openBlockers > 0) {
      warnings.push(`存在 ${openBlockers} 个未关闭的 Blocker/Critical 严重缺陷，禁止封版。`);
    }
    if (project.tasks.filter(t => t.status === 'in_progress').length > 4) {
      warnings.push('同时“制作中”的任务超过 4 项，建议控制 WIP 在制品数量，先做完再开新坑。');
    }

    return {
      stages,
      currentIdx,
      currentGate,
      totalTasks,
      doneTasks,
      taskPct: totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0,
      placeholderAssets,
      finalAssets,
      assetPct: project.assets.length ? Math.round((finalAssets / project.assets.length) * 100) : 0,
      openBlockers,
      openBugs,
      warnings
    };
  }

  function exportMarkdownGDD(project) {
    const evalInfo = evaluateProject(project);
    const lines = [];
    lines.push(`# ${project.name} — 游戏设计文档 (GDD)`);
    lines.push('');
    lines.push(`> 品类：${project.genre} ｜ 引擎：${project.concept.engine} ｜ 平台：${project.concept.platform} ｜ 当前阶段：${evalInfo.currentGate.num} ${evalInfo.currentGate.name}${project.packageLimitMB ? ` ｜ 首包红线：≤ ${project.packageLimitMB} MB` : ''}`);
    lines.push('');
    if (project.hook30s) {
      lines.push(`> **前 30 秒钩子**：${project.hook30s}`);
      lines.push('');
    }
    if (Array.isArray(project.iaaPlacements) && project.iaaPlacements.length) {
      lines.push('### IAA 激励视频变现卡点');
      project.iaaPlacements.forEach((ad, i) => {
        lines.push(`${i + 1}. **${ad.name}**（触发：${ad.trigger}）→ ${ad.effect}`);
      });
      lines.push('');
    }
    lines.push('');
    lines.push('## 1. 立项与电梯简报');
    lines.push(`- **一句话定位**：${project.concept.pitch || '（待补充）'}`);
    lines.push(`- **目标受众**：${project.concept.audience || '（待补充）'}`);
    lines.push(`- **周期与预算**：${project.concept.timeline || '—'} / ${project.concept.budget || '—'}`);
    lines.push('');
    lines.push('### 核心设计支柱（Design Pillars）');
    project.concept.pillars.forEach((p, idx) => {
      if (p.title.trim()) lines.push(`${idx + 1}. **${p.title}**：${p.desc}`);
    });
    lines.push('');
    lines.push('### 绝对不做清单（Anti-Goals）');
    project.concept.antiGoals.forEach(a => {
      if (a.trim()) lines.push(`- [×] ${a}`);
    });
    lines.push('');
    lines.push('## 2. 核心循环（Core Loop）');
    lines.push(project.concept.coreLoop.map(s => `**${s.title}**`).join(' → ') + ' → （循环）');
    lines.push('');
    project.concept.coreLoop.forEach((s, i) => lines.push(`${i + 1}. **${s.title}**：${s.desc}`));
    lines.push('');
    lines.push('## 3. 模块化设计元素（Living GDD）');
    project.gdd.forEach(item => {
      const cat = (window.GSW.GDD_CATEGORIES.find(c => c.id === item.category) || {}).name || item.category;
      lines.push(`### [${cat}] ${item.title}`);
      lines.push(item.content || '（暂无正文）');
      lines.push('');
    });
    lines.push('## 4. 数值平衡表');
    project.balanceSheets.forEach(sheet => {
      lines.push(`### ${sheet.name}`);
      lines.push('| ' + sheet.columns.join(' | ') + ' |');
      lines.push('| ' + sheet.columns.map(() => '---').join(' | ') + ' |');
      sheet.rows.forEach(r => lines.push('| ' + r.join(' | ') + ' |'));
      lines.push('');
    });
    lines.push('## 5. 资产管线清单');
    lines.push('| 资产名称 | 分类 | 阶段 | 负责人 | 备注 |');
    lines.push('| --- | --- | --- | --- | --- |');
    project.assets.forEach(a => {
      const cat = (window.GSW.ASSET_CATEGORIES.find(c => c.id === a.category) || {}).name || a.category;
      const st = (window.GSW.ASSET_STAGES.find(s => s.id === a.stage) || {}).name || a.stage;
      lines.push(`| ${a.name} | ${cat} | ${st} | ${a.owner || '-'} | ${a.notes || '-'} |`);
    });
    lines.push('');
    lines.push('## 6. 阶段门禁与发行进度');
    evalInfo.stages.forEach(s => {
      lines.push(`- **${s.num} ${s.name}**：${s.passedCount}/${s.totalCount} (${s.pct}%)`);
    });
    return lines.join('\n');
  }

  window.GSW.Store = {
    loadState,
    saveState,
    loadLockConfig,
    saveLockConfig,
    hashPassword,
    randomSaltB64,
    encryptText,
    decryptText,
    evaluateProject,
    exportMarkdownGDD
  };
})();
