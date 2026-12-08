require('dotenv').config();

const app = require('./app');
const { connectDatabases } = require('./database');

const PORT = process.env.PORT || 3001;

async function initializeDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri || uri.includes('<') || uri.includes('>')) {
    throw new Error('Set MONGODB_URI in backend/.env to your MongoDB Atlas connection string.');
  }

  await connectDatabases(uri);
  console.log('✅  Connected to MongoDB Atlas databases');

  const Product = require('./models/Product');
  const SEED = require('./seed');
  const count = await Product.countDocuments();
  if (count === 0) {
    await Product.insertMany(SEED);
    console.log(`🌱  Seeded ${SEED.length} products into MongoDB`);
  }
}

async function startServer() {
  await initializeDatabase();
  return app.listen(PORT, () => console.log(`🚀  Backend running at http://localhost:${PORT}`));
}

if (require.main === module) {
  startServer().catch(err => {
    console.error('❌  MongoDB connection error:', err.message);
    process.exit(1);
  });
}

module.exports = { app, initializeDatabase, startServer };
