const crypto = require('crypto');
const express = require('express');
const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const Product = require('../models/Product');

const router = express.Router();

function normalizeName(value) {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/\s+/g, ' ');
}

function normalizePhone(value) {
  if (typeof value !== 'string') return null;
  let digits = value.replace(/\D/g, '');
  if (value.trim().startsWith('00')) digits = digits.slice(2);
  if (digits.length < 8 || digits.length > 15) return null;
  return `+${digits}`;
}

function namesMatch(storedName, inputName) {
  return normalizeName(storedName).toLowerCase() === inputName.toLowerCase();
}

async function hydrateCart(rawCart) {
  if (!Array.isArray(rawCart) || rawCart.length === 0) return [];

  const quantities = new Map();
  for (const item of rawCart) {
    const id = String(item?.productId || '');
    const qty = Number(item?.qty);
    if (!mongoose.isValidObjectId(id) || !Number.isInteger(qty) || qty < 1) continue;
    quantities.set(id, (quantities.get(id) || 0) + qty);
  }

  const productIds = [...quantities.keys()];
  if (productIds.length === 0) return [];

  const products = await Product.find({ _id: { $in: productIds } }).lean();
  const productsById = new Map(products.map(product => [String(product._id), product]));

  const hydrated = [];
  for (const id of productIds) {
    const product = productsById.get(id);
    if (!product) continue;
    hydrated.push({ product, qty: quantities.get(id) });
  }
  return hydrated;
}

router.post('/identify', async (req, res) => {
  const name = normalizeName(req.body?.name);
  const phone = normalizePhone(req.body?.phone);

  if (!name || name.length > 120 || !phone) {
    return res.status(400).json({
      message: 'Enter your name and a valid contact number (8–15 digits).',
    });
  }

  try {
    let customer = await Customer.findOne({ phone });
    let returning = Boolean(customer);

    if (customer) {
      if (!namesMatch(customer.name, name)) {
        return res.status(409).json({
          message: 'This contact number is already registered with a different name. Enter the same name and contact number.',
        });
      }
    } else {
      try {
        customer = await Customer.create({
          customerId: `CUS-${crypto.randomBytes(12).toString('hex').toUpperCase()}`,
          name,
          phone,
        });
      } catch (error) {
        if (error.code !== 11000) throw error;
        customer = await Customer.findOne({ phone });
        if (!customer) throw error;
        if (!namesMatch(customer.name, name)) {
          return res.status(409).json({
            message: 'This contact number is already registered with a different name. Enter the same name and contact number.',
          });
        }
        returning = true;
      }
    }

    const cart = await hydrateCart(customer.cart);
    res.status(returning ? 200 : 201).json({
      customerId: customer.customerId,
      name: customer.name,
      phone: customer.phone,
      returning,
      cart,
    });
  } catch (error) {
    console.error('Customer profile save failed:', error.message);
    res.status(500).json({ message: 'Could not save your customer profile.' });
  }
});

router.put('/:customerId/cart', async (req, res) => {
  const { customerId } = req.params;
  const rawItems = req.body?.items;

  if (!Array.isArray(rawItems)) {
    return res.status(400).json({ message: 'Cart items must be an array.' });
  }

  try {
    const quantities = new Map();
    for (const item of rawItems) {
      const productId = String(item?.productId || '');
      const qty = Number(item?.qty);
      if (!mongoose.isValidObjectId(productId) || !Number.isInteger(qty) || qty < 1) {
        return res.status(400).json({ message: 'Each cart item must have a valid product and quantity.' });
      }
      quantities.set(productId, (quantities.get(productId) || 0) + qty);
    }

    const productIds = [...quantities.keys()];
    const existingProducts = productIds.length
      ? await Product.find({ _id: { $in: productIds } }).lean()
      : [];
    const existingIds = new Set(existingProducts.map(product => String(product._id)));

    const cartEntries = productIds
      .filter(id => existingIds.has(id))
      .map(id => ({ productId: id, qty: quantities.get(id) }));

    const customer = await Customer.findOneAndUpdate(
      { customerId },
      { $set: { cart: cartEntries } },
      { new: true },
    );
    if (!customer) {
      return res.status(404).json({ message: 'Customer profile not found.' });
    }

    const productsById = new Map(existingProducts.map(product => [String(product._id), product]));
    const cart = cartEntries.map(entry => ({
      product: productsById.get(entry.productId),
      qty: entry.qty,
    }));

    return res.json({ cart });
  } catch (error) {
    console.error('Customer cart save failed:', error.message);
    return res.status(500).json({ message: 'Could not save your cart.' });
  }
});

module.exports = router;
