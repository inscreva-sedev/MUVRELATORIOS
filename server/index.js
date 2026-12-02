import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  connectDb,
  getDb,
  getNextSequence,
  getStorageInfo,
  loadAllEntities,
  store,
  DEFAULT_SETTINGS,
  seedDefaults,
} from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT || 3001);

const ALLOWED_STATUSES = new Set(['concluida', 'em_progresso', 'pendente', 'em_revisao', 'adiada']);
const ALLOWED_PRIORITIES = new Set(['baixa', 'normal', 'alta', 'critica']);
const ALLOWED_COLLAB_STATUS = new Set(['ativo', 'ferias', 'inativo']);
const ALLOWED_PROJECT_STATUS = new Set(['ativo', 'planeado', 'concluido', 'pausado']);
const ALLOWED_PAYMENT_STATUS = new Set(['pago', 'pendente', 'em_atraso', 'parcial']);

function sendJson(res, status, payload, req = null) {
  const json = JSON.stringify(payload);
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };

  if (req && json.length > 1024 && String(req.headers['accept-encoding'] || '').includes('gzip')) {
    const gz = zlib.gzipSync(json);
    headers['Content-Encoding'] = 'gzip';
    headers['Vary'] = 'Accept-Encoding';
    res.writeHead(status, headers);
    res.end(gz);
    return;
  }

  res.writeHead(status, headers);
  res.end(json);
}

function readBody(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      try {
        return Promise.resolve(req.body ? JSON.parse(req.body) : {});
      } catch {
        return Promise.reject(new Error('JSON inválido'));
      }
    }
    if (Buffer.isBuffer(req.body)) {
      const text = req.body.toString('utf8');
      try {
        return Promise.resolve(text ? JSON.parse(text) : {});
      } catch {
        return Promise.reject(new Error('JSON inválido'));
      }
    }
    return Promise.resolve(req.body);
  }
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 6 * 1024 * 1024) {
        reject(new Error('Imagem ou payload demasiado grande (máx. 6MB).'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('JSON inválido'));
      }
    });
    req.on('error', reject);
  });
}

function parseId(segment) {
  const num = Number(segment);
  return Number.isInteger(num) && num > 0 ? num : null;
}

async function getSettingsMap() {
  const rows = await store('settings').findAll();
  const map = { ...DEFAULT_SETTINGS };
  for (const row of rows) {
    map[row.key] = row.value;
  }
  return map;
}

async function enrichActivities(rawActivities) {
  const [collaborators, departments, projects, categories] = await Promise.all([
    store('collaborators').findAll(),
    store('departments').findAll(),
    store('projects').findAll(),
    store('categories').findAll(),
  ]);

  const collabMap = new Map(collaborators.map((c) => [c.id, c]));
  const deptMap = new Map(departments.map((d) => [d.id, d]));
  const projMap = new Map(projects.map((p) => [p.id, p]));
  const catMap = new Map(categories.map((cat) => [cat.id, cat]));

  return rawActivities.map((a) => {
    const c = collabMap.get(a.collaborator_id);
    const d = c?.department_id ? deptMap.get(c.department_id) : null;
    const p = a.project_id ? projMap.get(a.project_id) : null;
    const cat = a.category_id ? catMap.get(a.category_id) : null;
    return {
      ...a,
      collaborator_name: c?.name || 'Desconhecido',
      collaborator_role: c?.role || '',
      collaborator_color: c?.avatar_color || '#3E6AE1',
      collaborator_avatar_url: c?.avatar_url || '',
      department_name: d?.name || null,
      project_name: p?.name || null,
      project_code: p?.code || null,
      category_name: cat?.name || null,
      category_color: cat?.color || null,
    };
  });
}

function serveStatic(req, res, pathname) {
  if (!fs.existsSync(distDir)) {
    return false;
  }
  const safePath = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(distDir, safePath === '/' ? 'index.html' : safePath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(distDir, 'index.html');
  }
  const ext = path.extname(filePath).toLowerCase();
  const mimeMap = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.json': 'application/json',
  };
  const cacheControl =
    pathname.startsWith('/assets/')
      ? 'public, max-age=31536000, immutable'
      : ext === '.html'
      ? 'no-cache'
      : 'public, max-age=86400';

  const compressible = ext === '.html' || ext === '.js' || ext === '.css' || ext === '.svg' || ext === '.json';
  const acceptGzip = String(req.headers['accept-encoding'] || '').includes('gzip');

  if (compressible && acceptGzip) {
    const raw = fs.readFileSync(filePath);
    const gz = zlib.gzipSync(raw);
    res.writeHead(200, {
      'Content-Type': mimeMap[ext] || 'application/octet-stream',
      'Cache-Control': cacheControl,
      'Content-Encoding': 'gzip',
      'Vary': 'Accept-Encoding',
    });
    res.end(gz);
    return true;
  }

  res.writeHead(200, {
    'Content-Type': mimeMap[ext] || 'application/octet-stream',
    'Cache-Control': cacheControl,
  });
  fs.createReadStream(filePath).pipe(res);
  return true;
}

function handleMongoError(res, err) {
  if (err?.code === 11000) {
    return sendJson(res, 409, {
      error: 'Já existe um registo com esse identificador único (nome, código ou email).',
    });
  }
  console.error('API Error:', err);
  return sendJson(res, 500, { error: 'Erro interno do servidor.' });
}

export async function handleRequest(req, res) {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      });
      return res.end();
    }

    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;

    if (!pathname.startsWith('/api')) {
      if (serveStatic(req, res, pathname)) return;
      return sendJson(res, 404, { error: 'Rota não encontrada' });
    }

    try {
      // Single-roundtrip Bootstrap (replaces 9 parallel frontend calls)
      if (req.method === 'GET' && pathname === '/api/bootstrap') {
        const raw = await loadAllEntities();
        const deptMap = new Map(raw.departments.map((d) => [d.id, d]));
        const projMap = new Map(raw.projects.map((p) => [p.id, p]));
        const catMap = new Map(raw.categories.map((cat) => [cat.id, cat]));
        const collabMap = new Map(raw.collaborators.map((c) => [c.id, c]));

        const activities = raw.activities
          .map((a) => {
            const c = collabMap.get(a.collaborator_id);
            const d = c?.department_id ? deptMap.get(c.department_id) : null;
            const p = a.project_id ? projMap.get(a.project_id) : null;
            const cat = a.category_id ? catMap.get(a.category_id) : null;
            return {
              ...a,
              collaborator_name: c?.name || 'Desconhecido',
              collaborator_role: c?.role || '',
              collaborator_color: c?.avatar_color || '#3E6AE1',
              collaborator_avatar_url: c?.avatar_url || '',
              department_name: d?.name || null,
              project_name: p?.name || null,
              project_code: p?.code || null,
              category_name: cat?.name || null,
              category_color: cat?.color || null,
            };
          })
          .sort((a, b) => b.activity_date.localeCompare(a.activity_date) || b.id - a.id);

        const collaborators = raw.collaborators
          .map((c) => {
            const dept = c.department_id ? deptMap.get(c.department_id) : null;
            const cActs = raw.activities.filter((a) => a.collaborator_id === c.id);
            const dates = cActs.map((a) => a.activity_date).sort();
            return {
              ...c,
              department_name: dept?.name || null,
              department_code: dept?.code || null,
              activity_count: cActs.length,
              total_hours: cActs.reduce((s, a) => s + Number(a.hours || 0), 0),
              last_activity_date: dates.length ? dates[dates.length - 1] : null,
            };
          })
          .sort((a, b) => a.name.localeCompare(b.name));

        const departments = raw.departments
          .map((d) => ({
            ...d,
            collaborator_count: raw.collaborators.filter((c) => c.department_id === d.id).length,
          }))
          .sort((a, b) => a.name.localeCompare(b.name));

        const categories = raw.categories
          .map((cat) => ({
            ...cat,
            activity_count: raw.activities.filter((a) => a.category_id === cat.id).length,
          }))
          .sort((a, b) => a.name.localeCompare(b.name));

        const projects = raw.projects
          .map((p) => {
            const pActs = raw.activities.filter((a) => a.project_id === p.id);
            return {
              ...p,
              activity_count: pActs.length,
              logged_hours: pActs.reduce((s, a) => s + Number(a.hours || 0), 0),
            };
          })
          .sort((a, b) => a.name.localeCompare(b.name));

        const today = new Date().toISOString().slice(0, 10);
        const students = raw.students
          .map((s) => {
            const isOverdue =
              s.payment_status === 'em_atraso' ||
              (Boolean(s.due_date) && s.due_date < today && s.payment_status !== 'pago');
            return {
              ...s,
              effective_status:
                s.payment_status !== 'pago' && s.due_date && s.due_date < today
                  ? 'em_atraso'
                  : s.payment_status,
              is_overdue: isOverdue,
            };
          })
          .sort((a, b) => a.name.localeCompare(b.name) || a.id - b.id);

        const settings = { ...DEFAULT_SETTINGS };
        for (const row of raw.settings) {
          settings[row.key] = row.value;
        }

        return sendJson(
          res,
          200,
          {
            activities,
            collaborators,
            departments,
            categories,
            projects,
            students,
            settings,
          },
          req
        );
      }

      // Health
      if (req.method === 'GET' && pathname === '/api/health') {
        await getDb().command({ ping: 1 });
        return sendJson(res, 200, {
          ok: true,
          database: 'mongodb',
          storage: getStorageInfo(),
          timestamp: new Date().toISOString(),
        });
      }

      // Dashboard summary
      if (req.method === 'GET' && pathname === '/api/dashboard') {
        const period = url.searchParams.get('period') || '30d';
        const month = (url.searchParams.get('month') || '').trim();

        let dateFilter = {};
        if (/^\d{4}-\d{2}$/.test(month)) {
          dateFilter = { activity_date: { $gte: `${month}-01`, $lte: `${month}-31` } };
        } else {
          let days = 30;
          if (period === '7d') days = 7;
          else if (period === '90d') days = 90;
          else if (period === 'all') days = 3650;

          const cutoff = new Date();
          cutoff.setDate(cutoff.getDate() - days);
          const cutoffIso = cutoff.toISOString().slice(0, 10);
          dateFilter = { activity_date: { $gte: cutoffIso } };
        }

        const [activities, collaborators, departments, categories] = await Promise.all([
          store('activities').findAll(dateFilter),
          store('collaborators').findAll(),
          store('departments').findAll(),
          store('categories').findAll(),
        ]);

        const totalActivities = activities.length;
        const totalHours = activities.reduce((sum, a) => sum + Number(a.hours || 0), 0);
        const completedCount = activities.filter((a) => a.status === 'concluida').length;
        const inProgressCount = activities.filter((a) => a.status === 'em_progresso').length;
        const pendingCount = activities.filter((a) => a.status === 'pendente').length;
        const reviewCount = activities.filter((a) => a.status === 'em_revisao').length;
        const postponedCount = activities.filter((a) => a.status === 'adiada').length;
        const activeCollaborators = collaborators.filter((c) => c.status === 'ativo').length;

        const deptMap = new Map(departments.map((d) => [d.id, d]));

        const byCollaborator = collaborators
          .map((c) => {
            const cActs = activities.filter((a) => a.collaborator_id === c.id);
            const completed = cActs.filter((a) => a.status === 'concluida').length;
            const inProgress = cActs.filter((a) => a.status === 'em_progresso').length;
            const review = cActs.filter((a) => a.status === 'em_revisao').length;
            const pending = cActs.filter((a) => a.status === 'pendente').length;
            const totalHrs = cActs.reduce((s, a) => s + Number(a.hours || 0), 0);
            return {
              id: c.id,
              name: c.name,
              role: c.role,
              phone: c.phone || '',
              avatar_color: c.avatar_color,
              avatar_url: c.avatar_url || '',
              weekly_target_hours: c.weekly_target_hours,
              department_name: c.department_id ? deptMap.get(c.department_id)?.name || null : null,
              activity_count: cActs.length,
              total_hours: totalHrs,
              completed_count: completed,
              in_progress_count: inProgress,
              review_count: review,
              pending_count: pending,
              completion_rate: cActs.length > 0 ? Math.round((completed / cActs.length) * 100) : 0,
            };
          })
          .sort((a, b) => b.total_hours - a.total_hours || a.name.localeCompare(b.name));

        const byCategory = categories
          .map((cat) => {
            const catActs = activities.filter((a) => a.category_id === cat.id);
            return {
              id: cat.id,
              name: cat.name,
              color: cat.color,
              activity_count: catActs.length,
              total_hours: catActs.reduce((s, a) => s + Number(a.hours || 0), 0),
            };
          })
          .sort((a, b) => b.total_hours - a.total_hours);

        const byDepartment = departments
          .map((d) => {
            const deptCollabIds = new Set(
              collaborators.filter((c) => c.department_id === d.id).map((c) => c.id)
            );
            const dActs = activities.filter((a) => deptCollabIds.has(a.collaborator_id));
            return {
              id: d.id,
              name: d.name,
              code: d.code,
              color: d.color,
              activity_count: dActs.length,
              total_hours: dActs.reduce((s, a) => s + Number(a.hours || 0), 0),
            };
          })
          .sort((a, b) => b.total_hours - a.total_hours);

        const trendMap = new Map();
        for (const a of activities) {
          const entry = trendMap.get(a.activity_date) || { date: a.activity_date, count: 0, hours: 0 };
          entry.count += 1;
          entry.hours += Number(a.hours || 0);
          trendMap.set(a.activity_date, entry);
        }
        const dailyTrend = Array.from(trendMap.values()).sort((a, b) => a.date.localeCompare(b.date));

        return sendJson(res, 200, {
          period,
          totals: {
            total_activities: totalActivities,
            total_hours: totalHours,
            completed_count: completedCount,
            in_progress_count: inProgressCount,
            pending_count: pendingCount,
            review_count: reviewCount,
            postponed_count: postponedCount,
            active_collaborators: activeCollaborators,
            completion_rate:
              totalActivities > 0 ? Math.round((completedCount / totalActivities) * 100) : 0,
          },
          by_collaborator: byCollaborator,
          by_category: byCategory,
          by_department: byDepartment,
          daily_trend: dailyTrend,
        });
      }

      // ================= ACTIVITIES =================
      if (pathname === '/api/activities' && req.method === 'GET') {
        const q = (url.searchParams.get('q') || '').trim().toLowerCase();
        const collaboratorId = url.searchParams.get('collaborator_id');
        const projectId = url.searchParams.get('project_id');
        const categoryId = url.searchParams.get('category_id');
        const status = url.searchParams.get('status');
        const priority = url.searchParams.get('priority');
        const dateFrom = url.searchParams.get('date_from');
        const dateTo = url.searchParams.get('date_to');
        const month = (url.searchParams.get('month') || '').trim();

        const query = {};
        if (collaboratorId) query.collaborator_id = Number(collaboratorId);
        if (projectId) query.project_id = Number(projectId);
        if (categoryId) query.category_id = Number(categoryId);
        if (status) query.status = status;
        if (priority) query.priority = priority;
        if (/^\d{4}-\d{2}$/.test(month)) {
          query.activity_date = { $gte: `${month}-01`, $lte: `${month}-31` };
        } else if (dateFrom || dateTo) {
          query.activity_date = {};
          if (dateFrom) query.activity_date.$gte = dateFrom;
          if (dateTo) query.activity_date.$lte = dateTo;
        }

        const raw = await store('activities').findAll(query, { activity_date: -1, id: -1 });

        let enriched = await enrichActivities(raw);
        if (q) {
          enriched = enriched.filter(
            (a) =>
              a.title.toLowerCase().includes(q) ||
              (a.description || '').toLowerCase().includes(q) ||
              (a.deliverable || '').toLowerCase().includes(q) ||
              (a.collaborator_name || '').toLowerCase().includes(q)
          );
        }

        return sendJson(res, 200, enriched);
      }

      if (pathname === '/api/activities' && req.method === 'POST') {
        const body = await readBody(req);
        const title = String(body.title || '').trim();
        const collaboratorId = Number(body.collaborator_id);
        const activityDate = String(body.activity_date || '').trim();
        const hours = Number(body.hours);
        const status = body.status || 'concluida';
        const priority = body.priority || 'normal';

        if (!title) return sendJson(res, 400, { error: 'O título da actividade é obrigatório.' });
        if (!collaboratorId) return sendJson(res, 400, { error: 'Seleccione um colaborador.' });
        if (!/^\d{4}-\d{2}-\d{2}$/.test(activityDate)) {
          return sendJson(res, 400, { error: 'Data inválida (formato esperado YYYY-MM-DD).' });
        }
        if (!ALLOWED_STATUSES.has(status)) return sendJson(res, 400, { error: 'Estado inválido.' });
        if (!Number.isFinite(hours) || hours < 0 || hours > 24 || (status !== 'adiada' && hours <= 0)) {
          return sendJson(res, 400, { error: 'As horas devem estar entre 0.25 e 24 (ou 0 se adiada).' });
        }
        if (!ALLOWED_PRIORITIES.has(priority)) return sendJson(res, 400, { error: 'Prioridade inválida.' });

        const collabExists = await store('collaborators').findOne({ id: collaboratorId });
        if (!collabExists) {
          return sendJson(res, 400, { error: 'Colaborador não encontrado.' });
        }

        const id = await getNextSequence('activities');
        const now = new Date().toISOString();
        const doc = {
          id,
          title,
          description: String(body.description || '').trim(),
          collaborator_id: collaboratorId,
          project_id: body.project_id ? Number(body.project_id) : null,
          category_id: body.category_id ? Number(body.category_id) : null,
          activity_date: activityDate,
          hours,
          status,
          priority,
          location: String(body.location || 'Presencial').trim(),
          deliverable: String(body.deliverable || '').trim(),
          notes: String(body.notes || '').trim(),
          created_at: now,
          updated_at: now,
        };

        await store('activities').insertOne(doc);
        const [enriched] = await enrichActivities([doc]);
        return sendJson(res, 201, enriched);
      }

      if (pathname === '/api/activities/bulk-status' && req.method === 'POST') {
        const body = await readBody(req);
        const ids = Array.isArray(body.ids) ? body.ids.map(Number).filter((n) => n > 0) : [];
        const status = body.status;
        if (!ids.length) return sendJson(res, 400, { error: 'Nenhum registo seleccionado.' });
        if (!ALLOWED_STATUSES.has(status)) return sendJson(res, 400, { error: 'Estado inválido.' });

        await store('activities').updateMany(
          { id: { $in: ids } },
          { status, updated_at: new Date().toISOString() }
        );
        return sendJson(res, 200, { updated: ids.length, status });
      }

      const actMatch = pathname.match(/^\/api\/activities\/(\d+)$/);
      if (actMatch) {
        const id = parseId(actMatch[1]);
        if (!id) return sendJson(res, 400, { error: 'ID inválido.' });

        if (req.method === 'PUT') {
          const existing = await store('activities').findOne({ id });
          if (!existing) return sendJson(res, 404, { error: 'Actividade não encontrada.' });

          const body = await readBody(req);
          const title = String(body.title || '').trim();
          const collaboratorId = Number(body.collaborator_id);
          const activityDate = String(body.activity_date || '').trim();
          const hours = Number(body.hours);
          const status = body.status || 'concluida';
          const priority = body.priority || 'normal';

          if (!title) return sendJson(res, 400, { error: 'O título da actividade é obrigatório.' });
          if (!collaboratorId) return sendJson(res, 400, { error: 'Seleccione um colaborador.' });
          if (!/^\d{4}-\d{2}-\d{2}$/.test(activityDate)) {
            return sendJson(res, 400, { error: 'Data inválida.' });
          }
          if (!ALLOWED_STATUSES.has(status)) return sendJson(res, 400, { error: 'Estado inválido.' });
          if (!Number.isFinite(hours) || hours < 0 || hours > 24 || (status !== 'adiada' && hours <= 0)) {
            return sendJson(res, 400, { error: 'As horas devem estar entre 0.25 e 24 (ou 0 se adiada).' });
          }
          if (!ALLOWED_PRIORITIES.has(priority)) return sendJson(res, 400, { error: 'Prioridade inválida.' });

          const updated = await store('activities').findOneAndUpdate(
            { id },
            {
              title,
              description: String(body.description || '').trim(),
              collaborator_id: collaboratorId,
              project_id: body.project_id ? Number(body.project_id) : null,
              category_id: body.category_id ? Number(body.category_id) : null,
              activity_date: activityDate,
              hours,
              status,
              priority,
              location: String(body.location || 'Presencial').trim(),
              deliverable: String(body.deliverable || '').trim(),
              notes: String(body.notes || '').trim(),
              updated_at: new Date().toISOString(),
            }
          );
          const [enriched] = await enrichActivities([updated]);
          return sendJson(res, 200, enriched);
        }

        if (req.method === 'DELETE') {
          const result = await store('activities').deleteOne({ id });
          if (result.deletedCount === 0) {
            return sendJson(res, 404, { error: 'Actividade não encontrada.' });
          }
          return sendJson(res, 200, { deleted: id });
        }
      }

      const actStatusMatch = pathname.match(/^\/api\/activities\/(\d+)\/status$/);
      if (actStatusMatch && req.method === 'PATCH') {
        const id = parseId(actStatusMatch[1]);
        const body = await readBody(req);
        if (!id || !ALLOWED_STATUSES.has(body.status)) {
          return sendJson(res, 400, { error: 'ID ou estado inválido.' });
        }
        const result = await store('activities').updateOne(
          { id },
          { $set: { status: body.status, updated_at: new Date().toISOString() } }
        );
        if (result.matchedCount === 0) {
          return sendJson(res, 404, { error: 'Actividade não encontrada.' });
        }
        return sendJson(res, 200, { id, status: body.status });
      }

      // ================= CLOUDINARY UPLOAD =================
      if (pathname === '/api/upload/avatar' && req.method === 'POST') {
        const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
        const apiKey = process.env.CLOUDINARY_API_KEY;
        const apiSecret = process.env.CLOUDINARY_API_SECRET;
        if (!cloudName || !apiKey || !apiSecret) {
          return sendJson(res, 500, {
            error: 'Credenciais Cloudinary não configuradas no servidor.',
          });
        }

        const body = await readBody(req);
        const imageData = String(body.imageData || '').trim();
        if (!imageData.startsWith('data:image/')) {
          return sendJson(res, 400, {
            error: 'Formato de imagem inválido. Envie uma imagem PNG, JPG ou WebP.',
          });
        }

        const timestamp = Math.floor(Date.now() / 1000);
        const folder = 'muv-relatorio/avatars';
        const signatureBase = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
        const signature = crypto.createHash('sha1').update(signatureBase).digest('hex');

        const form = new FormData();
        form.append('file', imageData);
        form.append('api_key', apiKey);
        form.append('timestamp', String(timestamp));
        form.append('folder', folder);
        form.append('signature', signature);

        const uploadRes = await fetch(
          `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
          { method: 'POST', body: form }
        );
        const uploadJson = await uploadRes.json().catch(() => ({}));
        if (!uploadRes.ok || !uploadJson.secure_url) {
          return sendJson(res, 502, {
            error: uploadJson?.error?.message || 'Falha ao enviar foto para o Cloudinary.',
          });
        }

        return sendJson(res, 200, {
          url: uploadJson.secure_url,
          public_id: uploadJson.public_id,
        });
      }

      // ================= COLLABORATORS =================
      if (pathname === '/api/collaborators' && req.method === 'GET') {
        const [collaborators, departments, activities] = await Promise.all([
          store('collaborators').findAll({}, { name: 1 }),
          store('departments').findAll(),
          store('activities').findAll(),
        ]);
        const deptMap = new Map(departments.map((d) => [d.id, d]));

        const enriched = collaborators.map((c) => {
          const dept = c.department_id ? deptMap.get(c.department_id) : null;
          const cActs = activities.filter((a) => a.collaborator_id === c.id);
          const dates = cActs.map((a) => a.activity_date).sort();
          return {
            ...c,
            department_name: dept?.name || null,
            department_code: dept?.code || null,
            activity_count: cActs.length,
            total_hours: cActs.reduce((s, a) => s + Number(a.hours || 0), 0),
            last_activity_date: dates.length ? dates[dates.length - 1] : null,
          };
        });
        return sendJson(res, 200, enriched);
      }

      if (pathname === '/api/collaborators' && req.method === 'POST') {
        const body = await readBody(req);
        const name = String(body.name || '').trim();
        const email = String(body.email || '').trim().toLowerCase();
        const role = String(body.role || '').trim();
        const status = body.status || 'ativo';
        const weeklyTarget = Number(body.weekly_target_hours ?? 40);

        if (!name || !email || !role) {
          return sendJson(res, 400, { error: 'Nome, email e função são obrigatórios.' });
        }
        if (!ALLOWED_COLLAB_STATUS.has(status)) return sendJson(res, 400, { error: 'Estado inválido.' });

        const id = await getNextSequence('collaborators');
        const doc = {
          id,
          name,
          email,
          role,
          department_id: body.department_id ? Number(body.department_id) : null,
          weekly_target_hours: Number.isFinite(weeklyTarget) && weeklyTarget > 0 ? weeklyTarget : 40,
          status,
          avatar_color: String(body.avatar_color || '#3E6AE1'),
          avatar_url: String(body.avatar_url || '').trim(),
          phone: String(body.phone || '').trim(),
          created_at: new Date().toISOString(),
        };
        await store('collaborators').insertOne(doc);
        return sendJson(res, 201, doc);
      }

      const collabMatch = pathname.match(/^\/api\/collaborators\/(\d+)$/);
      if (collabMatch) {
        const id = parseId(collabMatch[1]);
        if (!id) return sendJson(res, 400, { error: 'ID inválido.' });

        if (req.method === 'PUT') {
          const body = await readBody(req);
          const name = String(body.name || '').trim();
          const email = String(body.email || '').trim().toLowerCase();
          const role = String(body.role || '').trim();
          const status = body.status || 'ativo';
          const weeklyTarget = Number(body.weekly_target_hours ?? 40);

          if (!name || !email || !role) {
            return sendJson(res, 400, { error: 'Nome, email e função são obrigatórios.' });
          }
          if (!ALLOWED_COLLAB_STATUS.has(status)) return sendJson(res, 400, { error: 'Estado inválido.' });

          const updated = await store('collaborators').findOneAndUpdate(
            { id },
            {
              name,
              email,
              role,
              department_id: body.department_id ? Number(body.department_id) : null,
              weekly_target_hours: Number.isFinite(weeklyTarget) && weeklyTarget > 0 ? weeklyTarget : 40,
              status,
              avatar_color: String(body.avatar_color || '#3E6AE1'),
              avatar_url: String(body.avatar_url || '').trim(),
              phone: String(body.phone || '').trim(),
            }
          );
          if (!updated) return sendJson(res, 404, { error: 'Colaborador não encontrado.' });
          return sendJson(res, 200, updated);
        }

        if (req.method === 'DELETE') {
          const result = await store('collaborators').deleteOne({ id });
          if (result.deletedCount === 0) {
            return sendJson(res, 404, { error: 'Colaborador não encontrado.' });
          }
          await store('activities').deleteMany({ collaborator_id: id });
          return sendJson(res, 200, { deleted: id });
        }
      }

      // ================= DEPARTMENTS =================
      if (pathname === '/api/departments' && req.method === 'GET') {
        const [departments, collaborators] = await Promise.all([
          store('departments').findAll({}, { name: 1 }),
          store('collaborators').findAll(),
        ]);
        const enriched = departments.map((d) => ({
          ...d,
          collaborator_count: collaborators.filter((c) => c.department_id === d.id).length,
        }));
        return sendJson(res, 200, enriched);
      }

      if (pathname === '/api/departments' && req.method === 'POST') {
        const body = await readBody(req);
        const name = String(body.name || '').trim();
        const code = String(body.code || '').trim().toUpperCase();
        if (!name || !code) return sendJson(res, 400, { error: 'Nome e código são obrigatórios.' });

        const id = await getNextSequence('departments');
        const doc = {
          id,
          name,
          code,
          manager_name: String(body.manager_name || '').trim(),
          color: String(body.color || '#3E6AE1'),
          created_at: new Date().toISOString(),
        };
        await store('departments').insertOne(doc);
        return sendJson(res, 201, doc);
      }

      const deptMatch = pathname.match(/^\/api\/departments\/(\d+)$/);
      if (deptMatch) {
        const id = parseId(deptMatch[1]);
        if (!id) return sendJson(res, 400, { error: 'ID inválido.' });

        if (req.method === 'PUT') {
          const body = await readBody(req);
          const name = String(body.name || '').trim();
          const code = String(body.code || '').trim().toUpperCase();
          if (!name || !code) return sendJson(res, 400, { error: 'Nome e código são obrigatórios.' });

          const updated = await store('departments').findOneAndUpdate(
            { id },
            {
              name,
              code,
              manager_name: String(body.manager_name || '').trim(),
              color: String(body.color || '#3E6AE1'),
            }
          );
          if (!updated) return sendJson(res, 404, { error: 'Departamento não encontrado.' });
          return sendJson(res, 200, updated);
        }

        if (req.method === 'DELETE') {
          const result = await store('departments').deleteOne({ id });
          if (result.deletedCount === 0) {
            return sendJson(res, 404, { error: 'Departamento não encontrado.' });
          }
          await store('collaborators').updateMany({ department_id: id }, { department_id: null });
          return sendJson(res, 200, { deleted: id });
        }
      }

      // ================= CATEGORIES =================
      if (pathname === '/api/categories' && req.method === 'GET') {
        const [categories, activities] = await Promise.all([
          store('categories').findAll({}, { name: 1 }),
          store('activities').findAll(),
        ]);
        const enriched = categories.map((cat) => ({
          ...cat,
          activity_count: activities.filter((a) => a.category_id === cat.id).length,
        }));
        return sendJson(res, 200, enriched);
      }

      if (pathname === '/api/categories' && req.method === 'POST') {
        const body = await readBody(req);
        const name = String(body.name || '').trim();
        if (!name) return sendJson(res, 400, { error: 'Nome da categoria é obrigatório.' });

        const id = await getNextSequence('categories');
        const doc = {
          id,
          name,
          color: String(body.color || '#171A20'),
          billable_default: body.billable_default ? 1 : 0,
          created_at: new Date().toISOString(),
        };
        await store('categories').insertOne(doc);
        return sendJson(res, 201, doc);
      }

      const catMatch = pathname.match(/^\/api\/categories\/(\d+)$/);
      if (catMatch) {
        const id = parseId(catMatch[1]);
        if (!id) return sendJson(res, 400, { error: 'ID inválido.' });

        if (req.method === 'PUT') {
          const body = await readBody(req);
          const name = String(body.name || '').trim();
          if (!name) return sendJson(res, 400, { error: 'Nome da categoria é obrigatório.' });

          const updated = await store('categories').findOneAndUpdate(
            { id },
            {
              name,
              color: String(body.color || '#171A20'),
              billable_default: body.billable_default ? 1 : 0,
            }
          );
          if (!updated) return sendJson(res, 404, { error: 'Categoria não encontrada.' });
          return sendJson(res, 200, updated);
        }

        if (req.method === 'DELETE') {
          const result = await store('categories').deleteOne({ id });
          if (result.deletedCount === 0) {
            return sendJson(res, 404, { error: 'Categoria não encontrada.' });
          }
          await store('activities').updateMany({ category_id: id }, { category_id: null });
          return sendJson(res, 200, { deleted: id });
        }
      }

      // ================= PROJECTS =================
      if (pathname === '/api/projects' && req.method === 'GET') {
        const [projects, activities] = await Promise.all([
          store('projects').findAll({}, { name: 1 }),
          store('activities').findAll(),
        ]);
        const enriched = projects.map((p) => {
          const pActs = activities.filter((a) => a.project_id === p.id);
          return {
            ...p,
            activity_count: pActs.length,
            logged_hours: pActs.reduce((s, a) => s + Number(a.hours || 0), 0),
          };
        });
        return sendJson(res, 200, enriched);
      }

      if (pathname === '/api/projects' && req.method === 'POST') {
        const body = await readBody(req);
        const code = String(body.code || '').trim().toUpperCase();
        const name = String(body.name || '').trim();
        const status = body.status || 'ativo';
        if (!code || !name) return sendJson(res, 400, { error: 'Código e nome do projecto são obrigatórios.' });
        if (!ALLOWED_PROJECT_STATUS.has(status)) return sendJson(res, 400, { error: 'Estado inválido.' });

        const id = await getNextSequence('projects');
        const doc = {
          id,
          code,
          name,
          client: String(body.client || '').trim(),
          status,
          budget_hours: Number(body.budget_hours) > 0 ? Number(body.budget_hours) : 160,
          created_at: new Date().toISOString(),
        };
        await store('projects').insertOne(doc);
        return sendJson(res, 201, doc);
      }

      const projMatch = pathname.match(/^\/api\/projects\/(\d+)$/);
      if (projMatch) {
        const id = parseId(projMatch[1]);
        if (!id) return sendJson(res, 400, { error: 'ID inválido.' });

        if (req.method === 'PUT') {
          const body = await readBody(req);
          const code = String(body.code || '').trim().toUpperCase();
          const name = String(body.name || '').trim();
          const status = body.status || 'ativo';
          if (!code || !name) return sendJson(res, 400, { error: 'Código e nome do projecto são obrigatórios.' });
          if (!ALLOWED_PROJECT_STATUS.has(status)) return sendJson(res, 400, { error: 'Estado inválido.' });

          const updated = await store('projects').findOneAndUpdate(
            { id },
            {
              code,
              name,
              client: String(body.client || '').trim(),
              status,
              budget_hours: Number(body.budget_hours) > 0 ? Number(body.budget_hours) : 160,
            }
          );
          if (!updated) return sendJson(res, 404, { error: 'Projecto não encontrado.' });
          return sendJson(res, 200, updated);
        }

        if (req.method === 'DELETE') {
          const result = await store('projects').deleteOne({ id });
          if (result.deletedCount === 0) {
            return sendJson(res, 404, { error: 'Projecto não encontrado.' });
          }
          await store('activities').updateMany({ project_id: id }, { project_id: null });
          return sendJson(res, 200, { deleted: id });
        }
      }

      // ================= STUDENTS & PAYMENTS =================
      if (pathname === '/api/students' && req.method === 'GET') {
        const q = (url.searchParams.get('q') || '').trim().toLowerCase();
        const paymentStatus = url.searchParams.get('payment_status');
        const course = (url.searchParams.get('course') || '').trim().toLowerCase();
        const today = new Date().toISOString().slice(0, 10);

        let rows = await store('students').findAll({}, { name: 1, id: 1 });
        rows = rows.map((s) => {
          const isOverdue =
            s.payment_status === 'em_atraso' ||
            (Boolean(s.due_date) && s.due_date < today && s.payment_status !== 'pago');
          return {
            ...s,
            effective_status:
              s.payment_status !== 'pago' && s.due_date && s.due_date < today
                ? 'em_atraso'
                : s.payment_status,
            is_overdue: isOverdue,
          };
        });

        if (q) {
          rows = rows.filter(
            (s) =>
              s.name.toLowerCase().includes(q) ||
              (s.course || '').toLowerCase().includes(q) ||
              (s.phone || '').toLowerCase().includes(q) ||
              (s.email || '').toLowerCase().includes(q)
          );
        }
        if (paymentStatus) {
          rows = rows.filter((s) => s.effective_status === paymentStatus);
        }
        if (course) {
          rows = rows.filter((s) => (s.course || '').toLowerCase() === course);
        }

        return sendJson(res, 200, rows);
      }

      if (pathname === '/api/students' && req.method === 'POST') {
        const body = await readBody(req);
        const name = String(body.name || '').trim();
        const paymentStatus = body.payment_status || 'pendente';
        const monthlyFee = Number(body.monthly_fee ?? 0);
        const paidAmount = Number(body.paid_amount ?? 0);

        if (!name) return sendJson(res, 400, { error: 'O nome do estudante é obrigatório.' });
        if (!ALLOWED_PAYMENT_STATUS.has(paymentStatus)) {
          return sendJson(res, 400, { error: 'Estado de pagamento inválido.' });
        }

        const id = await getNextSequence('students');
        const now = new Date().toISOString();
        const resolvedPaid =
          paymentStatus === 'pago' && paidAmount === 0 && monthlyFee > 0 ? monthlyFee : paidAmount;

        const doc = {
          id,
          name,
          phone: String(body.phone || '').trim(),
          email: String(body.email || '').trim().toLowerCase(),
          course: String(body.course || '').trim(),
          monthly_fee: Number.isFinite(monthlyFee) && monthlyFee >= 0 ? monthlyFee : 0,
          paid_amount: Number.isFinite(resolvedPaid) && resolvedPaid >= 0 ? resolvedPaid : 0,
          due_date: String(body.due_date || '').trim(),
          last_payment_date:
            paymentStatus === 'pago' && !body.last_payment_date
              ? now.slice(0, 10)
              : String(body.last_payment_date || '').trim(),
          payment_status: paymentStatus,
          notes: String(body.notes || '').trim(),
          created_at: now,
          updated_at: now,
        };
        await store('students').insertOne(doc);
        return sendJson(res, 201, doc);
      }

      const studentMatch = pathname.match(/^\/api\/students\/(\d+)$/);
      if (studentMatch) {
        const id = parseId(studentMatch[1]);
        if (!id) return sendJson(res, 400, { error: 'ID inválido.' });

        if (req.method === 'PUT') {
          const body = await readBody(req);
          const name = String(body.name || '').trim();
          const paymentStatus = body.payment_status || 'pendente';
          const monthlyFee = Number(body.monthly_fee ?? 0);
          const paidAmount = Number(body.paid_amount ?? 0);

          if (!name) return sendJson(res, 400, { error: 'O nome do estudante é obrigatório.' });
          if (!ALLOWED_PAYMENT_STATUS.has(paymentStatus)) {
            return sendJson(res, 400, { error: 'Estado de pagamento inválido.' });
          }

          const resolvedPaid =
            paymentStatus === 'pago' && paidAmount === 0 && monthlyFee > 0 ? monthlyFee : paidAmount;

          const updated = await store('students').findOneAndUpdate(
            { id },
            {
              name,
              phone: String(body.phone || '').trim(),
              email: String(body.email || '').trim().toLowerCase(),
              course: String(body.course || '').trim(),
              monthly_fee: Number.isFinite(monthlyFee) && monthlyFee >= 0 ? monthlyFee : 0,
              paid_amount: Number.isFinite(resolvedPaid) && resolvedPaid >= 0 ? resolvedPaid : 0,
              due_date: String(body.due_date || '').trim(),
              last_payment_date:
                paymentStatus === 'pago' && !body.last_payment_date
                  ? new Date().toISOString().slice(0, 10)
                  : String(body.last_payment_date || '').trim(),
              payment_status: paymentStatus,
              notes: String(body.notes || '').trim(),
              updated_at: new Date().toISOString(),
            }
          );
          if (!updated) return sendJson(res, 404, { error: 'Estudante não encontrado.' });
          return sendJson(res, 200, updated);
        }

        if (req.method === 'DELETE') {
          const result = await store('students').deleteOne({ id });
          if (result.deletedCount === 0) {
            return sendJson(res, 404, { error: 'Estudante não encontrado.' });
          }
          return sendJson(res, 200, { deleted: id });
        }
      }

      const studentPayMatch = pathname.match(/^\/api\/students\/(\d+)\/payment$/);
      if (studentPayMatch && req.method === 'PATCH') {
        const id = parseId(studentPayMatch[1]);
        const body = await readBody(req);
        if (!id || !ALLOWED_PAYMENT_STATUS.has(body.payment_status)) {
          return sendJson(res, 400, { error: 'ID ou estado de pagamento inválido.' });
        }
        const existing = await store('students').findOne({ id });
        if (!existing) return sendJson(res, 404, { error: 'Estudante não encontrado.' });

        const nextPaid =
          body.paid_amount !== undefined
            ? Number(body.paid_amount)
            : body.payment_status === 'pago'
            ? Number(existing.monthly_fee || existing.paid_amount || 0)
            : Number(existing.paid_amount || 0);

        const updated = await store('students').findOneAndUpdate(
          { id },
          {
            payment_status: body.payment_status,
            paid_amount: Number.isFinite(nextPaid) ? nextPaid : 0,
            last_payment_date:
              body.payment_status === 'pago'
                ? new Date().toISOString().slice(0, 10)
                : existing.last_payment_date || '',
            updated_at: new Date().toISOString(),
          }
        );
        return sendJson(res, 200, updated);
      }

      // ================= SETTINGS & SYSTEM =================
      if (pathname === '/api/settings' && req.method === 'GET') {
        return sendJson(res, 200, await getSettingsMap());
      }

      if (pathname === '/api/settings' && req.method === 'PUT') {
        const body = await readBody(req);
        for (const [key, val] of Object.entries(body)) {
          if (Object.hasOwn(DEFAULT_SETTINGS, key)) {
            await store('settings').updateOne(
              { key },
              { $set: { key, value: String(val ?? '') } },
              { upsert: true }
            );
          }
        }
        return sendJson(res, 200, await getSettingsMap());
      }

      if (pathname === '/api/export/json' && req.method === 'GET') {
        const [settings, departments, categories, projects, collaborators, activities, students] =
          await Promise.all([
            getSettingsMap(),
            store('departments').findAll(),
            store('categories').findAll(),
            store('projects').findAll(),
            store('collaborators').findAll(),
            store('activities').findAll(),
            store('students').findAll(),
          ]);

        return sendJson(res, 200, {
          exported_at: new Date().toISOString(),
          settings,
          departments,
          categories,
          projects,
          collaborators,
          activities,
          students,
        });
      }

      if (pathname === '/api/system/reset' && req.method === 'POST') {
        await seedDefaults({ force: true });
        return sendJson(res, 200, {
          ok: true,
          message: 'Dados repostos para os valores de demonstração.',
        });
      }

      return sendJson(res, 404, { error: 'Endpoint não encontrado.' });
    } catch (err) {
      return handleMongoError(res, err);
    }
}

export function createServer() {
  return http.createServer(handleRequest);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await connectDb();
  const server = createServer();
  server.listen(PORT, () => {
    console.log(`MUV Relatório API (MongoDB) a correr em http://localhost:${PORT}`);
  });
}
