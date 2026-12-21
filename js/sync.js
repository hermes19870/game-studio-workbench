window.GSW = window.GSW || {};

(function () {
  const SYNC_CFG_KEY = 'gsw_github_sync_cfg_v1';

  function loadConfig() {
    try {
      return Object.assign({
        repo: '',
        branch: 'main',
        path: 'data/game-studio-workbench.json',
        token: '',
        encryptWithLock: false,
        lastSyncAt: '',
        lastSha: ''
      }, JSON.parse(localStorage.getItem(SYNC_CFG_KEY) || '{}'));
    } catch {
      return { repo: '', branch: 'main', path: 'data/game-studio-workbench.json', token: '', encryptWithLock: false, lastSyncAt: '', lastSha: '' };
    }
  }

  function saveConfig(cfg) {
    localStorage.setItem(SYNC_CFG_KEY, JSON.stringify(cfg));
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
  }

  function base64ToUtf8(b64) {
    const clean = b64.replace(/\s/g, '');
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function validateCfg(cfg) {
    if (!cfg.repo || !cfg.repo.includes('/')) throw new Error('请填写正确的 GitHub 仓库名，格式如 owner/repo');
    if (!cfg.token || !cfg.token.trim()) throw new Error('请填写 GitHub Personal Access Token（仅存本地浏览器）');
    if (!cfg.path || !cfg.path.trim()) throw new Error('请填写存档文件路径，如 data/game-studio-workbench.json');
  }

  function buildHeaders(token) {
    return {
      'Accept': 'application/vnd.github+json',
      'Authorization': `Bearer ${token.trim()}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json'
    };
  }

  async function testConnection(cfg) {
    validateCfg(cfg);
    const res = await fetch(`https://api.github.com/repos/${cfg.repo.trim()}`, {
      headers: buildHeaders(cfg.token)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(`连接失败 (${res.status}): ${err.message || res.statusText}`);
    }
    const data = await res.json();
    return {
      fullName: data.full_name,
      private: data.private,
      defaultBranch: data.default_branch
    };
  }

  async function getRemoteFile(cfg) {
    validateCfg(cfg);
    const url = `https://api.github.com/repos/${cfg.repo.trim()}/contents/${encodeURIComponent(cfg.path.trim()).replace(/%2F/g, '/')}?ref=${encodeURIComponent(cfg.branch || 'main')}`;
    const res = await fetch(url, { headers: buildHeaders(cfg.token) });
    if (res.status === 404) return null;
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(`读取云端失败 (${res.status}): ${err.message || res.statusText}`);
    }
    return res.json();
  }

  async function pushState(state, passphrase) {
    const cfg = loadConfig();
    validateCfg(cfg);
    let payload = JSON.stringify(state, null, 2);
    if (cfg.encryptWithLock) {
      if (!passphrase) throw new Error('已勾选“加密推送”，请先输入工作台口令或关闭加密选项');
      payload = await window.GSW.Store.encryptText(payload, passphrase);
    }

    const existing = await getRemoteFile(cfg);
    const url = `https://api.github.com/repos/${cfg.repo.trim()}/contents/${encodeURIComponent(cfg.path.trim()).replace(/%2F/g, '/')}`;
    const body = {
      message: `chore(gsw): sync workbench data (${new Date().toISOString()})`,
      content: utf8ToBase64(payload),
      branch: cfg.branch || 'main'
    };
    if (existing && existing.sha) body.sha = existing.sha;

    const res = await fetch(url, {
      method: 'PUT',
      headers: buildHeaders(cfg.token),
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(`推送失败 (${res.status}): ${err.message || res.statusText}`);
    }
    const result = await res.json();
    cfg.lastSyncAt = new Date().toISOString();
    cfg.lastSha = result.content ? result.content.sha : '';
    saveConfig(cfg);
    return cfg;
  }

  async function pullState(passphrase) {
    const cfg = loadConfig();
    const file = await getRemoteFile(cfg);
    if (!file || !file.content) {
      throw new Error('云端仓库尚未找到存档文件，请先点击“推送到 GitHub”创建首次云端备份。');
    }
    let raw = base64ToUtf8(file.content);
    let parsedMaybe = JSON.parse(raw);
    if (parsedMaybe && parsedMaybe.encrypted) {
      if (!passphrase) throw new Error('云端存档已 AES-GCM 加密，请输入解密口令后再拉取');
      raw = await window.GSW.Store.decryptText(raw, passphrase);
      parsedMaybe = JSON.parse(raw);
    }
    if (!parsedMaybe || !Array.isArray(parsedMaybe.projects)) {
      throw new Error('云端文件格式不符合工作台数据结构');
    }
    cfg.lastSyncAt = new Date().toISOString();
    cfg.lastSha = file.sha || '';
    saveConfig(cfg);
    return parsedMaybe;
  }

  window.GSW.Sync = {
    loadConfig,
    saveConfig,
    testConnection,
    pushState,
    pullState
  };
})();
