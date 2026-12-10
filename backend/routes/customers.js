const crypto = require('crypto');
const express = require('express');
const Customer = require('../models/Customer');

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

    res.status(returning ? 200 : 201).json({
      customerId: customer.customerId,
      name: customer.name,
      phone: customer.phone,
      returning,
    });
  } catch (error) {
    console.error('Customer profile save failed:', error.message);
    res.status(500).json({ message: 'Could not save your customer profile.' });
  }
});

module.exports = router;
