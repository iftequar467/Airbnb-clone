const jwt = require('jsonwebtoken');
const { env } = require('../config/env');

function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    env.jwtSecret || process.env.JWT_SECRET,
    { expiresIn: env.jwtExpiresIn || '7d' }
  );
}

function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtSecret || process.env.JWT_SECRET);
}

module.exports = { signAccessToken, verifyAccessToken };
