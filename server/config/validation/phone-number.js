'use strict';

const validate = require('validate.js');
const { stripPrefixes } = require('../../lib/mod-utils');

const phoneRegex = /^[01247(+][0-9\s-()]{9,19}$/;
const areaCodeRegex = /^0[127]{1}$/;

validate.validators.phoneNumber = function (value, options, key) {
  const message = {
    summary: '',
    fields: [],
    details: [],
  };

  if (value === '') {
    return null;
  }

  const strippedNumber = stripPrefixes(value);

  if (value.slice(0, 2) !== '44'
    && value.slice(0, 3) !== '+44'
    && value.slice(0, 4) !== '0044'
    && !areaCodeRegex.test(value.slice(0, 2))) {
    message.summary = 'Enter a UK telephone number';
    message.details.push('Enter a UK telephone number');
  } else if ((strippedNumber.slice(0, 2) === '07' || strippedNumber.slice(0, 1) === '7')
    && strippedNumber.length !== 11) {
    message.summary = 'UK mobile number can only contain 11 digits';
    message.details.push('UK mobile number can only contain 11 digits');
  } else if (strippedNumber.length < 10 || strippedNumber.length > 13) {
    message.summary = 'UK telephone number must contain 10 to 13 digits';
    message.details.push('UK telephone number must contain 10 to 13 digits');
  } else if (!phoneRegex.test(value)) {
    message.fields.push(key);
    message.summary = options.messageMap[key];
    message.details.push(options.messageMap[key]);
  }

  return message.details.length > 0 ? message : null;
};
