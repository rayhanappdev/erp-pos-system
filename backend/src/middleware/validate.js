'use strict';

const { badRequest } = require('../utils/httpError');
const { requireFields } = require('../utils/validators');

/** Ensure the parsed JSON body is a plain object before handlers use it. */
function validateBody(req) {
  if (req.body === undefined || req.body === null) req.body = {};
  if (typeof req.body !== 'object' || Array.isArray(req.body)) {
    throw badRequest('Request body must be a JSON object');
  }
  return req.body;
}

/** validate(['name','price']) -> middleware asserting those fields exist. */
function validate(fields) {
  return (req) => {
    validateBody(req);
    requireFields(req.body, fields);
  };
}

module.exports = { validate, validateBody };
