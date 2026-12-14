'use strict';

const moment = require('moment');
const { stripPrefixes, constants } = require('../../../lib/mod-utils');
const { Joi, errorMessage, validate } = require('./joi-components');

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

const customError = (helpers, validationMessage, validationKey) => helpers.error('any.custom', {
  validationKey,
  validationMessage,
});

const optionalText = (maximum) => Joi.string().allow('').max(maximum).optional();

const nameField = (field, allowEmpty = false) => {
  let schema = Joi.string();

  if (allowEmpty) {
    schema = schema.allow('');
  }

  return schema.custom((value, helpers) => {
    const labels = {
      firstName: 'first name',
      lastName: 'last name',
      title: 'title',
    };
    const label = labels[field];

    if (!/^$|^[^|"]+$/.test(value)) {
      return customError(helpers, errorMessage(`Please check the ${label}`));
    }

    if (/^\s/.test(value)) {
      return customError(helpers, errorMessage(`There is a leading space before the ${label}, remove before saving`));
    }

    if (/\s$/.test(value)) {
      return customError(helpers, errorMessage(`There is a trailing space after the ${label}, remove before saving`));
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

  if (message) {
    return customError(helpers, errorMessage(message, [message], {
      fields: message === phoneMessages[field] ? [field] : [],
    }));
  }

  return value;
});

const emailAddress = (field) => Joi.string().allow('').custom((value, helpers) => {
  if (!value || emailRegex.test(value)) {
    return value;
  }

  const message = field === 'thirdPartyEmailAddress'
    ? 'Enter a valid third party email address'
    : 'Enter a valid email address';

  return customError(helpers, errorMessage(message, [message], { fields: [field] }));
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
    return customError(helpers, errorMessage('Dates must only include numbers and forward slashes'));
  }

  const parsed = parseDate(value);

  if (!moment(parsed.date).isValid() || value.length > 10 || !parsed.validDayAndMonth) {
    return customError(helpers, errorMessage('Enter a date in the correct format, for example, 31/01/2023'));
  }

  if (!moment(parsed.date).isBefore(moment(), 'day')) {
    return customError(helpers, errorMessage('Date of birth must be in the past'));
  }

  if (moment(parsed.date).isBefore(moment().subtract(125, 'years'), 'day')) {
    return customError(helpers, errorMessage('Date of birth cannot be more than 125 years ago'));
  }

  return value;
});

const validateSchema = (body, schema, messages) => validate(body, Joi.object(schema), messages);

module.exports.jurorName = function (body) {
  return validateSchema(body, {
    title: nameField('title', true).max(10),
    firstName: nameField('firstName').max(20).required(),
    lastName: nameField('lastName').max(25).required(),
  }, {
    title: errorMessage('Please check the title'),
    firstName: {
      'any.required': errorMessage('Please provide the first name'),
      'string.empty': errorMessage('Please provide the first name'),
      default: errorMessage('Please check the first name'),
    },
    lastName: {
      'any.required': errorMessage('Please provide the last name'),
      'string.empty': errorMessage('Please provide the last name'),
      default: errorMessage('Please check the last name'),
    },
  });
};

module.exports.jurorAddress = function (body) {
  const invalidCharacters = /^[^|"]+$/;
  const requiredFields = {
    address1: errorMessage('Please provide the first line of the address'),
    address4: errorMessage('Please provide the Town or City'),
    postcode: errorMessage('Please provide the postcode'),
  };
  const messages = {
    address1: {
      'any.required': requiredFields.address1,
      'string.empty': requiredFields.address1,
      default: errorMessage('Please check the first line of the address'),
    },
    address2: errorMessage('Please check the second line of the address'),
    address3: errorMessage('Please check the third line of the address'),
    address4: {
      'any.required': requiredFields.address4,
      'string.empty': requiredFields.address4,
      default: errorMessage('Please check the Town or City'),
    },
    address5: errorMessage('Please check the county'),
    postcode: {
      'any.required': requiredFields.postcode,
      'string.empty': requiredFields.postcode,
      default: errorMessage('Please check the postcode'),
    },
  };

  return validateSchema(body, {
    address1: Joi.string().max(35).pattern(invalidCharacters).required(),
    address2: optionalText(35).pattern(invalidCharacters),
    address3: optionalText(35).pattern(invalidCharacters),
    address4: Joi.string().max(35).pattern(invalidCharacters).required(),
    address5: optionalText(35).pattern(invalidCharacters),
    postcode: Joi.string().max(8).pattern(constants.POSTCODE_REGEX).required(),
  }, messages);
};

module.exports.jurorDetails = function (body) {
  const relationshipMessage = 'The character limit for the \'Relationship\' field has been exceeded. '
    + 'Please reduce your input to complete the juror service response.';

  return validateSchema(body, {
    primaryPhone: phoneNumber('primaryPhone'),
    secondaryPhone: phoneNumber('secondaryPhone'),
    emailAddress: emailAddress('emailAddress'),
    dateOfBirth: dateOfBirth(),
    relationship: optionalText(50),
    otherDetails: optionalText(2000),
  }, {
    primaryPhone: errorMessage('Please check the primary phone number'),
    secondaryPhone: errorMessage('Please check the secondary phone number'),
    emailAddress: errorMessage('Enter a valid email address'),
    dateOfBirth: errorMessage('Please check the date of birth'),
    relationship: errorMessage(relationshipMessage),
    otherDetails: errorMessage('Third party details must be 2000 characters or less'),
  });
};

module.exports.thirdParty = function (body) {
  return validateSchema(body, {
    relationship: optionalText(50),
    thirdPartyFName: optionalText(50),
    thirdPartyLName: optionalText(50),
    thirdPartyMainPhone: phoneNumber('thirdPartyMainPhone'),
    thirdPartyOtherPhone: phoneNumber('thirdPartyOtherPhone'),
    thirdPartyEmailAddress: emailAddress('thirdPartyEmailAddress'),
    otherDetails: optionalText(1000),
  }, {
    relationship: errorMessage('Please check the third party relationship'),
    thirdPartyFName: errorMessage('Please check the third party first name'),
    thirdPartyLName: errorMessage('Please check the third party last name'),
    thirdPartyMainPhone: errorMessage('Please check the third party main phone'),
    thirdPartyOtherPhone: errorMessage('Please check the third party other phone'),
    thirdPartyEmailAddress: errorMessage('Enter a valid third party email address'),
    otherDetails: errorMessage('Please check the third party other reason'),
  });
};

const lengthValidator = (body, fields, maximum, suffix) => {
  const schema = {};
  const messages = {};

  Object.entries(fields).forEach(([field, label]) => {
    schema[field] = optionalText(maximum);
    messages[field] = errorMessage(`${label} ${suffix}`);
  });

  return validateSchema(body, schema, messages);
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

module.exports.reasonableAdjustments = (body) => validateSchema(body, {
  assistanceTypeDetails: optionalText(2000),
}, {
  assistanceTypeDetails: errorMessage('Help details must be 2000 characters or less'),
});

module.exports.submitPaperDateOfBirth = function (body) {
  const schema = Joi.object().custom((value, helpers) => {
    const dayValid = value.dateOfBirthDay !== undefined
      && value.dateOfBirthDay !== ''
      && Number(value.dateOfBirthDay) >= 1
      && Number(value.dateOfBirthDay) <= 31;
    const monthValid = value.dateOfBirthMonth !== undefined
      && value.dateOfBirthMonth !== ''
      && Number(value.dateOfBirthMonth) >= 1
      && Number(value.dateOfBirthMonth) <= 12;
    const yearValid = value.dateOfBirthYear !== undefined && value.dateOfBirthYear.length === 4;
    const details = [];
    let summary;
    let summaryLink;

    if (!dayValid) {
      details.push('Date of birth must include a valid day');
    }

    if (!monthValid) {
      details.push('Date of birth must include a valid month');
    }

    if (!yearValid) {
      details.push('Date of birth must include a valid year');
    }

    if (!dayValid && !monthValid) {
      summary = 'Date of birth must include a valid day and month';
      summaryLink = 'dateOfBirthDay';
      details.push(summary);
    } else if (!dayValid && !yearValid) {
      summary = 'Date of birth must include a valid day and year';
      summaryLink = 'dateOfBirthDay';
      details.push(summary);
    } else if (!monthValid && !yearValid) {
      summary = 'Date of birth must include a valid month and year';
      summaryLink = 'dateOfBirthDayMonth';
      details.push(summary);
    } else if (!dayValid) {
      summary = 'Date of birth must include a valid day';
      summaryLink = 'dateOfBirthDay';
    } else if (!monthValid) {
      summary = 'Date of birth must include a valid month';
      summaryLink = 'dateOfBirthMonth';
    } else if (!yearValid) {
      summary = 'Date of birth must include a valid year';
      summaryLink = 'dateOfBirthYear';
    }

    const submittedDate = moment(
      `${value.dateOfBirthYear}-${value.dateOfBirthMonth}-${value.dateOfBirthDay}`,
      'YYYY-MM-DD',
    );

    if (submittedDate.isAfter(moment(), 'day')) {
      return customError(helpers, errorMessage(
        'Date of birth cannot be in the future',
        ['Enter a date of birth that\'s in the past'],
        { fields: ['dateOfBirth'], summaryLink: summaryLink || '' },
      ), 'dateOfBirth');
    }

    if (summary) {
      return customError(helpers, errorMessage(summary, details, {
        fields: [],
        summaryLink,
      }), 'dateOfBirth');
    }

    return value;
  });

  return validate(body, schema);
};
