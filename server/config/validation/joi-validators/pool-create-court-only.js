'use strict';

const Joi = require('joi');
const moment = require('moment');
const { validateJoiSchema } = require('./index');

const serviceStartDate = Joi.string().empty('').required().custom((value, helpers) => {
  if (/[^\d/]+/.test(value)) {
    return helpers.message({ custom: 'Service start date must only include numbers and forward slashes' });
  }

  const date = moment(value, 'DD/MM/YYYY', true);

  if (!date.isValid()) {
    return helpers.message({ custom: 'Enter a real date in the correct format, for example, 31/01/2023' });
  }

  if (date.isBefore(moment(), 'day')) {
    return helpers.message({ custom: 'Service start date must be in the future' });
  }

  return value;
}).messages({
  'any.required': 'Enter a service start date',
});

module.exports = function (body) {
  return validateJoiSchema(Joi.object({
    poolType: Joi.string().empty('').required().messages({
      'any.required': 'Select the type of pool',
    }),
    serviceStartDate,
  }), body);
};
