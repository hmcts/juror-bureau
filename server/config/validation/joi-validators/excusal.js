'use strict';

const Joi = require('joi');
const { validateJoiSchema } = require('./index');

module.exports = function (body) {
  return validateJoiSchema(Joi.object({
    excusalCode: Joi.string().empty('').required().messages({
      'any.required': 'Select a reason for the excusal request',
    }),
    excusalDecision: Joi.string().empty('').required().messages({
      'any.required': 'Select your decision for this excusal request',
    }),
  }), body);
};
