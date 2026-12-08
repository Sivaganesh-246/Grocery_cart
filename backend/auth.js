const jwt = require('jsonwebtoken');

function requireAdmin(req, res, next) {
  const authorization = req.get('authorization') || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';

  if (!token) return res.status(401).json({ message: 'Admin authentication required.' });

  let claims;
  try {
    claims = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: 'Admin session is invalid or expired. Please sign in again.' });
  }

  if (claims.role !== 'admin') return res.status(403).json({ message: 'Admin access required.' });
  return next();
}

module.exports = { requireAdmin };
