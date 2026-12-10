const mongoose = require('mongoose');
const { databases } = require('../database');

const cartItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, required: true },
  qty: { type: Number, required: true, min: 1 },
}, { _id: false });

const customerSchema = new mongoose.Schema({
  customerId: { type: String, required: true, unique: true },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  phone: { type: String, required: true, unique: true, match: /^\+\d{8,15}$/ },
  cart: { type: [cartItemSchema], default: [] },
}, { timestamps: true });

module.exports = databases.customers.model('Customer', customerSchema, 'customers');
