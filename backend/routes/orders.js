const express  = require('express');
const crypto   = require('crypto');
const mongoose = require('mongoose');
const router   = express.Router();
const Order    = require('../models/Order');
const Product  = require('../models/Product');
const Customer = require('../models/Customer');
const { requireAdmin } = require('../auth');

const ORDER_STATUSES = ['waiting', 'collecting', 'ready_to_pick', 'collected'];
const EDITABLE_ORDER_STATUSES = ['waiting', 'collecting', 'ready_to_pick', 'packing', 'ready'];
const ORDER_STATUS_RANK = {
  waiting: 0,
  packing: 0,
  collecting: 1,
  ready_to_pick: 2,
  ready: 2,
  collected: 3,
  completed: 3,
};
const CONTACT_SHOP_MESSAGE = 'This order has been collected. Please contact the shop directly to modify it.';

// Generate FM-XXXX order ID
async function generateOrderId(session) {
  const count = await Order.countDocuments().session(session);
  return 'FM' + String(count + 1001).padStart(4, '0');
}

// GET all orders (admin) - optionally filter by status
router.get('/', requireAdmin, async (req, res) => {
  try {
    const { status } = req.query;
    const query = status && status !== 'all' ? { status } : {};
    const orders = await Order.find(query).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET orders for a specific customer (by name)
router.get('/customer/:customerId', async (req, res) => {
  try {
    const orders = await Order.find({ 'customer.customerId': req.params.customerId }).sort({ createdAt: -1 });
    res.json(orders.map(order => {
      const result = order.toObject();
      if (result.customer) delete result.customer.phone;
      return result;
    }));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST place a new order
router.post('/', async (req, res) => {
  let session;
  try {
    const items = req.body.items;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Add at least one product before placing an order.' });
    }

    session = Order.db.getClient().startSession();
    const editToken = crypto.randomBytes(32).toString('hex');
    const editTokenHash = crypto.createHash('sha256').update(editToken).digest('hex');

    let savedOrder;
    await session.withTransaction(async () => {
      const customer = await Customer.findOne({ customerId: req.body.customer?.customerId }).session(session).lean();
      if (!customer) {
        throw createError('Customer profile not found. Please sign in again.', 400);
      }

      const orderItems = await buildOrderItems(items, session);
      await adjustInventory([], orderItems, session);
      const order = new Order({
        customer: {
          customerId: customer.customerId,
          name: customer.name,
          phone: customer.phone,
        },
        items: orderItems,
        total: calculateTotal(orderItems),
        orderId: await generateOrderId(session),
        status: 'waiting',
        inventoryDeducted: true,
        editTokenHash,
      });
      savedOrder = await order.save({ session });
      await Customer.updateOne(
        { customerId: customer.customerId },
        { $set: { cart: [] } },
      ).session(session);
    });

    const response = savedOrder.toObject();
    delete response.editTokenHash;
    res.status(201).json({ ...response, editToken });
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message });
  } finally {
    if (session) await session.endSession();
  }
});

// PATCH order contents until the order has been collected
router.patch('/:id/customer-items', async (req, res) => {
  try {
    const token = req.get('x-order-edit-token') || '';
    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return res.status(403).json({ message: 'Order edit access is unavailable. Please contact the shop directly.' });
    }

    const items = req.body.items;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'An order must contain at least one product.' });
    }

    const editTokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const session = Order.db.getClient().startSession();
    let updated;
    try {
      await session.withTransaction(async () => {
        const order = await Order.findOne({
          _id: req.params.id,
          status: { $in: EDITABLE_ORDER_STATUSES },
          editTokenHash,
        }).select('+editTokenHash').session(session);
        if (!order) return;

        const orderItems = await buildOrderItems(items, session);
        if (order.inventoryDeducted) {
          await adjustInventory(order.items, orderItems, session);
        }
        order.items = orderItems;
        order.total = calculateTotal(orderItems);
        updated = await order.save({ session });
      });
    } finally {
      await session.endSession();
    }

    if (updated) {
      const response = updated.toObject();
      delete response.editTokenHash;
      return res.json(response);
    }

    const current = await Order.findById(req.params.id).select('status');
    if (!current) return res.status(404).json({ message: 'Order not found.' });
    if (!EDITABLE_ORDER_STATUSES.includes(current.status)) {
      return res.status(409).json({ message: CONTACT_SHOP_MESSAGE });
    }
    return res.status(403).json({ message: 'Order edit access is invalid. Please contact the shop directly.' });
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message });
  }
});

// PATCH order contents as admin until the order has been collected
router.patch('/:id/admin-items', requireAdmin, async (req, res) => {
  try {
    const items = req.body.items;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'An order must contain at least one product.' });
    }

    const session = Order.db.getClient().startSession();
    let updated;
    try {
      await session.withTransaction(async () => {
        const order = await Order.findOne({
          _id: req.params.id,
          status: { $in: EDITABLE_ORDER_STATUSES },
        }).session(session);
        if (!order) return;

        const orderItems = await buildOrderItems(items, session);
        if (order.inventoryDeducted) {
          await adjustInventory(order.items, orderItems, session);
        }
        order.items = orderItems;
        order.total = calculateTotal(orderItems);
        updated = await order.save({ session });
      });
    } finally {
      await session.endSession();
    }

    if (updated) return res.json(updated);

    const current = await Order.findById(req.params.id).select('status');
    if (!current) return res.status(404).json({ message: 'Order not found.' });
    return res.status(409).json({ message: CONTACT_SHOP_MESSAGE });
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message });
  }
});

// PATCH update order status (admin)
router.patch('/:id/status', requireAdmin, async (req, res) => {
  let session;
  try {
    const { status } = req.body;
    if (!ORDER_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Choose a valid order status.' });
    }
    session = Order.db.getClient().startSession();
    let updated;
    await session.withTransaction(async () => {
      const order = await Order.findById(req.params.id).session(session);
      if (!order) throw createError('Order not found.', 404);
      if (ORDER_STATUS_RANK[status] < ORDER_STATUS_RANK[order.status]) {
        throw createError('Order status cannot move backwards.', 409);
      }

      if (order.status === 'waiting' && status !== 'waiting' && !order.inventoryDeducted) {
        await adjustInventory([], order.items, session);
        order.inventoryDeducted = true;
      }
      order.status = status;
      updated = await order.save({ session });
    });
    res.json(updated);
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message });
  } finally {
    if (session) await session.endSession();
  }
});

// GET stats for admin dashboard
router.get('/admin/stats', requireAdmin, async (req, res) => {
  try {
    const totalOrders  = await Order.countDocuments();
    const pendingOrders = await Order.countDocuments({ status: { $in: ['waiting', 'collecting', 'packing'] } });
    const revenueAgg   = await Order.aggregate([{ $group: { _id: null, total: { $sum: '$total' } } }]);
    const totalRevenue = revenueAgg[0]?.total || 0;
    const recent       = await Order.find().sort({ createdAt: -1 }).limit(6);

    // Category / product sales
    const productSales = await Order.aggregate([
      { $unwind: '$items' },
      { $group: { _id: '$items.productId', name: { $first: '$items.name' }, emoji: { $first: '$items.emoji' }, totalQty: { $sum: '$items.qty' } } },
      { $sort: { totalQty: -1 } },
      { $limit: 5 },
    ]);

    res.json({ totalOrders, pendingOrders, totalRevenue, recent, productSales });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET reports data
router.get('/admin/reports', requireAdmin, async (req, res) => {
  try {
    const totalRevenue    = (await Order.aggregate([{ $group: { _id: null, t: { $sum: '$total' } } }]))[0]?.t || 0;
    const totalOrders     = await Order.countDocuments();
    const completedOrders = await Order.countDocuments({ status: { $in: ['completed', 'collected'] } });
    const avgOrderValue   = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    const categoryRevenue = await Order.aggregate([
      { $unwind: '$items' },
      { $group: { _id: '$items.category', revenue: { $sum: { $multiply: ['$items.price', '$items.qty'] } } } },
      { $sort: { revenue: -1 } },
    ]);

    const allOrders = await Order.find().sort({ createdAt: -1 });

    res.json({ totalRevenue, totalOrders, completedOrders, avgOrderValue, categoryRevenue, allOrders });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

async function buildOrderItems(items, session) {
  const quantities = new Map();
  for (const item of items) {
    if (!item || typeof item !== 'object') {
      const error = new Error('Each order item must be a product with a quantity.');
      error.status = 400;
      throw error;
    }
    const productId = String(item.productId || '');
    const qty = Number(item.qty);
    if (!mongoose.isValidObjectId(productId) || !Number.isInteger(qty) || qty < 1) {
      const error = new Error('Each order item must have a valid product and a whole-number quantity.');
      error.status = 400;
      throw error;
    }
    quantities.set(productId, (quantities.get(productId) || 0) + qty);
  }

  const productIds = [...quantities.keys()];
  const productQuery = Product.find({ _id: { $in: productIds } });
  if (session) productQuery.session(session);
  const products = await productQuery.lean();
  const productsById = new Map(products.map(product => [String(product._id), product]));
  if (productIds.some(productId => !productsById.has(productId))) {
    const error = new Error('One or more products could not be found.');
    error.status = 400;
    throw error;
  }

  return productIds.map(productId => {
    const product = productsById.get(productId);
    if (product.availability === 'unavailable') {
      const error = new Error(`${product.name} is currently unavailable.`);
      error.status = 400;
      throw error;
    }
    return {
      productId: product._id,
      name: product.name,
      emoji: product.emoji,
      price: product.price,
      unit: product.unit,
      qty: quantities.get(productId),
      category: product.category,
    };
  });
}

async function adjustInventory(previousItems, nextItems, session) {
  const previousQuantities = getItemQuantities(previousItems);
  const nextQuantities = getItemQuantities(nextItems);
  const productIds = new Set([...previousQuantities.keys(), ...nextQuantities.keys()]);

  for (const productId of productIds) {
    const quantityChange = (previousQuantities.get(productId) || 0) - (nextQuantities.get(productId) || 0);
    if (quantityChange === 0) continue;

    const filter = { _id: productId };
    if (quantityChange < 0) filter.stock = { $gte: -quantityChange };
    const updated = await Product.findOneAndUpdate(
      filter,
      { $inc: { stock: quantityChange } },
      { new: true, session },
    );
    if (updated) continue;

    const product = await Product.findById(productId).session(session).lean();
    if (!product) throw createError('One or more products could not be found.', 404);
    throw createError(
      `Not enough stock for ${product.name}. Only ${product.stock || 0} available; this order needs ${-quantityChange} more.`,
      409,
    );
  }
}

function getItemQuantities(items) {
  const quantities = new Map();
  for (const item of items) {
    const productId = String(item.productId);
    quantities.set(productId, (quantities.get(productId) || 0) + item.qty);
  }
  return quantities;
}

function createError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function calculateTotal(items) {
  return items.reduce((total, item) => total + item.price * item.qty, 0);
}

module.exports = router;
