(function () {
  const {
    STAGES, DISCIPLINES, TASK_STATUSES, GDD_CATEGORIES,
    ASSET_CATEGORIES, ASSET_STAGES, BUG_SEVERITIES,
    uid, createProjectFromTemplate, Store, Sync, AI
  } = window.GSW;

  let state = Store.loadState();
  let currentView = 'overview';
  let selectedGddId = null;
  let gddFilterCat = 'all';
  let gddSearch = '';
  let kanbanFilterDisc = 'all';
  let kanbanFilterStage = 'all';
  let assetFilterCat = 'all';
  let assetFilterStage = 'all';
  let activeSheetIdx = 0;
  let protoWideMode = false;
  let aiHistory = [];
  let aiBusy = false;
  let sessionPassphrase = '';

  const VIEW_META = {
    overview: { title: '总览与阶段门', sub: '七大研发里程碑逐格放行，实时监测范围膨胀与质量红线' },
    prototype: { title: '白盒原型实测', sub: '内嵌微信小游戏竖屏模拟器，一边实测手感与 IAA 卡点，一边记录试玩日志' },
    concept: { title: '立项与核心循环', sub: '一句话定位 + 3 条设计支柱 + Anti-Goals 边界 + 30 秒 Core Loop' },
    gdd: { title: '活文档 GDD 元素树', sub: '模块化设计文档，直接挂接生产任务，拒绝百页过期死文档' },
    kanban: { title: '五学科任务看板', sub: '策划 / 程序 / 美术 / 音频 / 测试 并行推进，支持拖拽流转' },
    assets: { title: '资产管线矩阵', sub: '追踪概念 → 白盒占位 → 制作中 → 已集成 → 终版锁定，杜绝占位遗漏' },
    balance: { title: '数值平衡表', sub: '内置轻量级数值电子表格，支持自动统计与 CSV 导出' },
    qa: { title: '试玩日志与缺陷', sub: '尽早 Playtest 记录玩家真实卡点，Blocker/Critical 缺陷直连封版门禁' },
    release: { title: '发行与宣发清单', sub: '开发只占成功的一半：商店页前置、愿望单目标、Demo 新品节与 Devlog' }
  };

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getProject() {
    let p = state.projects.find(x => x.id === state.activeProjectId);
    if (!p) {
      p = state.projects[0];
      state.activeProjectId = p.id;
    }
    return p;
  }

  function commit(reRender = true) {
    const p = getProject();
    p.updatedAt = new Date().toISOString();
    Store.saveState(state);
    if (reRender) renderAll();
    else updateChrome();
  }

  function toast(msg, type = 'ok') {
    const host = document.getElementById('toastHost');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  function openModal(title, html, onBind) {
    document.getElementById('modalTitle').textContent = title;
    const body = document.getElementById('modalBody');
    body.innerHTML = html;
    document.getElementById('modalBackdrop').classList.remove('hidden');
    if (onBind) onBind(body);
  }

  function closeModal() {
    document.getElementById('modalBackdrop').classList.add('hidden');
  }

  function downloadFile(filename, content, mime = 'text/plain;charset=utf-8') {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  // ==================== CHROME & STAGE RIBBON ====================
  function updateChrome() {
    const p = getProject();
    const evalInfo = Store.evaluateProject(p);

    // Project select
    const sel = document.getElementById('projectSelect');
    sel.innerHTML = state.projects.map(proj =>
      `<option value="${esc(proj.id)}" ${proj.id === p.id ? 'selected' : ''}>${esc(proj.name)}</option>`
    ).join('');

    document.getElementById('projectMetaPill').innerHTML = `
      <span class="tag">${esc(p.genre || '独立游戏')}</span>
      <span class="tag tag-accent">${esc(p.concept.engine || '未定引擎')}</span>
    `;

    // Badges
    document.getElementById('badgeOverview').textContent = `${evalInfo.currentIdx + 1}/7`;
    const protoBadge = document.getElementById('badgeProto');
    if (protoBadge) protoBadge.textContent = p.prototypeUrl ? 'PLAY' : '—';
    const quickProtoBtn = document.getElementById('btnQuickPlayProto');
    if (quickProtoBtn) quickProtoBtn.classList.toggle('hidden', !p.prototypeUrl);
    document.getElementById('badgeGdd').textContent = String(p.gdd.length);
    document.getElementById('badgeKanban').textContent = `${evalInfo.doneTasks}/${evalInfo.totalTasks}`;
    document.getElementById('badgeAssets').textContent = String(p.assets.length);
    document.getElementById('badgeQa').textContent = String(evalInfo.openBugs);

    // Nav active (desktop sidebar + mobile bottom nav)
    document.querySelectorAll('#navList .nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === currentView);
    });
    document.querySelectorAll('#mobileBottomNav .mb-item[data-view]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === currentView);
    });

    // Topbar titles
    const meta = VIEW_META[currentView] || VIEW_META.overview;
    document.getElementById('viewTitle').textContent = meta.title;
    document.getElementById('viewSubtitle').textContent = meta.sub;

    // Stage ribbon
    const ribbon = document.getElementById('stageRibbon');
    ribbon.innerHTML = evalInfo.stages.map((s, idx) => {
      const cls = idx < evalInfo.currentIdx ? 'passed' : (idx === evalInfo.currentIdx ? 'current' : '');
      const icon = idx < evalInfo.currentIdx ? '✓' : (s.allPassed ? '●' : '');
      return `<button class="stage-pill ${cls}" data-jump-stage="${esc(s.id)}" title="${esc(s.goal)}">
        <span class="stage-num">${s.num}</span>
        <span>${esc(s.name)}</span>
        <span class="small muted">${icon || `${s.passedCount}/${s.totalCount}`}</span>
      </button>`;
    }).join('');

    ribbon.querySelectorAll('[data-jump-stage]').forEach(btn => {
      btn.addEventListener('click', () => {
        p.currentStage = btn.dataset.jumpStage;
        commit();
        toast(`已切换当前关注阶段：${STAGES.find(x => x.id === p.currentStage).name}`);
      });
    });

    // Sync & Lock status indicators
    const syncCfg = Sync.loadConfig();
    const dot = document.getElementById('syncStatusDot');
    if (syncCfg.repo && syncCfg.token) {
      dot.className = 'status-dot ok';
      dot.title = syncCfg.lastSyncAt ? `上次同步：${new Date(syncCfg.lastSyncAt).toLocaleString()}` : `已配置：${syncCfg.repo}`;
    } else {
      dot.className = 'status-dot idle';
      dot.title = '未配置 GitHub 云同步';
    }

    const lockCfg = Store.loadLockConfig();
    document.getElementById('lockStatusTag').textContent = lockCfg ? '已保护' : '未启用';
    document.getElementById('btnLockNow').classList.toggle('hidden', !lockCfg);

    const aiCfg = AI.loadConfig();
    document.getElementById('aiModelStatus').textContent = aiCfg.apiKey
      ? `${aiCfg.model || '未选模型'} · 已就绪`
      : '未配置 API Key（点击右上角 ⚙ 配置）';
  }

  // ==================== VIEW 1: OVERVIEW & STAGE GATES ====================
  function renderOverview(container, p) {
    const ev = Store.evaluateProject(p);
    const gate = ev.currentGate;
    const nextStage = ev.stages[ev.currentIdx + 1];

    const discBars = DISCIPLINES.map(d => {
      const list = p.tasks.filter(t => t.discipline === d.id);
      const done = list.filter(t => t.status === 'done').length;
      const pct = list.length ? Math.round((done / list.length) * 100) : 0;
      return `
        <div class="stack-sm">
          <div class="row-between small">
            <span><span class="tag ${d.tag}">${d.name}</span></span>
            <span class="mono muted">${done}/${list.length} (${pct}%)</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>`;
    }).join('');

    const portfolioProjects = state.projects.filter(x => x.coverImage || x.prototypeUrl);
    const portfolioHtml = portfolioProjects.length ? `
      <div class="stack-sm">
        <div class="row-between">
          <strong style="font-size:13.5px">🎮 微信小游戏立项矩阵（点击切换管理，或直接启动白盒原型实测）</strong>
          <span class="small muted">共 ${portfolioProjects.length} 款 · 纯单机 IAA 免版号赛道</span>
        </div>
        <div class="portfolio-grid">
          ${portfolioProjects.map(proj => {
            const pev = Store.evaluateProject(proj);
            const isAct = proj.id === p.id;
            return `
              <div class="game-cover-card ${isAct ? 'active' : ''}" data-pick-proj="${esc(proj.id)}">
                <div class="cover-media">
                  ${proj.coverImage ? `<img src="${esc(proj.coverImage)}" alt="${esc(proj.name)}" />` : ''}
                  <div class="cover-vignette"></div>
                  <div class="cover-badges-top">
                    <span class="cover-pill ${isAct ? 'active-pill' : ''}">${isAct ? '当前管理' : `${pev.currentGate.num} ${esc(pev.currentGate.name)}`}</span>
                    ${proj.packageLimitMB ? `<span class="cover-pill">首包 &lt; ${proj.packageLimitMB}MB</span>` : ''}
                  </div>
                  <div class="cover-title-overlay">
                    <h3>${esc(proj.name)}</h3>
                    <div class="sub">${esc(proj.genre)}</div>
                  </div>
                </div>
                <div class="cover-body">
                  <div class="row-between small">
                    <span class="muted">当前阶段：${pev.currentGate.num} ${esc(pev.currentGate.name)}</span>
                    <span class="mono" style="color:var(--emerald)">${pev.taskPct}% 任务</span>
                  </div>
                  <div class="progress-track"><div class="progress-fill" style="width:${pev.taskPct}%"></div></div>
                  <div class="cover-actions">
                    <button class="btn btn-sm ${isAct ? 'btn-primary' : ''}" data-pick-proj="${esc(proj.id)}" style="flex:1">${isAct ? '✓ 管理中' : '切换管理'}</button>
                    ${proj.prototypeUrl ? `<button class="btn btn-sm btn-coral" data-play-proj="${esc(proj.id)}">▶ 试玩原型</button>` : ''}
                  </div>
                </div>
              </div>`;
          }).join('')}
        </div>
      </div>` : '';

    const iaaHtml = Array.isArray(p.iaaPlacements) && p.iaaPlacements.length ? `
      <div class="card stack-sm">
        <div class="card-header" style="margin-bottom:0">
          <h2 class="card-title">💰 IAA 激励视频变现卡点（${p.iaaPlacements.length}）</h2>
          ${p.prototypeUrl ? `<button class="btn btn-sm btn-coral" id="btnOverviewPlayProto">▶ 进模拟器实测</button>` : ''}
        </div>
        <div class="stack-sm">
          ${p.iaaPlacements.map(ad => `
            <div class="iaa-card">
              <div class="row-between" style="margin-bottom:3px">
                <strong style="font-size:13px">${esc(ad.name)}</strong>
                <span class="mini-tag">${esc(ad.trigger)}</span>
              </div>
              <div class="small muted">${esc(ad.effect)} · ${esc(ad.note || '')}</div>
            </div>`).join('')}
        </div>
      </div>` : '';

    container.innerHTML = `
      <div class="stack-lg">
        ${portfolioHtml}
        ${ev.warnings.length ? `
          <div class="alert-banner warn">
            <div>
              <strong>⚠ 范围与质量风控预警（${ev.warnings.length}）</strong>
              <div class="small" style="margin-top:4px">${ev.warnings.map(w => `• ${esc(w)}`).join('<br>')}</div>
            </div>
            <button class="btn btn-sm" id="btnOverviewAskAi">让 AI 做范围体检</button>
          </div>` : `
          <div class="alert-banner ok">
            <div><strong>✓ 项目健康度良好</strong> · 当前无高危范围蔓延或阻断级缺陷报警。</div>
          </div>`}

        <div class="grid-4">
          <div class="kpi-card">
            <div class="kpi-label">当前阶段门 · ${gate.num} ${esc(gate.name)}</div>
            <div class="kpi-value">${gate.passedCount}/${gate.totalCount}</div>
            <div class="progress-track"><div class="progress-fill emerald" style="width:${gate.pct}%"></div></div>
            <div class="kpi-sub" style="margin-top:6px">过关达成率 ${gate.pct}%</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">五学科任务进度</div>
            <div class="kpi-value">${ev.taskPct}%</div>
            <div class="progress-track"><div class="progress-fill" style="width:${ev.taskPct}%"></div></div>
            <div class="kpi-sub" style="margin-top:6px">已完成 ${ev.doneTasks} / 共 ${ev.totalTasks} 项</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">资产终版率（含已集成）</div>
            <div class="kpi-value">${ev.assetPct}%</div>
            <div class="progress-track"><div class="progress-fill ${ev.placeholderAssets > 0 ? 'amber' : 'emerald'}" style="width:${ev.assetPct}%"></div></div>
            <div class="kpi-sub" style="margin-top:6px">待替换占位/概念：${ev.placeholderAssets} 项</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">未关闭严重缺陷</div>
            <div class="kpi-value" style="color:${ev.openBlockers > 0 ? 'var(--rose)' : 'var(--emerald)'}">${ev.openBlockers}</div>
            <div class="kpi-sub">Blocker / Critical 级 · 全部未关闭 ${ev.openBugs} 项</div>
          </div>
        </div>

        <div class="grid-overview">
          <div class="card stack-md">
            <div class="card-header" style="margin-bottom:0">
              <div>
                <h2 class="card-title">阶段门验收：${gate.num} ${esc(gate.name)} (${esc(gate.en)})</h2>
                <div class="muted small" style="margin-top:3px">${esc(gate.goal)}</div>
              </div>
              <span class="tag ${gate.allPassed ? 'tag-emerald' : 'tag-amber'}">${gate.allPassed ? '已达放行条件' : '核验中'}</span>
            </div>

            <div class="stack-sm">
              ${gate.items.map(item => `
                <label class="gate-item ${item.passed ? 'ok' : ''}">
                  <input type="checkbox" ${item.passed ? 'checked' : ''} ${item.isAuto ? 'disabled' : ''} data-gate-check="${esc(item.id)}" />
                  <div style="flex:1">
                    <div class="row-gap-xs">
                      <span>${esc(item.label)}</span>
                      ${item.isAuto ? '<span class="gate-auto-pill">AUTO 自动核验</span>' : '<span class="mini-tag">人工签收</span>'}
                    </div>
                  </div>
                </label>`).join('')}
            </div>

            <div class="row-between" style="padding-top:6px;border-top:1px solid var(--border)">
              <span class="muted small">点击顶部里程碑条可查看任意阶段；达标后可推进下一关。</span>
              ${nextStage ? `<button id="btnAdvanceStage" class="btn ${gate.allPassed ? 'btn-emerald' : 'btn-primary'}">进入下一阶段：${nextStage.num} ${esc(nextStage.name)} →</button>` : '<span class="tag tag-emerald">已抵达最终发行阶段</span>'}
            </div>
          </div>

          <div class="stack-md">
            <div class="card stack-md">
              <div class="card-header" style="margin-bottom:0">
                <h2 class="card-title">五学科任务分布</h2>
                <button class="btn btn-sm btn-ghost" data-goto="kanban">打开看板 →</button>
              </div>
              ${discBars}
            </div>

            <div class="card stack-sm">
              <div class="card-header" style="margin-bottom:0">
                <h2 class="card-title">项目电梯简报与管理</h2>
                <button class="btn btn-sm btn-ghost" data-goto="concept">编辑立项 →</button>
              </div>
              <p class="muted small" style="margin:4px 0 8px">${esc(p.concept.pitch || '尚未填写电梯简报，建议先到“立项与核心循环”明确一句话卖点。')}</p>
              <div class="row-gap-sm">
                <button class="btn btn-sm" id="btnRenameProject">重命名项目</button>
                <button class="btn btn-sm btn-danger" id="btnDeleteProject">删除当前项目</button>
              </div>
            </div>
            ${iaaHtml}
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-gate-check]').forEach(cb => {
      cb.addEventListener('change', () => {
        p.gateChecks[cb.dataset.gateCheck] = cb.checked;
        commit();
      });
    });

    const advBtn = container.querySelector('#btnAdvanceStage');
    if (advBtn && nextStage) {
      advBtn.addEventListener('click', () => {
        if (!gate.allPassed && !confirm(`当前阶段还有 ${gate.totalCount - gate.passedCount} 项门禁未满足，确定仍要推进到「${nextStage.name}」吗？`)) return;
        p.currentStage = nextStage.id;
        commit();
        toast(`已推进至 ${nextStage.num} ${nextStage.name}`);
      });
    }

    container.querySelectorAll('[data-goto]').forEach(btn => {
      btn.addEventListener('click', () => switchView(btn.dataset.goto));
    });

    const askBtn = container.querySelector('#btnOverviewAskAi');
    if (askBtn) {
      askBtn.addEventListener('click', () => {
        document.getElementById('aiDrawer').classList.remove('hidden');
        triggerAiPreset('scope');
      });
    }

    container.querySelector('#btnRenameProject').addEventListener('click', () => {
      const name = prompt('输入新的项目名称：', p.name);
      if (name && name.trim()) {
        p.name = name.trim();
        commit();
        toast('已更新项目名称');
      }
    });

    container.querySelectorAll('[data-pick-proj]').forEach(el => {
      el.addEventListener('click', e => {
        if (e.target.closest('[data-play-proj]')) return;
        const pid = el.dataset.pickProj;
        if (pid && pid !== p.id) {
          state.activeProjectId = pid;
          selectedGddId = null;
          activeSheetIdx = 0;
          Store.saveState(state);
          renderAll();
        }
      });
    });

    container.querySelectorAll('[data-play-proj]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        state.activeProjectId = btn.dataset.playProj;
        selectedGddId = null;
        activeSheetIdx = 0;
        Store.saveState(state);
        switchView('prototype');
      });
    });

    const ovPlay = container.querySelector('#btnOverviewPlayProto');
    if (ovPlay) ovPlay.addEventListener('click', () => switchView('prototype'));

    container.querySelector('#btnDeleteProject').addEventListener('click', () => {
      if (state.projects.length <= 1) return toast('至少需保留一个项目，请先新建后再删除。', 'err');
      if (!confirm(`确定删除项目「${p.name}」吗？该操作不可撤销（建议先导出 JSON 备份）。`)) return;
      state.projects = state.projects.filter(x => x.id !== p.id);
      state.activeProjectId = state.projects[0].id;
      commit();
      toast('已删除项目');
    });
  }

  // ==================== VIEW 2: CONCEPT & CORE LOOP ====================
  function buildCoreLoopSvg(steps) {
    if (!steps.length) return '<div class="muted small">暂无核心循环节点，点击下方按钮添加。</div>';
    const w = 520, h = 250, cx = w / 2, cy = h / 2, rx = 170, ry = 82;
    const n = steps.length;
    const pts = steps.map((s, i) => {
      const ang = -Math.PI / 2 + (2 * Math.PI * i) / n;
      return { x: cx + rx * Math.cos(ang), y: cy + ry * Math.sin(ang), step: s, idx: i };
    });

    const arrows = pts.map((pt, i) => {
      const next = pts[(i + 1) % n];
      const dx = next.x - pt.x, dy = next.y - pt.y;
      const dist = Math.hypot(dx, dy) || 1;
      const pad = 42;
      const x1 = pt.x + (dx / dist) * pad;
      const y1 = pt.y + (dy / dist) * pad;
      const x2 = next.x - (dx / dist) * pad;
      const y2 = next.y - (dy / dist) * pad;
      return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#6366f1" stroke-width="2" marker-end="url(#arrowHead)" opacity="0.85" />`;
    }).join('');

    const nodes = pts.map(pt => `
      <g transform="translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})">
        <rect x="-66" y="-22" width="132" height="44" rx="10" fill="#181f2c" stroke="#374660" stroke-width="1.5" />
        <text x="0" y="-3" text-anchor="middle" fill="#a5b4fc" font-size="10" font-family="monospace">STEP ${pt.idx + 1}</text>
        <text x="0" y="13" text-anchor="middle" fill="#e8edf6" font-size="12" font-weight="600">${esc(pt.step.title.slice(0, 10))}</text>
      </g>`).join('');

    return `
      <svg viewBox="0 0 ${w} ${h}" width="100%" height="250" style="max-width:560px">
        <defs>
          <marker id="arrowHead" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
            <path d="M0,0 L0,6 L7,3 z" fill="#06b6d4" />
          </marker>
        </defs>
        <text x="${cx}" y="${cy + 4}" text-anchor="middle" fill="#66758f" font-size="11" font-family="monospace">30s CORE LOOP</text>
        ${arrows}
        ${nodes}
      </svg>`;
  }

  function renderConcept(container, p) {
    const c = p.concept;
    container.innerHTML = `
      <div class="stack-lg">
        <div class="card stack-md">
          <div class="card-header" style="margin-bottom:0">
            <h2 class="card-title">电梯简报与项目约束（Elevator Pitch & Constraints）</h2>
            <span class="tag tag-cyan">防范围失控第一道闸门</span>
          </div>
          <label class="field">
            <span>一句话电梯简报（Pitch）</span>
            <textarea id="inpPitch" rows="2" placeholder="用一句话讲清：品类 + 核心机制差异 + 目标情绪体验...">${esc(c.pitch)}</textarea>
          </label>
          <div class="grid-3">
            <label class="field"><span>游戏品类</span><input type="text" id="inpGenre" value="${esc(p.genre)}" /></label>
            <label class="field"><span>开发引擎 / 技术栈</span><input type="text" id="inpEngine" value="${esc(c.engine)}" /></label>
            <label class="field"><span>目标平台</span><input type="text" id="inpPlatform" value="${esc(c.platform)}" /></label>
          </div>
          <div class="grid-3">
            <label class="field"><span>目标受众与对标作品</span><input type="text" id="inpAudience" value="${esc(c.audience)}" /></label>
            <label class="field"><span>开发周期红线</span><input type="text" id="inpTimeline" value="${esc(c.timeline)}" /></label>
            <label class="field"><span>人力与预算范围</span><input type="text" id="inpBudget" value="${esc(c.budget)}" /></label>
          </div>
        </div>

        <div class="grid-2">
          <div class="card stack-md">
            <div class="card-header" style="margin-bottom:0">
              <h2 class="card-title">核心设计支柱（Design Pillars）</h2>
              <button class="btn btn-sm" id="btnAddPillar">＋ 添加支柱</button>
            </div>
            <div class="muted small">所有后续需求是否保留，都要用这 3 条支柱裁决。</div>
            <div class="stack-sm">
              ${c.pillars.map((pil, idx) => `
                <div class="card" style="padding:10px;background:var(--bg-input)">
                  <div class="row-gap-xs" style="margin-bottom:6px">
                    <span class="tag tag-accent">支柱 ${idx + 1}</span>
                    <input type="text" style="flex:1" data-pil-title="${idx}" value="${esc(pil.title)}" placeholder="支柱标题（如：以攻代守的弹反爽感）" />
                    <button class="btn btn-sm btn-danger" data-pil-del="${idx}">✕</button>
                  </div>
                  <input type="text" style="width:100%" data-pil-desc="${idx}" value="${esc(pil.desc)}" placeholder="具体裁决标准与体验说明..." />
                </div>`).join('')}
            </div>
          </div>

          <div class="card stack-md">
            <div class="card-header" style="margin-bottom:0">
              <h2 class="card-title">绝对不做清单（Anti-Goals）</h2>
              <button class="btn btn-sm btn-danger" id="btnAddAnti">＋ 添加红线</button>
            </div>
            <div class="muted small">独立游戏救命清单：写清楚当前版本“坚决砍掉”的东西。</div>
            <div class="stack-sm">
              ${c.antiGoals.map((ag, idx) => `
                <div class="row-gap-xs">
                  <span class="tag tag-rose">× 不做</span>
                  <input type="text" style="flex:1" data-anti-idx="${idx}" value="${esc(ag)}" placeholder="例：首发不做联机合作与PVP..." />
                  <button class="btn btn-sm btn-ghost" data-anti-del="${idx}">删除</button>
                </div>`).join('')}
            </div>
          </div>
        </div>

        <div class="card stack-md">
          <div class="card-header" style="margin-bottom:0">
            <div>
              <h2 class="card-title">核心玩法循环（30 秒 Core Loop）</h2>
              <div class="muted small">玩家每 30 秒～数分钟重复体验的动作闭环，白盒原型必须优先验证这条环。</div>
            </div>
            <button class="btn btn-sm btn-primary" id="btnAddLoop">＋ 添加循环节点</button>
          </div>
          <div class="grid-2" style="align-items:center">
            <div class="loop-canvas" id="loopSvgHost">${buildCoreLoopSvg(c.coreLoop)}</div>
            <div class="stack-sm">
              ${c.coreLoop.map((st, idx) => `
                <div class="loop-step-card">
                  <span class="tag tag-cyan mono">${idx + 1}</span>
                  <div style="flex:1" class="stack-sm">
                    <input type="text" data-loop-title="${idx}" value="${esc(st.title)}" placeholder="节点动作" />
                    <input type="text" data-loop-desc="${idx}" value="${esc(st.desc)}" placeholder="玩家行为与反馈描述" />
                  </div>
                  <button class="btn btn-sm btn-ghost" data-loop-del="${idx}">✕</button>
                </div>`).join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    const bindInput = (id, fn) => {
      container.querySelector('#' + id).addEventListener('input', e => { fn(e.target.value); commit(false); });
    };
    bindInput('inpPitch', v => c.pitch = v);
    bindInput('inpGenre', v => p.genre = v);
    bindInput('inpEngine', v => c.engine = v);
    bindInput('inpPlatform', v => c.platform = v);
    bindInput('inpAudience', v => c.audience = v);
    bindInput('inpTimeline', v => c.timeline = v);
    bindInput('inpBudget', v => c.budget = v);

    container.querySelector('#btnAddPillar').addEventListener('click', () => {
      c.pillars.push({ id: uid('pil'), title: '', desc: '' });
      commit();
    });
    container.querySelectorAll('[data-pil-title]').forEach(el => {
      el.addEventListener('input', () => { c.pillars[el.dataset.pilTitle].title = el.value; commit(false); });
    });
    container.querySelectorAll('[data-pil-desc]').forEach(el => {
      el.addEventListener('input', () => { c.pillars[el.dataset.pilDesc].desc = el.value; commit(false); });
    });
    container.querySelectorAll('[data-pil-del]').forEach(el => {
      el.addEventListener('click', () => { c.pillars.splice(Number(el.dataset.pilDel), 1); commit(); });
    });

    container.querySelector('#btnAddAnti').addEventListener('click', () => {
      c.antiGoals.push('');
      commit();
    });
    container.querySelectorAll('[data-anti-idx]').forEach(el => {
      el.addEventListener('input', () => { c.antiGoals[el.dataset.antiIdx] = el.value; commit(false); });
    });
    container.querySelectorAll('[data-anti-del]').forEach(el => {
      el.addEventListener('click', () => { c.antiGoals.splice(Number(el.dataset.antiDel), 1); commit(); });
    });

    container.querySelector('#btnAddLoop').addEventListener('click', () => {
      c.coreLoop.push({ id: uid('lp'), title: '新节点', desc: '描述该步骤行为与反馈' });
      commit();
    });
    container.querySelectorAll('[data-loop-title]').forEach(el => {
      el.addEventListener('input', () => {
        c.coreLoop[el.dataset.loopTitle].title = el.value;
        document.getElementById('loopSvgHost').innerHTML = buildCoreLoopSvg(c.coreLoop);
        commit(false);
      });
    });
    container.querySelectorAll('[data-loop-desc]').forEach(el => {
      el.addEventListener('input', () => { c.coreLoop[el.dataset.loopDesc].desc = el.value; commit(false); });
    });
    container.querySelectorAll('[data-loop-del]').forEach(el => {
      el.addEventListener('click', () => { c.coreLoop.splice(Number(el.dataset.loopDel), 1); commit(); });
    });
  }

  // ==================== VIEW 3: LIVING GDD TREE ====================
  function renderGdd(container, p) {
    const filtered = p.gdd.filter(g => {
      if (gddFilterCat !== 'all' && g.category !== gddFilterCat) return false;
      if (gddSearch && !(g.title + ' ' + g.content + ' ' + (g.tags || []).join(' ')).toLowerCase().includes(gddSearch.toLowerCase())) return false;
      return true;
    });
    if (!selectedGddId || !p.gdd.some(g => g.id === selectedGddId)) {
      selectedGddId = filtered[0] ? filtered[0].id : (p.gdd[0] ? p.gdd[0].id : null);
    }
    const active = p.gdd.find(g => g.id === selectedGddId);
    const linkedTasks = active ? p.tasks.filter(t => t.gddId === active.id) : [];

    container.innerHTML = `
      <div class="gdd-layout">
        <div class="card stack-md">
          <div class="row-between">
            <strong>设计元素树 (${filtered.length})</strong>
            <button class="btn btn-sm btn-primary" id="btnNewGdd">＋ 新建元素</button>
          </div>
          <input type="text" id="inpGddSearch" value="${esc(gddSearch)}" placeholder="搜索设计模块、机制、标签..." />
          <div class="row-gap-xs" style="flex-wrap:wrap">
            <button class="chip-btn ${gddFilterCat === 'all' ? 'active' : ''}" data-gdd-cat="all" style="${gddFilterCat === 'all' ? 'border-color:var(--accent);color:#fff' : ''}">全部</button>
            ${GDD_CATEGORIES.map(cat => `
              <button class="chip-btn" data-gdd-cat="${cat.id}" style="${gddFilterCat === cat.id ? 'border-color:var(--accent);color:#fff;background:var(--accent-soft)' : ''}">${cat.name}</button>
            `).join('')}
          </div>
          <div class="stack-sm">
            ${filtered.length ? filtered.map(item => {
              const cat = (GDD_CATEGORIES.find(c => c.id === item.category) || {}).name || item.category;
              const tCount = p.tasks.filter(t => t.gddId === item.id).length;
              const stTag = item.status === 'locked' ? '<span class="tag tag-emerald">已定稿</span>' : (item.status === 'wip' ? '<span class="tag tag-cyan">迭代中</span>' : '<span class="tag">草稿</span>');
              return `
                <div class="gdd-list-item ${item.id === selectedGddId ? 'active' : ''}" data-gdd-select="${esc(item.id)}">
                  <div class="row-between" style="margin-bottom:4px">
                    <span class="small muted">${esc(cat)}</span>
                    ${stTag}
                  </div>
                  <div style="font-weight:600;margin-bottom:4px">${esc(item.title)}</div>
                  <div class="row-gap-xs small muted">
                    <span>关联任务 ${tCount}</span>
                    ${(item.tags || []).slice(0, 2).map(tg => `<span class="mini-tag">#${esc(tg)}</span>`).join('')}
                  </div>
                </div>`;
            }).join('') : '<div class="muted small">暂无匹配的设计元素，点击右上角新建。</div>'}
          </div>
        </div>

        <div class="card stack-md">
          ${active ? `
            <div class="row-between">
              <input type="text" id="gddTitle" value="${esc(active.title)}" style="flex:1;font-size:16px;font-weight:700" />
              <button class="btn btn-sm btn-danger" id="btnDelGdd">删除元素</button>
            </div>
            <div class="grid-3">
              <label class="field">
                <span>所属分类</span>
                <select id="gddCat">
                  ${GDD_CATEGORIES.map(c => `<option value="${c.id}" ${c.id === active.category ? 'selected' : ''}>${c.name}</option>`).join('')}
                </select>
              </label>
              <label class="field">
                <span>文档状态</span>
                <select id="gddStatus">
                  <option value="draft" ${active.status === 'draft' ? 'selected' : ''}>草稿 (Draft)</option>
                  <option value="wip" ${active.status === 'wip' ? 'selected' : ''}>迭代中 (WIP)</option>
                  <option value="locked" ${active.status === 'locked' ? 'selected' : ''}>已定稿 (Locked)</option>
                </select>
              </label>
              <label class="field">
                <span>标签（逗号分隔）</span>
                <input type="text" id="gddTags" value="${esc((active.tags || []).join(', '))}" />
              </label>
            </div>
            <label class="field">
              <span>设计规格正文（支持 Markdown 语法，导出 GDD.md 自动收录）</span>
              <textarea id="gddContent" rows="12" class="mono" style="font-size:13px">${esc(active.content)}</textarea>
            </label>
            <div style="border-top:1px solid var(--border);padding-top:12px" class="stack-sm">
              <div class="row-between">
                <strong>关联生产任务（${linkedTasks.length}）</strong>
                <button class="btn btn-sm btn-primary" id="btnGddCreateTask">＋ 为此元素创建生产任务</button>
              </div>
              ${linkedTasks.length ? linkedTasks.map(t => {
                const disc = DISCIPLINES.find(d => d.id === t.discipline) || DISCIPLINES[0];
                const st = (TASK_STATUSES.find(s => s.id === t.status) || {}).name || t.status;
                return `<div class="row-between" style="padding:7px 10px;background:var(--bg-input);border-radius:6px;border:1px solid var(--border)">
                  <div class="row-gap-xs"><span class="tag ${disc.tag}">${disc.name}</span><span>${esc(t.title)}</span></div>
                  <span class="tag">${esc(st)}</span>
                </div>`;
              }).join('') : '<div class="muted small">暂未关联任务，可直接把该策划模块拆成程序/美术/音频任务。</div>'}
            </div>
          ` : '<div class="muted">请从左侧选择或新建一个 GDD 设计元素。</div>'}
        </div>
      </div>
    `;

    container.querySelector('#inpGddSearch').addEventListener('input', e => {
      gddSearch = e.target.value;
      renderGdd(container, p);
    });
    container.querySelectorAll('[data-gdd-cat]').forEach(btn => {
      btn.addEventListener('click', () => { gddFilterCat = btn.dataset.gddCat; renderGdd(container, p); });
    });
    container.querySelectorAll('[data-gdd-select]').forEach(el => {
      el.addEventListener('click', () => { selectedGddId = el.dataset.gddSelect; renderGdd(container, p); });
    });
    container.querySelector('#btnNewGdd').addEventListener('click', () => {
      const item = {
        id: uid('gdd'),
        category: gddFilterCat === 'all' ? 'systems' : gddFilterCat,
        status: 'draft',
        title: '新设计元素',
        tags: ['待补充'],
        content: '## 设计目标\n-\n\n## 核心规则与边界\n-\n\n## 交互与数值依赖\n-'
      };
      p.gdd.unshift(item);
      selectedGddId = item.id;
      commit();
    });

    if (active) {
      container.querySelector('#gddTitle').addEventListener('input', e => { active.title = e.target.value; commit(false); });
      container.querySelector('#gddCat').addEventListener('change', e => { active.category = e.target.value; commit(); });
      container.querySelector('#gddStatus').addEventListener('change', e => { active.status = e.target.value; commit(); });
      container.querySelector('#gddTags').addEventListener('input', e => {
        active.tags = e.target.value.split(/[,，]/).map(s => s.trim()).filter(Boolean);
        commit(false);
      });
      container.querySelector('#gddContent').addEventListener('input', e => { active.content = e.target.value; commit(false); });
      container.querySelector('#btnDelGdd').addEventListener('click', () => {
        if (!confirm(`确定删除设计元素「${active.title}」吗？`)) return;
        p.gdd = p.gdd.filter(g => g.id !== active.id);
        selectedGddId = null;
        commit();
      });
      container.querySelector('#btnGddCreateTask').addEventListener('click', () => openTaskModal(null, active.id));
    }
  }

  // ==================== VIEW 4: 5-DISCIPLINE KANBAN ====================
  function openTaskModal(existingTask, presetGddId) {
    const p = getProject();
    const t = existingTask || {
      title: '',
      discipline: 'code',
      status: 'sprint',
      priority: 'medium',
      stage: p.currentStage,
      gddId: presetGddId || '',
      estimate: '4h'
    };
    openModal(existingTask ? '编辑任务' : '新建跨学科任务', `
      <form id="taskForm" class="stack-md">
        <label class="field">
          <span>任务标题 *</span>
          <input type="text" name="title" value="${esc(t.title)}" required placeholder="如：实现主角闪避无敌帧与受击反馈" />
        </label>
        <div class="grid-2">
          <label class="field">
            <span>所属学科</span>
            <select name="discipline">
              ${DISCIPLINES.map(d => `<option value="${d.id}" ${d.id === t.discipline ? 'selected' : ''}>${d.name}</option>`).join('')}
            </select>
          </label>
          <label class="field">
            <span>状态列</span>
            <select name="status">
              ${TASK_STATUSES.map(s => `<option value="${s.id}" ${s.id === t.status ? 'selected' : ''}>${s.name}</option>`).join('')}
            </select>
          </label>
        </div>
        <div class="grid-3">
          <label class="field">
            <span>优先级</span>
            <select name="priority">
              <option value="high" ${t.priority === 'high' ? 'selected' : ''}>高 (P0)</option>
              <option value="medium" ${t.priority === 'medium' ? 'selected' : ''}>中 (P1)</option>
              <option value="low" ${t.priority === 'low' ? 'selected' : ''}>低 (P2)</option>
            </select>
          </label>
          <label class="field">
            <span>所属里程碑</span>
            <select name="stage">
              ${STAGES.map(s => `<option value="${s.id}" ${s.id === t.stage ? 'selected' : ''}>${s.num} ${s.name}</option>`).join('')}
            </select>
          </label>
          <label class="field">
            <span>预估工时</span>
            <input type="text" name="estimate" value="${esc(t.estimate || '4h')}" placeholder="如 4h / 2d" />
          </label>
        </div>
        <label class="field">
          <span>关联活文档 GDD 元素（可选）</span>
          <select name="gddId">
            <option value="">不关联</option>
            ${p.gdd.map(g => `<option value="${esc(g.id)}" ${g.id === t.gddId ? 'selected' : ''}>${esc(g.title)}</option>`).join('')}
          </select>
        </label>
        <div class="row-between" style="padding-top:8px">
          ${existingTask ? '<button type="button" id="btnModalDelTask" class="btn btn-danger">删除任务</button>' : '<span></span>'}
          <div class="row-gap-xs">
            <button type="button" class="btn btn-ghost" id="btnCancelModal">取消</button>
            <button type="submit" class="btn btn-primary">保存任务</button>
          </div>
        </div>
      </form>
    `, body => {
      body.querySelector('#btnCancelModal').addEventListener('click', closeModal);
      const delBtn = body.querySelector('#btnModalDelTask');
      if (delBtn && existingTask) {
        delBtn.addEventListener('click', () => {
          p.tasks = p.tasks.filter(x => x.id !== existingTask.id);
          closeModal();
          commit();
          toast('已删除任务');
        });
      }
      body.querySelector('#taskForm').addEventListener('submit', e => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const data = {
          title: String(fd.get('title') || '').trim(),
          discipline: fd.get('discipline'),
          status: fd.get('status'),
          priority: fd.get('priority'),
          stage: fd.get('stage'),
          gddId: fd.get('gddId') || '',
          estimate: String(fd.get('estimate') || '').trim()
        };
        if (!data.title) return;
        if (existingTask) Object.assign(existingTask, data);
        else p.tasks.unshift({ id: uid('t'), ...data });
        closeModal();
        commit();
        toast(existingTask ? '已更新任务' : '已添加任务到看板');
      });
    });
  }

  function renderKanban(container, p) {
    const filtered = p.tasks.filter(t => {
      if (kanbanFilterDisc !== 'all' && t.discipline !== kanbanFilterDisc) return false;
      if (kanbanFilterStage !== 'all' && t.stage !== kanbanFilterStage) return false;
      return true;
    });

    container.innerHTML = `
      <div class="stack-md">
        <div class="card row-between" style="padding:12px 14px;flex-wrap:wrap">
          <div class="row-gap-sm">
            <span class="small muted">学科筛选：</span>
            <button class="chip-btn" data-k-disc="all" style="${kanbanFilterDisc === 'all' ? 'border-color:var(--accent);color:#fff;background:var(--accent-soft)' : ''}">全部</button>
            ${DISCIPLINES.map(d => `
              <button class="chip-btn" data-k-disc="${d.id}" style="${kanbanFilterDisc === d.id ? 'border-color:var(--accent);color:#fff;background:var(--accent-soft)' : ''}">${d.name}</button>
            `).join('')}
            <select id="selKanbanStage" style="margin-left:6px">
              <option value="all">全部里程碑</option>
              ${STAGES.map(s => `<option value="${s.id}" ${kanbanFilterStage === s.id ? 'selected' : ''}>${s.num} ${s.name}</option>`).join('')}
            </select>
          </div>
          <button class="btn btn-primary btn-sm" id="btnNewTask">＋ 新建任务</button>
        </div>

        <div class="kanban-board">
          ${TASK_STATUSES.map((col, colIdx) => {
            const list = filtered.filter(t => t.status === col.id);
            return `
              <div class="kanban-col" data-col-status="${col.id}">
                <div class="kanban-col-header">
                  <span>${col.name}</span>
                  <span class="nav-badge">${list.length}</span>
                </div>
                ${list.map(t => {
                  const disc = DISCIPLINES.find(d => d.id === t.discipline) || DISCIPLINES[0];
                  const prioTag = t.priority === 'high' ? '<span class="tag tag-rose">P0</span>' : (t.priority === 'medium' ? '<span class="tag tag-amber">P1</span>' : '<span class="tag">P2</span>');
                  const gdd = p.gdd.find(g => g.id === t.gddId);
                  return `
                    <div class="task-card" draggable="true" data-task-id="${esc(t.id)}">
                      <div class="task-title">${esc(t.title)}</div>
                      <div class="task-meta">
                        <span class="tag ${disc.tag}">${disc.name}</span>
                        ${prioTag}
                        ${t.estimate ? `<span class="mini-tag mono">${esc(t.estimate)}</span>` : ''}
                      </div>
                      ${gdd ? `<div class="small muted">▤ ${esc(gdd.title.slice(0, 18))}</div>` : ''}
                      <div class="row-between" style="padding-top:4px;border-top:1px solid rgba(255,255,255,0.05)">
                        <div class="row-gap-xs">
                          ${colIdx > 0 ? `<button class="btn btn-sm btn-ghost" data-move-task="${esc(t.id)}" data-move-to="${TASK_STATUSES[colIdx - 1].id}" title="左移">←</button>` : ''}
                          ${colIdx < TASK_STATUSES.length - 1 ? `<button class="btn btn-sm btn-ghost" data-move-task="${esc(t.id)}" data-move-to="${TASK_STATUSES[colIdx + 1].id}" title="右移">→</button>` : ''}
                        </div>
                        <button class="btn btn-sm btn-ghost" data-edit-task="${esc(t.id)}">编辑</button>
                      </div>
                    </div>`;
                }).join('')}
              </div>`;
          }).join('')}
        </div>
      </div>
    `;

    container.querySelectorAll('[data-k-disc]').forEach(btn => {
      btn.addEventListener('click', () => { kanbanFilterDisc = btn.dataset.kDisc; renderKanban(container, p); });
    });
    container.querySelector('#selKanbanStage').addEventListener('change', e => {
      kanbanFilterStage = e.target.value;
      renderKanban(container, p);
    });
    container.querySelector('#btnNewTask').addEventListener('click', () => openTaskModal(null, ''));
    container.querySelectorAll('[data-edit-task]').forEach(btn => {
      btn.addEventListener('click', () => {
        const found = p.tasks.find(x => x.id === btn.dataset.editTask);
        if (found) openTaskModal(found);
      });
    });
    container.querySelectorAll('[data-move-task]').forEach(btn => {
      btn.addEventListener('click', () => {
        const found = p.tasks.find(x => x.id === btn.dataset.moveTask);
        if (found) { found.status = btn.dataset.moveTo; commit(); }
      });
    });

    // Drag & drop
    let draggedId = null;
    container.querySelectorAll('.task-card').forEach(card => {
      card.addEventListener('dragstart', e => {
        draggedId = card.dataset.taskId;
        e.dataTransfer.setData('text/plain', draggedId);
      });
    });
    container.querySelectorAll('.kanban-col').forEach(col => {
      col.addEventListener('dragover', e => { e.preventDefault(); col.classList.add('drag-over'); });
      col.addEventListener('dragleave', () => col.classList.remove('drag-over'));
      col.addEventListener('drop', e => {
        e.preventDefault();
        col.classList.remove('drag-over');
        const id = e.dataTransfer.getData('text/plain') || draggedId;
        const found = p.tasks.find(x => x.id === id);
        if (found && found.status !== col.dataset.colStatus) {
          found.status = col.dataset.colStatus;
          commit();
        }
      });
    });
  }

  // ==================== VIEW 5: ASSET PIPELINE MATRIX ====================
  function renderAssets(container, p) {
    const placeholders = p.assets.filter(a => a.stage === 'placeholder' || a.stage === 'concept').length;
    const ready = p.assets.filter(a => a.stage === 'integrated' || a.stage === 'final').length;
    const filtered = p.assets.filter(a => {
      if (assetFilterCat !== 'all' && a.category !== assetFilterCat) return false;
      if (assetFilterStage !== 'all' && a.stage !== assetFilterStage) return false;
      return true;
    });

    container.innerHTML = `
      <div class="stack-md">
        <div class="grid-3">
          <div class="kpi-card">
            <div class="kpi-label">资产总数</div>
            <div class="kpi-value">${p.assets.length}</div>
            <div class="kpi-sub">覆盖美术 / UI / 特效 / 音频 / 本地化</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">待替换占位 / 概念资产</div>
            <div class="kpi-value" style="color:${placeholders > 0 ? 'var(--amber)' : 'var(--emerald)'}">${placeholders}</div>
            <div class="kpi-sub">Beta 阶段 Content Lock 必须归零</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">已集成 / 终版锁定</div>
            <div class="kpi-value" style="color:var(--emerald)">${ready}</div>
            <div class="kpi-sub">完成率 ${p.assets.length ? Math.round((ready / p.assets.length) * 100) : 0}%</div>
          </div>
        </div>

        <div class="card row-between" style="padding:12px 14px;flex-wrap:wrap">
          <div class="row-gap-sm">
            <select id="selAssetCat">
              <option value="all">全部分类</option>
              ${ASSET_CATEGORIES.map(c => `<option value="${c.id}" ${assetFilterCat === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}
            </select>
            <select id="selAssetStage">
              <option value="all">全部管线状态</option>
              ${ASSET_STAGES.map(s => `<option value="${s.id}" ${assetFilterStage === s.id ? 'selected' : ''}>${s.name}</option>`).join('')}
            </select>
          </div>
          <button class="btn btn-primary btn-sm" id="btnAddAsset">＋ 新增资产条目</button>
        </div>

        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>资产名称</th>
                <th>分类</th>
                <th>管线状态（Content Lock 联动）</th>
                <th>负责人</th>
                <th>规格与备注</th>
                <th style="width:72px">操作</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length ? filtered.map(a => `
                <tr>
                  <td><input class="cell-input" data-asset-field="name" data-asset-id="${esc(a.id)}" value="${esc(a.name)}" /></td>
                  <td>
                    <select data-asset-field="category" data-asset-id="${esc(a.id)}">
                      ${ASSET_CATEGORIES.map(c => `<option value="${c.id}" ${c.id === a.category ? 'selected' : ''}>${c.name}</option>`).join('')}
                    </select>
                  </td>
                  <td>
                    <select data-asset-field="stage" data-asset-id="${esc(a.id)}">
                      ${ASSET_STAGES.map(s => `<option value="${s.id}" ${s.id === a.stage ? 'selected' : ''}>${s.name}</option>`).join('')}
                    </select>
                  </td>
                  <td><input class="cell-input" data-asset-field="owner" data-asset-id="${esc(a.id)}" value="${esc(a.owner || '')}" placeholder="负责人" /></td>
                  <td><input class="cell-input" data-asset-field="notes" data-asset-id="${esc(a.id)}" value="${esc(a.notes || '')}" placeholder="规格/分辨率/状态说明" /></td>
                  <td><button class="btn btn-sm btn-danger" data-del-asset="${esc(a.id)}">删</button></td>
                </tr>`).join('') : '<tr><td colspan="6" class="muted" style="text-align:center;padding:24px">暂无匹配资产条目</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelector('#selAssetCat').addEventListener('change', e => { assetFilterCat = e.target.value; renderAssets(container, p); });
    container.querySelector('#selAssetStage').addEventListener('change', e => { assetFilterStage = e.target.value; renderAssets(container, p); });
    container.querySelector('#btnAddAsset').addEventListener('click', () => {
      p.assets.unshift({
        id: uid('a'),
        name: '新游戏资产',
        category: assetFilterCat === 'all' ? 'character' : assetFilterCat,
        stage: 'concept',
        owner: '',
        notes: ''
      });
      commit();
    });
    container.querySelectorAll('[data-asset-field]').forEach(el => {
      const evName = el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(evName, () => {
        const item = p.assets.find(x => x.id === el.dataset.assetId);
        if (!item) return;
        item[el.dataset.assetField] = el.value;
        commit(el.tagName === 'SELECT');
      });
    });
    container.querySelectorAll('[data-del-asset]').forEach(btn => {
      btn.addEventListener('click', () => {
        p.assets = p.assets.filter(x => x.id !== btn.dataset.delAsset);
        commit();
      });
    });
  }

  // ==================== VIEW 6: BALANCE SHEET ====================
  function renderBalance(container, p) {
    if (!p.balanceSheets.length) {
      p.balanceSheets.push({ id: uid('bs'), name: '核心数值表', columns: ['名称', '数值', '备注'], rows: [['条目1', '100', '']] });
    }
    if (activeSheetIdx >= p.balanceSheets.length) activeSheetIdx = 0;
    const sheet = p.balanceSheets[activeSheetIdx];

    // Numeric summary per column
    const colStats = sheet.columns.map((_, cIdx) => {
      const nums = sheet.rows.map(r => Number(r[cIdx])).filter(n => Number.isFinite(n) && String(n).trim() !== '');
      if (nums.length < 2) return '—';
      const min = Math.min(...nums);
      const max = Math.max(...nums);
      const avg = (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1);
      return `min ${min} / avg ${avg} / max ${max}`;
    });

    container.innerHTML = `
      <div class="stack-md">
        <div class="card row-between" style="padding:12px 14px;flex-wrap:wrap">
          <div class="row-gap-xs" style="flex-wrap:wrap">
            ${p.balanceSheets.map((bs, idx) => `
              <button class="btn btn-sm ${idx === activeSheetIdx ? 'btn-primary' : 'btn-ghost'}" data-sheet-idx="${idx}">${esc(bs.name)}</button>
            `).join('')}
            <button class="btn btn-sm" id="btnNewSheet">＋ 新建表格</button>
          </div>
          <div class="row-gap-xs">
            <button class="btn btn-sm" id="btnAddRow">＋ 加一行</button>
            <button class="btn btn-sm" id="btnAddCol">＋ 加一列</button>
            <button class="btn btn-sm btn-ghost" id="btnExportCsv">导出 CSV</button>
            <button class="btn btn-sm btn-danger" id="btnDelSheet">删表</button>
          </div>
        </div>

        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th style="width:44px">#</th>
                ${sheet.columns.map((col, cIdx) => `
                  <th>
                    <input class="cell-input" style="font-weight:700;color:var(--text)" data-col-head="${cIdx}" value="${esc(col)}" />
                  </th>`).join('')}
                <th style="width:60px">删行</th>
              </tr>
            </thead>
            <tbody>
              ${sheet.rows.map((row, rIdx) => `
                <tr>
                  <td class="mono muted">${rIdx + 1}</td>
                  ${sheet.columns.map((_, cIdx) => `
                    <td><input class="cell-input mono" data-r="${rIdx}" data-c="${cIdx}" value="${esc(row[cIdx] ?? '')}" /></td>
                  `).join('')}
                  <td><button class="btn btn-sm btn-ghost" data-del-row="${rIdx}">✕</button></td>
                </tr>`).join('')}
              <tr style="background:#111622">
                <td class="small muted">统计</td>
                ${colStats.map(st => `<td class="small mono muted">${esc(st)}</td>`).join('')}
                <td></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-sheet-idx]').forEach(btn => {
      btn.addEventListener('click', () => { activeSheetIdx = Number(btn.dataset.sheetIdx); renderBalance(container, p); });
    });
    container.querySelector('#btnNewSheet').addEventListener('click', () => {
      const name = prompt('新数值表名称（如：装备掉率表 / 关卡难度曲线）：', '新数值平衡表');
      if (!name || !name.trim()) return;
      p.balanceSheets.push({
        id: uid('bs'),
        name: name.trim(),
        columns: ['条目', '基础值', '倍率', '备注'],
        rows: [['样本 1', '10', '1.0', '']]
      });
      activeSheetIdx = p.balanceSheets.length - 1;
      commit();
    });
    container.querySelector('#btnAddRow').addEventListener('click', () => {
      sheet.rows.push(sheet.columns.map((_, i) => i === 0 ? '新条目' : '0'));
      commit();
    });
    container.querySelector('#btnAddCol').addEventListener('click', () => {
      const name = prompt('新增列名称：', '新属性');
      if (!name || !name.trim()) return;
      sheet.columns.push(name.trim());
      sheet.rows.forEach(r => r.push(''));
      commit();
    });
    container.querySelector('#btnDelSheet').addEventListener('click', () => {
      if (p.balanceSheets.length <= 1) return toast('至少保留一张数值表', 'err');
      if (!confirm(`确定删除数值表「${sheet.name}」？`)) return;
      p.balanceSheets.splice(activeSheetIdx, 1);
      activeSheetIdx = 0;
      commit();
    });
    container.querySelector('#btnExportCsv').addEventListener('click', () => {
      const csvRows = [sheet.columns, ...sheet.rows].map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','));
      downloadFile(`${sheet.name}.csv`, '\uFEFF' + csvRows.join('\n'), 'text/csv;charset=utf-8');
      toast('已导出 CSV');
    });
    container.querySelectorAll('[data-col-head]').forEach(inp => {
      inp.addEventListener('input', () => { sheet.columns[Number(inp.dataset.colHead)] = inp.value; commit(false); });
    });
    container.querySelectorAll('[data-r]').forEach(inp => {
      inp.addEventListener('change', () => {
        sheet.rows[Number(inp.dataset.r)][Number(inp.dataset.c)] = inp.value;
        commit();
      });
    });
    container.querySelectorAll('[data-del-row]').forEach(btn => {
      btn.addEventListener('click', () => { sheet.rows.splice(Number(btn.dataset.delRow), 1); commit(); });
    });
  }

  // ==================== VIEW 7: PLAYTEST & QA BUGS ====================
  function renderQa(container, p) {
    container.innerHTML = `
      <div class="grid-2" style="align-items:start">
        <div class="card stack-md">
          <div class="card-header" style="margin-bottom:0">
            <div>
              <h2 class="card-title">试玩测试日志（Playtest Log）</h2>
              <div class="muted small">每 2–4 周给真实玩家试玩，记录卡点与直觉反馈</div>
            </div>
            <button class="btn btn-sm btn-primary" id="btnAddPlaytest">＋ 记录试玩</button>
          </div>
          <div class="stack-sm">
            ${p.playtests.length ? p.playtests.map(pt => `
              <div class="card" style="background:var(--bg-input);padding:12px">
                <div class="row-between" style="margin-bottom:6px">
                  <div class="row-gap-xs">
                    <span class="tag tag-cyan mono">${esc(pt.version || 'v0.x')}</span>
                    <span class="small muted">${esc(pt.date)} · ${esc(pt.testers)}</span>
                  </div>
                  <button class="btn btn-sm btn-ghost" data-del-pt="${esc(pt.id)}">删除</button>
                </div>
                <div class="small" style="margin-bottom:4px"><strong style="color:var(--emerald)">爽点/亮点：</strong>${esc(pt.highlights)}</div>
                <div class="small" style="margin-bottom:4px"><strong style="color:var(--amber)">卡点/槽点：</strong>${esc(pt.painPoints)}</div>
                <div class="small"><strong style="color:var(--accent)">迭代决策：</strong>${esc(pt.actions)}</div>
              </div>`).join('') : '<div class="muted small">暂无试玩记录。哪怕只有白盒原型，也建议尽快找朋友试玩并记下第一条反馈！</div>'}
          </div>
        </div>

        <div class="card stack-md">
          <div class="card-header" style="margin-bottom:0">
            <div>
              <h2 class="card-title">缺陷分级库（Bug Tracker）</h2>
              <div class="muted small">Blocker / Critical 归零是 Beta 封版的硬门禁</div>
            </div>
            <button class="btn btn-sm btn-danger" id="btnAddBug">＋ 提交缺陷</button>
          </div>
          <div class="stack-sm">
            ${p.bugs.length ? p.bugs.map(b => {
              const sev = BUG_SEVERITIES.find(s => s.id === b.severity) || BUG_SEVERITIES[2];
              return `
                <div class="card" style="background:var(--bg-input);padding:12px;opacity:${b.status === 'closed' ? '0.62' : '1'}">
                  <div class="row-between" style="margin-bottom:6px">
                    <div class="row-gap-xs">
                      <span class="tag ${sev.tag}">${sev.name}</span>
                      <span class="mini-tag mono">${esc(b.version || '')}</span>
                    </div>
                    <div class="row-gap-xs">
                      <select data-bug-status="${esc(b.id)}" style="padding:3px 6px;font-size:12px">
                        <option value="open" ${b.status === 'open' ? 'selected' : ''}>待修复</option>
                        <option value="fixing" ${b.status === 'fixing' ? 'selected' : ''}>修复中</option>
                        <option value="closed" ${b.status === 'closed' ? 'selected' : ''}>已验证关闭</option>
                      </select>
                      <button class="btn btn-sm btn-ghost" data-del-bug="${esc(b.id)}">✕</button>
                    </div>
                  </div>
                  <div style="font-weight:600;margin-bottom:4px;${b.status === 'closed' ? 'text-decoration:line-through' : ''}">${esc(b.title)}</div>
                  ${b.steps ? `<div class="small muted">复现步骤：${esc(b.steps)}</div>` : ''}
                </div>`;
            }).join('') : '<div class="muted small">当前无记录缺陷。</div>'}
          </div>
        </div>
      </div>
    `;

    container.querySelector('#btnAddPlaytest').addEventListener('click', () => {
      openModal('记录试玩测试（Playtest）', `
        <form id="ptForm" class="stack-md">
          <div class="grid-3">
            <label class="field"><span>测试日期</span><input type="date" name="date" value="${new Date().toISOString().slice(0, 10)}" /></label>
            <label class="field"><span>构建版本</span><input type="text" name="version" placeholder="如 v0.3-slice" required /></label>
            <label class="field"><span>测试人群</span><input type="text" name="testers" placeholder="如 5位群友/Steam试玩" required /></label>
          </div>
          <label class="field"><span>玩家最爽的瞬间 / 正向反馈</span><textarea name="highlights" rows="2"></textarea></label>
          <label class="field"><span>玩家卡住 / 困惑 / 觉得无聊的地方</span><textarea name="painPoints" rows="2" required></textarea></label>
          <label class="field"><span>下一步修改决策</span><textarea name="actions" rows="2"></textarea></label>
          <div class="row-between"><span></span><button type="submit" class="btn btn-primary">保存试玩日志</button></div>
        </form>
      `, body => {
        body.querySelector('#ptForm').addEventListener('submit', e => {
          e.preventDefault();
          const fd = new FormData(e.target);
          p.playtests.unshift({
            id: uid('pt'),
            date: fd.get('date'),
            version: fd.get('version'),
            testers: fd.get('testers'),
            highlights: fd.get('highlights'),
            painPoints: fd.get('painPoints'),
            actions: fd.get('actions')
          });
          closeModal();
          commit();
          toast('已记录试玩日志');
        });
      });
    });

    container.querySelector('#btnAddBug').addEventListener('click', () => {
      openModal('提交缺陷（Bug）', `
        <form id="bugForm" class="stack-md">
          <label class="field"><span>缺陷标题 *</span><input type="text" name="title" required placeholder="简要描述问题现象" /></label>
          <div class="grid-2">
            <label class="field">
              <span>严重级别</span>
              <select name="severity">
                ${BUG_SEVERITIES.map(s => `<option value="${s.id}">${s.name}</option>`).join('')}
              </select>
            </label>
            <label class="field"><span>发现版本</span><input type="text" name="version" placeholder="如 v0.4-alpha" /></label>
          </div>
          <label class="field"><span>复现步骤与预期行为</span><textarea name="steps" rows="3"></textarea></label>
          <div class="row-between"><span></span><button type="submit" class="btn btn-danger">提交缺陷</button></div>
        </form>
      `, body => {
        body.querySelector('#bugForm').addEventListener('submit', e => {
          e.preventDefault();
          const fd = new FormData(e.target);
          p.bugs.unshift({
            id: uid('bug'),
            title: fd.get('title'),
            severity: fd.get('severity'),
            status: 'open',
            version: fd.get('version'),
            steps: fd.get('steps')
          });
          closeModal();
          commit();
          toast('已登记缺陷');
        });
      });
    });

    container.querySelectorAll('[data-del-pt]').forEach(btn => {
      btn.addEventListener('click', () => { p.playtests = p.playtests.filter(x => x.id !== btn.dataset.delPt); commit(); });
    });
    container.querySelectorAll('[data-bug-status]').forEach(sel => {
      sel.addEventListener('change', () => {
        const b = p.bugs.find(x => x.id === sel.dataset.bugStatus);
        if (b) { b.status = sel.value; commit(); }
      });
    });
    container.querySelectorAll('[data-del-bug]').forEach(btn => {
      btn.addEventListener('click', () => { p.bugs = p.bugs.filter(x => x.id !== btn.dataset.delBug); commit(); });
    });
  }

  // ==================== VIEW 8: RELEASE & MARKETING ====================
  function renderRelease(container, p) {
    const r = p.release;
    const wishPct = r.wishlistTarget > 0 ? Math.min(100, Math.round((r.wishlistCurrent / r.wishlistTarget) * 100)) : 0;
    const doneCount = r.checklist.filter(i => i.done).length;

    container.innerHTML = `
      <div class="stack-lg">
        <div class="card stack-md">
          <div class="card-header" style="margin-bottom:0">
            <h2 class="card-title">发售目标与愿望单追踪</h2>
            <span class="tag tag-emerald">清单完成 ${doneCount}/${r.checklist.length}</span>
          </div>
          <div class="grid-4">
            <label class="field"><span>预计发售日期</span><input type="date" id="relDate" value="${esc(r.targetDate || '')}" /></label>
            <label class="field"><span>当前愿望单数</span><input type="number" id="relWishCur" value="${Number(r.wishlistCurrent || 0)}" min="0" /></label>
            <label class="field"><span>目标愿望单数</span><input type="number" id="relWishTarget" value="${Number(r.wishlistTarget || 5000)}" min="1" /></label>
            <label class="field"><span>商店页链接（Steam/TapTap）</span><input type="url" id="relStoreUrl" value="${esc(r.storeUrl || '')}" placeholder="https://store.steampowered.com/..." /></label>
          </div>
          <div class="stack-sm">
            <div class="row-between small">
              <span class="muted">愿望单达成进度</span>
              <span class="mono">${r.wishlistCurrent || 0} / ${r.wishlistTarget || 0} (${wishPct}%)</span>
            </div>
            <div class="progress-track"><div class="progress-fill emerald" style="width:${wishPct}%"></div></div>
          </div>
        </div>

        <div class="grid-2" style="align-items:start">
          <div class="card stack-md">
            <div class="card-header" style="margin-bottom:0">
              <h2 class="card-title">上架与宣发检查表</h2>
              <button class="btn btn-sm" id="btnAddRelCheck">＋ 自定义项</button>
            </div>
            <div class="stack-sm">
              ${r.checklist.map(item => `
                <label class="gate-item ${item.done ? 'ok' : ''}">
                  <input type="checkbox" ${item.done ? 'checked' : ''} data-rel-cb="${esc(item.id)}" />
                  <div style="flex:1">
                    <span class="mini-tag" style="margin-right:6px">${esc(item.category || '宣发')}</span>
                    <span>${esc(item.label)}</span>
                  </div>
                </label>`).join('')}
            </div>
          </div>

          <div class="card stack-md">
            <div class="card-header" style="margin-bottom:0">
              <h2 class="card-title">Devlog 开发日志记录</h2>
              <button class="btn btn-sm btn-primary" id="btnAddDevlog">＋ 记录 Devlog</button>
            </div>
            <div class="muted small">避免闭门造车：在 B站 / 机核 / 小黑盒 / Reddit 持续发开发进展。</div>
            <div class="stack-sm">
              ${r.devlogs.length ? r.devlogs.map(dl => `
                <div class="card" style="background:var(--bg-input);padding:10px 12px">
                  <div class="row-between">
                    <span class="small muted">${esc(dl.date)} · ${esc(dl.channel)}</span>
                    <button class="btn btn-sm btn-ghost" data-del-dl="${esc(dl.id)}">删除</button>
                  </div>
                  <div style="font-weight:600;margin-top:4px">${esc(dl.title)}</div>
                  ${dl.link ? `<a href="${esc(dl.link)}" target="_blank" rel="noopener" class="small" style="color:var(--cyan)">${esc(dl.link)}</a>` : ''}
                </div>`).join('') : '<div class="muted small">还没有发布记录。</div>'}
            </div>
          </div>
        </div>
      </div>
    `;

    container.querySelector('#relDate').addEventListener('change', e => { r.targetDate = e.target.value; commit(false); });
    container.querySelector('#relWishCur').addEventListener('change', e => { r.wishlistCurrent = Math.max(0, Number(e.target.value) || 0); commit(); });
    container.querySelector('#relWishTarget').addEventListener('change', e => { r.wishlistTarget = Math.max(1, Number(e.target.value) || 1); commit(); });
    container.querySelector('#relStoreUrl').addEventListener('input', e => { r.storeUrl = e.target.value; commit(false); });

    container.querySelectorAll('[data-rel-cb]').forEach(cb => {
      cb.addEventListener('change', () => {
        const item = r.checklist.find(x => x.id === cb.dataset.relCb);
        if (item) { item.done = cb.checked; commit(); }
      });
    });
    container.querySelector('#btnAddRelCheck').addEventListener('click', () => {
      const label = prompt('输入新增发行检查项：');
      if (label && label.trim()) {
        r.checklist.push({ id: uid('rc'), category: '自定义', label: label.trim(), done: false });
        commit();
      }
    });
    container.querySelector('#btnAddDevlog').addEventListener('click', () => {
      openModal('记录 Devlog 开发日志', `
        <form id="dlForm" class="stack-md">
          <div class="grid-2">
            <label class="field"><span>发布日期</span><input type="date" name="date" value="${new Date().toISOString().slice(0, 10)}" /></label>
            <label class="field"><span>发布渠道</span><input type="text" name="channel" placeholder="B站 / 机核 / 小黑盒 / Reddit" required /></label>
          </div>
          <label class="field"><span>日志标题 *</span><input type="text" name="title" required placeholder="例：Devlog #2 战斗手感调优全记录" /></label>
          <label class="field"><span>链接（可选）</span><input type="url" name="link" placeholder="https://..." /></label>
          <div class="row-between"><span></span><button type="submit" class="btn btn-primary">保存记录</button></div>
        </form>
      `, body => {
        body.querySelector('#dlForm').addEventListener('submit', e => {
          e.preventDefault();
          const fd = new FormData(e.target);
          r.devlogs.unshift({ id: uid('dl'), date: fd.get('date'), channel: fd.get('channel'), title: fd.get('title'), link: fd.get('link') });
          closeModal();
          commit();
          toast('已记录 Devlog');
        });
      });
    });
    container.querySelectorAll('[data-del-dl]').forEach(btn => {
      btn.addEventListener('click', () => { r.devlogs = r.devlogs.filter(x => x.id !== btn.dataset.delDl); commit(); });
    });
  }

  // ==================== VIEW 9: PROTOTYPE PLAYGROUND ====================
  function renderPrototype(container, p) {
    const protoProjects = state.projects.filter(x => x.prototypeUrl);
    const hasUrl = Boolean(p.prototypeUrl && p.prototypeUrl.trim());
    const ev = Store.evaluateProject(p);

    container.innerHTML = `
      <div class="stack-md">
        <div class="card row-between" style="padding:10px 14px;flex-wrap:wrap">
          <div class="row-gap-xs" style="flex-wrap:wrap">
            <span class="small muted">切换实测原型：</span>
            ${protoProjects.map(proj => `
              <button class="btn btn-sm ${proj.id === p.id ? 'btn-coral' : 'btn-ghost'}" data-sw-proto="${esc(proj.id)}">▶ ${esc(proj.name)}</button>
            `).join('')}
          </div>
          <div class="row-gap-xs">
            <button class="btn btn-sm" id="btnProtoReload" ${!hasUrl ? 'disabled' : ''}>🔄 重载原型</button>
            <button class="btn btn-sm" id="btnProtoToggleWidth">${protoWideMode ? '📱 竖屏 390px' : '🖥 宽屏模式'}</button>
            ${hasUrl ? `<a class="btn btn-sm btn-ghost" href="${esc(p.prototypeUrl)}" target="_blank" rel="noopener">↗ 新标签全屏</a>` : ''}
          </div>
        </div>

        <div class="proto-layout ${protoWideMode ? 'wide-mode' : ''}">
          <div class="phone-stage">
            <div class="phone-bezel">
              <div class="phone-statusbar">
                <span class="mono">01:25 · 5G</span>
                <span style="font-weight:600;color:var(--text)">${esc(p.name.split('（')[0])}</span>
                <span class="wx-capsule">••• | ◉</span>
              </div>
              ${hasUrl
                ? `<iframe id="protoIframe" class="proto-iframe" src="${esc(p.prototypeUrl)}" title="${esc(p.name)} 白盒原型"></iframe>`
                : `<div style="padding:48px 20px;text-align:center" class="stack-md">
                    <div class="muted">当前项目尚未绑定 HTML5 白盒原型路径。</div>
                    <div class="row-gap-xs" style="justify-content:center">
                      <input type="text" id="inpBindProtoUrl" placeholder="输入相对路径如 prototypes/demo.html" style="width:260px" />
                      <button class="btn btn-sm btn-primary" id="btnSaveProtoUrl">绑定</button>
                    </div>
                  </div>`}
            </div>
          </div>

          <div class="stack-md">
            <div class="card stack-sm">
              <div class="card-header" style="margin-bottom:0">
                <h2 class="card-title">项目规格与 30 秒钩子对照</h2>
                ${p.packageLimitMB ? `<span class="tag tag-cyan mono">首包红线 ≤ ${p.packageLimitMB}MB</span>` : ''}
              </div>
              <div class="small" style="padding:10px 12px;background:var(--bg-input);border-radius:8px;border:1px solid var(--border)">
                <strong style="color:var(--accent)">前 30 秒钩子：</strong>${esc(p.hook30s || p.concept.pitch || '暂无描述')}
              </div>
              <div class="row-gap-xs" style="flex-wrap:wrap;padding-top:4px">
                <span class="tag">当前阶段：${ev.currentGate.num} ${esc(ev.currentGate.name)}</span>
                <span class="tag tag-emerald">已记录试玩 ${p.playtests.length} 次</span>
                <span class="tag">引擎：${esc(p.concept.engine)}</span>
              </div>
            </div>

            ${Array.isArray(p.iaaPlacements) && p.iaaPlacements.length ? `
              <div class="card stack-sm">
                <h2 class="card-title">IAA 激励视频变现卡点核对</h2>
                ${p.iaaPlacements.map(ad => `
                  <div class="iaa-card">
                    <div class="row-between">
                      <strong style="font-size:13px">${esc(ad.name)}</strong>
                      <span class="mini-tag">${esc(ad.trigger)}</span>
                    </div>
                    <div class="small muted" style="margin-top:3px">${esc(ad.effect)} · ${esc(ad.note || '')}</div>
                  </div>`).join('')}
              </div>` : ''}

            <div class="card stack-md">
              <div class="card-header" style="margin-bottom:0">
                <h2 class="card-title">⚡ 边玩边记 · 快速追加试玩日志</h2>
                <span class="small muted">自动同步到 QA 与阶段门</span>
              </div>
              <form id="quickPlaytestForm" class="stack-sm">
                <div class="grid-2">
                  <label class="field"><span>版本标签</span><input type="text" name="version" value="${esc((p.prototypeUrl || '').split('/').pop() || 'v0.1')}" required /></label>
                  <label class="field"><span>试玩人</span><input type="text" name="testers" value="制作人实测" required /></label>
                </div>
                <label class="field"><span>手感爽点 / 亮点</span><textarea name="highlights" rows="2" placeholder="例：音效与震动反馈清脆，30秒内进入状态..."></textarea></label>
                <label class="field"><span>卡点 / 问题（必填）</span><textarea name="painPoints" rows="2" required placeholder="例：第2关某处提示不够明显，或屏幕适配有遮挡..."></textarea></label>
                <label class="field"><span>下一步修改决策</span><textarea name="actions" rows="2" placeholder="例：放大按钮热区，优化前3秒引导..."></textarea></label>
                <div class="row-between">
                  <button type="button" class="btn btn-sm btn-ghost" id="btnProtoGoQa">查看全部试玩与 Bug →</button>
                  <button type="submit" class="btn btn-sm btn-emerald">保存本次试玩日志</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-sw-proto]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.activeProjectId = btn.dataset.swProto;
        selectedGddId = null;
        activeSheetIdx = 0;
        Store.saveState(state);
        renderAll();
      });
    });

    const reloadBtn = container.querySelector('#btnProtoReload');
    if (reloadBtn) {
      reloadBtn.addEventListener('click', () => {
        const ifr = document.getElementById('protoIframe');
        if (ifr) ifr.src = ifr.src;
      });
    }

    container.querySelector('#btnProtoToggleWidth').addEventListener('click', () => {
      protoWideMode = !protoWideMode;
      renderPrototype(container, p);
    });

    const bindBtn = container.querySelector('#btnSaveProtoUrl');
    if (bindBtn) {
      bindBtn.addEventListener('click', () => {
        const val = container.querySelector('#inpBindProtoUrl').value.trim();
        if (val) { p.prototypeUrl = val; commit(); }
      });
    }

    container.querySelector('#btnProtoGoQa').addEventListener('click', () => switchView('qa'));

    container.querySelector('#quickPlaytestForm').addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      p.playtests.unshift({
        id: uid('pt'),
        date: new Date().toISOString().slice(0, 10),
        version: String(fd.get('version') || ''),
        testers: String(fd.get('testers') || ''),
        highlights: String(fd.get('highlights') || ''),
        painPoints: String(fd.get('painPoints') || ''),
        actions: String(fd.get('actions') || '')
      });
      commit();
      toast('已保存试玩反馈并同步到 QA 与阶段门');
    });
  }

  // ==================== MODALS: NEW PROJECT / SYNC / SECURITY / AI ====================
  function openNewProjectModal() {
    openModal('新建游戏项目（选择行业预设模板）', `
      <form id="newProjForm" class="stack-md">
        <label class="field">
          <span>游戏项目名称 *</span>
          <input type="text" name="name" required placeholder="例：代号·星火 / 暗夜酒馆" />
        </label>
        <label class="field">
          <span>起步模板</span>
          <select name="template">
            <option value="wechat_iaa">微信小游戏纯单机 IAA（含首包红线、激励视频位与微信提审清单）</option>
            <option value="roguelike">2D 动作肉鸽 / Roguelike（含完整示例数据与数值表）</option>
            <option value="rpg">RPG 探索冒险（含商贸/地图/角色设计树）</option>
            <option value="avg">剧情向悬疑 AVG / 互动小说（含分支与立绘配音管线）</option>
            <option value="blank">空白独立游戏项目（干净起步，自带 7 阶段门禁）</option>
          </select>
        </label>
        <div class="row-between" style="padding-top:6px">
          <span></span>
          <div class="row-gap-xs">
            <button type="button" class="btn btn-ghost" id="btnCancelNP">取消</button>
            <button type="submit" class="btn btn-primary">创建并切换</button>
          </div>
        </div>
      </form>
    `, body => {
      body.querySelector('#btnCancelNP').addEventListener('click', closeModal);
      body.querySelector('#newProjForm').addEventListener('submit', e => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const proj = createProjectFromTemplate(fd.get('template'), String(fd.get('name') || '').trim());
        state.projects.unshift(proj);
        state.activeProjectId = proj.id;
        selectedGddId = null;
        activeSheetIdx = 0;
        closeModal();
        commit();
        toast(`已创建项目「${proj.name}」`);
      });
    });
  }

  function openSyncModal() {
    const cfg = Sync.loadConfig();
    openModal('GitHub 云端同步存档（Token 仅存本地浏览器）', `
      <div class="stack-md">
        <div class="muted small">无需服务器与信用卡，直接用 GitHub 仓库保存你的工作台 JSON 存档。建议使用仅授权单个仓库 <code>Contents: Read & Write</code> 的 Fine-grained PAT。</div>
        <form id="syncForm" class="stack-md">
          <div class="grid-2">
            <label class="field"><span>GitHub 仓库 (owner/repo)</span><input type="text" name="repo" value="${esc(cfg.repo)}" placeholder="hermes19870/game-studio-data" /></label>
            <label class="field"><span>分支</span><input type="text" name="branch" value="${esc(cfg.branch || 'main')}" /></label>
          </div>
          <label class="field"><span>存档文件路径</span><input type="text" name="path" value="${esc(cfg.path || 'data/game-studio-workbench.json')}" /></label>
          <label class="field"><span>GitHub Personal Access Token (PAT)</span><input type="password" name="token" value="${esc(cfg.token)}" placeholder="github_pat_... 或 ghp_..." /></label>
          <label class="row-gap-xs small">
            <input type="checkbox" name="encryptWithLock" ${cfg.encryptWithLock ? 'checked' : ''} />
            <span>推送到 GitHub 前使用 AES-256-GCM 加密（公开仓库也能安全存放私密设定）</span>
          </label>
          <label class="field"><span>加解密口令（勾选加密或拉取加密存档时填写）</span><input type="password" name="passphrase" value="${esc(sessionPassphrase)}" placeholder="留空则默认使用当前解锁口令" /></label>
          <div id="syncMsg" class="small muted">${cfg.lastSyncAt ? `上次同步时间：${new Date(cfg.lastSyncAt).toLocaleString()}` : '尚未同步过'}</div>
          <div class="row-between" style="flex-wrap:wrap;gap:8px">
            <button type="button" class="btn btn-ghost" id="btnTestSync">测试连接</button>
            <div class="row-gap-xs">
              <button type="button" class="btn" id="btnPullSync">↓ 从云端拉取</button>
              <button type="button" class="btn btn-primary" id="btnPushSync">↑ 推送到 GitHub</button>
            </div>
          </div>
        </form>
      </div>
    `, body => {
      const form = body.querySelector('#syncForm');
      const msgEl = body.querySelector('#syncMsg');
      const readForm = () => {
        const fd = new FormData(form);
        const nextCfg = {
          ...Sync.loadConfig(),
          repo: String(fd.get('repo') || '').trim(),
          branch: String(fd.get('branch') || 'main').trim() || 'main',
          path: String(fd.get('path') || 'data/game-studio-workbench.json').trim(),
          token: String(fd.get('token') || '').trim(),
          encryptWithLock: form.querySelector('[name="encryptWithLock"]').checked
        };
        Sync.saveConfig(nextCfg);
        updateChrome();
        return { nextCfg, passphrase: String(fd.get('passphrase') || '').trim() || sessionPassphrase };
      };

      body.querySelector('#btnTestSync').addEventListener('click', async () => {
        try {
          const { nextCfg } = readForm();
          msgEl.textContent = '正在测试连接...';
          const info = await Sync.testConnection(nextCfg);
          msgEl.innerHTML = `<span style="color:var(--emerald)">✓ 连接成功：${esc(info.fullName)}（${info.private ? '私有仓库' : '公开仓库'}，默认分支 ${esc(info.defaultBranch)}）</span>`;
        } catch (err) {
          msgEl.innerHTML = `<span style="color:var(--rose)">✕ ${esc(err.message)}</span>`;
        }
      });

      body.querySelector('#btnPushSync').addEventListener('click', async () => {
        try {
          const { passphrase } = readForm();
          msgEl.textContent = '正在推送到 GitHub...';
          const saved = await Sync.pushState(state, passphrase);
          msgEl.innerHTML = `<span style="color:var(--emerald)">✓ 推送成功！时间：${new Date(saved.lastSyncAt).toLocaleString()}</span>`;
          updateChrome();
          toast('已同步到 GitHub 云端');
        } catch (err) {
          msgEl.innerHTML = `<span style="color:var(--rose)">✕ ${esc(err.message)}</span>`;
        }
      });

      body.querySelector('#btnPullSync').addEventListener('click', async () => {
        try {
          const { passphrase } = readForm();
          if (!confirm('拉取云端存档将覆盖当前浏览器中的工作台数据，确定继续吗？')) return;
          msgEl.textContent = '正在从 GitHub 拉取...';
          const remoteState = await Sync.pullState(passphrase);
          state = remoteState;
          Store.saveState(state);
          closeModal();
          renderAll();
          toast('已从 GitHub 恢复云端存档');
        } catch (err) {
          msgEl.innerHTML = `<span style="color:var(--rose)">✕ ${esc(err.message)}</span>`;
        }
      });
    });
  }

  function openSecurityModal() {
    const lockCfg = Store.loadLockConfig();
    openModal('前端密码锁与本地备份', `
      <div class="stack-lg">
        <div class="card stack-md" style="background:var(--bg-input)">
          <strong>🔒 本地密码锁（当前：${lockCfg ? '已启用' : '未启用'}）</strong>
          <div class="muted small">部署在公开 Cloudflare Pages 域名时，开启口令锁可防止他人在本机直接查看你的游戏设定；口令仅在本地经 PBKDF2-SHA256 哈希校验。</div>
          <form id="lockCfgForm" class="stack-sm">
            <label class="field">
              <span>${lockCfg ? '设置新口令' : '设置解锁口令'}</span>
              <input type="password" name="pwd" placeholder="至少 4 位字符" minlength="4" required />
            </label>
            <div class="row-gap-sm">
              <button type="submit" class="btn btn-primary btn-sm">${lockCfg ? '更新口令' : '启用密码锁'}</button>
              ${lockCfg ? '<button type="button" id="btnDisableLock" class="btn btn-danger btn-sm">关闭密码锁</button>' : ''}
            </div>
          </form>
        </div>

        <div class="card stack-md" style="background:var(--bg-input)">
          <strong>💾 本地 JSON 存档备份与恢复</strong>
          <div class="row-gap-sm">
            <button type="button" id="btnExportJson" class="btn btn-sm">导出全部项目 (.json)</button>
            <button type="button" id="btnImportJson" class="btn btn-sm">导入备份 (.json)</button>
            <button type="button" id="btnResetDemo" class="btn btn-sm btn-danger">重置示例数据</button>
          </div>
        </div>
      </div>
    `, body => {
      body.querySelector('#lockCfgForm').addEventListener('submit', async e => {
        e.preventDefault();
        const pwd = String(new FormData(e.target).get('pwd') || '');
        if (pwd.length < 4) return;
        const salt = Store.randomSaltB64();
        const hash = await Store.hashPassword(pwd, salt);
        Store.saveLockConfig({ salt, hash, updatedAt: new Date().toISOString() });
        sessionPassphrase = pwd;
        closeModal();
        updateChrome();
        toast('工作台密码锁已生效');
      });
      const disBtn = body.querySelector('#btnDisableLock');
      if (disBtn) {
        disBtn.addEventListener('click', () => {
          if (!confirm('确定关闭本地密码锁吗？')) return;
          Store.saveLockConfig(null);
          sessionPassphrase = '';
          closeModal();
          updateChrome();
          toast('已关闭密码锁');
        });
      }
      body.querySelector('#btnExportJson').addEventListener('click', () => {
        downloadFile(`game-studio-workbench-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(state, null, 2), 'application/json');
        toast('已导出全部项目 JSON');
      });
      body.querySelector('#btnImportJson').addEventListener('click', () => {
        document.getElementById('jsonImportInput').click();
      });
      body.querySelector('#btnResetDemo').addEventListener('click', () => {
        if (!confirm('重置将清空当前本地修改并恢复默认示例项目，确定继续吗？')) return;
        localStorage.removeItem('gsw_workbench_state_v1');
        state = Store.loadState();
        selectedGddId = null;
        closeModal();
        renderAll();
        toast('已重置为示例数据');
      });
    });
  }

  function openAiSettingsModal() {
    const cfg = AI.loadConfig();
    openModal('配置 AI 策划助手（Key 仅存本地浏览器）', `
      <form id="aiCfgForm" class="stack-md">
        <label class="field">
          <span>服务商预设</span>
          <select name="provider" id="aiProvSel">
            ${Object.entries(AI.PRESET_PROVIDERS).map(([k, v]) =>
              `<option value="${k}" ${cfg.provider === k ? 'selected' : ''}>${v.label}</option>`
            ).join('')}
          </select>
        </label>
        <label class="field"><span>API Base URL（OpenAI 兼容格式）</span><input type="url" name="baseUrl" id="aiBaseUrl" value="${esc(cfg.baseUrl)}" required /></label>
        <label class="field"><span>模型名称（Model）</span><input type="text" name="model" id="aiModel" value="${esc(cfg.model)}" required /></label>
        <label class="field"><span>API Key（仅存本机 localStorage）</span><input type="password" name="apiKey" value="${esc(cfg.apiKey)}" placeholder="sk-..." /></label>
        <div class="row-between">
          <span class="muted small">浏览器直连所填接口，不经过任何第三方中转。</span>
          <button type="submit" class="btn btn-primary">保存配置</button>
        </div>
      </form>
    `, body => {
      const sel = body.querySelector('#aiProvSel');
      sel.addEventListener('change', () => {
        const preset = AI.PRESET_PROVIDERS[sel.value];
        if (preset && preset.baseUrl) {
          body.querySelector('#aiBaseUrl').value = preset.baseUrl;
          body.querySelector('#aiModel').value = preset.model;
        }
      });
      body.querySelector('#aiCfgForm').addEventListener('submit', e => {
        e.preventDefault();
        const fd = new FormData(e.target);
        AI.saveConfig({
          provider: fd.get('provider'),
          baseUrl: String(fd.get('baseUrl') || '').trim(),
          model: String(fd.get('model') || '').trim(),
          apiKey: String(fd.get('apiKey') || '').trim()
        });
        closeModal();
        updateChrome();
        toast('已保存 AI 助手配置');
      });
    });
  }

  // ==================== AI DRAWER LOGIC ====================
  function renderAiMessages() {
    const box = document.getElementById('aiMessages');
    if (!aiHistory.length) {
      box.innerHTML = `<div class="ai-msg system">👋 我是你的独立游戏策划与制作助手。点击上方快捷按钮（如「范围膨胀体检」「拆解本阶段任务」）或直接提问，我会自动读取当前项目的定位、支柱、Anti-Goals 与阶段进度。</div>`;
      return;
    }
    box.innerHTML = aiHistory.map((m, idx) => {
      const extracted = m.role === 'assistant' ? AI.extractTasksFromReply(m.content) : [];
      return `
        <div class="ai-msg ${m.role}">
          <div>${esc(m.content)}</div>
          ${extracted.length ? `<div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border)">
            <button class="btn btn-sm btn-emerald" data-import-ai-tasks="${idx}">＋ 一键导入这 ${extracted.length} 条任务到看板</button>
          </div>` : ''}
        </div>`;
    }).join('');
    box.scrollTop = box.scrollHeight;

    box.querySelectorAll('[data-import-ai-tasks]').forEach(btn => {
      btn.addEventListener('click', () => {
        const msg = aiHistory[Number(btn.dataset.importAiTasks)];
        const tasks = AI.extractTasksFromReply(msg.content);
        const p = getProject();
        tasks.forEach(t => p.tasks.unshift({ id: uid('t'), ...t, status: 'sprint', stage: p.currentStage, gddId: '' }));
        commit();
        toast(`已将 ${tasks.length} 条 AI 拆解任务导入到「本迭代」列`);
      });
    });
  }

  async function sendAiMessage(text) {
    if (aiBusy || !text.trim()) return;
    aiHistory.push({ role: 'user', content: text.trim() });
    renderAiMessages();
    aiBusy = true;
    const sendBtn = document.getElementById('btnAiSend');
    sendBtn.disabled = true;
    sendBtn.textContent = '思考中...';
    try {
      const reply = await AI.chat(aiHistory.slice(-10), getProject());
      aiHistory.push({ role: 'assistant', content: reply });
    } catch (err) {
      aiHistory.push({ role: 'system', content: '⚠ ' + err.message });
    } finally {
      aiBusy = false;
      sendBtn.disabled = false;
      sendBtn.textContent = '发送';
      renderAiMessages();
    }
  }

  function triggerAiPreset(presetKey) {
    const promptText = AI.getPresetPrompt(presetKey, getProject());
    if (promptText) sendAiMessage(promptText);
  }

  function openSidebar() {
    const sb = document.getElementById('sidebarDrawer');
    const bd = document.getElementById('sidebarBackdrop');
    if (sb) sb.classList.add('open');
    if (bd) bd.classList.remove('hidden');
  }

  function closeSidebar() {
    const sb = document.getElementById('sidebarDrawer');
    const bd = document.getElementById('sidebarBackdrop');
    if (sb) sb.classList.remove('open');
    if (bd) bd.classList.add('hidden');
  }

  // ==================== ROUTING & INIT ====================
  function switchView(view) {
    currentView = view;
    closeSidebar();
    renderAll();
  }

  function renderAll() {
    updateChrome();
    const main = document.getElementById('mainView');
    const p = getProject();
    switch (currentView) {
      case 'overview': renderOverview(main, p); break;
      case 'prototype': renderPrototype(main, p); break;
      case 'concept': renderConcept(main, p); break;
      case 'gdd': renderGdd(main, p); break;
      case 'kanban': renderKanban(main, p); break;
      case 'assets': renderAssets(main, p); break;
      case 'balance': renderBalance(main, p); break;
      case 'qa': renderQa(main, p); break;
      case 'release': renderRelease(main, p); break;
      default: renderOverview(main, p);
    }
  }

  function showLockScreenIfNeeded() {
    const cfg = Store.loadLockConfig();
    if (cfg) {
      document.getElementById('lockScreen').classList.remove('hidden');
      document.getElementById('unlockPassword').value = '';
      document.getElementById('unlockError').classList.add('hidden');
      setTimeout(() => document.getElementById('unlockPassword').focus(), 50);
    }
  }

  function bindGlobalEvents() {
    document.querySelectorAll('#navList .nav-item').forEach(btn => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });
    document.querySelectorAll('#mobileBottomNav .mb-item[data-view]').forEach(btn => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    const openSb = document.getElementById('btnOpenSidebar');
    const closeSb = document.getElementById('btnCloseSidebar');
    const bdSb = document.getElementById('sidebarBackdrop');
    const moreSb = document.getElementById('btnBottomMore');
    if (openSb) openSb.addEventListener('click', openSidebar);
    if (moreSb) moreSb.addEventListener('click', openSidebar);
    if (closeSb) closeSb.addEventListener('click', closeSidebar);
    if (bdSb) bdSb.addEventListener('click', closeSidebar);

    document.getElementById('projectSelect').addEventListener('change', e => {
      state.activeProjectId = e.target.value;
      selectedGddId = null;
      activeSheetIdx = 0;
      Store.saveState(state);
      closeSidebar();
      renderAll();
    });

    document.getElementById('btnNewProject').addEventListener('click', () => { closeSidebar(); openNewProjectModal(); });
    const quickProtoBtn = document.getElementById('btnQuickPlayProto');
    if (quickProtoBtn) {
      quickProtoBtn.addEventListener('click', () => switchView('prototype'));
    }
    document.getElementById('btnOpenSync').addEventListener('click', () => { closeSidebar(); openSyncModal(); });
    document.getElementById('btnOpenSecurity').addEventListener('click', () => { closeSidebar(); openSecurityModal(); });
    document.getElementById('btnLockNow').addEventListener('click', () => {
      closeSidebar();
      sessionPassphrase = '';
      showLockScreenIfNeeded();
    });

    const doExportMd = () => {
      const p = getProject();
      const md = Store.exportMarkdownGDD(p);
      downloadFile(`${p.name.replace(/[\\/:*?"<>|]/g, '_')}-GDD.md`, md, 'text/markdown;charset=utf-8');
      toast('已导出完整 Markdown GDD 文档');
    };
    document.getElementById('btnExportMd').addEventListener('click', doExportMd);
    const sbExportMd = document.getElementById('btnSidebarExportMd');
    if (sbExportMd) sbExportMd.addEventListener('click', () => { closeSidebar(); doExportMd(); });

    document.getElementById('btnQuickSync').addEventListener('click', async () => {
      const cfg = Sync.loadConfig();
      if (!cfg.repo || !cfg.token) return openSyncModal();
      try {
        toast('正在同步到 GitHub...');
        await Sync.pushState(state, sessionPassphrase);
        updateChrome();
        toast('已同步到 GitHub 云端');
      } catch (err) {
        toast(err.message, 'err');
        openSyncModal();
      }
    });

    // AI Drawer
    document.getElementById('btnToggleAi').addEventListener('click', () => {
      document.getElementById('aiDrawer').classList.toggle('hidden');
      renderAiMessages();
    });
    document.getElementById('btnCloseAi').addEventListener('click', () => {
      document.getElementById('aiDrawer').classList.add('hidden');
    });
    document.getElementById('btnAiSettings').addEventListener('click', openAiSettingsModal);
    document.getElementById('btnAiClear').addEventListener('click', () => { aiHistory = []; renderAiMessages(); });
    document.querySelectorAll('[data-ai-preset]').forEach(btn => {
      btn.addEventListener('click', () => triggerAiPreset(btn.dataset.aiPreset));
    });
    document.getElementById('aiForm').addEventListener('submit', e => {
      e.preventDefault();
      const inp = document.getElementById('aiInput');
      const val = inp.value;
      inp.value = '';
      sendAiMessage(val);
    });

    // Modal close
    document.getElementById('modalClose').addEventListener('click', closeModal);
    document.getElementById('modalBackdrop').addEventListener('click', e => {
      if (e.target.id === 'modalBackdrop') closeModal();
    });

    // JSON import
    document.getElementById('jsonImportInput').addEventListener('change', e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || ''));
          if (!parsed || !Array.isArray(parsed.projects)) throw new Error('文件格式无效');
          state = parsed;
          Store.saveState(state);
          closeModal();
          renderAll();
          toast(`已导入 ${state.projects.length} 个游戏项目`);
        } catch (err) {
          toast('导入失败：' + err.message, 'err');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    // Unlock form
    document.getElementById('unlockForm').addEventListener('submit', async e => {
      e.preventDefault();
      const cfg = Store.loadLockConfig();
      const pwd = document.getElementById('unlockPassword').value;
      const errEl = document.getElementById('unlockError');
      if (!cfg) {
        document.getElementById('lockScreen').classList.add('hidden');
        return;
      }
      const hash = await Store.hashPassword(pwd, cfg.salt);
      if (hash === cfg.hash) {
        sessionPassphrase = pwd;
        document.getElementById('lockScreen').classList.add('hidden');
        toast('已解锁工作台');
      } else {
        errEl.textContent = '口令不正确，请重试。';
        errEl.classList.remove('hidden');
      }
    });
  }

  bindGlobalEvents();
  renderAll();
  renderAiMessages();
  showLockScreenIfNeeded();
})();
