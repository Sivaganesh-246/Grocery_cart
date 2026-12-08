require('dotenv').config();
const express   = require('express');
const cors      = require('cors');
const { connectDatabases } = require('./database');

const productRoutes = require('./routes/products');
const adminRoutes   = require('./routes/admin');
const customerRoutes = require('./routes/customers');
const orderRoutes   = require('./routes/orders');
const reviewRoutes  = require('./routes/reviews');

const app  = express();
const PORT = process.env.PORT || 3001;
const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI || MONGODB_URI.includes('<') || MONGODB_URI.includes('>')) {
  console.error('❌  Set MONGODB_URI in backend/.env to your MongoDB Atlas connection string.');
  process.exit(1);
}

// ── Middleware ─────────────────────────────────────────────
app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '7mb' }));

// ── Routes ────────────────────────────────────────────────
app.use('/api/admin', adminRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders',   orderRoutes);
app.use('/api/reviews',  reviewRoutes);

// ── Health check ──────────────────────────────────────────
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date() }));

async function startServer() {
  await connectDatabases(MONGODB_URI);
  console.log('✅  Connected to MongoDB Atlas databases');

  const Product = require('./models/Product');
  const SEED = require('./seed');
  const count = await Product.countDocuments();
  if (count === 0) {
    await Product.insertMany(SEED);
    console.log(`🌱  Seeded ${SEED.length} products into MongoDB`);
  }

  app.listen(PORT, () => console.log(`🚀  Backend running at http://localhost:${PORT}`));
}

startServer().catch(err => {
  console.error('❌  MongoDB connection error:', err.message);
  process.exit(1);
});
