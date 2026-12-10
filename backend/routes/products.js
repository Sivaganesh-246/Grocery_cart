const express = require('express');
const router  = express.Router();
const Product = require('../models/Product');
const SEED    = require('../seed');
const { requireAdmin } = require('../auth');

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const PRODUCT_FIELDS = ['name', 'category', 'price', 'unit', 'stock', 'availability', 'emoji', 'description'];

function getProductFields(body) {
  const fields = {};
  for (const key of PRODUCT_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(body, key)) fields[key] = body[key];
  }
  return fields;
}

function parseImageDataUrl(dataUrl) {
  if (typeof dataUrl !== 'string') {
    const error = new Error('Upload a JPEG, PNG, or WebP image.');
    error.status = 400;
    throw error;
  }

  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  if (!match) {
    const error = new Error('Upload a JPEG, PNG, or WebP image.');
    error.status = 400;
    throw error;
  }

  if (match[2].length > Math.ceil(MAX_IMAGE_SIZE / 3) * 4) {
    const error = new Error('Image must be 5 MB or smaller.');
    error.status = 413;
    throw error;
  }

  const imageData = Buffer.from(match[2], 'base64');
  if (!imageData.length || imageData.length > MAX_IMAGE_SIZE) {
    const error = new Error('Image must be 5 MB or smaller.');
    error.status = 413;
    throw error;
  }

  const isPng = imageData.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isJpeg = imageData[0] === 255 && imageData[1] === 216 && imageData[2] === 255;
  const isWebp = imageData.toString('ascii', 0, 4) === 'RIFF' &&
    imageData.toString('ascii', 8, 12) === 'WEBP';
  const validSignature =
    (match[1] === 'image/png' && isPng) ||
    (match[1] === 'image/jpeg' && isJpeg) ||
    (match[1] === 'image/webp' && isWebp);

  if (!validSignature) {
    const error = new Error('Image content does not match its file type.');
    error.status = 400;
    throw error;
  }

  return { imageData, imageContentType: match[1] };
}

// GET all products (with optional category & search filters)
router.get('/', async (req, res) => {
  try {
    const { category, search } = req.query;
    const query = {};
    if (category && category !== 'all') query.category = String(category).trim().toLowerCase();
    if (search) query.name = { $regex: search, $options: 'i' };
    const products = await Product.find(query).sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET distinct product categories
router.get('/categories', async (req, res) => {
  try {
    const categories = await Product.distinct('category');
    res.json(categories.filter(Boolean).sort());
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET product image stored in MongoDB
router.get('/:id/image', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).select('+imageData imageContentType');
    if (!product || !product.imageData) {
      return res.status(404).json({ message: 'Product image not found' });
    }

    res.set('Cache-Control', 'no-store');
    res.type(product.imageContentType).send(product.imageData);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET single product
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST create product (admin)
router.post('/', requireAdmin, async (req, res) => {
  try {
    const fields = getProductFields(req.body);
    if (req.body.imageData) Object.assign(fields, parseImageDataUrl(req.body.imageData));
    const product = new Product(fields);
    const saved = await product.save();
    const response = saved.toObject();
    delete response.imageData;
    res.status(201).json(response);
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message });
  }
});

// PUT update product (admin)
router.put('/:id', requireAdmin, async (req, res) => {
  try {
    const update = getProductFields(req.body);
    if (req.body.imageData) Object.assign(update, parseImageDataUrl(req.body.imageData));
    if (req.body.removeImage === true) {
      update.$unset = { imageData: 1, imageContentType: 1 };
    }

    const updated = await Product.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
    if (!updated) return res.status(404).json({ message: 'Product not found' });
    res.json(updated);
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message });
  }
});

// DELETE product (admin)
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Product not found' });
    res.json({ message: 'Product deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST seed products (run once to populate DB)
router.post('/admin/seed', requireAdmin, async (req, res) => {
  try {
    const count = await Product.countDocuments();
    if (count > 0) return res.json({ message: `DB already has ${count} products. Skipping seed.` });
    await Product.insertMany(SEED);
    res.json({ message: `Seeded ${SEED.length} products successfully!` });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
