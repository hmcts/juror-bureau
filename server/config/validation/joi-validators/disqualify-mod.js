'use strict';

const Joi = require('joi');
const { validateJoiSchema } = require('./index');

module.exports = function (body) {
  const message = 'Select the reason why you\'re disqualifying this juror';
  const schema = Joi.object({
    disqualifyReason: Joi.string()
      .empty('')
      .required()
      .messages({ 'any.required': message }),
  });

  return validateJoiSchema(schema, body);
};
