import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const DATA_FILE = path.join(DATA_DIR, 'tips.json');
const FOLDERS_FILE = path.join(DATA_DIR, 'folders.json');
const DEFAULT_FOLDERS = ['日常常用', '买房装修', '以后想试'];
const PORT = Number(process.env.PORT) || 3210;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml'
};

async function ensureDirs() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
}

async function readTips() {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

async function writeTips(tips) {
  const tmpFile = `${DATA_FILE}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(tips, null, 2), 'utf-8');
  await fs.rename(tmpFile, DATA_FILE);
}

async function readFoldersState() {
  try {
    const raw = await fs.readFile(FOLDERS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return {
      folders: Array.isArray(parsed.folders) && parsed.folders.length ? parsed.folders : [...DEFAULT_FOLDERS],
      savedMyths: parsed.savedMyths && typeof parsed.savedMyths === 'object' ? parsed.savedMyths : {}
    };
  } catch {
    return { folders: [...DEFAULT_FOLDERS], savedMyths: {} };
  }
}

async function writeFoldersState(state) {
  const tmpFile = `${FOLDERS_FILE}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(state, null, 2), 'utf-8');
  await fs.rename(tmpFile, FOLDERS_FILE);
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

async function readBody(req, maxBytes = 8 * 1024 * 1024) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) {
      throw new Error('PAYLOAD_TOO_LARGE');
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf-8');
  return raw ? JSON.parse(raw) : {};
}

async function saveDataUrlImage(dataUrl) {
  const match = /^data:image\/(png|jpeg|jpg|webp|gif);base64,(.+)$/i.exec(dataUrl || '');
  if (!match) return '';
  const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
  const filename = `img_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const filePath = path.join(UPLOADS_DIR, filename);
  await fs.writeFile(filePath, Buffer.from(match[2], 'base64'));
  return `/uploads/${filename}`;
}

async function serveStaticFile(res, filePath) {
  try {
    const ext = path.extname(filePath).toLowerCase();
    const content = await fs.readFile(filePath);
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    res.end(content);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = decodeURIComponent(urlObj.pathname);

    // 1. API: 获取全部办法
    if (req.method === 'GET' && pathname === '/api/tips') {
      const tips = await readTips();
      return sendJson(res, 200, { tips });
    }

    // 1b. API: 获取/更新自定义收藏分类与误区收藏映射
    if (req.method === 'GET' && pathname === '/api/folders') {
      const state = await readFoldersState();
      return sendJson(res, 200, state);
    }

    if (req.method === 'PUT' && pathname === '/api/folders') {
      const body = await readBody(req);
      const cur = await readFoldersState();
      const next = {
        folders: Array.isArray(body.folders)
          ? Array.from(new Set(body.folders.map(s => String(s).trim()).filter(Boolean)))
          : cur.folders,
        savedMyths: body.savedMyths && typeof body.savedMyths === 'object'
          ? body.savedMyths
          : cur.savedMyths
      };
      if (next.folders.length === 0) next.folders = [...DEFAULT_FOLDERS];
      await writeFoldersState(next);
      return sendJson(res, 200, next);
    }

    // 2. API: 导出 JSON 备份
    if (req.method === 'GET' && pathname === '/api/export') {
      const tips = await readTips();
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': 'attachment; filename="life-book-backup.json"'
      });
      return res.end(JSON.stringify(tips, null, 2));
    }

    // 3. API: 新增一条办法
    if (req.method === 'POST' && pathname === '/api/tips') {
      const body = await readBody(req);
      const title = String(body.title || '').trim();
      const steps = Array.isArray(body.steps)
        ? body.steps.map(s => String(s).trim()).filter(Boolean)
        : [];
      if (!title || steps.length === 0) {
        return sendJson(res, 400, { error: '请填写标题和至少一条步骤' });
      }

      const validCats = ['clean', 'reuse', 'cook', 'fix'];
      const cat = validCats.includes(body.cat) ? body.cat : 'reuse';
      const needs = Array.isArray(body.needs)
        ? body.needs.map(s => String(s).trim()).filter(Boolean)
        : [];
      const keywords = Array.isArray(body.keywords)
        ? body.keywords.map(s => String(s).trim()).filter(Boolean)
        : [title];

      let imageUrl = '';
      if (typeof body.imageDataUrl === 'string' && body.imageDataUrl.startsWith('data:image/')) {
        imageUrl = await saveDataUrlImage(body.imageDataUrl);
      }

      const sourceUrl = String(body.sourceUrl || '').trim();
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
        image: imageUrl,
        isPrivate: Boolean(body.isPrivate),
        saved: true,
        createdAt: new Date().toISOString()
      };

      const tips = await readTips();
      tips.unshift(newTip);
      await writeTips(tips);
      return sendJson(res, 201, { tip: newTip });
    }

    // 4. API: 更新某条办法（收藏/私密/编辑）
    const tipMatch = /^\/api\/tips\/([^/]+)$/.exec(pathname);
    if (tipMatch && req.method === 'PATCH') {
      const id = tipMatch[1];
      const body = await readBody(req);
      const tips = await readTips();
      const idx = tips.findIndex(t => t.id === id);
      if (idx === -1) return sendJson(res, 404, { error: '未找到该条记录' });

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

      await writeTips(tips);
      return sendJson(res, 200, { tip: cur });
    }

    // 5. API: 删除某条办法
    if (tipMatch && req.method === 'DELETE') {
      const id = tipMatch[1];
      const tips = await readTips();
      const next = tips.filter(t => t.id !== id);
      if (next.length === tips.length) return sendJson(res, 404, { error: '未找到该条记录' });
      await writeTips(next);
      return sendJson(res, 200, { ok: true });
    }

    // 6. 静态访问上传图片
    if (req.method === 'GET' && pathname.startsWith('/uploads/')) {
      const safeName = path.basename(pathname);
      return serveStaticFile(res, path.join(UPLOADS_DIR, safeName));
    }

    // 7. 静态页面资源
    const relPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const resolved = path.resolve(PUBLIC_DIR, relPath);
    if (!resolved.startsWith(PUBLIC_DIR)) {
      res.writeHead(403);
      return res.end('Forbidden');
    }
    return serveStaticFile(res, resolved);
  } catch (err) {
    if (err.message === 'PAYLOAD_TOO_LARGE') {
      return sendJson(res, 413, { error: '图片太大了，请换一张小一点的图片（8MB 以内）' });
    }
    console.error(err);
    return sendJson(res, 500, { error: '服务器处理失败' });
  }
});

await ensureDirs();
server.listen(PORT, '127.0.0.1', () => {
  console.log(`生活这本书 已启动：http://127.0.0.1:${PORT}`);
});
