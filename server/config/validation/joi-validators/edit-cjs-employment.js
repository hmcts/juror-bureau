'use strict';

const { Joi, errorMessage, validate } = require('./joi-components');

const employerSelected = (employer) => Joi.alternatives().try(
  Joi.valid(employer),
  Joi.array().has(Joi.valid(employer)),
);

const employerDetails = (employer) => Joi.when('cjsEmployed', {
  is: 'Yes',
  then: Joi.when('cjsEmployer', {
    is: employerSelected(employer),
    then: Joi.string().max(1000).required(),
    otherwise: Joi.string().max(1000).allow('').optional(),
  }),
  otherwise: Joi.string().max(1000).allow('').optional(),
});

module.exports = function (body) {
  const employmentMessage = 'Answer yes if the person was employed directly by any of these organisations. '
    + 'If they worked as a third party subcontractor, answer no.';
  const employerMessage = 'Tick any organisations the person worked for directly '
    + '(not as a third party or subcontractor)';
  const lengthMessage = 'Please ensure that your response is not too long';
  const schema = Joi.object({
    cjsEmployed: Joi.string().required(),
    cjsEmployer: Joi.when('cjsEmployed', {
      is: 'Yes',
      then: Joi.alternatives().try(
        Joi.string().required(),
        Joi.array().items(Joi.string()).min(1).required(),
      ).required(),
      otherwise: Joi.alternatives().try(Joi.string().allow(''), Joi.array()).optional(),
    }),
    cjsPoliceDetails: employerDetails('Police Force'),
    cjsPrisonDetails: employerDetails('HM Prison Service'),
    cjsEmployerDetails: employerDetails('Other'),
  });

  return validate(body, schema, {
    cjsEmployed: errorMessage(employmentMessage),
    cjsEmployer: errorMessage(employerMessage),
    cjsPoliceDetails: {
      'string.max': errorMessage(lengthMessage),
      default: errorMessage('Please give details of where and when the person worked for the police'),
    },
    cjsPrisonDetails: {
      'string.max': errorMessage(lengthMessage),
      default: errorMessage('Please give details of where and when the person worked for HM Prison Service'),
    },
    cjsEmployerDetails: {
      'string.max': errorMessage(lengthMessage),
      default: errorMessage(
        'Please give details of where and when the person has worked for another Criminal Justice System employer',
      ),
    },
  });
};
