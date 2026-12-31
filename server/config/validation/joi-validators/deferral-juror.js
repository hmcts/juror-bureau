'use strict';

const Joi = require('joi');
const { validateJoiSchema } = require('./index');

module.exports = function (body) {
  return validateJoiSchema(Joi.object({
    deferralReason: Joi.string().empty('').required().messages({
      'any.required': 'Select a reason for the deferral request',
    }),
    deferralOption: Joi.string().empty('').required().messages({
      'any.required': 'Select a date to defer to',
    }),
  }), body);
};
