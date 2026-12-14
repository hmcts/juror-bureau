'use strict';

const { Joi, validate } = require('./joi-components');

module.exports = function (body) {
  const message = 'Confirm that the reply can be marked as \'responded\'';
  const schema = Joi.object({
    responded: Joi.string().required(),
  });

  return validate(body, schema, {
    responded: { details: message },
  });
};
