'use strict';

const { Joi, validate } = require('./joi-components');

module.exports = function (body, hasModAccess) {
  const details = hasModAccess
    ? 'Select whether you’re waiting for information from either the juror, court or translation unit'
    : 'Select who the bureau is waiting for a reply from';
  const schema = Joi.object({
    awaitingInformation: Joi.string().required(),
  });

  return validate(body, schema, {
    awaitingInformation: { details },
  });
};
