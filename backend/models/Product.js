const mongoose = require('mongoose');
const { databases } = require('../database');

const productSchema = new mongoose.Schema({
  name:         { type: String, required: true, trim: true },
  category:     { type: String, required: true, enum: ['vegetables','fruits','dairy','bakery','pantry','beverages'] },
  price:        { type: Number, required: true, min: 0 },
  unit:         { type: String, default: 'kg' },
  stock:        { type: Number, required: true, min: 0, default: 0 },
  availability: { type: String, enum: ['available','limited','unavailable'], default: 'available' },
  emoji:        { type: String, default: '🛒' },
  description:  { type: String, default: '' },
  imageData:    { type: Buffer, select: false },
  imageContentType: { type: String, enum: ['image/jpeg', 'image/png', 'image/webp'] },
}, { timestamps: true });

module.exports = databases.products.model('Product', productSchema, 'grocery_cart');
