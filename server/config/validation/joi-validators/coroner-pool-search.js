'use strict';

const Joi = require('joi');
const moment = require('moment');
const { validateJoiSchema } = require('./index');

const requestedDate = Joi.string().allow('').custom((value, helpers) => {
  if (!value) {
    return value;
  }

  if (/[^0-9/]+/.test(value)) {
    return helpers.message({ custom: 'Dates must only include numbers and forward slashes' });
  }

  const [day, month, year] = value.split('/').map(Number);
  const date = new Date(year, month - 1, day);

  if (!moment(date).isValid() || value.length > 10 || value.split('/').length !== 3) {
    return helpers.message({
      custom: 'Enter a date to defer to in the correct format, for example, 31/01/2023',
    });
  }

  const validDayAndMonth = month >= 1 && month <= 12
    && day > 0
    && day <= new Date(year, month, 0).getDate();

  if (!validDayAndMonth) {
    return helpers.message({ custom: 'Enter a date in the correct format, for example, 31/01/2023' });
  }

  return value;
});

module.exports = function (body) {
  const schema = Joi.object({
    poolNumber: Joi.string().allow('').pattern(/^\d*$/).length(9).messages({
      'string.pattern.base': 'Pool number must only contain numbers',
      'string.length': 'Pool number must be 9 characters long',
    }),
    dateRequested: requestedDate,
  });

  return validateJoiSchema(schema, body);
};
