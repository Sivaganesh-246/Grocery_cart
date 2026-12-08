const serverless = require('serverless-http');
const app = require('../../app');
const { connectDatabases } = require('../../database');
const Product = require('../../models/Product');
const SEED = require('../../seed');

let initialization;
const expressHandler = serverless(app);

async function initializeDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri || uri.includes('<') || uri.includes('>')) {
    throw new Error('MONGODB_URI must be configured for Netlify Functions.');
  }

  await connectDatabases(uri);
  if (await Product.countDocuments() === 0) {
    await Product.insertMany(SEED);
  }
}

function initializeOnce() {
  if (!initialization) {
    initialization = initializeDatabase().catch(error => {
      initialization = null;
      throw error;
    });
  }
  return initialization;
}

function normalizeEventPath(event) {
  const functionPrefix = '/.netlify/functions/api';
  const path = event.path || '/';
  if (!path.startsWith(functionPrefix)) return event;

  const suffix = path.slice(functionPrefix.length);
  const apiPath = suffix === '/api' || suffix.startsWith('/api/')
    ? suffix
    : `/api${suffix === '/' ? '' : suffix}`;
  return { ...event, path: apiPath };
}

exports.handler = async (event, context) => {
  try {
    await initializeOnce();
  } catch (error) {
    console.error('Netlify API initialization failed:', error.message);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'The API could not initialize.' }),
    };
  }

  return expressHandler(normalizeEventPath(event), context);
};
