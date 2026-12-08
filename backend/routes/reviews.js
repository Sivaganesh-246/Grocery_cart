const express = require('express');
const router  = express.Router();
const Review  = require('../models/Review');

// GET all reviews
router.get('/', async (req, res) => {
  try {
    const reviews = await Review.find().sort({ createdAt: -1 });
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET review stats (admin)
router.get('/stats', async (req, res) => {
  try {
    const total    = await Review.countDocuments();
    const avgAgg   = await Review.aggregate([{ $group: { _id: null, avg: { $avg: '$rating' } } }]);
    const avgRating = avgAgg[0]?.avg || 0;
    const fiveStar = await Review.countDocuments({ rating: 5 });
    const positive  = await Review.countDocuments({ rating: { $gte: 4 } });
    res.json({ total, avgRating: avgRating.toFixed(1), fiveStar, positive });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST create review
router.post('/', async (req, res) => {
  try {
    const review = new Review(req.body);
    const saved  = await review.save();
    res.status(201).json(saved);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE review (admin)
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Review.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Review not found' });
    res.json({ message: 'Review deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
