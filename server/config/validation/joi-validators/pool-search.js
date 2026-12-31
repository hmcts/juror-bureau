'use strict';

const Joi = require('joi');
const moment = require('moment');
const { validateJoiSchema } = require('./index');

const serviceStartDate = Joi.string().allow('').custom((value, helpers) => {
  if (!value) {
    return value;
  }
  if (/[^\d/]+/.test(value)) {
    return helpers.message({ custom: 'Service start date must only include numbers' });
  }
  if (value.split('/').length !== 3) {
    return helpers.message({
      custom: 'Enter a service start date in the correct format, for example, 31/01/2023',
    });
  }
  if (!moment(value, 'DD/MM/YYYY', true).isValid()) {
    return helpers.message({ custom: 'Enter a valid service start date' });
  }
  return value;
});

module.exports = function (body) {
  return validateJoiSchema(Joi.object({
    serviceStartDate,
    poolNumber: Joi.string().allow('').pattern(/^\d*$/).min(3).max(9).messages({
      'string.pattern.base': 'Pool number must only contain numbers',
      'string.min': 'Pool number must have between 3 and 9 numbers',
      'string.max': 'Pool number must have between 3 and 9 numbers',
    }),
  }), body);
};
