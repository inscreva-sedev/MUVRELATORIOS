import assert from 'node:assert/strict';
import 'dotenv/config';

const { connectDb, closeDb, getStorageInfo } = await import('./db.js');
const { createServer } = await import('./index.js');

await connectDb();
const server = createServer();
await new Promise((resolve) => server.listen(0, resolve));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}/api`;

async function apiReq(route, options = {}) {
  const res = await fetch(`${baseUrl}${route}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  return { status: res.status, data };
}

let depId = null;
let projId = null;
let catId = null;
let colId = null;
let stuId = null;
let actId = null;
let origCompanyName = null;

try {
  // 1. Health & seed verification
  const health = await apiReq('/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.ok, true);
  assert.equal(health.data.database, 'mongodb');
  console.log('MongoDB storage info:', getStorageInfo());

  const dash = await apiReq('/dashboard?period=30d');
  assert.equal(dash.status, 200);
  assert.equal(typeof dash.data.totals.total_activities, 'number');
  assert.ok(dash.data.totals.active_collaborators >= 1);

  const boot = await apiReq('/bootstrap');
  assert.equal(boot.status, 200);
  assert.ok(Array.isArray(boot.data.activities));
  assert.ok(Array.isArray(boot.data.collaborators));
  assert.ok(Array.isArray(boot.data.students));
  assert.ok(boot.data.settings && boot.data.settings.company_name);

  const origSettings = await apiReq('/settings');
  origCompanyName = origSettings.data.company_name;

  // 2. Department CRUD
  const depCreate = await apiReq('/departments', {
    method: 'POST',
    body: JSON.stringify({
      name: `Inovação Teste ${Date.now()}`,
      code: 'INV',
      manager_name: 'Carlos',
      color: '#3E6AE1',
    }),
  });
  assert.equal(depCreate.status, 201);
  depId = depCreate.data.id;

  const depUpdate = await apiReq(`/departments/${depId}`, {
    method: 'PUT',
    body: JSON.stringify({
      name: depCreate.data.name,
      code: 'INV2',
      manager_name: 'Carlos',
      color: '#171A20',
    }),
  });
  assert.equal(depUpdate.status, 200);
  assert.equal(depUpdate.data.code, 'INV2');

  // 3. Project CRUD
  const projCreate = await apiReq('/projects', {
    method: 'POST',
    body: JSON.stringify({
      code: `TST-${Date.now()}`,
      name: 'Projecto Teste',
      client: 'Interno',
      status: 'ativo',
      budget_hours: 120,
    }),
  });
  assert.equal(projCreate.status, 201);
  projId = projCreate.data.id;

  // 4. Category CRUD
  const catCreate = await apiReq('/categories', {
    method: 'POST',
    body: JSON.stringify({
      name: `Consultoria Teste ${Date.now()}`,
      color: '#0D9488',
      billable_default: true,
    }),
  });
  assert.equal(catCreate.status, 201);
  catId = catCreate.data.id;

  // 5. Cloudinary Upload + Collaborator CRUD
  const tinyPng =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const uploadRes = await apiReq('/upload/avatar', {
    method: 'POST',
    body: JSON.stringify({ imageData: tinyPng }),
  });
  assert.equal(uploadRes.status, 200);
  assert.ok(uploadRes.data.url.startsWith('https://res.cloudinary.com/'));

  const colCreate = await apiReq('/collaborators', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Joana Teste',
      email: `joana.teste.${Date.now()}@muv.pt`,
      role: 'Gestora QA',
      department_id: depId,
      weekly_target_hours: 40,
      status: 'ativo',
      avatar_url: uploadRes.data.url,
    }),
  });
  assert.equal(colCreate.status, 201);
  assert.equal(colCreate.data.avatar_url, uploadRes.data.url);
  colId = colCreate.data.id;

  const colUpdate = await apiReq(`/collaborators/${colId}`, {
    method: 'PUT',
    body: JSON.stringify({
      name: 'Joana Teste Editada',
      email: colCreate.data.email,
      role: 'Líder QA',
      department_id: depId,
      weekly_target_hours: 38,
      status: 'ferias',
    }),
  });
  assert.equal(colUpdate.status, 200);
  assert.equal(colUpdate.data.role, 'Líder QA');

  // 6. Activity CRUD + Patch + Bulk
  const actCreate = await apiReq('/activities', {
    method: 'POST',
    body: JSON.stringify({
      title: 'Teste E2E do Sistema',
      description: 'Verificação completa CRUD',
      collaborator_id: colId,
      project_id: projId,
      category_id: catId,
      activity_date: new Date().toISOString().slice(0, 10),
      hours: 3.5,
      status: 'em_progresso',
      priority: 'alta',
      location: 'Remoto',
      deliverable: 'Relatório QA',
    }),
  });
  assert.equal(actCreate.status, 201);
  actId = actCreate.data.id;

  const actPatch = await apiReq(`/activities/${actId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'concluida' }),
  });
  assert.equal(actPatch.status, 200);
  assert.equal(actPatch.data.status, 'concluida');

  const actBulk = await apiReq('/activities/bulk-status', {
    method: 'POST',
    body: JSON.stringify({ ids: [actId], status: 'em_revisao' }),
  });
  assert.equal(actBulk.status, 200);
  assert.equal(actBulk.data.updated, 1);

  const actUpdate = await apiReq(`/activities/${actId}`, {
    method: 'PUT',
    body: JSON.stringify({
      title: 'Teste E2E Actualizado',
      collaborator_id: colId,
      project_id: projId,
      category_id: catId,
      activity_date: new Date().toISOString().slice(0, 10),
      hours: 4.0,
      status: 'concluida',
      priority: 'critica',
    }),
  });
  assert.equal(actUpdate.status, 200);
  assert.equal(actUpdate.data.title, 'Teste E2E Actualizado');
  assert.equal(actUpdate.data.collaborator_name, 'Joana Teste Editada');

  const currentMonth = new Date().toISOString().slice(0, 7);
  const byMonth = await apiReq(`/activities?month=${currentMonth}`);
  assert.equal(byMonth.status, 200);
  assert.ok(byMonth.data.some((a) => a.id === actId));

  const dashMonth = await apiReq(`/dashboard?month=${currentMonth}`);
  assert.equal(dashMonth.status, 200);
  assert.ok(dashMonth.data.totals.total_activities >= 1);

  // 7. Students & Payments CRUD
  const stuCreate = await apiReq('/students', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Aluno Teste',
      course: 'Data Science',
      monthly_fee: 3500,
      paid_amount: 0,
      due_date: '2026-12-01',
      payment_status: 'em_atraso',
    }),
  });
  assert.equal(stuCreate.status, 201);
  stuId = stuCreate.data.id;

  const stuPay = await apiReq(`/students/${stuId}/payment`, {
    method: 'PATCH',
    body: JSON.stringify({ payment_status: 'pago' }),
  });
  assert.equal(stuPay.status, 200);
  assert.equal(stuPay.data.payment_status, 'pago');
  assert.equal(stuPay.data.paid_amount, 3500);

  // 8. Settings CRUD
  const setPut = await apiReq('/settings', {
    method: 'PUT',
    body: JSON.stringify({ company_name: 'MUV TEST' }),
  });
  assert.equal(setPut.status, 200);
  assert.equal(setPut.data.company_name, 'MUV TEST');

  console.log('ALL MONGODB API CRUD TESTS PASSED SUCCESSFULLY');
} finally {
  if (origCompanyName) {
    await apiReq('/settings', {
      method: 'PUT',
      body: JSON.stringify({ company_name: origCompanyName }),
    }).catch(() => {});
  }
  if (actId) await apiReq(`/activities/${actId}`, { method: 'DELETE' }).catch(() => {});
  if (stuId) await apiReq(`/students/${stuId}`, { method: 'DELETE' }).catch(() => {});
  if (colId) await apiReq(`/collaborators/${colId}`, { method: 'DELETE' }).catch(() => {});
  if (projId) await apiReq(`/projects/${projId}`, { method: 'DELETE' }).catch(() => {});
  if (catId) await apiReq(`/categories/${catId}`, { method: 'DELETE' }).catch(() => {});
  if (depId) await apiReq(`/departments/${depId}`, { method: 'DELETE' }).catch(() => {});

  await closeDb();
  server.close();
}
