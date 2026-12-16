'use strict';

const Joi = require('joi');

module.exports.optionalString = () => Joi.string()
  .trim()
  .empty('')
  .allow(null);
