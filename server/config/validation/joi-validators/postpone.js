'use strict';

const Joi = require('joi');
const moment = require('moment');
const { validateJoiSchema } = require('./index');

const missingDateMessage = 'Enter a new service start date to postpone to';
const invalidDateMessage = 'Enter a new service start date in the correct format, for example, 31/01/2023';

module.exports.postponeDate = function (body, originalDate) {
  const schema = Joi.object({
    postponeTo: Joi.string().empty('').required().custom((value, helpers) => {
      const postponeTo = moment(value, 'DD/MM/YYYY', true);
      const summonsDate = moment(originalDate, 'YYYY-MM-DD');

      if (!postponeTo.isValid()) {
        return helpers.message({ custom: invalidDateMessage });
      }
      if (postponeTo.isSameOrBefore(summonsDate)) {
        return helpers.message({
          custom: 'New service start date cannot be earlier than the original summons start date',
        });
      }
      if (postponeTo.isAfter(summonsDate.add(12, 'months'))) {
        return helpers.message({
          custom: 'New service start date cannot be more than 12 months after the original summons start date',
        });
      }
      return value;
    }).messages({ 'any.required': missingDateMessage }),
  });

  return validateJoiSchema(schema, body);
};

module.exports.postponePool = function (body) {
  return validateJoiSchema(Joi.object({
    deferralDateAndPool: Joi.string().empty('').required().messages({
      'any.required': 'Select a pool',
    }),
  }), body);
};
