import { connectDb } from '../server/db.js';
import { handleRequest } from '../server/index.js';

export default async function handler(req, res) {
  try {
    await connectDb();
    return await handleRequest(req, res);
  } catch (err) {
    console.error('Vercel API handler error:', err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Erro ao ligar à base de dados MongoDB.' }));
  }
}
