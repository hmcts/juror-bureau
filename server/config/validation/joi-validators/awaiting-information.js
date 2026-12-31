'use strict';

const Joi = require('joi');
const { validateJoiSchema } = require('./index');

module.exports = function (body, hasModAccess) {
  const details = hasModAccess
    ? 'Select whether you’re waiting for information from either the juror, court or translation unit'
    : 'Select who the bureau is waiting for a reply from';
  const schema = Joi.object({
    awaitingInformation: Joi.string()
      .empty('')
      .required()
      .messages({ 'any.required': details }),
  });

  return validateJoiSchema(schema, body);
};
