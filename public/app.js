const CATEGORY_META = {
  clean: { title: '清洁去污', desc: '衣服沾油、水盆发霉、锅底烧黑，直接按步骤洗干净' },
  reuse: { title: '收纳与旧物', desc: '舍不得扔的袋子、纸盒、小包装，都能派上用场' },
  cook:  { title: '做饭与食材', desc: '冻肉解冻、剩料快手菜、大米防虫保鲜' },
  fix:   { title: '装修与维修', desc: '装修选胶对照、家电拆洗、家里小修小补' },
  saved: { title: '我存下来的', desc: '你收藏的办法和自己记下的私密便条都在这里' }
};

const LOCAL_STORAGE_KEY = 'life-book-tips-v1';
const IMPORTANT_KEY = 'life-book-important-note';
const FOLDERS_STORAGE_KEY = 'life-book-folders-v1';
const DEFAULT_FOLDERS = ['日常常用', '买房装修', '以后想试'];

// 口语同义词扩展表：让用户怎么口语问都能精准搜到
const SYNONYM_GROUPS = [
  ['臭', '味', '异味', '反味', '发臭', '除味', '净味', '地漏'],
  ['白鞋', '小白鞋', '球鞋', '帆布鞋', '发黄', '鞋边'],
  ['粘', '胶', '粘东西', '贴', '选胶', '结构胶', '玻璃胶', '免钉胶', '云石胶', '美容胶'],
  ['堵', '堵塞', '不通', '下水慢', '疏通', '下水道', '排水'],
  ['油', '油点', '油渍', '油污', '去油', '油烟'],
  ['霉', '发霉', '黑点', '发黑', '除霉', '霉斑'],
  ['冻', '解冻', '冻肉', '化冰'],
  ['锈', '生锈', '铁锈', '除锈'],
  ['烫', '烫伤', '烧伤'],
  ['虫', '生虫', '防虫', '米虫', '小飞虫'],
  ['结冰', '结霜', '冰箱'],
  ['不凉', '不制冷', '空调', '滤网'],
  ['漏水', '滴水', '渗水', '水龙头', '马桶'],
  ['线', '数据线', '充电线', '理线', '电线'],
  ['盒', '纸盒', '纸箱', '硬纸盒', '快递盒', '鞋盒'],
  ['袋', '奶茶袋', '保温袋', '塑料袋', '保鲜袋'],
  ['瓶', '玻璃瓶', '玻璃罐', '塑料瓶', '矿泉水瓶'],
  ['腥', '去腥', '鱼腥', '膻味'],
  ['焦', '糊', '烧黑', '锅底'],
  ['划痕', '刮花', '磕碰', '修补'],
  ['响', '异响', '吱呀', '卡顿', '门轴']
];

let tips = [];
let mythGroups = [];
let useServerApi = false;
let currentView = 'home';
let activeCat = null;
let activeSubCat = '全部';
let activeMythGroup = '全部';
let catDisplayLimit = 30;
const SVG_MOON = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
const SVG_SUN = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>';
const SVG_BOOKMARK_FILL = '<svg class="icon-svg-bookmark" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>';
const SVG_BOOKMARK_LINE = '<svg class="inline-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>';
const SVG_LOCK = '<svg class="icon-svg-lock" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';
const SVG_FOLDER = '<svg class="inline-svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>';

let activeTipId = null;
let activeDetailKind = 'tip'; // 'tip' | 'myth'
let currentBrowseIds = [];
let userFolders = [...DEFAULT_FOLDERS];
let savedMythsMap = {}; // { mythId: folderName }
let folderSheetMode = 'pick'; // 'pick' | 'manage'
let todayEntry = null; // { kind: 'tip'|'myth', id, tag, title, body }
let prevViewBeforeDetail = 'home';
let checkedNeeds = {};
let addSelectedCat = 'reuse';
let pendingImageDataUrl = '';
let toastTimer = null;

function escapeHtml(str) {
  return String(str || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2200);
}

function saveLocalTips() {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(tips));
  } catch {
    showToast('本地存储空间不足，图片可能太大');
  }
}

async function loadTips() {
  try {
    const res = await fetch('/api/tips', { cache: 'no-store' });
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      const data = await res.json();
      if (Array.isArray(data.tips)) {
        useServerApi = true;
        tips = data.tips;
        return;
      }
    }
  } catch {
    // 静态托管环境无后端 API，自动降级为浏览器本地持久化模式
  }

  useServerApi = false;
  const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
  if (cached) {
    try {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed)) {
        tips = parsed;
        return;
      }
    } catch {
      // 忽略损坏缓存，重新加载种子数据
    }
  }

  try {
    const seedRes = await fetch('/seed-tips.json');
    const seedData = await seedRes.json();
    tips = Array.isArray(seedData) ? seedData : [];
    saveLocalTips();
  } catch {
    tips = [];
  }
}

async function loadFoldersState() {
  if (useServerApi) {
    try {
      const res = await fetch('/api/folders', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.folders) && data.folders.length) userFolders = data.folders;
        if (data.savedMyths && typeof data.savedMyths === 'object') savedMythsMap = data.savedMyths;
        try {
          localStorage.setItem(FOLDERS_STORAGE_KEY, JSON.stringify({ folders: userFolders, savedMyths: savedMythsMap }));
        } catch {}
        return;
      }
    } catch {}
  }

  try {
    const raw = localStorage.getItem(FOLDERS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.folders) && parsed.folders.length) userFolders = parsed.folders;
      if (parsed.savedMyths && typeof parsed.savedMyths === 'object') savedMythsMap = parsed.savedMyths;
    }
  } catch {}
}

async function persistFoldersState() {
  const payload = { folders: userFolders, savedMyths: savedMythsMap };
  try {
    localStorage.setItem(FOLDERS_STORAGE_KEY, JSON.stringify(payload));
  } catch {}
  if (useServerApi) {
    try {
      await fetch('/api/folders', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch {}
  }
}

async function loadMyths() {
  try {
    const res = await fetch('/myths.json');
    const data = await res.json();
    mythGroups = Array.isArray(data) ? data : [];
  } catch {
    mythGroups = [];
  }
}

function getAllMythsFlat() {
  const flat = [];
  mythGroups.forEach(g => {
    (g.items || []).forEach(item => flat.push({ ...item, group: g.group }));
  });
  return flat;
}

function renderMythRow(item, hlQuery = '') {
  const folder = savedMythsMap[item.id];
  return `
    <button class="myth-card" type="button" data-myth-id="${escapeHtml(item.id)}">
      <div class="myth-card-body">
        <div class="myth-wrong">
          <span class="myth-tag-wrong">误区</span>
          <span>${hlQuery ? highlightText(item.wrong, hlQuery) : escapeHtml(item.wrong)}</span>
          ${folder ? `<span title="已收进「${escapeHtml(folder)}」">${SVG_BOOKMARK_FILL}</span>` : ''}
        </div>
        <div class="myth-right">${hlQuery ? highlightText(item.right, hlQuery) : escapeHtml(item.right)}</div>
      </div>
      <span class="list-row-arrow" aria-hidden="true">›</span>
    </button>
  `;
}

function bindMythClicks(container, idsOrder = null) {
  const rows = Array.from(container.querySelectorAll('.myth-card[data-myth-id]'));
  const order = idsOrder || rows.map(b => b.dataset.mythId);
  rows.forEach(btn => {
    btn.addEventListener('click', () => {
      currentBrowseIds = order;
      openMythDetail(btn.dataset.mythId);
    });
  });
}

function exportBackup() {
  const blob = new Blob([JSON.stringify(tips, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'life-book-backup.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast('已导出备份文件');
}

function showOnly(viewName) {
  ['home', 'category', 'detail', 'add', 'myths', 'preface'].forEach(v => {
    document.getElementById(`view-${v}`).classList.toggle('hidden', v !== viewName);
  });
  document.getElementById('detail-bottom-bar')?.classList.toggle('hidden', viewName !== 'detail');
  currentView = viewName;
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function openPrefaceView() {
  const saved = localStorage.getItem(IMPORTANT_KEY) || '';
  document.getElementById('important-input').value = saved;
  showOnly('preface');
}

function saveImportantNote() {
  const val = document.getElementById('important-input').value.trim();
  if (val) {
    localStorage.setItem(IMPORTANT_KEY, val);
    showToast('已记在你的扉页上');
  } else {
    localStorage.removeItem(IMPORTANT_KEY);
    showToast('已清空扉页留言');
  }
}

function renderMythsView() {
  const totalCount = mythGroups.reduce((acc, g) => acc + (g.items?.length || 0), 0);
  const titleEl = document.getElementById('myths-page-title');
  if (titleEl) titleEl.textContent = `生活中的误区（${totalCount}）`;

  const tabsEl = document.getElementById('myths-subtabs');
  const tabItems = [['全部', totalCount], ...mythGroups.map(g => [g.group, (g.items || []).length])];
  tabsEl.innerHTML = tabItems.map(([name, cnt]) => `
    <button class="subcat-btn ${activeMythGroup === name ? 'active' : ''}" type="button" data-mgroup="${escapeHtml(name)}">
      ${escapeHtml(name)} (${cnt})
    </button>
  `).join('');

  tabsEl.querySelectorAll('.subcat-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      activeMythGroup = btn.dataset.mgroup;
      renderMythsView();
    });
  });

  const searchInput = document.getElementById('myths-search');
  const q = (searchInput?.value || '').trim().toLowerCase();
  document.getElementById('myths-search-clear').classList.toggle('hidden', !q);

  const visibleGroups = mythGroups
    .filter(g => activeMythGroup === '全部' || g.group === activeMythGroup)
    .map(g => {
      const items = !q ? (g.items || []) : (g.items || []).filter(item => {
        const text = `${item.wrong} ${item.right} ${g.group}`.toLowerCase();
        return expandQueryTerms(q).every(tg => tg.variants.some(v => text.includes(v)));
      });
      return { group: g.group, items };
    })
    .filter(g => g.items.length > 0);

  const container = document.getElementById('myths-container');
  if (visibleGroups.length === 0) {
    container.innerHTML = `<div class="empty-card"><p>没有找到关于“${escapeHtml(q)}”的误区</p></div>`;
    return;
  }

  const flatVisibleIds = [];
  container.innerHTML = visibleGroups.map(g => `
    <div class="section-block">
      <h3 class="section-heading">${escapeHtml(g.group)}（${g.items.length}）</h3>
      <div class="list-group">
        ${g.items.map(item => {
          flatVisibleIds.push(item.id);
          return renderMythRow(item, q);
        }).join('')}
      </div>
    </div>
  `).join('');
  bindMythClicks(container, flatVisibleIds);
}

function openMythsView() {
  activeMythGroup = '全部';
  const searchInput = document.getElementById('myths-search');
  if (searchInput) searchInput.value = '';
  renderMythsView();
  showOnly('myths');
}

function expandQueryTerms(rawQuery) {
  const tokens = rawQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return tokens.map(tok => {
    const expanded = new Set([tok]);
    for (const group of SYNONYM_GROUPS) {
      if (group.some(w => tok.includes(w) || w.includes(tok))) {
        group.forEach(w => expanded.add(w));
      }
    }
    return { raw: tok, variants: Array.from(expanded) };
  });
}

function scoreTipMatch(tip, termGroups) {
  const title = (tip.title || '').toLowerCase();
  const oneLine = (tip.oneLine || '').toLowerCase();
  const subCat = (tip.subCat || '').toLowerCase();
  const kws = (tip.keywords || []).join(' ').toLowerCase();
  const rowsText = Array.isArray(tip.rows) ? tip.rows.map(r => `${r.what} ${r.use}`).join(' ').toLowerCase() : '';
  const stepsText = Array.isArray(tip.steps) ? tip.steps.join(' ').toLowerCase() : '';
  const allText = `${title} ${oneLine} ${subCat} ${kws} ${rowsText} ${stepsText}`;

  let totalScore = 0;
  for (const tg of termGroups) {
    let best = 0;
    if (title.includes(tg.raw)) best = Math.max(best, 10);
    else if (kws.includes(tg.raw) || subCat.includes(tg.raw)) best = Math.max(best, 7);
    else if (oneLine.includes(tg.raw) || rowsText.includes(tg.raw)) best = Math.max(best, 5);
    else if (stepsText.includes(tg.raw)) best = Math.max(best, 3);

    if (best === 0) {
      for (const v of tg.variants) {
        if (title.includes(v)) { best = Math.max(best, 6); break; }
        if (kws.includes(v) || oneLine.includes(v) || rowsText.includes(v)) { best = Math.max(best, 4); break; }
        if (allText.includes(v)) { best = Math.max(best, 2); }
      }
    }
    if (best === 0) return 0; // 多词搜索要求每个词组都有关联命中
    totalScore += best;
  }
  return totalScore;
}

function highlightText(text, rawQuery) {
  const safe = escapeHtml(text);
  const tokens = typeof rawQuery === 'string'
    ? rawQuery.trim().split(/\s+/).filter(t => t.length >= 1)
    : [];
  if (!tokens.length) return safe;
  const pattern = tokens.map(t => escapeHtml(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  try {
    return safe.replace(new RegExp(`(${pattern})`, 'gi'), '<mark class="hl-mark">$1</mark>');
  } catch {
    return safe;
  }
}

function renderRowItem(tip, hlQuery = '') {
  const badges = [];
  if (tip.isPrivate) badges.push(`<span title="仅自己可见">${SVG_LOCK}</span>`);
  if (tip.saved) badges.push(`<span title="已存下来">${SVG_BOOKMARK_FILL}</span>`);

  return `
    <button class="list-row" type="button" data-tip-id="${escapeHtml(tip.id)}">
      <div class="list-row-main">
        <div class="list-row-title">
          <span>${hlQuery ? highlightText(tip.title, hlQuery) : escapeHtml(tip.title)}</span>
          ${badges.join('')}
        </div>
        <div class="list-row-sub">${hlQuery ? highlightText(tip.oneLine, hlQuery) : escapeHtml(tip.oneLine)}</div>
      </div>
      <span class="list-row-arrow" aria-hidden="true">›</span>
    </button>
  `;
}

function bindRowClicks(container, idsOrder = null) {
  const rows = Array.from(container.querySelectorAll('.list-row'));
  const order = idsOrder || rows.map(b => b.dataset.tipId);
  rows.forEach(btn => {
    btn.addEventListener('click', () => {
      currentBrowseIds = order;
      openDetail(btn.dataset.tipId);
    });
  });
}

function getTotalSavedCount() {
  const tipSaved = tips.filter(t => t.saved || t.isPrivate).length;
  const mythSaved = Object.keys(savedMythsMap).length;
  return tipSaved + mythSaved;
}

function buildTodayPool() {
  const pool = [];
  tips.filter(t => !t.isPrivate).forEach(t => {
    const catName = CATEGORY_META[t.cat]?.title || '生活办法';
    pool.push({ kind: 'tip', id: t.id, tag: t.subCat || catName, title: t.title, body: t.oneLine });
  });
  getAllMythsFlat().forEach(m => {
    pool.push({ kind: 'myth', id: m.id, tag: '生活中的误区', title: m.wrong, body: m.right });
  });
  return pool;
}

function pickTodayEntry(forceRandom = false) {
  const pool = buildTodayPool();
  const card = document.getElementById('today-card');
  if (!pool.length) {
    card?.classList.add('hidden');
    return;
  }

  let chosen;
  if (forceRandom && pool.length > 1) {
    let tries = 0;
    do {
      chosen = pool[Math.floor(Math.random() * pool.length)];
      tries++;
    } while (todayEntry && chosen.id === todayEntry.id && tries < 6);
  } else if (todayEntry) {
    chosen = pool.find(p => p.id === todayEntry.id && p.kind === todayEntry.kind) || pool[0];
  } else {
    const now = new Date();
    const daySeed = now.getFullYear() * 1000 + (now.getMonth() + 1) * 40 + now.getDate();
    chosen = pool[daySeed % pool.length];
  }

  todayEntry = chosen;
  const now = new Date();
  const dateStr = `${now.getMonth() + 1} 月 ${now.getDate()} 日`;
  document.getElementById('today-label').textContent = `今日一页 · ${dateStr} · ${chosen.tag}`;
  document.getElementById('today-title').textContent = chosen.title;
  document.getElementById('today-body').textContent = chosen.body;
  card?.classList.remove('hidden');
}

function openTodayEntry() {
  if (!todayEntry) return;
  if (todayEntry.kind === 'myth') {
    currentBrowseIds = getAllMythsFlat().map(m => m.id);
    openMythDetail(todayEntry.id);
  } else {
    currentBrowseIds = tips.filter(t => !t.isPrivate).map(t => t.id);
    openDetail(todayEntry.id);
  }
}

function renderHome() {
  document.getElementById('saved-count').textContent = getTotalSavedCount();
  pickTodayEntry(false);

  const publicTips = tips.filter(t => !t.isPrivate);
  const featured = document.getElementById('home-featured-list');
  featured.innerHTML = publicTips.slice(0, 4).map(t => renderRowItem(t)).join('');
  bindRowClicks(featured);
  onSearchInput();
}

function onSearchInput() {
  const input = document.getElementById('home-search');
  const q = input.value.trim().toLowerCase();
  document.getElementById('home-search-clear').classList.toggle('hidden', !q);
  document.getElementById('quick-chips').classList.toggle('hidden', !!q);

  const resArea = document.getElementById('search-results-area');
  const defArea = document.getElementById('home-default-area');

  if (!q) {
    resArea.classList.add('hidden');
    defArea.classList.remove('hidden');
    return;
  }

  defArea.classList.add('hidden');
  resArea.classList.remove('hidden');

  const termGroups = expandQueryTerms(q);
  const matched = tips
    .map(t => ({ tip: t, score: scoreTipMatch(t, termGroups) }))
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(x => x.tip);

  const matchedMyths = [];
  mythGroups.forEach(g => {
    (g.items || []).forEach(item => {
      const text = `${item.wrong} ${item.right} ${g.group}`.toLowerCase();
      const hit = termGroups.every(tg => tg.variants.some(v => text.includes(v)));
      if (hit) matchedMyths.push({ ...item, group: g.group });
    });
  });

  if (matched.length === 0 && matchedMyths.length === 0) {
    resArea.innerHTML = `
      <div class="empty-card">
        <strong>暂时还没找到关于“${escapeHtml(q)}”的办法</strong>
        <p>如果你自己有好点子，可以顺手记下来</p>
        <button id="btn-empty-add" class="pill-btn pill-primary" type="button">+ 记一条“${escapeHtml(q)}”的办法</button>
      </div>
    `;
    document.getElementById('btn-empty-add').addEventListener('click', () => openAddView(input.value.trim()));
  } else {
    let html = '';
    if (matched.length > 0) {
      html += `
        <h2 class="section-heading">找到 ${matched.length} 个相关办法（按相关度排序）</h2>
        <div class="list-group">${matched.slice(0, 30).map(t => renderRowItem(t, q)).join('')}</div>
      `;
    }
    if (matchedMyths.length > 0) {
      html += `
        <h2 class="section-heading" style="margin-top:${matched.length ? '14px' : '0'}">相关生活中的误区（${matchedMyths.length} 条）</h2>
        <div class="list-group">
          ${matchedMyths.map(m => renderMythRow(m, q)).join('')}
        </div>
      `;
    }
    resArea.innerHTML = html;
    bindRowClicks(resArea, matched.map(t => t.id));
    bindMythClicks(resArea, matchedMyths.map(m => m.id));
  }
}

function goHome() {
  renderHome();
  showOnly('home');
}

function getTipFolder(tip) {
  return (tip.savedFolder || '').trim() || userFolders[0] || DEFAULT_FOLDERS[0];
}

function renderSavedCategoryView(q) {
  const savedTips = tips.filter(t => t.saved || t.isPrivate);
  const allMyths = getAllMythsFlat();
  const savedMyths = allMyths.filter(m => Boolean(savedMythsMap[m.id]));
  const totalSaved = savedTips.length + savedMyths.length;

  document.getElementById('cat-title').textContent = `我存下来的（${totalSaved}）`;

  // 渲染用户自定义收藏分类胶囊
  const wrap = document.getElementById('cat-subtabs');
  const counts = new Map();
  userFolders.forEach(f => counts.set(f, 0));
  savedTips.forEach(t => {
    const f = getTipFolder(t);
    counts.set(f, (counts.get(f) || 0) + 1);
  });
  savedMyths.forEach(m => {
    const f = savedMythsMap[m.id] || userFolders[0] || DEFAULT_FOLDERS[0];
    counts.set(f, (counts.get(f) || 0) + 1);
  });

  const entries = [['全部', totalSaved], ...Array.from(counts.entries())];
  wrap.classList.remove('hidden');
  wrap.innerHTML = entries.map(([name, cnt]) => `
    <button class="subcat-btn ${activeSubCat === name ? 'active' : ''}" type="button" data-subcat="${escapeHtml(name)}">
      ${escapeHtml(name)} (${cnt})
    </button>
  `).join('') + `<button class="subcat-btn" type="button" id="btn-inline-new-folder">+ 新建分类</button>`;

  wrap.querySelectorAll('.subcat-btn[data-subcat]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeSubCat = btn.dataset.subcat;
      catDisplayLimit = 30;
      renderCategoryList();
    });
  });
  document.getElementById('btn-inline-new-folder').addEventListener('click', () => openFolderSheet('manage'));

  const folderTips = activeSubCat === '全部' ? savedTips : savedTips.filter(t => getTipFolder(t) === activeSubCat);
  const folderMyths = activeSubCat === '全部' ? savedMyths : savedMyths.filter(m => (savedMythsMap[m.id] || userFolders[0]) === activeSubCat);

  const filteredTips = !q ? folderTips : folderTips
    .map(t => ({ tip: t, score: scoreTipMatch(t, expandQueryTerms(q)) }))
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(x => x.tip);

  const filteredMyths = !q ? folderMyths : folderMyths.filter(m => {
    const text = `${m.wrong} ${m.right} ${m.group}`.toLowerCase();
    return expandQueryTerms(q).every(tg => tg.variants.some(v => text.includes(v)));
  });

  const listEl = document.getElementById('cat-list');
  const moreBtn = document.getElementById('btn-cat-more');
  moreBtn.classList.add('hidden');

  if (filteredTips.length === 0 && filteredMyths.length === 0) {
    listEl.innerHTML = `<div class="empty-card"><p>${q ? `没有找到关于“${escapeHtml(q)}”的收藏` : `「${escapeHtml(activeSubCat)}」里还没有收藏，看到好办法时点一下收藏即可归类`}</p></div>`;
    return;
  }

  const rowsHtml = [
    ...filteredTips.map(t => renderRowItem(t, q)),
    ...filteredMyths.map(m => renderMythRow(m, q))
  ].join('');
  listEl.innerHTML = rowsHtml;
  bindRowClicks(listEl, filteredTips.map(t => t.id));
  bindMythClicks(listEl, filteredMyths.map(m => m.id));
}

function renderSubCatTabs(baseList) {
  const wrap = document.getElementById('cat-subtabs');
  if (!wrap || activeCat === 'saved') {
    wrap?.classList.add('hidden');
    return;
  }

  const counts = new Map();
  baseList.forEach(t => {
    const s = (t.subCat || '').trim();
    if (s) counts.set(s, (counts.get(s) || 0) + 1);
  });

  if (counts.size === 0) {
    wrap.classList.add('hidden');
    return;
  }

  const entries = [['全部', baseList.length], ...Array.from(counts.entries())];
  wrap.classList.remove('hidden');
  wrap.innerHTML = entries.map(([name, cnt]) => `
    <button class="subcat-btn ${activeSubCat === name ? 'active' : ''}" type="button" data-subcat="${escapeHtml(name)}">
      ${escapeHtml(name)} (${cnt})
    </button>
  `).join('');

  wrap.querySelectorAll('.subcat-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      activeSubCat = btn.dataset.subcat;
      catDisplayLimit = 30;
      renderCategoryList();
    });
  });
}

function renderCategoryList() {
  const catId = activeCat;
  if (!catId) return;
  const searchEl = document.getElementById('cat-search');
  const q = (searchEl?.value || '').trim().toLowerCase();
  document.getElementById('cat-search-clear').classList.toggle('hidden', !q);

  if (catId === 'saved') {
    renderSavedCategoryView(q);
    return;
  }

  const baseList = tips.filter(t => t.cat === catId && !t.isPrivate);

  renderSubCatTabs(baseList);

  const subFiltered = (catId !== 'saved' && activeSubCat !== '全部')
    ? baseList.filter(t => t.subCat === activeSubCat)
    : baseList;

  const filtered = !q ? subFiltered : subFiltered
    .map(t => ({ tip: t, score: scoreTipMatch(t, expandQueryTerms(q)) }))
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(x => x.tip);

  const listEl = document.getElementById('cat-list');
  const moreBtn = document.getElementById('btn-cat-more');

  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="empty-card"><p>${q ? `没有找到关于“${escapeHtml(q)}”的办法` : '这里还没有内容'}</p></div>`;
    moreBtn.classList.add('hidden');
    return;
  }

  const visible = q ? filtered : filtered.slice(0, catDisplayLimit);
  listEl.innerHTML = visible.map(t => renderRowItem(t, q)).join('');
  bindRowClicks(listEl, filtered.map(t => t.id));

  const remaining = filtered.length - visible.length;
  if (!q && remaining > 0) {
    moreBtn.textContent = `加载更多（还有 ${remaining} 条）`;
    moreBtn.classList.remove('hidden');
  } else {
    moreBtn.classList.add('hidden');
  }
}

function openCategory(catId) {
  activeCat = catId;
  activeSubCat = '全部';
  catDisplayLimit = 30;
  const meta = CATEGORY_META[catId];
  const baseCount = catId === 'saved'
    ? getTotalSavedCount()
    : tips.filter(t => t.cat === catId && !t.isPrivate).length;

  document.getElementById('cat-title').textContent = `${meta.title}（${baseCount}）`;
  document.getElementById('cat-desc').textContent = meta.desc;
  document.getElementById('btn-manage-folders').classList.toggle('hidden', catId !== 'saved');
  document.getElementById('btn-export-backup').classList.toggle('hidden', catId !== 'saved');

  const searchEl = document.getElementById('cat-search');
  searchEl.value = '';
  searchEl.placeholder = `在「${meta.title}」里快速找…`;

  const importantEl = document.getElementById('my-important-banner');
  const importantVal = (localStorage.getItem(IMPORTANT_KEY) || '').trim();
  if (catId === 'saved' && importantVal) {
    importantEl.innerHTML = `<span class="important-note-label">记在扉页 · 对我最重要的事</span>${escapeHtml(importantVal)}`;
    importantEl.classList.remove('hidden');
  } else {
    importantEl.classList.add('hidden');
  }

  renderCategoryList();
  showOnly('category');
}

function openDetail(tipId) {
  prevViewBeforeDetail = currentView;
  activeDetailKind = 'tip';
  activeTipId = tipId;
  renderDetail();
  showOnly('detail');
}

function openMythDetail(mythId) {
  prevViewBeforeDetail = currentView;
  activeDetailKind = 'myth';
  activeTipId = mythId;
  renderDetail();
  showOnly('detail');
}

function goBackFromDetail() {
  if (prevViewBeforeDetail === 'myths') {
    renderMythsView();
    showOnly('myths');
  } else if (prevViewBeforeDetail === 'category' && activeCat) {
    openCategory(activeCat);
  } else {
    goHome();
  }
}

function getCurrentItemSavedFolder() {
  if (activeDetailKind === 'myth') return savedMythsMap[activeTipId] || '';
  const tip = tips.find(t => t.id === activeTipId);
  return tip && tip.saved ? getTipFolder(tip) : '';
}

function openFolderSheet(mode = 'pick') {
  folderSheetMode = mode;
  document.getElementById('new-folder-input').value = '';
  renderFolderSheet();
  document.getElementById('folder-sheet-backdrop').classList.remove('hidden');
}

function closeFolderSheet() {
  document.getElementById('folder-sheet-backdrop').classList.add('hidden');
}

function renderFolderSheet() {
  const titleEl = document.getElementById('folder-sheet-title');
  const listEl = document.getElementById('folder-sheet-list');
  const unsaveBtn = document.getElementById('btn-sheet-unsave');
  const curFolder = folderSheetMode === 'pick' ? getCurrentItemSavedFolder() : '';

  if (folderSheetMode === 'manage') {
    titleEl.textContent = '管理我的收藏分类';
    unsaveBtn.classList.add('hidden');
    listEl.innerHTML = userFolders.map(name => `
      <div class="sheet-folder-item">
        <span style="display:inline-flex;align-items:center;gap:8px">${SVG_FOLDER}<span>${escapeHtml(name)}</span></span>
        ${userFolders.length > 1
          ? `<button class="sheet-folder-del" type="button" data-del-folder="${escapeHtml(name)}">删除</button>`
          : '<span style="font-size:12px;color:var(--muted)">默认保留</span>'}
      </div>
    `).join('');

    listEl.querySelectorAll('.sheet-folder-del').forEach(btn => {
      btn.addEventListener('click', () => deleteUserFolder(btn.dataset.delFolder));
    });
  } else {
    titleEl.textContent = curFolder ? `已收进「${curFolder}」，可切换分类` : '收进哪个分类？';
    unsaveBtn.classList.toggle('hidden', !curFolder);
    listEl.innerHTML = userFolders.map(name => `
      <button class="sheet-folder-item ${curFolder === name ? 'active' : ''}" type="button" data-pick-folder="${escapeHtml(name)}">
        <span style="display:inline-flex;align-items:center;gap:8px">${SVG_FOLDER}<span>${escapeHtml(name)}</span></span>
        <span>${curFolder === name ? '✓ 当前' : '存入'}</span>
      </button>
    `).join('');

    listEl.querySelectorAll('.sheet-folder-item[data-pick-folder]').forEach(btn => {
      btn.addEventListener('click', () => saveCurrentToFolder(btn.dataset.pickFolder));
    });
  }
}

async function createUserFolderFromInput() {
  const inp = document.getElementById('new-folder-input');
  const name = (inp.value || '').trim();
  if (!name) {
    showToast('先输入分类名字');
    return;
  }
  if (!userFolders.includes(name)) {
    userFolders.push(name);
    await persistFoldersState();
  }
  inp.value = '';

  if (folderSheetMode === 'pick') {
    await saveCurrentToFolder(name);
  } else {
    renderFolderSheet();
    if (currentView === 'category' && activeCat === 'saved') renderCategoryList();
    showToast(`已新建分类「${name}」`);
  }
}

async function deleteUserFolder(name) {
  if (userFolders.length <= 1) return;
  userFolders = userFolders.filter(f => f !== name);
  const fallback = userFolders[0];

  // 把原分类下的收藏安全移到第一个分类，绝不丢失收藏
  Object.keys(savedMythsMap).forEach(mid => {
    if (savedMythsMap[mid] === name) savedMythsMap[mid] = fallback;
  });
  for (const t of tips) {
    if (t.saved && t.savedFolder === name) {
      t.savedFolder = fallback;
      if (useServerApi) {
        fetch(`/api/tips/${encodeURIComponent(t.id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ savedFolder: fallback })
        }).catch(() => {});
      }
    }
  }
  if (!useServerApi) saveLocalTips();
  await persistFoldersState();

  if (activeSubCat === name) activeSubCat = '全部';
  renderFolderSheet();
  if (currentView === 'category' && activeCat === 'saved') renderCategoryList();
  showToast(`已删除「${name}」，原收藏已移至「${fallback}」`);
}

async function saveCurrentToFolder(folderName) {
  if (activeDetailKind === 'myth') {
    savedMythsMap[activeTipId] = folderName;
    await persistFoldersState();
    closeFolderSheet();
    renderDetail();
    showToast(`已收进「${folderName}」`);
    return;
  }

  const tip = tips.find(t => t.id === activeTipId);
  if (!tip) return;
  if (useServerApi) {
    const res = await fetch(`/api/tips/${encodeURIComponent(tip.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ saved: true, savedFolder: folderName })
    });
    if (!res.ok) return;
  }
  tip.saved = true;
  tip.savedFolder = folderName;
  if (!useServerApi) saveLocalTips();
  closeFolderSheet();
  renderDetail();
  showToast(`已收进「${folderName}」`);
}

async function unsaveCurrentItem() {
  if (activeDetailKind === 'myth') {
    delete savedMythsMap[activeTipId];
    await persistFoldersState();
    closeFolderSheet();
    renderDetail();
    showToast('已取消收藏');
    return;
  }

  const tip = tips.find(t => t.id === activeTipId);
  if (!tip) return;
  if (useServerApi) {
    const res = await fetch(`/api/tips/${encodeURIComponent(tip.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ saved: false, savedFolder: '' })
    });
    if (!res.ok) return;
  }
  tip.saved = false;
  tip.savedFolder = '';
  if (!useServerApi) saveLocalTips();
  closeFolderSheet();
  renderDetail();
  showToast('已取消收藏');
}

async function toggleSaveCurrent() {
  openFolderSheet('pick');
}

async function deleteCurrentTip() {
  const tip = tips.find(t => t.id === activeTipId);
  if (!tip) return;
  if (!window.confirm(`确定要删除「${tip.title}」吗？`)) return;
  if (useServerApi) {
    const res = await fetch(`/api/tips/${encodeURIComponent(tip.id)}`, { method: 'DELETE' });
    if (!res.ok) return;
  }
  tips = tips.filter(t => t.id !== tip.id);
  if (!useServerApi) saveLocalTips();
  showToast('已删除');
  goHome();
}

function updateDetailBottomBar(id, isSaved) {
  const idx = currentBrowseIds.indexOf(id);
  const prevBtn = document.getElementById('btn-bar-prev');
  const nextBtn = document.getElementById('btn-bar-next');
  const saveBtn = document.getElementById('btn-bar-save');

  prevBtn.disabled = idx <= 0;
  nextBtn.disabled = idx === -1 || idx >= currentBrowseIds.length - 1;
  saveBtn.innerHTML = isSaved ? `${SVG_BOOKMARK_LINE}<span>已存</span>` : `${SVG_BOOKMARK_LINE}<span>收藏</span>`;
  saveBtn.className = isSaved ? 'bar-btn bar-save saved' : 'bar-btn bar-save';
}

function stepDetail(delta) {
  const idx = currentBrowseIds.indexOf(activeTipId);
  const nextIdx = idx + delta;
  if (idx === -1 || nextIdx < 0 || nextIdx >= currentBrowseIds.length) return;
  activeTipId = currentBrowseIds[nextIdx];
  renderDetail();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function renderMythDetail(myth) {
  const folder = savedMythsMap[myth.id] || '';
  const isSaved = Boolean(folder);
  updateDetailBottomBar(myth.id, isSaved);

  document.getElementById('detail-back-label').textContent =
    prevViewBeforeDetail === 'myths'
      ? '生活中的误区'
      : (prevViewBeforeDetail === 'category' && activeCat ? CATEGORY_META[activeCat].title : '首页');

  const saveBtn = document.getElementById('btn-detail-save');
  saveBtn.innerHTML = isSaved ? `${SVG_BOOKMARK_LINE}<span>${escapeHtml(folder)}</span>` : '存下来以后看';
  saveBtn.className = isSaved ? 'pill-btn pill-primary' : 'pill-btn pill-secondary';

  const idx = currentBrowseIds.indexOf(myth.id);
  const progressText = idx !== -1 ? `第 ${idx + 1} / ${currentBrowseIds.length} 条` : '生活中的误区';

  document.getElementById('detail-content').innerHTML = `
    <div class="myth-detail-group">${escapeHtml(myth.group)} · ${progressText}</div>
    <div class="myth-detail-wrong-box">
      <div class="myth-detail-label">常见误区</div>
      <h2 class="myth-detail-wrong-text">${escapeHtml(myth.wrong)}</h2>
    </div>
    <div class="myth-detail-right-box">
      <div class="myth-detail-right-label">真相与正确做法</div>
      <p class="myth-detail-right-text">${escapeHtml(myth.right)}</p>
    </div>
  `;
}

function renderDetail() {
  if (activeDetailKind === 'myth') {
    const myth = getAllMythsFlat().find(m => m.id === activeTipId);
    if (myth) renderMythDetail(myth);
    return;
  }

  const tip = tips.find(t => t.id === activeTipId);
  if (!tip) return;
  updateDetailBottomBar(tip.id, tip.saved);

  document.getElementById('detail-back-label').textContent =
    prevViewBeforeDetail === 'category' && activeCat ? CATEGORY_META[activeCat].title : '首页';

  const saveBtn = document.getElementById('btn-detail-save');
  saveBtn.innerHTML = tip.saved ? `${SVG_BOOKMARK_LINE}<span>${escapeHtml(getTipFolder(tip))}</span>` : '存下来以后看';
  saveBtn.className = tip.saved ? 'pill-btn pill-primary' : 'pill-btn pill-secondary';

  const photoHtml = tip.image
    ? `<img class="detail-photo" src="${escapeHtml(tip.image)}" alt="${escapeHtml(tip.title)}" />`
    : '';

  let bodyHtml = '';
  if (tip.kind === 'table' && Array.isArray(tip.rows)) {
    bodyHtml = `
      <div class="section-block">
        <div class="section-heading">按你要干的活直接找</div>
        <div class="compare-list">
          ${tip.rows.map(r => `
            <div class="compare-row">
              <span>${escapeHtml(r.what)}</span>
              <span class="compare-use">${escapeHtml(r.use)}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  } else {
    const needsHtml = Array.isArray(tip.needs) && tip.needs.length
      ? `
        <div class="soft-box">
          <div class="soft-box-title">先准备好这些（点一下可打勾）</div>
          ${tip.needs.map((n, i) => {
            const done = !!checkedNeeds[`${tip.id}-${i}`];
            return `
              <button class="need-btn" type="button" data-need-idx="${i}">
                <span class="check-circle ${done ? 'checked' : ''}">${done ? '✓' : ''}</span>
                <span class="need-text ${done ? 'checked' : ''}">${escapeHtml(n)}</span>
              </button>
            `;
          }).join('')}
        </div>
      `
      : '';

    const stepsHtml = `
      <div class="section-block">
        <div class="section-heading">按这几步来做</div>
        <ol class="steps-list">
          ${(tip.steps || []).map((s, i) => `
            <li class="step-item">
              <span class="step-num">${i + 1}</span>
              <span>${escapeHtml(s)}</span>
            </li>
          `).join('')}
        </ol>
      </div>
    `;
    bodyHtml = needsHtml + stepsHtml;
  }

  const reminderHtml = tip.reminder
    ? `
      <div class="soft-box">
        <div class="soft-box-title">顺手提醒</div>
        <p class="detail-lead">${escapeHtml(tip.reminder)}</p>
      </div>
    `
    : '';

  const sourceHtml = tip.sourceUrl
    ? `<a class="text-link" href="${escapeHtml(tip.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(tip.sourceLabel || '查看原参考链接')} ↗</a>`
    : (tip.sourceLabel ? `<span>${escapeHtml(tip.sourceLabel)}</span>` : `<span>${tip.isPrivate ? '🔒 仅自己可见' : '本地已保存'}</span>`);

  const detailEl = document.getElementById('detail-content');
  detailEl.innerHTML = `
    <div class="detail-header">
      <h2 class="detail-title">${escapeHtml(tip.title)}</h2>
      <p class="detail-lead">${escapeHtml(tip.oneLine)}</p>
    </div>
    ${photoHtml}
    ${bodyHtml}
    ${reminderHtml}
    <div class="detail-footer">
      <div>${sourceHtml}</div>
      <button id="btn-delete-tip" class="danger-btn" type="button">删除这一条</button>
    </div>
  `;

  detailEl.querySelectorAll('.need-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = btn.dataset.needIdx;
      const key = `${tip.id}-${idx}`;
      checkedNeeds[key] = !checkedNeeds[key];
      renderDetail();
    });
  });

  document.getElementById('btn-delete-tip').addEventListener('click', deleteCurrentTip);
}

function quickParsePastedText() {
  const raw = (document.getElementById('quick-paste-input').value || '').trim();
  if (!raw) {
    showToast('先粘贴一段文字再点整理');
    return;
  }

  // 1. 提取链接
  const urlMatch = raw.match(/https?:\/\/[^\s，。！？）】>]+/i);
  const foundUrl = urlMatch ? urlMatch[0] : '';
  const cleaned = raw.replace(/https?:\/\/[^\s，。！？）】>]+/gi, '').trim();

  // 2. 按行或中文句号拆句
  let lines = cleaned
    .split(/\r?\n+/)
    .map(l => l.replace(/^[\s\-•·*]+/, '').trim())
    .filter(Boolean);

  if (lines.length === 1) {
    lines = cleaned
      .split(/[。！？；]+/)
      .map(s => s.trim())
      .filter(Boolean);
  }

  const title = (lines[0] || '').replace(/^\d+[\.、\s]+/, '').slice(0, 36);
  let reminder = '';
  const steps = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].replace(/^\d+[\.、\s]+/, '').trim();
    if (!line) continue;
    if (!reminder && /^(注意|提醒|小贴士|贴士|切记|别|不要|建议)/.test(line)) {
      reminder = line.replace(/^(注意|提醒|小贴士|贴士|切记)[：:\s]*/, '');
    } else {
      steps.push(line);
    }
  }

  if (steps.length === 0 && lines.length > 0) {
    steps.push(lines[0]);
  }

  // 3. 自动判断所属大分类
  const lower = cleaned.toLowerCase();
  if (/洗|去油|油渍|除霉|水垢|除味|异味|清洁|脏|刷锅|白鞋/.test(lower)) addSelectedCat = 'clean';
  else if (/炒|煮|蒸|炖|解冻|去腥|米饭|鸡蛋|排骨|青菜|保鲜|大米|食材|调料/.test(lower)) addSelectedCat = 'cook';
  else if (/修|漏水|滴水|马桶|地漏|空调|洗衣机|燃气|插座|跳闸|装修|胶|瓷砖|墙面|门锁/.test(lower)) addSelectedCat = 'fix';
  else addSelectedCat = 'reuse';

  document.getElementById('add-title').value = title;
  document.getElementById('add-steps').value = steps.map((s, i) => `${i + 1}. ${s}`).join('\n');
  if (reminder) document.getElementById('add-reminder').value = reminder;
  if (foundUrl) document.getElementById('add-source').value = foundUrl;
  renderAddCatPicker();
  showToast('已整理好，瞄一眼就可以存下来');
}

function openAddView(prefill = '') {
  document.getElementById('quick-paste-input').value = '';
  document.getElementById('add-title').value = prefill;
  document.getElementById('add-steps').value = '';
  document.getElementById('add-reminder').value = '';
  document.getElementById('add-source').value = '';
  document.getElementById('add-private').checked = false;
  document.getElementById('add-image').value = '';
  document.getElementById('add-image-preview').classList.add('hidden');
  pendingImageDataUrl = '';
  renderAddCatPicker();
  showOnly('add');
}

function renderAddCatPicker() {
  const opts = [
    { id: 'clean', label: '清洁去污' },
    { id: 'reuse', label: '收纳与旧物' },
    { id: 'cook', label: '做饭与食材' },
    { id: 'fix', label: '装修与维修' }
  ];
  const picker = document.getElementById('add-cat-picker');
  picker.innerHTML = opts.map(o => `
    <button class="cat-pick-btn ${addSelectedCat === o.id ? 'active' : ''}" type="button" data-cat="${o.id}">
      ${o.label}
    </button>
  `).join('');

  picker.querySelectorAll('.cat-pick-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      addSelectedCat = btn.dataset.cat;
      renderAddCatPicker();
    });
  });
}

async function submitNewTip() {
  const title = document.getElementById('add-title').value.trim();
  const stepsRaw = document.getElementById('add-steps').value.trim();
  const reminder = document.getElementById('add-reminder').value.trim();
  const sourceUrl = document.getElementById('add-source').value.trim();
  const isPrivate = document.getElementById('add-private').checked;

  if (!title || !stepsRaw) {
    showToast('请先写一下“是什么事”和“怎么弄”');
    return;
  }

  const steps = stepsRaw
    .split('\n')
    .map(s => s.replace(/^\d+[\.、\s]+/, '').trim())
    .filter(Boolean);

  const btn = document.getElementById('btn-add-submit');
  btn.disabled = true;
  try {
    let createdTip = null;
    if (useServerApi) {
      const res = await fetch('/api/tips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cat: addSelectedCat,
          title,
          steps,
          reminder,
          sourceUrl,
          isPrivate,
          imageDataUrl: pendingImageDataUrl
        })
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || '保存失败');
        return;
      }
      createdTip = data.tip;
    } else {
      createdTip = {
        id: `t-${Date.now()}`,
        cat: addSelectedCat,
        title,
        oneLine: steps[0],
        keywords: [title],
        kind: 'steps',
        needs: [],
        steps,
        reminder,
        sourceLabel: sourceUrl ? '查看保存的原视频/文章链接' : '',
        sourceUrl,
        image: pendingImageDataUrl,
        isPrivate,
        saved: true,
        createdAt: new Date().toISOString()
      };
    }
    tips.unshift(createdTip);
    if (!useServerApi) saveLocalTips();
    prevViewBeforeDetail = 'home';
    activeTipId = createdTip.id;
    renderDetail();
    showOnly('detail');
    showToast('已保存到本地');
  } finally {
    btn.disabled = false;
  }
}

function applyTheme(theme) {
  const mode = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', mode);
  localStorage.setItem('life-book-theme', mode);
  const btn = document.getElementById('btn-theme-toggle');
  if (btn) {
    btn.innerHTML = mode === 'dark' ? SVG_SUN : SVG_MOON;
    btn.title = mode === 'dark' ? '切换到浅色模式' : '切换到深色模式';
  }
}

function initTheme() {
  const saved = localStorage.getItem('life-book-theme');
  applyTheme(saved === 'dark' ? 'dark' : 'light');
}

function compressImageFile(file, maxWidth = 960, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = ev => {
      const img = new Image();
      img.onerror = () => resolve(String(ev.target?.result || ''));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(ev.target?.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function bindEvents() {
  document.getElementById('btn-theme-toggle').addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme');
    const next = cur === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    showToast(next === 'dark' ? '已切换深色模式' : '已切换浅色模式');
  });
  document.getElementById('btn-open-saved').addEventListener('click', () => openCategory('saved'));
  document.getElementById('btn-open-add').addEventListener('click', () => openAddView());
  document.getElementById('btn-today-shuffle').addEventListener('click', () => pickTodayEntry(true));
  document.getElementById('btn-today-open').addEventListener('click', openTodayEntry);
  document.getElementById('btn-open-myths').addEventListener('click', openMythsView);
  document.getElementById('btn-myths-back').addEventListener('click', goHome);
  const mythsSearch = document.getElementById('myths-search');
  mythsSearch.addEventListener('input', renderMythsView);
  document.getElementById('myths-search-clear').addEventListener('click', () => {
    mythsSearch.value = '';
    renderMythsView();
    mythsSearch.focus();
  });
  document.getElementById('btn-open-preface').addEventListener('click', openPrefaceView);
  document.getElementById('btn-preface-back').addEventListener('click', goHome);
  document.getElementById('btn-save-important').addEventListener('click', saveImportantNote);
  document.getElementById('btn-cat-back').addEventListener('click', goHome);
  document.getElementById('btn-manage-folders').addEventListener('click', () => openFolderSheet('manage'));
  document.getElementById('btn-export-backup').addEventListener('click', exportBackup);
  document.getElementById('btn-sheet-close').addEventListener('click', closeFolderSheet);
  document.getElementById('folder-sheet-backdrop').addEventListener('click', e => {
    if (e.target === e.currentTarget) closeFolderSheet();
  });
  document.getElementById('btn-create-folder').addEventListener('click', createUserFolderFromInput);
  document.getElementById('new-folder-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); createUserFolderFromInput(); }
  });
  document.getElementById('btn-sheet-unsave').addEventListener('click', unsaveCurrentItem);
  document.getElementById('btn-cat-more').addEventListener('click', () => {
    catDisplayLimit += 30;
    renderCategoryList();
  });

  const catSearch = document.getElementById('cat-search');
  catSearch.addEventListener('input', renderCategoryList);
  document.getElementById('cat-search-clear').addEventListener('click', () => {
    catSearch.value = '';
    renderCategoryList();
    catSearch.focus();
  });
  document.getElementById('btn-detail-back').addEventListener('click', goBackFromDetail);
  document.getElementById('btn-detail-save').addEventListener('click', toggleSaveCurrent);
  document.getElementById('btn-bar-back').addEventListener('click', goBackFromDetail);
  document.getElementById('btn-bar-prev').addEventListener('click', () => stepDetail(-1));
  document.getElementById('btn-bar-next').addEventListener('click', () => stepDetail(1));
  document.getElementById('btn-bar-save').addEventListener('click', toggleSaveCurrent);
  document.getElementById('btn-quick-parse').addEventListener('click', quickParsePastedText);
  document.getElementById('btn-add-cancel').addEventListener('click', goHome);
  document.getElementById('btn-add-submit').addEventListener('click', submitNewTip);

  // 桌面端键盘快捷键：详情页支持左右切条、ESC 返回
  document.addEventListener('keydown', e => {
    if (currentView !== 'detail') return;
    if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
    if (e.key === 'ArrowLeft') stepDetail(-1);
    else if (e.key === 'ArrowRight') stepDetail(1);
    else if (e.key === 'Escape') goBackFromDetail();
  });

  const searchInput = document.getElementById('home-search');
  searchInput.addEventListener('input', onSearchInput);
  document.getElementById('home-search-clear').addEventListener('click', () => {
    searchInput.value = '';
    onSearchInput();
    searchInput.focus();
  });

  document.querySelectorAll('.chip-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      searchInput.value = btn.dataset.q;
      onSearchInput();
    });
  });

  document.querySelectorAll('.cat-card').forEach(btn => {
    btn.addEventListener('click', () => openCategory(btn.dataset.cat));
  });

  document.getElementById('add-image').addEventListener('change', async e => {
    const file = e.target.files?.[0];
    if (!file) {
      pendingImageDataUrl = '';
      document.getElementById('add-image-preview').classList.add('hidden');
      return;
    }
    try {
      pendingImageDataUrl = await compressImageFile(file);
      const preview = document.getElementById('add-image-preview');
      preview.src = pendingImageDataUrl;
      preview.classList.remove('hidden');
    } catch {
      showToast('图片读取失败，请换一张重试');
    }
  });
}

async function init() {
  initTheme();
  bindEvents();
  await Promise.all([loadTips(), loadMyths()]);
  await loadFoldersState();
  renderHome();
}

init();
