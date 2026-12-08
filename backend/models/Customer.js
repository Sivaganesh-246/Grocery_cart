const mongoose = require('mongoose');
const { databases } = require('../database');

const customerSchema = new mongoose.Schema({
  customerId: { type: String, required: true, unique: true },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  phone: { type: String, required: true, unique: true, match: /^\+\d{8,15}$/ },
}, { timestamps: true });

module.exports = databases.customers.model('Customer', customerSchema, 'customers');
