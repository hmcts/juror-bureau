'use strict';

const Joi = require('joi');
const { validateJoiSchema } = require('./index');
const { optionalString } = require('./custom-validation');

const employerSelected = (employer) => Joi.alternatives().try(
  Joi.string().valid(employer),
  Joi.array().has(Joi.valid(employer)),
);

const employerDetails = (employer, requiredMessage, lengthMessage) => optionalString()
  .max(1000)
  .when('cjsEmployer', {
    is: employerSelected(employer),
    then: Joi.required(),
    otherwise: Joi.optional(),
  })
  .messages({
    'any.required': requiredMessage,
    'string.max': lengthMessage,
  });

module.exports = function (body) {
  const employmentMessage = 'Answer yes if the person was employed directly by any of these organisations. '
    + 'If they worked as a third party subcontractor, answer no.';
  const employerMessage = 'Tick any organisations the person worked for directly '
    + '(not as a third party or subcontractor)';
  const lengthMessage = 'Please ensure that your response is not too long';
  const employerSchema = Joi.object({
    cjsEmployed: Joi.string()
      .empty('')
      .required()
      .messages({ 'any.required': employmentMessage }),
    cjsEmployer: Joi.alternatives().try(
      Joi.string().empty('').required(),
      Joi.array().items(Joi.string()).min(1).required(),
    ).when('cjsEmployed', {
      is: 'Yes',
      then: Joi.required(),
      otherwise: Joi.optional(),
    }).messages({
      'any.required': employerMessage,
      'alternatives.types': employerMessage,
      'array.min': employerMessage,
    }),
  });
  const detailsSchema = Joi.object({
    cjsPoliceDetails: employerDetails(
      'Police Force',
      'Please give details of where and when the person worked for the police',
      lengthMessage,
    ),
    cjsPrisonDetails: employerDetails(
      'HM Prison Service',
      'Please give details of where and when the person worked for HM Prison Service',
      lengthMessage,
    ),
    cjsEmployerDetails: employerDetails(
      'Other',
      'Please give details of where and when the person has worked for another Criminal Justice System employer',
      lengthMessage,
    ),
  });
  const detailsLengthSchema = Joi.object({
    cjsPoliceDetails: optionalString().max(1000).messages({ 'string.max': lengthMessage }),
    cjsPrisonDetails: optionalString().max(1000).messages({ 'string.max': lengthMessage }),
    cjsEmployerDetails: optionalString().max(1000).messages({ 'string.max': lengthMessage }),
  });
  const employerValidation = validateJoiSchema(employerSchema, body);

  if (typeof employerValidation !== 'undefined') {
    return employerValidation;
  }

  if (body.cjsEmployed === 'Yes') {
    return validateJoiSchema(detailsSchema, body);
  }

  return validateJoiSchema(detailsLengthSchema, body);
};
