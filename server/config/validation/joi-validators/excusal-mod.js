'use strict';

const Joi = require('joi');
const { validateJoiSchema } = require('./index');

module.exports = function (body) {
  return validateJoiSchema(Joi.object({
    excusalCode: Joi.string().empty('').required().messages({
      'any.required': 'Select the juror’s reason for requesting this excusal',
    }),
    excusalDecision: Joi.string().empty('').required().messages({
      'any.required': 'Select whether you want to grant or refuse an excusal for this juror',
    }),
  }), body);
};
