'use strict';

const Joi = require('joi');
const { validateJoiSchema } = require('./index');

module.exports.processAction = function (body) {
  const message = 'Please select a response process type';
  const schema = Joi.object({
    processActionType: Joi.string()
      .empty('')
      .required()
      .messages({ 'any.required': message }),
  });

  return validateJoiSchema(schema, body);
};

module.exports.requestInfo = function (body) {
  const message = 'Select what information you need from the juror';
  const selectedFields = Object.keys(body).filter((field) => field !== '_csrf');
  const schema = Joi.object({
    requestInfo: Joi.string()
      .empty('')
      .required()
      .messages({ 'any.required': message }),
  });

  return validateJoiSchema(schema, {
    requestInfo: selectedFields.length ? 'selected' : '',
  }, {
    summaryLinks: { requestInfo: 'info-jurorDetails' },
  });
};
