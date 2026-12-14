'use strict';

const { Joi, errorMessage, validate } = require('./joi-components');

module.exports.processAction = function (body) {
  const message = 'Please select a response process type';
  const schema = Joi.object({
    processActionType: Joi.string().required(),
  });

  return validate(body, schema, {
    processActionType: errorMessage(message),
  });
};

module.exports.requestInfo = function (body) {
  const message = 'Select what information you need from the juror';
  const schema = Joi.object().custom((value, helpers) => {
    const selectedFields = Object.keys(value).filter((field) => field !== '_csrf');

    if (!selectedFields.length) {
      return helpers.error('any.custom', { validationKey: 'requestInfo' });
    }

    return value;
  });

  return validate(body, schema, {
    requestInfo: errorMessage(message, [message], { summaryLink: 'info-jurorDetails' }),
  });
};
