'use strict';

const Joi = require('joi');
const moment = require('moment');
const { validateJoiSchema } = require('./index');

const invalidDateMessage = 'Enter a valid deferral date';

module.exports = function (body) {
  const schema = Joi.object({
    deferralReason: Joi.string().empty('').required().messages({
      'any.required': 'Select a reason for the deferral request',
    }),
    deferralDecision: Joi.string().empty('').required().messages({
      'any.required': 'Select your decision about this deferral request',
    }),
    deferralDateSelection: Joi.when('deferralDecision', {
      is: 'acceptDeferral',
      then: Joi.string().empty('').required().messages({
        'any.required': 'Select a date or choose another date',
      }),
      otherwise: Joi.any().optional(),
    }),
    deferralDate: Joi.when('deferralDateSelection', {
      is: 'otherDate',
      then: Joi.string().empty('').required().custom((value, helpers) => {
        const deferDate = moment(value, 'D/M/YYYY');
        const minDate = moment(body.hearingDate, 'D/M/YYYY');
        const maxDate = moment(body.hearingDate, 'D/M/YYYY').add(12, 'months');

        if (!deferDate.isValid() || !deferDate.isBetween(minDate, maxDate, undefined, '[]')) {
          return helpers.message({ custom: invalidDateMessage });
        }
        return value;
      }).messages({ 'any.required': invalidDateMessage }),
      otherwise: Joi.any().optional(),
    }),
  });

  return validateJoiSchema(schema, body, { summaryLinks: { deferralDate: 'deferralDate' } });
};
