const jwt = require('jsonwebtoken');

function requireAuth(req, res, next) {
  const token = req.cookies?.ss_token;

  if (!token) {
    return res.status(401).json({ error: 'Please sign in.' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.sub };
    next();
  } catch {
    res.clearCookie('ss_token');
    return res.status(401).json({
      error: 'Session expired. Please sign in again.'
    });
  }
}

module.exports = { requireAuth };
