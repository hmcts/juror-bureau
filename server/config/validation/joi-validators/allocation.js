'use strict';

const Joi = require('joi');
const { validateJoiSchema } = require('./index');

module.exports = function (body) {
  const repliesMessage = 'Enter how many replies you want to assign to each selected officer - '
    + 'you must enter a number in at least one box';
  const staffMessage = 'Select at least 1 officer to assign replies to';
  const schema = Joi.object({
    replies: Joi.string()
      .empty('')
      .required()
      .messages({ 'any.required': repliesMessage }),
    staff: Joi.alternatives().try(
      Joi.string().empty('').required(),
      Joi.array().items(Joi.string()).min(1).required(),
    ).required().messages({
      'any.required': staffMessage,
      'alternatives.types': staffMessage,
      'array.min': staffMessage,
    }),
  });
  const hasReplies = body.allocateSuperUrgent || body.allocateUrgent || body.allocateNonUrgent;

  return validateJoiSchema(schema, {
    replies: hasReplies ? 'entered' : '',
    staff: body.selectedstaff,
  });
};
