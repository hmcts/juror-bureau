'use strict';

const Joi = require('joi');
const { validateJoiSchema } = require('./index');

const requiredField = (field, message) => function (body) {
  return validateJoiSchema(Joi.object({
    [field]: Joi.string().empty('').required().messages({ 'any.required': message }),
  }), body);
};

module.exports = {
  deferralMaintenance: {
    courtNameOrLocation: requiredField(
      'courtNameOrLocationCode',
      'Enter a court name or location code',
    ),
    selectedActivePool: requiredField(
      'poolNumber',
      'Choose an active pool to add selected jurors to',
    ),
  },
};
