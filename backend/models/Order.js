const mongoose = require('mongoose');
const { databases } = require('../database');
const Product = require('./Product');

const orderItemSchema = new mongoose.Schema({
  productId:   { type: mongoose.Schema.Types.ObjectId, ref: Product, required: true },
  name:        { type: String, required: true },
  emoji:       { type: String },
  price:       { type: Number, required: true },
  unit:        { type: String },
  qty:         { type: Number, required: true, min: 1 },
  category:     { type: String, required: true },
});

const orderSchema = new mongoose.Schema({
  orderId:       { type: String, required: true },
  customer: {
    customerId: { type: String, required: true },
    name:  { type: String, required: true },
    phone: { type: String, default: '' },
  },
  items:         [orderItemSchema],
  total:         { type: Number, required: true },
  status:        { type: String, enum: ['waiting','collecting','ready_to_pick','collected','packing','ready','completed'], default: 'waiting' },
  inventoryDeducted: { type: Boolean, default: false },
  paymentMethod: { type: String, default: 'Cash on Pickup' },
  editTokenHash: { type: String, select: false },
}, { timestamps: true });

orderSchema.index({ orderId: 1 }, { unique: true });

module.exports = databases.orders.model('Order', orderSchema, 'grocery_cart');
