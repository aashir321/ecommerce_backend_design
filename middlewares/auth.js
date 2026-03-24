const jwt = require('jsonwebtoken');

function getTokenFromRequest(req) {
  if (req.cookies && req.cookies.token) {
    return req.cookies.token;
  }

  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7);
  }

  return null;
}

function attachCurrentUser(req, res, next) {
  const token = getTokenFromRequest(req);
  const jwtSecret = process.env.JWT_SECRET || 'dev_jwt_secret_change_me';

  if (!token) {
    req.user = null;
    res.locals.currentUser = null;
    return next();
  }

  try {
    const payload = jwt.verify(token, jwtSecret);
    req.user = payload;
    res.locals.currentUser = payload;
  } catch (error) {
    req.user = null;
    res.locals.currentUser = null;
    res.clearCookie('token');
  }

  return next();
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return res.redirect('/login');
  }

  return next();
}

function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.redirect('/login');
  }

  if (req.user.role !== 'admin') {
    return res.status(403).send('<h2 style="text-align:center;margin-top:80px;">403 - Admin access required</h2>');
  }

  return next();
}

module.exports = {
  attachCurrentUser,
  requireAuth,
  requireAdmin,
};
