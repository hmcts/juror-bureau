'use strict';

const Joi = require('joi');
const { validateJoiSchema } = require('./index');

module.exports = function (body) {
  const message = 'Confirm that the reply can be marked as \'responded\'';
  const schema = Joi.object({
    responded: Joi.string()
      .empty('')
      .required()
      .messages({ 'any.required': message }),
  });

  return validateJoiSchema(schema, body);
};
