'use strict';

const { Joi, errorMessage, validate } = require('./joi-components');

module.exports = function (body) {
  const repliesMessage = 'Enter how many replies you want to assign to each selected officer - '
    + 'you must enter a number in at least one box';
  const staffMessage = 'Select at least 1 officer to assign replies to';
  const repliesSchema = Joi.object({
    allocateSuperUrgent: Joi.string().allow('').optional(),
    allocateUrgent: Joi.string().allow('').optional(),
    allocateNonUrgent: Joi.string().allow('').optional(),
  }).custom((value, helpers) => {
    if (!value.allocateSuperUrgent && !value.allocateUrgent && !value.allocateNonUrgent) {
      return helpers.error('any.custom', { validationKey: 'replies' });
    }

    return value;
  });
  const staffSchema = Joi.object({
    selectedstaff: Joi.alternatives().try(
      Joi.string().required(),
      Joi.array().items(Joi.string()).min(1).required(),
    ).required(),
  });
  const repliesErrors = validate(body, repliesSchema, {
    replies: errorMessage(repliesMessage, [repliesMessage]),
  });
  const staffErrors = validate(body, staffSchema, {
    selectedstaff: {
      validationKey: 'staff',
      message: errorMessage(staffMessage, [staffMessage]),
    },
  });

  return repliesErrors || staffErrors
    ? { ...repliesErrors, ...staffErrors }
    : undefined;
};
