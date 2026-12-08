const crypto = require('crypto');
const express = require('express');
const Customer = require('../models/Customer');

const router = express.Router();

function normalizePhone(value) {
  if (typeof value !== 'string') return null;
  let digits = value.replace(/\D/g, '');
  if (value.trim().startsWith('00')) digits = digits.slice(2);
  if (digits.length < 8 || digits.length > 15) return null;
  return `+${digits}`;
}

router.post('/identify', async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const phone = normalizePhone(req.body?.phone);

  if (!name || name.length > 120 || !phone) {
    return res.status(400).json({
      message: 'Enter your name and a valid phone number with country code (8–15 digits).',
    });
  }

  try {
    let customer;
    try {
      customer = await Customer.findOneAndUpdate(
        { phone },
        {
          $set: { name },
          $setOnInsert: {
            customerId: `CUS-${crypto.randomBytes(12).toString('hex').toUpperCase()}`,
            phone,
          },
        },
        { new: true, upsert: true, runValidators: true },
      );
    } catch (error) {
      if (error.code !== 11000) throw error;
      customer = await Customer.findOneAndUpdate({ phone }, { $set: { name } }, { new: true });
      if (!customer) throw error;
    }

    res.json({
      customerId: customer.customerId,
      name: customer.name,
      phone: customer.phone,
    });
  } catch (error) {
    console.error('Customer profile save failed:', error.message);
    res.status(500).json({ message: 'Could not save your customer profile.' });
  }
});

module.exports = router;
