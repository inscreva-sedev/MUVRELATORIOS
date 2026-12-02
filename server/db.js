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
let connectPromise = null;
let storageMode = 'multi'; // 'multi' | 'single'
let singleCollectionName = 'Users';

export async function connectDb() {
  if (database) return database;
  if (connectPromise) return connectPromise;

  connectPromise = (async () => {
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
  })();

  try {
    return await connectPromise;
  } catch (err) {
    connectPromise = null;
    throw err;
  }
}

export async function closeDb() {
  if (client) {
    await client.close();
    client = null;
    database = null;
    connectPromise = null;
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
    'students',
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
    db.collection('students').createIndex({ id: 1 }, { unique: true }),
    db.collection('students').createIndex({ payment_status: 1 }),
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
      store('students').deleteMany({}),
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
    { id: 1, name: 'Geral', code: 'GER', manager_name: 'Afonso Domingos', color: '#171A20', created_at: now },
    { id: 2, name: 'Marketing', code: 'MKT', manager_name: '', color: '#0D9488', created_at: now },
    { id: 3, name: 'Finanças', code: 'FIN', manager_name: '', color: '#B45309', created_at: now },
    { id: 4, name: 'Tecnologia', code: 'TEC', manager_name: '', color: '#3E6AE1', created_at: now },
    { id: 5, name: 'RH', code: 'RH', manager_name: '', color: '#6366F1', created_at: now },
  ]);

  await store('categories').insertMany([
    { id: 1, name: 'Operacional', color: '#3E6AE1', billable_default: 1, created_at: now },
    { id: 2, name: 'Desenvolvimento', color: '#0F766E', billable_default: 1, created_at: now },
    { id: 3, name: 'Reunião & Alinhamento', color: '#5C5E62', billable_default: 0, created_at: now },
    { id: 4, name: 'Atendimento & Suporte', color: '#2563EB', billable_default: 1, created_at: now },
    { id: 5, name: 'Administrativo', color: '#B45309', billable_default: 0, created_at: now },
  ]);

  await collabStore.insertMany([
    {
      id: 1,
      name: 'Afonso Domingos',
      email: 'afonso@muv.co.mz',
      role: 'Colaborador',
      department_id: 1,
      weekly_target_hours: 40,
      status: 'ativo',
      avatar_color: '#3E6AE1',
      phone: '847877405',
      created_at: now,
    },
  ]);

  if (storageMode === 'single') {
    await store('counters').insertMany([
      { counter_name: 'departments', seq: 5 },
      { counter_name: 'categories', seq: 5 },
      { counter_name: 'projects', seq: 0 },
      { counter_name: 'collaborators', seq: 1 },
      { counter_name: 'activities', seq: 0 },
      { counter_name: 'students', seq: 0 },
    ]);
  } else {
    await getDb().collection('counters').insertMany([
      { _id: 'departments', seq: 5 },
      { _id: 'categories', seq: 5 },
      { _id: 'projects', seq: 0 },
      { _id: 'collaborators', seq: 1 },
      { _id: 'activities', seq: 0 },
      { _id: 'students', seq: 0 },
    ]);
  }
}
