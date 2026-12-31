'use strict';

const Joi = require('joi');
const { validateJoiSchema } = require('./index');

module.exports = function (body) {
  return validateJoiSchema(Joi.object({
    poolCreateSelect: Joi.string().empty('').required().messages({
      'any.required': 'Select which kind of pool you want to create',
    }),
  }), body);
};
