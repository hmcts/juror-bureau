'use strict';

const Joi = require('joi');
const { validateJoiSchema } = require('./index');

module.exports = function (body) {
  const message = 'Enter a new service start date to postpone to';

  return validateJoiSchema(Joi.object({
    postponeTo: Joi.string().empty('').required().messages({ 'any.required': message }),
  }), body);
};
