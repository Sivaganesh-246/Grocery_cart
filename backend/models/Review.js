const mongoose = require('mongoose');
const { databases } = require('../database');

const reviewSchema = new mongoose.Schema({
  customerName: { type: String, required: true },
  rating:       { type: Number, required: true, min: 1, max: 5 },
  category:     { type: String, enum: ['products','service','delivery','app','overall'], default: 'overall' },
  text:         { type: String, required: true },
}, { timestamps: true });

module.exports = databases.reviews.model('Review', reviewSchema, 'grocery_cart');
