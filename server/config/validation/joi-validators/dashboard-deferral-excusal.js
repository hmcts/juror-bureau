'use strict';

const Joi = require('joi');
const moment = require('moment');
const { validateJoiSchema } = require('./index');

const date = (field, missingMessage, invalidMessage) => Joi.string()
  .empty('')
  .required()
  .custom((value, helpers) => {
    if (!moment(value, 'DD/MM/YYYY', true).isValid()) {
      return helpers.message({ custom: invalidMessage });
    }
    return value;
  })
  .messages({ 'any.required': missingMessage });

module.exports = function (body) {
  const schema = Joi.object({
    startDate: date('startDate', 'Enter the start date', 'Check the start date'),
    endDate: date('endDate', 'Enter the end date', 'Check the end date').custom((value, helpers) => {
      if (moment(body.startDate, 'DD/MM/YYYY', true).isValid()
        && moment(value, 'DD/MM/YYYY', true).isBefore(moment(body.startDate, 'DD/MM/YYYY', true))) {
        return helpers.message({ custom: 'Check the end date is not earlier than the start date' });
      }
      return value;
    }),
  });

  return validateJoiSchema(schema, body);
};
