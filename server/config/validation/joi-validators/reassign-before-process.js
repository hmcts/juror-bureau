'use strict';

const Joi = require('joi');
const moment = require('moment');
const { validateJoiSchema } = require('./index');

const parseDate = (value) => {
  const [day, month, year] = value.split('/').map(Number);
  const date = new Date(year, month - 1, day);
  const validDayAndMonth = month >= 1 && month <= 12
    && day > 0
    && day <= new Date(year, month, 0).getDate();

  return { date, validDayAndMonth };
};

const deferralDate = (minDate, maxDate, isManager) => Joi.string()
  .empty('')
  .required()
  .custom((value, helpers) => {
    if (/[^0-9/]+/.test(value)) {
      return helpers.message({ custom: 'Dates must only include numbers and forward slashes' });
    }

    const parsed = parseDate(value);

    if (!moment(parsed.date).isValid() || value.length > 10) {
      return helpers.message({
        custom: 'Enter a date to defer to in the correct format, for example, 31/01/2023',
      });
    }

    if (!parsed.validDayAndMonth) {
      return helpers.message({ custom: 'Enter a date in the correct format, for example, 31/01/2023' });
    }

    if (minDate && moment(parsed.date).isBefore(moment(minDate))) {
      return helpers.message({ custom: 'Date cannot be earlier than original summons date' });
    }

    if (!isManager && maxDate && moment(parsed.date).isAfter(moment(maxDate))) {
      return helpers.message({ custom: 'Date cannot be more than 12 months after the original summons date' });
    }

    return value;
  });

const validateRequiredFields = (body, fields) => {
  const schema = Joi.object(Object.fromEntries(
    Object.entries(fields).map(([field, message]) => [
      field,
      Joi.string().empty('').required().messages({ 'any.required': message }),
    ]),
  ));

  return validateJoiSchema(schema, body);
};

module.exports.reassignBeforeProcess = (body) => validateRequiredFields(body, {
  selectCourt: 'Select the court that this juror should be assigned to',
});

module.exports.deferralReasonAndDecision = (body) => validateRequiredFields(body, {
  deferralReason: 'Select a reason for this deferral request',
  deferralDecision: 'Select whether you want to grant or refuse this deferral',
});

module.exports.deferralDateAndReason = (body, minDate, maxDate, isManager = false) => {
  const dateMessage = 'Enter a date to defer this juror to';
  const reasonMessage = 'Select a reason for the deferral request';
  const schema = Joi.object({
    deferralDate: deferralDate(minDate, maxDate, isManager).messages({ 'any.required': dateMessage }),
    deferralReason: Joi.string().empty('').required().messages({ 'any.required': reasonMessage }),
  });

  return validateJoiSchema(schema, body);
};

module.exports.deferralDateAndPool = (body) => validateRequiredFields(body, {
  deferralDateAndPool: 'Select a pool for this date',
});
