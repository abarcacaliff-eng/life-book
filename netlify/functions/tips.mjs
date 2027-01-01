import { getStore } from '@netlify/blobs';
import fs from 'node:fs/promises';
import path from 'node:path';

const STORE_NAME = 'life-book-data';
const TIPS_KEY = 'tips-v1';
const DELETED_KEY = 'deleted-ids-v1';
const FOLDERS_KEY = 'folders-v1';
const DEFAULT_FOLDERS = ['日常常用', '买房装修', '以后想试'];

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

async function loadSeedTips() {
  const candidates = [
    path.resolve(process.cwd(), 'data/tips.json'),
    path.resolve(process.cwd(), 'public/seed-tips.json')
  ];
  for (const filePath of candidates) {
    try {
      const raw = await fs.readFile(filePath, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      // 尝试下一个路径
    }
  }
  return [];
}

async function getDeletedIds(store) {
  const arr = await store.get(DELETED_KEY, { type: 'json' });
  return Array.isArray(arr) ? arr : [];
}

async function getAllTips(store) {
  const existing = await store.get(TIPS_KEY, { type: 'json' });
  const seed = await loadSeedTips();
  if (!Array.isArray(existing)) {
    await store.setJSON(TIPS_KEY, seed);
    return seed;
  }

  // 自动合并新增的官方种子条目，同时为已有官方条目补全最新 subCat 子分类
  const deletedSet = new Set(await getDeletedIds(store));
  const seedMap = new Map(seed.map(s => [s.id, s]));
  let changed = false;

  const updatedExisting = existing.map(item => {
    const s = seedMap.get(item.id);
    if (s && s.subCat && item.subCat !== s.subCat) {
      changed = true;
      return { ...item, subCat: s.subCat };
    }
    return item;
  });

  const existingIds = new Set(updatedExisting.map(t => t.id));
  const additions = seed.filter(s => !existingIds.has(s.id) && !deletedSet.has(s.id));
  if (additions.length > 0 || changed) {
    const merged = [...updatedExisting, ...additions];
    await store.setJSON(TIPS_KEY, merged);
    return merged;
  }
  return updatedExisting;
}

function extractTipId(pathname) {
  const patterns = [
    /^\/api\/tips\/([^/]+)$/,
    /^\/\.netlify\/functions\/tips\/([^/]+)$/
  ];
  for (const re of patterns) {
    const m = re.exec(pathname);
    if (m) return decodeURIComponent(m[1]);
  }
  return null;
}

async function getFoldersState(store) {
  const existing = await store.get(FOLDERS_KEY, { type: 'json' });
  if (existing && Array.isArray(existing.folders) && existing.folders.length) {
    return {
      folders: existing.folders,
      savedMyths: existing.savedMyths && typeof existing.savedMyths === 'object' ? existing.savedMyths : {}
    };
  }
  return { folders: [...DEFAULT_FOLDERS], savedMyths: {} };
}

export default async (req) => {
  try {
    const store = getStore(STORE_NAME);
    const url = new URL(req.url);

    if (url.pathname.endsWith('/folders')) {
      if (req.method === 'GET') {
        const state = await getFoldersState(store);
        return jsonResponse(state);
      }
      if (req.method === 'PUT') {
        const body = await req.json();
        const cur = await getFoldersState(store);
        const next = {
          folders: Array.isArray(body.folders)
            ? Array.from(new Set(body.folders.map(s => String(s).trim()).filter(Boolean)))
            : cur.folders,
          savedMyths: body.savedMyths && typeof body.savedMyths === 'object'
            ? body.savedMyths
            : cur.savedMyths
        };
        if (next.folders.length === 0) next.folders = [...DEFAULT_FOLDERS];
        await store.setJSON(FOLDERS_KEY, next);
        return jsonResponse(next);
      }
      return jsonResponse({ error: '不支持的请求' }, 405);
    }

    const tipId = extractTipId(url.pathname);

    if (req.method === 'GET' && !tipId) {
      const tips = await getAllTips(store);
      return jsonResponse({ tips });
    }

    if (req.method === 'POST' && !tipId) {
      const body = await req.json();
      const title = String(body.title || '').trim();
      const steps = Array.isArray(body.steps)
        ? body.steps.map(s => String(s).trim()).filter(Boolean)
        : [];
      if (!title || steps.length === 0) {
        return jsonResponse({ error: '请填写标题和至少一条步骤' }, 400);
      }

      const validCats = ['clean', 'reuse', 'cook', 'fix'];
      const cat = validCats.includes(body.cat) ? body.cat : 'reuse';
      const needs = Array.isArray(body.needs)
        ? body.needs.map(s => String(s).trim()).filter(Boolean)
        : [];
      const keywords = Array.isArray(body.keywords)
        ? body.keywords.map(s => String(s).trim()).filter(Boolean)
        : [title];
      const sourceUrl = String(body.sourceUrl || '').trim();
      const image = typeof body.imageDataUrl === 'string' && body.imageDataUrl.startsWith('data:image/')
        ? body.imageDataUrl
        : '';

      const newTip = {
        id: `t-${Date.now()}`,
        cat,
        title,
        oneLine: String(body.oneLine || '').trim() || steps[0],
        keywords,
        kind: 'steps',
        needs,
        steps,
        reminder: String(body.reminder || '').trim(),
        sourceLabel: sourceUrl ? '查看保存的原视频/文章链接' : '',
        sourceUrl,
        image,
        isPrivate: Boolean(body.isPrivate),
        saved: true,
        createdAt: new Date().toISOString()
      };

      const tips = await getAllTips(store);
      tips.unshift(newTip);
      await store.setJSON(TIPS_KEY, tips);
      return jsonResponse({ tip: newTip }, 201);
    }

    if (req.method === 'PATCH' && tipId) {
      const body = await req.json();
      const tips = await getAllTips(store);
      const idx = tips.findIndex(t => t.id === tipId);
      if (idx === -1) return jsonResponse({ error: '未找到该条记录' }, 404);

      const cur = tips[idx];
      if (typeof body.saved === 'boolean') cur.saved = body.saved;
      if (typeof body.savedFolder === 'string') cur.savedFolder = body.savedFolder.trim();
      if (typeof body.isPrivate === 'boolean') cur.isPrivate = body.isPrivate;
      if (typeof body.title === 'string' && body.title.trim()) cur.title = body.title.trim();
      if (typeof body.oneLine === 'string') cur.oneLine = body.oneLine.trim();
      if (Array.isArray(body.steps) && body.steps.length) {
        cur.steps = body.steps.map(s => String(s).trim()).filter(Boolean);
      }
      if (typeof body.reminder === 'string') cur.reminder = body.reminder.trim();

      await store.setJSON(TIPS_KEY, tips);
      return jsonResponse({ tip: cur });
    }

    if (req.method === 'DELETE' && tipId) {
      const tips = await getAllTips(store);
      const next = tips.filter(t => t.id !== tipId);
      if (next.length === tips.length) return jsonResponse({ error: '未找到该条记录' }, 404);
      const deleted = await getDeletedIds(store);
      if (!deleted.includes(tipId)) {
        deleted.push(tipId);
        await store.setJSON(DELETED_KEY, deleted);
      }
      await store.setJSON(TIPS_KEY, next);
      return jsonResponse({ ok: true });
    }

    return jsonResponse({ error: '不支持的请求' }, 405);
  } catch (err) {
    console.error('Netlify tips function error:', err);
    return jsonResponse({ error: '云端读写失败，请稍后重试' }, 500);
  }
};
