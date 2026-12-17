'use strict';

const Joi = require('joi');
const moment = require('moment');

const parseDate = (value) => {
  const [day, month, year] = value.split('/').map((part) => parseInt(part));
  const date = new Date(year, month - 1, day);
  const daysInMonth = new Date(year, month, 0).getDate();

  return {
    date,
    isMonthAndDayValid: month >= 1 && month <= 12 && day > 0 && day <= daysInMonth,
  };
};

const deferralDate = (minDate, maxDate, isManager = false) => Joi.string().custom((value, helpers) => {
  if (/[^0-9/]+/.test(value)) {
    return helpers.message({ custom: 'Dates must only include numbers and forward slashes' });
  }

  const parsedDate = parseDate(value);

  if (!moment(parsedDate.date).isValid() || value.length > 10) {
    return helpers.message({
      custom: 'Enter a date to defer to in the correct format, for example, 31/01/2023',
    });
  }
  if (!parsedDate.isMonthAndDayValid) {
    return helpers.message({ custom: 'Enter a date in the correct format, for example, 31/01/2023' });
  }
  if (minDate && moment(parsedDate.date).isBefore(moment(minDate))) {
    return helpers.message({ custom: 'Date cannot be earlier than original summons date' });
  }
  if (!isManager && maxDate && moment(parsedDate.date).isAfter(moment(maxDate))) {
    return helpers.message({
      custom: 'Date cannot be more than 12 months after the original summons date',
    });
  }

  return value;
});

module.exports = { deferralDate };
