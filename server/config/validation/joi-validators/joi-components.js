'use strict';

const Joi = require('joi');

const validationOptions = {
  abortEarly: false,
  allowUnknown: true,
};

const errorMessage = (summary, details = summary, extra = {}) => ({
  summary,
  details,
  ...extra,
});

const getMessage = (detail, messages) => {
  if (detail.context.validationMessage) {
    return detail.context.validationMessage;
  }

  const field = detail.context.validationKey || detail.path[0];
  const fieldMessages = messages[field];

  if (fieldMessages?.message) {
    return fieldMessages.message;
  }

  if (typeof fieldMessages === 'function') {
    return fieldMessages(detail);
  }

  return fieldMessages?.[detail.type] || fieldMessages?.default || fieldMessages;
};

const getField = (detail, messages) => {
  const field = detail.context.validationKey || detail.path[0];

  return messages[field]?.validationKey || field;
};

const validate = (value, schema, messages = {}) => {
  const { error } = schema.validate(value, validationOptions);

  if (!error) {
    return undefined;
  }

  return error.details.reduce((errors, detail) => {
    const field = getField(detail, messages);
    const message = getMessage(detail, messages);

    if (!field || !message) {
      throw new Error(`Missing validation message for ${detail.type}`);
    }

    errors[field] = errors[field] || [];
    errors[field].push(message);

    return errors;
  }, {});
};

module.exports = {
  Joi,
  errorMessage,
  validate,
};
