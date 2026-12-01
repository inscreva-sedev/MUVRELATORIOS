import 'dotenv/config';
import dns from 'node:dns';
import { MongoClient } from 'mongodb';

export const DEFAULT_SETTINGS = {
  company_name: 'MUV',
  portal_subtitle: 'Sistema de Relatório de Actividades',
  hero_title: 'Relatório de Actividades',
  hero_subtitle: 'Gestão operacional, registo de horas e entregas da equipa em tempo real',
  default_weekly_hours: '40',
  workday_hours: '8',
  require_approval: 'false',
  allow_weekend_logs: 'true',
  default_period: '30d',
  report_footer_note: 'Documento gerado pelo MUV Relatório — Controlo de Actividades de Colaboradores',
  accent_color: '#3E6AE1',
};

export function normalizeMongoUri(uri) {
  if (!uri) return '';
  return uri.replace(/(\.mongodb\.net)([^/?#])/i, '$1/$2');
}

let client = null;
let database = null;
let storageMode = 'multi'; // 'multi' | 'single'
let singleCollectionName = 'Users';

export async function connectDb() {
  if (database) return database;

  const rawUri = process.env.MONGODB_URI;
  if (!rawUri) {
    throw new Error('Variável MONGODB_URI não definida. Configure o ficheiro .env.');
  }

  const uri = normalizeMongoUri(rawUri);
  const dbName = process.env.MONGODB_DB_NAME || 'muvrelatoriodb';

  client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
  try {
    await client.connect();
  } catch (err) {
    if (err?.code === 'ECONNREFUSED' && err?.syscall === 'querySrv') {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
      await client.connect();
    } else {
      throw err;
    }
  }

  database = client.db(dbName);
  await detectAndEnsureStorage(database);
  await seedDefaults({ db: database });
  return database;
}

export async function closeDb() {
  if (client) {
    await client.close();
    client = null;
    database = null;
  }
}

export function getDb() {
  if (!database) {
    throw new Error('Base de dados MongoDB ainda não inicializada.');
  }
  return database;
}

export function getStorageInfo() {
  return { mode: storageMode, collection: storageMode === 'single' ? singleCollectionName : null };
}

async function detectAndEnsureStorage(db) {
  const existingCols = (await db.listCollections().toArray()).map((c) => c.name);
  const requiredCols = [
    'departments',
    'categories',
    'projects',
    'collaborators',
    'activities',
    'settings',
    'counters',
  ];

  const allExist = requiredCols.every((c) => existingCols.includes(c));
  if (allExist) {
    storageMode = 'multi';
    await ensureMultiIndexes(db);
    return;
  }

  try {
    await ensureMultiIndexes(db);
    storageMode = 'multi';
  } catch (err) {
    if (err?.code === 8000 && existingCols.length > 0) {
      // Cluster hit Atlas collection cap (e.g. 500/500); store cleanly inside existing collection
      storageMode = 'single';
      singleCollectionName = existingCols.includes('Users') ? 'Users' : existingCols[0];
      await ensureSingleCollectionIndexes(db, singleCollectionName);
    } else {
      throw err;
    }
  }
}

async function ensureMultiIndexes(db) {
  await Promise.all([
    db.collection('departments').createIndex({ id: 1 }, { unique: true }),
    db.collection('departments').createIndex({ name: 1 }, { unique: true }),
    db.collection('categories').createIndex({ id: 1 }, { unique: true }),
    db.collection('categories').createIndex({ name: 1 }, { unique: true }),
    db.collection('projects').createIndex({ id: 1 }, { unique: true }),
    db.collection('projects').createIndex({ code: 1 }, { unique: true }),
    db.collection('collaborators').createIndex({ id: 1 }, { unique: true }),
    db.collection('collaborators').createIndex({ email: 1 }, { unique: true }),
    db.collection('activities').createIndex({ id: 1 }, { unique: true }),
    db.collection('activities').createIndex({ activity_date: -1 }),
    db.collection('activities').createIndex({ collaborator_id: 1 }),
    db.collection('settings').createIndex({ key: 1 }, { unique: true }),
  ]);
}

async function ensureSingleCollectionIndexes(db, colName) {
  const col = db.collection(colName);
  await Promise.all([
    col.createIndex(
      { _docType: 1, id: 1 },
      { name: 'uniq_entity_id', unique: true, partialFilterExpression: { id: { $exists: true } } }
    ),
    col.createIndex(
      { _docType: 1, name: 1 },
      {
        name: 'uniq_dept_name',
        unique: true,
        partialFilterExpression: { _docType: 'departments' },
      }
    ),
    col.createIndex(
      { _docType: 1, name: 1 },
      {
        name: 'uniq_cat_name',
        unique: true,
        partialFilterExpression: { _docType: 'categories' },
      }
    ),
    col.createIndex(
      { _docType: 1, code: 1 },
      {
        name: 'uniq_proj_code',
        unique: true,
        partialFilterExpression: { _docType: 'projects' },
      }
    ),
    col.createIndex(
      { _docType: 1, email: 1 },
      {
        name: 'uniq_collab_email',
        unique: true,
        partialFilterExpression: { _docType: 'collaborators' },
      }
    ),
    col.createIndex(
      { _docType: 1, key: 1 },
      {
        name: 'uniq_setting_key',
        unique: true,
        partialFilterExpression: { _docType: 'settings' },
      }
    ),
  ]);
}

export function store(entityName) {
  const db = getDb();
  const isSingle = storageMode === 'single';
  const col = db.collection(isSingle ? singleCollectionName : entityName);
  const scope = (filter = {}) => (isSingle ? { ...filter, _docType: entityName } : { ...filter });
  const strip = { _id: 0, _docType: 0 };

  return {
    async findAll(filter = {}, sort = null) {
      let cursor = col.find(scope(filter), { projection: strip });
      if (sort) cursor = cursor.sort(sort);
      return cursor.toArray();
    },

    async findOne(filter = {}) {
      return col.findOne(scope(filter), { projection: strip });
    },

    async countDocuments(filter = {}) {
      return col.countDocuments(scope(filter));
    },

    async insertOne(doc) {
      const payload = isSingle ? { ...doc, _docType: entityName } : { ...doc };
      return col.insertOne(payload);
    },

    async insertMany(docs) {
      const payload = docs.map((d) => (isSingle ? { ...d, _docType: entityName } : { ...d }));
      return col.insertMany(payload);
    },

    async findOneAndUpdate(filter, updateSet, opts = {}) {
      const updateDoc = opts.rawUpdate ? updateSet : { $set: updateSet };
      if (isSingle && updateDoc.$setOnInsert) {
        updateDoc.$setOnInsert._docType = entityName;
      }
      return col.findOneAndUpdate(scope(filter), updateDoc, {
        returnDocument: 'after',
        projection: strip,
        ...opts,
      });
    },

    async updateOne(filter, updateOps, opts = {}) {
      if (isSingle && updateOps.$setOnInsert) {
        updateOps.$setOnInsert._docType = entityName;
      }
      return col.updateOne(scope(filter), updateOps, opts);
    },

    async updateMany(filter, updateSet) {
      return col.updateMany(scope(filter), { $set: updateSet });
    },

    async deleteOne(filter) {
      return col.deleteOne(scope(filter));
    },

    async deleteMany(filter = {}) {
      return col.deleteMany(scope(filter));
    },
  };
}

export async function getNextSequence(name) {
  const db = getDb();
  if (storageMode === 'single') {
    const col = db.collection(singleCollectionName);
    const result = await col.findOneAndUpdate(
      { _docType: 'counters', counter_name: name },
      { $inc: { seq: 1 }, $setOnInsert: { _docType: 'counters', counter_name: name } },
      { upsert: true, returnDocument: 'after' }
    );
    return result.seq;
  }

  const result = await db.collection('counters').findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' }
  );
  return result.seq;
}

function isoDateDaysAgo(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

export async function seedDefaults({ force = false } = {}) {
  const collabStore = store('collaborators');
  const existingCount = await collabStore.countDocuments();

  if (existingCount > 0 && !force) {
    const settingsStore = store('settings');
    for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
      await settingsStore.updateOne(
        { key },
        { $setOnInsert: { key, value: String(value) } },
        { upsert: true }
      );
    }
    return;
  }

  if (force) {
    await Promise.all([
      store('activities').deleteMany({}),
      store('collaborators').deleteMany({}),
      store('projects').deleteMany({}),
      store('categories').deleteMany({}),
      store('departments').deleteMany({}),
      store('settings').deleteMany({}),
      store('counters').deleteMany({}),
    ]);
  }

  await store('settings').insertMany(
    Object.entries(DEFAULT_SETTINGS).map(([key, value]) => ({ key, value: String(value) }))
  );

  const now = new Date().toISOString();

  await store('departments').insertMany([
    { id: 1, name: 'Engenharia & Produto', code: 'ENG', manager_name: 'Diogo Ferreira', color: '#3E6AE1', created_at: now },
    { id: 2, name: 'Operações & Frota', code: 'OPS', manager_name: 'Mariana Costa', color: '#171A20', created_at: now },
    { id: 3, name: 'Comercial & Clientes', code: 'COM', manager_name: 'Tiago Almeida', color: '#0D9488', created_at: now },
    { id: 4, name: 'Pessoas & Cultura', code: 'RH', manager_name: 'Inês Martins', color: '#6366F1', created_at: now },
  ]);

  await store('categories').insertMany([
    { id: 1, name: 'Desenvolvimento', color: '#3E6AE1', billable_default: 1, created_at: now },
    { id: 2, name: 'Operação de Campo', color: '#0F766E', billable_default: 1, created_at: now },
    { id: 3, name: 'Reunião & Alinhamento', color: '#5C5E62', billable_default: 0, created_at: now },
    { id: 4, name: 'Auditoria & Qualidade', color: '#B45309', billable_default: 1, created_at: now },
    { id: 5, name: 'Suporte ao Cliente', color: '#2563EB', billable_default: 1, created_at: now },
  ]);

  await store('projects').insertMany([
    { id: 1, code: 'MUV-2027', name: 'Plataforma Mobilidade 2027', client: 'MUV Corporativo', status: 'ativo', budget_hours: 640, created_at: now },
    { id: 2, code: 'EXP-LX', name: 'Expansão Estações Lisboa', client: 'MUV Energia', status: 'ativo', budget_hours: 320, created_at: now },
    { id: 3, code: 'AUDIT-Q4', name: 'Auditoria Frota & SLA', client: 'Operações Internas', status: 'ativo', budget_hours: 180, created_at: now },
    { id: 4, code: 'PORTAL-B2B', name: 'Portal Parceiros B2B', client: 'Clientes Enterprise', status: 'planeado', budget_hours: 240, created_at: now },
  ]);

  await collabStore.insertMany([
    { id: 1, name: 'Diogo Ferreira', email: 'diogo.ferreira@muv.pt', role: 'Engenheiro Líder', department_id: 1, weekly_target_hours: 40, status: 'ativo', avatar_color: '#3E6AE1', phone: '+351 912 340 110', created_at: now },
    { id: 2, name: 'Mariana Costa', email: 'mariana.costa@muv.pt', role: 'Gestora de Operações', department_id: 2, weekly_target_hours: 40, status: 'ativo', avatar_color: '#171A20', phone: '+351 914 880 225', created_at: now },
    { id: 3, name: 'Rafael Sousa', email: 'rafael.sousa@muv.pt', role: 'Especialista de Produto', department_id: 1, weekly_target_hours: 40, status: 'ativo', avatar_color: '#2563EB', phone: '+351 918 510 390', created_at: now },
    { id: 4, name: 'Beatriz Mendes', email: 'beatriz.mendes@muv.pt', role: 'Consultora B2B', department_id: 3, weekly_target_hours: 35, status: 'ativo', avatar_color: '#0D9488', phone: '+351 963 220 412', created_at: now },
    { id: 5, name: 'Inês Martins', email: 'ines.martins@muv.pt', role: 'Coordenadora Pessoas', department_id: 4, weekly_target_hours: 40, status: 'ativo', avatar_color: '#4F46E5', phone: '+351 927 105 889', created_at: now },
    { id: 6, name: 'Tiago Almeida', email: 'tiago.almeida@muv.pt', role: 'Técnico de Frota', department_id: 2, weekly_target_hours: 40, status: 'ferias', avatar_color: '#64748B', phone: '+351 935 771 004', created_at: now },
  ]);

  await store('activities').insertMany([
    {
      id: 1,
      title: 'Integração API telemetria dos veículos',
      description: 'Implementação dos endpoints de estado de bateria e alertas de manutenção preventiva.',
      collaborator_id: 1,
      project_id: 1,
      category_id: 1,
      activity_date: isoDateDaysAgo(0),
      hours: 6.5,
      status: 'concluida',
      priority: 'alta',
      location: 'Híbrido',
      deliverable: 'PR #142 validado em staging',
      notes: 'Cobertura de testes a 94%.',
      created_at: now,
      updated_at: now,
    },
    {
      id: 2,
      title: 'Inspecção técnica da estação Norte',
      description: 'Verificação presencial dos postos de carregamento rápido e calibragem de sensores.',
      collaborator_id: 2,
      project_id: 2,
      category_id: 2,
      activity_date: isoDateDaysAgo(0),
      hours: 5.0,
      status: 'em_progresso',
      priority: 'alta',
      location: 'Campo',
      deliverable: 'Checklist técnico v2.4',
      notes: 'Aguardar substituição de cabo tipo 2 no posto B.',
      created_at: now,
      updated_at: now,
    },
    {
      id: 3,
      title: 'Revisão de fluxo de onboarding B2B',
      description: 'Prototipagem e validação de requisitos junto da equipa comercial para clientes frotistas.',
      collaborator_id: 3,
      project_id: 4,
      category_id: 3,
      activity_date: isoDateDaysAgo(1),
      hours: 4.0,
      status: 'concluida',
      priority: 'normal',
      location: 'Remoto',
      deliverable: 'Protótipo Figma aprovado',
      notes: '',
      created_at: now,
      updated_at: now,
    },
    {
      id: 4,
      title: 'Apresentação de proposta Mobilidade Verde',
      description: 'Reunião executiva com cliente para fecho de contrato anual de 24 viaturas.',
      collaborator_id: 4,
      project_id: 4,
      category_id: 5,
      activity_date: isoDateDaysAgo(1),
      hours: 3.5,
      status: 'em_revisao',
      priority: 'critica',
      location: 'Presencial',
      deliverable: 'Proposta comercial REV-03',
      notes: 'Aguardar assinatura final da administração.',
      created_at: now,
      updated_at: now,
    },
    {
      id: 5,
      title: 'Auditoria mensal de SLA operacional',
      description: 'Consolidação dos tempos de resposta e relatórios de incidências da última quinzena.',
      collaborator_id: 2,
      project_id: 3,
      category_id: 4,
      activity_date: isoDateDaysAgo(2),
      hours: 7.5,
      status: 'concluida',
      priority: 'alta',
      location: 'Presencial',
      deliverable: 'Relatório SLA Outubro/Novembro',
      notes: 'Meta de 98.5% superada.',
      created_at: now,
      updated_at: now,
    },
    {
      id: 6,
      title: 'Plano de formação técnica Q1',
      description: 'Levantamento de necessidades formativas e calendarização de sessões por departamento.',
      collaborator_id: 5,
      project_id: 3,
      category_id: 3,
      activity_date: isoDateDaysAgo(3),
      hours: 4.5,
      status: 'pendente',
      priority: 'normal',
      location: 'Híbrido',
      deliverable: 'Matriz de competências 2027',
      notes: 'Falta confirmação da equipa de campo.',
      created_at: now,
      updated_at: now,
    },
    {
      id: 7,
      title: 'Optimização de consultas do painel analítico',
      description: 'Redução de latência nos filtros por período e exportação CSV para grandes volumes.',
      collaborator_id: 1,
      project_id: 1,
      category_id: 1,
      activity_date: isoDateDaysAgo(4),
      hours: 8.0,
      status: 'concluida',
      priority: 'normal',
      location: 'Remoto',
      deliverable: 'Release v1.8.2',
      notes: 'Tempo médio caiu de 420ms para 48ms.',
      created_at: now,
      updated_at: now,
    },
    {
      id: 8,
      title: 'Acompanhamento de entregas em Lisboa',
      description: 'Suporte operacional aos pontos de entrega e recolha durante pico matinal.',
      collaborator_id: 6,
      project_id: 2,
      category_id: 2,
      activity_date: isoDateDaysAgo(5),
      hours: 6.0,
      status: 'concluida',
      priority: 'normal',
      location: 'Campo',
      deliverable: 'Registo de turnos #89',
      notes: '',
      created_at: now,
      updated_at: now,
    },
  ]);

  if (storageMode === 'single') {
    await store('counters').insertMany([
      { counter_name: 'departments', seq: 4 },
      { counter_name: 'categories', seq: 5 },
      { counter_name: 'projects', seq: 4 },
      { counter_name: 'collaborators', seq: 6 },
      { counter_name: 'activities', seq: 8 },
    ]);
  } else {
    await getDb().collection('counters').insertMany([
      { _id: 'departments', seq: 4 },
      { _id: 'categories', seq: 5 },
      { _id: 'projects', seq: 4 },
      { _id: 'collaborators', seq: 6 },
      { _id: 'activities', seq: 8 },
    ]);
  }
}
