'use strict';

const { Joi, validate } = require('./joi-components');

module.exports = function (body) {
  const schema = Joi.object({
    disqualifyReason: Joi.string().required(),
  });

  return validate(body, schema, {
    disqualifyReason: { details: 'Select the reason why you\'re disqualifying this juror' },
  });
};
