const express = require('express');
const cors = require('cors');

const productRoutes = require('./routes/products');
const adminRoutes = require('./routes/admin');
const customerRoutes = require('./routes/customers');
const orderRoutes = require('./routes/orders');
const reviewRoutes = require('./routes/reviews');

const app = express();

app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '7mb' }));

app.use('/api/admin', adminRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reviews', reviewRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date() }));

module.exports = app;
