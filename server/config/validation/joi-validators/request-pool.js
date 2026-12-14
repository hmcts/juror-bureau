'use strict';

const Joi = require('joi');
const moment = require('moment');
const modUtils = require('../../../lib/mod-utils');
const { validateJoiSchema } = require('./index');

// eslint-disable-next-line max-len
const emailRegex = /^[a-z0-9\u007F-\uffff!#$%&'*+\/=?^_`{}~-]+(?:\.[a-z0-9\u007F-\uffff!#$%&'*+\/=?^_`{}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i;
const courtNameMessage = 'Court name or location is missing';
const poolTypeMessage = 'Select a pool type';

const dateMessages = {
  attendance: {
    cannotBePast: 'Service start date must be in the future',
    missing: 'Enter a new service start date for this pool',
    invalid: 'Enter a valid service start date for this pool - DD/MM/YYYY',
  },
  requested: {
    cannotBePast: 'Requested date must be in the future',
    missing: 'Etner the date the pool was requested',
    invalid: 'Enter a valid requested date for this pool - DD/MM/YYYY',
  },
};

const dateSchema = (type) => Joi.string()
  .empty('')
  .required()
  .custom((value, helpers) => {
    const date = moment(value, 'DD/MM/YYYY', true);

    if (!date.isValid()) {
      return helpers.message({ custom: dateMessages[type].invalid });
    }
    if (date.isBefore(moment(), 'day') || (type === 'attendance' && date.isSame(moment(), 'day'))) {
      return helpers.message({ custom: dateMessages[type].cannotBePast });
    }

    return value;
  })
  .messages({ 'any.required': dateMessages[type].missing });

const poolType = Joi.any().empty('').required().messages({
  'any.required': poolTypeMessage,
});

const courtNameOrLocation = Joi.string().empty('').required().messages({
  'any.required': courtNameMessage,
});

const numberOfJurorsRequired = Joi.number()
  .empty('')
  .min(0)
  .max(3000)
  .required()
  .messages({
    'any.required': 'Enter the number of jurors required',
    'number.base': 'Number of pool members must be a number',
    'number.min': 'Number of pool members cannot be negative',
    'number.max': 'Enter a number that is less than 3,000',
  });

const poolDetailsSchema = Joi.object({
  poolType,
  numberOfJurorsRequired,
});

const poolSummaryMessages = (key, errors) => {
  if (key === 'poolType') {
    return 'Pool type is missing';
  }
  if (errors[0].details === 'Enter the number of jurors required') {
    return 'Number of jurors required is missing';
  }
  if (errors[0].details === 'Enter a number that is less than 3,000') {
    return 'Number of jurors required is too high';
  }
  return 'Number of jurors required is wrong';
};

module.exports.poolDetails = function (body) {
  return validateJoiSchema(poolDetailsSchema, body, { errorMessageSummary: poolSummaryMessages });
};

module.exports.poolType = function (body) {
  return validateJoiSchema(Joi.object({ poolType }), body, {
    errorMessageSummary: { poolType: 'Pool type is missing' },
  });
};

module.exports.courtNameOrLocation = function (body) {
  return validateJoiSchema(Joi.object({ courtNameOrLocation }), body, {
    errorMessageSummary: { courtNameOrLocation: 'Enter the name or location code for a court' },
  });
};

module.exports.poolTypeAndCourtNameOrLocation = function (body) {
  return validateJoiSchema(Joi.object({ poolType, courtNameOrLocation }), body, {
    errorMessageSummary: {
      poolType: 'Pool type is missing',
      courtNameOrLocation: 'Enter the name or location code for a court',
    },
  });
};

module.exports.attendanceTime = function (body) {
  const schema = Joi.object({
    attendanceTimeHour: Joi.number().empty('').min(0).max(23).required().messages({
      'any.required': 'Please enter an attendance hour',
      'number.base': 'Please enter the hour as a number. For example, 6 for 6am or 18 for 6pm',
      'number.min': 'Please enter an hour between 0 and 23',
      'number.max': 'Please enter an hour between 0 and 23',
    }),
    attendanceTimeMinute: Joi.number().empty('').min(0).max(59).required().messages({
      'any.required': 'Please enter an attendance minute',
      'number.base': 'Please enter the minute as a number. For example, 15',
      'number.min': 'Please enter a minute between 0 and 59',
      'number.max': 'Please enter a minute between 0 and 59',
    }),
  });

  return validateJoiSchema(schema, body, {
    errorMessageSummary: (key, errors) => {
      if (errors[0].details.startsWith('Please enter an attendance')) {
        return errors[0].details;
      }
      return key === 'attendanceTimeHour'
        ? 'Please check your attendance hour'
        : 'Please check your attendance minute';
    },
  });
};

module.exports.validateDate = function (body) {
  return validateJoiSchema(Joi.object({ attendanceDate: dateSchema('attendance') }), body);
};

module.exports.numberOfDeferrals = function (body, available) {
  const schema = Joi.object({
    numberOfDeferrals: Joi.any().empty('').required().custom((value, helpers) => {
      if (isNaN(parseInt(value))) {
        return helpers.message({ custom: 'Enter only numbers, not letters' });
      }
      if (+value > +available) {
        return helpers.message({ custom: 'Enter the same  or less than the number available' });
      }
      if (+value < 0) {
        return helpers.message({ custom: 'Number of deferrals cannot be negative' });
      }
      return value;
    }).messages({
      'any.required': 'Enter the number of deferrals to be included. For no deferrals enter 0',
    }),
  });

  return validateJoiSchema(schema, body, {
    errorMessageSummary: (key, errors) => {
      const message = errors[0].details;
      if (message.startsWith('Enter the number')) {
        return 'Number of deferrals is missing';
      }
      if (message.startsWith('Enter only')) {
        return 'Number of deferrals is wrong';
      }
      if (message.startsWith('Enter the same')) {
        return 'Number of deferrals is too high';
      }
      return message;
    },
    summaryLinks: { numberOfDeferrals: 'numberOfDeferrals' },
  });
};

module.exports.poolNumber = function (body, req) {
  const schema = Joi.object({
    poolNumber: Joi.any().empty('').required().custom((value, helpers) => {
      const poolNumberValue = String(value);
      const existingPool = req.session.poolNumbers.find((pool) => pool.poolNumber === poolNumberValue);

      if (existingPool) {
        return helpers.message({ custom: 'Pool number is already being used' });
      }
      if (poolNumberValue.length < 9) {
        return helpers.message({ custom: 'Pool number must have a minimum of 9 characters' });
      }
      if (poolNumberValue.length > 9) {
        return helpers.message({ custom: 'Pool number must have a maximum of 9 characters' });
      }

      const attendanceDate = new Date(req.session.poolDetails.attendanceDate);
      const courtCode = poolNumberValue.slice(0, 3);
      const year = poolNumberValue.slice(3, 5);
      const month = poolNumberValue.slice(5, 7);
      const sequence = poolNumberValue.slice(7, 9);
      const attendanceYear = attendanceDate.getFullYear().toString().slice(2);
      const attendanceMonth = String(attendanceDate.getMonth() + 1).padStart(2, '0');

      if (courtCode !== req.session.poolDetails.courtCode) {
        return helpers.message({ custom: 'Pool number must use court location code' });
      }
      if (year !== attendanceYear) {
        return helpers.message({ custom: 'Pool number must use year of attendance date' });
      }
      if (month !== attendanceMonth) {
        return helpers.message({ custom: 'Pool number must use month of attendance date' });
      }
      if (sequence === '00') {
        return helpers.message({ custom: 'Pool number sequence must be between 00 and 99' });
      }
      return value;
    }).messages({ 'any.required': 'Please enter a pool number' }),
  });

  return validateJoiSchema(schema, body, {
    errorMessageSummary: { poolNumber: 'Pool number is wrong' },
  });
};

module.exports.coronerPoolSelectCourt = function (body) {
  const jurorsMessage = 'The number of jurors you can request must be a number between 30 and 250';

  return validateJoiSchema(Joi.object({
    courtNameOrLocation,
    jurorsRequested: Joi.number().min(30).max(250).required().messages({
      'any.required': jurorsMessage,
      'number.base': jurorsMessage,
      'number.min': jurorsMessage,
      'number.max': jurorsMessage,
    }),
  }), body, {
    errorMessageSummary: { courtNameOrLocation: 'Enter the name or location code for a court' },
  });
};

module.exports.coronerPoolDetails = function (body) {
  const schema = Joi.object({
    requesterName: Joi.string().empty('').max(35).required().messages({
      'any.required': 'Enter the name of the person who requested the pool',
      'string.max': 'The name cannot be longer than 35 characters',
    }),
    requesterEmail: Joi.string().empty('').pattern(emailRegex).required().messages({
      'any.required': 'Enter the email address for the person who requested the pool',
      'string.pattern.base': 'Enter a valid email address for the person who requested the pool',
    }),
    requesterPhone: Joi.string().allow('').pattern(/^([0-9 +]{8,15}|)$/).messages({
      'string.pattern.base': 'Enter a valid phone number for the person who requested the pool',
    }),
    requestedDate: dateSchema('requested'),
  });

  return validateJoiSchema(schema, body, {
    errorMessageSummary: (key, errors) => key === 'requestedDate'
      && errors[0].details === dateMessages.requested.missing
      ? 'Enter the date the pool was requested'
      : errors[0].details,
  });
};

module.exports.coronerPoolPostcodes = function (body, postcodes, payload, currentTotal = 0) {
  const fields = {};

  postcodes.forEach((postcode) => {
    fields[postcode.postCodePart] = Joi.any().custom((value, helpers) => {
      if (value !== '' && +value > postcode.total) {
        return helpers.message({
          custom: `The number of citizens you can enter for postcode ${postcode.postCodePart} `
            + `must be ${postcode.total} or fewer`,
        });
      }
      return value;
    });
  });

  const hasAmount = postcodes.some((postcode) => body[postcode.postCodePart] !== '');
  const totalAmount = payload.reduce((total, item) => total + +item.numberToAdd, 0);
  const maximumToAdd = modUtils.constants.MAX_CORONER_JURORS - currentTotal;
  const validationBody = {
    ...body,
    postcodesList: hasAmount ? 'entered' : '',
    limitExceeded: totalAmount + currentTotal > modUtils.constants.MAX_CORONER_JURORS ? 'exceeded' : '',
  };

  fields.postcodesList = Joi.string().empty('').required().messages({
    'any.required': 'Please enter the amount of citizens you need from each postcode below',
  });
  fields.limitExceeded = Joi.string().allow('').custom((value, helpers) => value === 'exceeded'
    ? helpers.message({
      custom: `You cannot enter more than ${maximumToAdd} citizens in total across all postcodes`,
    })
    : value);

  return validateJoiSchema(Joi.object(fields), validationBody, {
    summaryLinks: {
      postcodesList: 'postcodesList',
      limitExceeded: 'postcodesList',
    },
  });
};
