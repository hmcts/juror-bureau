'use strict';

const Joi = require('joi');
const { validateJoiSchema } = require('./index');
const { deferralDate } = require('./deferral-maintenance-date');

module.exports.deferralReasonAndDecision = function (body, minDate, maxDate, isManager = false) {
  const schema = Joi.object({
    deferralReason: Joi.string().empty('').required().messages({
      'any.required': 'Select a reason for this deferral request',
    }),
    deferralDecision: Joi.string().empty('').required().messages({
      'any.required': 'Select whether you want to grant or refuse this deferral',
    }),
    deferralDate: Joi.when('deferralDecision', {
      is: 'GRANT',
      then: deferralDate(minDate, maxDate, isManager).empty('').required().messages({
        'any.required': 'Enter a date to defer to',
      }),
      otherwise: Joi.any().optional(),
    }),
  });

  return validateJoiSchema(schema, body);
};

module.exports.deferralDateAndReason = function (body, minDate, maxDate, isManager = false) {
  const schema = Joi.object({
    deferralDate: deferralDate(minDate, maxDate, isManager).empty('').required().messages({
      'any.required': 'Enter a date to defer this juror to',
    }),
    deferralReason: Joi.string().empty('').required().messages({
      'any.required': 'Select a reason for the deferral request',
    }),
  });

  return validateJoiSchema(schema, body);
};

module.exports.deferralDateAndPool = function (body) {
  return validateJoiSchema(Joi.object({
    deferralDateAndPool: Joi.string().empty('').required().messages({
      'any.required': 'Select a pool for this date',
    }),
  }), body);
};
