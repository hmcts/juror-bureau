'use strict';

const Joi = require('joi');
const { validateJoiSchema } = require('./index');

module.exports = function (body, noRequired, owner, jurorsRequested) {
  const missingMessage = 'Enter the number of jurors';
  const invalidMessage = 'Number of jurors is wrong';
  const schema = Joi.object({
    noOfJurors: Joi.number()
      .empty('')
      .min(owner === '400' ? 0 : jurorsRequested)
      .max(owner === '400' ? noRequired : Number.MAX_SAFE_INTEGER)
      .required()
      .messages({
        'any.required': missingMessage,
        'number.base': invalidMessage,
        'number.min': owner === '400'
          ? invalidMessage
          : `Enter a number higher than or equal to ${jurorsRequested}`,
        'number.max': `Enter a number lower than or equal to ${noRequired}`,
      }),
    reasonForChange: Joi.string().empty('').required().messages({
      'any.required': 'Please enter a reason for this change',
    }),
  });

  return validateJoiSchema(schema, body, {
    errorMessageSummary: (key, errors) => {
      if (key !== 'noOfJurors') {
        return errors[0].details;
      }
      if (errors[0].details === missingMessage) {
        return 'Number of jurors is missing';
      }
      if (errors[0].details.startsWith('Enter a number lower')) {
        return 'Number of jurors is too high';
      }
      if (errors[0].details.startsWith('Enter a number higher')) {
        return 'Number of jurors is too low';
      }
      return invalidMessage;
    },
  });
};
