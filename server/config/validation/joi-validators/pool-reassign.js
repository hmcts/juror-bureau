'use strict';

const Joi = require('joi');
const { validateJoiSchema } = require('./index');

module.exports = function (body) {
  return validateJoiSchema(Joi.object({
    selectedJurors: Joi.alternatives().try(
      Joi.string().empty('').required(),
      Joi.array().items(Joi.string()).min(1).required(),
    ).required().messages({
      'any.required': 'Select at least one juror',
      'alternatives.types': 'Select at least one juror',
      'array.min': 'Select at least one juror',
    }),
  }), body);
};
