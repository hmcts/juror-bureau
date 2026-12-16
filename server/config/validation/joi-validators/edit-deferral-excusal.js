'use strict';

const Joi = require('joi');
const { validateJoiSchema } = require('./index');

const tooLongMessage = 'Please ensure that your reason is not too long';

module.exports = function (body) {
  const schema = Joi.object({
    confirmedDate: Joi.string().empty('').required().messages({
      'any.required': 'Please choose an option',
    }),
    deferralReason: Joi.string().empty('').max(1000).when('confirmedDate', {
      is: 'Change',
      then: Joi.required().messages({
        'any.required': 'Please give a reason for asking for a later date for the person\'s jury service',
      }),
    }).messages({ 'string.max': tooLongMessage }),
    excusalReason: Joi.string().empty('').max(1000).when('confirmedDate', {
      is: 'No',
      then: Joi.required().messages({
        'any.required': 'Please check your reason for asking to be excused',
      }),
    }).messages({ 'string.max': tooLongMessage }),
  });

  return validateJoiSchema(schema, body, {
    errorMessageSummary: {
      deferralReason: body.deferralReason && body.deferralReason.length > 1000
        ? tooLongMessage
        : 'Please check the reason for asking for a later date for the person\'s jury service',
    },
  });
};
