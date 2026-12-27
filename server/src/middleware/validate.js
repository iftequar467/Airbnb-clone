const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

function validateBody(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(parsed.error);
    }
    req.body = parsed.data;
    return next();
  };
}

function validateQuery(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      return next(parsed.error);
    }
    req.query = parsed.data;
    return next();
  };
}

function validateObjectId(paramName = 'id') {
  return (req, _res, next) => {
    const value = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return next(
        new ApiError(400, `Invalid ${paramName} format`, [
          { field: paramName, message: 'Must be a valid 24-character hex ObjectId' },
        ])
      );
    }
    return next();
  };
}

module.exports = { validateBody, validateQuery, validateObjectId };
