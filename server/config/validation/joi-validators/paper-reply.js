'use strict';

const Joi = require('joi');
const moment = require('moment');
const { stripPrefixes, constants } = require('../../../lib/mod-utils');
const { validateJoiSchema } = require('./index');

const phoneRegex = /^[01247(+][0-9\s-()]{9,19}$/;
const areaCodeRegex = /^0[127]{1}$/;
// eslint-disable-next-line max-len
const emailRegex = /^[a-z0-9\u007F-\uffff!#$%&'*+\/=?^_`{}~-]+(?:\.[a-z0-9\u007F-\uffff!#$%&'*+\/=?^_`{}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i;
const phoneMessages = {
  primaryPhone: 'Telephone number cannot contain letters or special characters apart from hyphens, dashes, '
    + 'brackets or a plus sign.',
  secondaryPhone: 'Telephone number cannot contain letters or special characters apart from hyphens, dashes, '
    + 'brackets or a plus sign.',
  thirdPartyMainPhone: 'Third party telephone number cannot contain letters or special characters apart from '
    + 'hyphens, dashes, brackets or a plus sign.',
  thirdPartyOtherPhone: 'Third party telephone number cannot contain letters or special characters apart from '
    + 'hyphens, dashes, brackets or a plus sign.',
};

const optionalText = (maximum, message) => Joi.string()
  .allow('')
  .max(maximum)
  .optional()
  .messages({ 'string.max': message });

const nameField = (field, allowEmpty = false) => {
  const labels = {
    firstName: 'first name',
    lastName: 'last name',
    title: 'title',
  };
  const label = labels[field];
  let schema = Joi.string();

  if (allowEmpty) {
    schema = schema.allow('');
  }

  return schema.custom((value, helpers) => {
    if (!/^$|^[^|"]+$/.test(value)) {
      return helpers.message({ custom: `Please check the ${label}` });
    }

    if (/^\s/.test(value)) {
      return helpers.message({ custom: `There is a leading space before the ${label}, remove before saving` });
    }

    if (/\s$/.test(value)) {
      return helpers.message({ custom: `There is a trailing space after the ${label}, remove before saving` });
    }

    return value;
  });
};

const phoneNumber = (field) => Joi.string().allow('').custom((value, helpers) => {
  if (!value) {
    return value;
  }

  let message;
  const strippedNumber = stripPrefixes(value);

  if (value.slice(0, 2) !== '44'
    && value.slice(0, 3) !== '+44'
    && value.slice(0, 4) !== '0044'
    && !areaCodeRegex.test(value.slice(0, 2))) {
    message = 'Enter a UK telephone number';
  } else if ((strippedNumber.slice(0, 2) === '07' || strippedNumber.slice(0, 1) === '7')
    && strippedNumber.length !== 11) {
    message = 'UK mobile number can only contain 11 digits';
  } else if (strippedNumber.length < 10 || strippedNumber.length > 13) {
    message = 'UK telephone number must contain 10 to 13 digits';
  } else if (!phoneRegex.test(value)) {
    message = phoneMessages[field];
  }

  return message ? helpers.message({ custom: message }) : value;
});

const emailAddress = (field) => Joi.string().allow('').custom((value, helpers) => {
  if (!value || emailRegex.test(value)) {
    return value;
  }

  const message = field === 'thirdPartyEmailAddress'
    ? 'Enter a valid third party email address'
    : 'Enter a valid email address';

  return helpers.message({ custom: message });
});

const parseDate = (value) => {
  const [day, month, year] = value.split('/').map(Number);
  const date = new Date(year, month - 1, day);
  const validDayAndMonth = month >= 1 && month <= 12
    && day > 0
    && day <= new Date(year, month, 0).getDate();

  return { date, validDayAndMonth };
};

const dateOfBirth = () => Joi.string().allow('').custom((value, helpers) => {
  if (!value) {
    return value;
  }

  if (/[^0-9/]+/.test(value)) {
    return helpers.message({ custom: 'Dates must only include numbers and forward slashes' });
  }

  const parsed = parseDate(value);

  if (!moment(parsed.date).isValid() || value.length > 10 || !parsed.validDayAndMonth) {
    return helpers.message({ custom: 'Enter a date in the correct format, for example, 31/01/2023' });
  }

  if (!moment(parsed.date).isBefore(moment(), 'day')) {
    return helpers.message({ custom: 'Date of birth must be in the past' });
  }

  if (moment(parsed.date).isBefore(moment().subtract(125, 'years'), 'day')) {
    return helpers.message({ custom: 'Date of birth cannot be more than 125 years ago' });
  }

  return value;
});

module.exports.jurorName = function (body) {
  const schema = Joi.object({
    title: nameField('title', true)
      .max(10)
      .messages({ 'string.max': 'Please check the title' }),
    firstName: nameField('firstName')
      .empty('')
      .max(20)
      .required()
      .messages({
        'any.required': 'Please provide the first name',
        'string.max': 'Please check the first name',
      }),
    lastName: nameField('lastName')
      .empty('')
      .max(25)
      .required()
      .messages({
        'any.required': 'Please provide the last name',
        'string.max': 'Please check the last name',
      }),
  });

  return validateJoiSchema(schema, body);
};

module.exports.jurorAddress = function (body) {
  const invalidCharacters = /^[^|"]+$/;
  const schema = Joi.object({
    address1: Joi.string()
      .empty('')
      .max(35)
      .pattern(invalidCharacters)
      .required()
      .messages({
        'any.required': 'Please provide the first line of the address',
        'string.max': 'Please check the first line of the address',
        'string.pattern.base': 'Please check the first line of the address',
      }),
    address2: optionalText(35, 'Please check the second line of the address')
      .pattern(invalidCharacters)
      .messages({ 'string.pattern.base': 'Please check the second line of the address' }),
    address3: optionalText(35, 'Please check the third line of the address')
      .pattern(invalidCharacters)
      .messages({ 'string.pattern.base': 'Please check the third line of the address' }),
    address4: Joi.string()
      .empty('')
      .max(35)
      .pattern(invalidCharacters)
      .required()
      .messages({
        'any.required': 'Please provide the Town or City',
        'string.max': 'Please check the Town or City',
        'string.pattern.base': 'Please check the Town or City',
      }),
    address5: optionalText(35, 'Please check the county')
      .pattern(invalidCharacters)
      .messages({ 'string.pattern.base': 'Please check the county' }),
    postcode: Joi.string()
      .empty('')
      .max(8)
      .pattern(constants.POSTCODE_REGEX)
      .required()
      .messages({
        'any.required': 'Please provide the postcode',
        'string.max': 'Please check the postcode',
        'string.pattern.base': 'Please check the postcode',
      }),
  });

  return validateJoiSchema(schema, body);
};

module.exports.jurorDetails = function (body) {
  const relationshipMessage = 'The character limit for the \'Relationship\' field has been exceeded. '
    + 'Please reduce your input to complete the juror service response.';
  const schema = Joi.object({
    primaryPhone: phoneNumber('primaryPhone'),
    secondaryPhone: phoneNumber('secondaryPhone'),
    emailAddress: emailAddress('emailAddress'),
    dateOfBirth: dateOfBirth(),
    relationship: optionalText(50, relationshipMessage),
    otherDetails: optionalText(2000, 'Third party details must be 2000 characters or less'),
  });

  return validateJoiSchema(schema, body);
};

module.exports.thirdParty = function (body) {
  const schema = Joi.object({
    relationship: optionalText(50, 'Please check the third party relationship'),
    thirdPartyFName: optionalText(50, 'Please check the third party first name'),
    thirdPartyLName: optionalText(50, 'Please check the third party last name'),
    thirdPartyMainPhone: phoneNumber('thirdPartyMainPhone'),
    thirdPartyOtherPhone: phoneNumber('thirdPartyOtherPhone'),
    thirdPartyEmailAddress: emailAddress('thirdPartyEmailAddress'),
    otherDetails: optionalText(1000, 'Please check the third party other reason'),
  });

  return validateJoiSchema(schema, body);
};

const lengthValidator = (body, fields, maximum, suffix) => {
  const schema = Joi.object(Object.fromEntries(
    Object.entries(fields).map(([field, label]) => [
      field,
      optionalText(maximum, `${label} ${suffix}`),
    ]),
  ));

  return validateJoiSchema(schema, body);
};

module.exports.eligibility = (body) => lengthValidator(body, {
  livedConsecutiveDetails: 'Details about where the person has lived since their 13th birthday',
  mentalHealthActDetails: 'Details about how they\'re being detained, looked after or treated '
    + 'under the Mental Health Act',
  mentalHealthCapacityDetails: 'Details about why it was decided they lack mental capacity',
  onBailDetails: 'Details about their bail and criminal offence',
  convictedDetails: 'Details about their criminal offence',
}, 1000, 'must be 1000 characters or fewer');

module.exports.cjsEmployment = (body) => lengthValidator(body, {
  cjsSystemPoliceDetails: 'Police force details',
  cjsSystemHmPrisonDetails: 'HM Prison Service details',
  cjsSystemNationalCrimeDetails: 'National Crime Agency details',
  cjsSystemJudiciaryDetails: 'Judiciary details',
  cjsSystemCourtsDetails: 'HMCTS details',
  cjsSystemOtherDetails: 'Other details',
}, 2000, 'must be 2000 characters or less');

module.exports.reasonableAdjustments = (body) => validateJoiSchema(Joi.object({
  assistanceTypeDetails: optionalText(2000, 'Help details must be 2000 characters or less'),
}), body);

module.exports.submitPaperDateOfBirth = function (body) {
  const schema = Joi.object({
    dateOfBirth: Joi.any().custom((value, helpers) => {
      const attributes = helpers.state.ancestors[0];
      const dayValid = attributes.dateOfBirthDay !== undefined
        && attributes.dateOfBirthDay !== ''
        && Number(attributes.dateOfBirthDay) >= 1
        && Number(attributes.dateOfBirthDay) <= 31;
      const monthValid = attributes.dateOfBirthMonth !== undefined
        && attributes.dateOfBirthMonth !== ''
        && Number(attributes.dateOfBirthMonth) >= 1
        && Number(attributes.dateOfBirthMonth) <= 12;
      const yearValid = attributes.dateOfBirthYear !== undefined && attributes.dateOfBirthYear.length === 4;
      let message;

      if (!dayValid && !monthValid) {
        message = 'Date of birth must include a valid day and month';
      } else if (!dayValid && !yearValid) {
        message = 'Date of birth must include a valid day and year';
      } else if (!monthValid && !yearValid) {
        message = 'Date of birth must include a valid month and year';
      } else if (!dayValid) {
        message = 'Date of birth must include a valid day';
      } else if (!monthValid) {
        message = 'Date of birth must include a valid month';
      } else if (!yearValid) {
        message = 'Date of birth must include a valid year';
      }

      const submittedDate = moment(
        `${attributes.dateOfBirthYear}-${attributes.dateOfBirthMonth}-${attributes.dateOfBirthDay}`,
        'YYYY-MM-DD',
      );

      if (submittedDate.isAfter(moment(), 'day')) {
        return helpers.message({ custom: 'Enter a date of birth that\'s in the past' });
      }

      return message ? helpers.message({ custom: message }) : value;
    }),
  });

  return validateJoiSchema(schema, body, {
    errorMessageSummary: (key, errors) => errors[0].details === 'Enter a date of birth that\'s in the past'
      ? 'Date of birth cannot be in the future'
      : errors[0].details,
    summaryLinks: (key, errors) => {
      const message = errors[0].details;

      if (message.includes('day and month') || message.includes('day and year')) {
        return 'dateOfBirthDay';
      }
      if (message.includes('month and year')) {
        return 'dateOfBirthDayMonth';
      }
      if (message.includes('day')) {
        return 'dateOfBirthDay';
      }
      if (message.includes('month')) {
        return 'dateOfBirthMonth';
      }
      if (message.includes('year')) {
        return 'dateOfBirthYear';
      }

      return undefined;
    },
  });
};
