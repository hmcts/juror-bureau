'use strict';

const Joi = require('joi');
const { validateJoiSchema } = require('./index');

module.exports = function (body, total) {
  const missingCitizens = 'Enter the number of citizens to summon';
  const invalidCitizens = 'Number of citizens to summon is wrong';
  const exceedsYield = 'The number of citizens summoned is too high and exceeds the yield';
  const postcodeMissing = 'Select at least one postcode to summon from';
  const schema = Joi.object({
    citizensToSummon: Joi.number()
      .empty('')
      .min(0)
      .max(total)
      .required()
      .messages({
        'any.required': missingCitizens,
        'number.base': invalidCitizens,
        'number.min': invalidCitizens,
        'number.max': exceedsYield,
      }),
    postcodes: Joi.alternatives().try(
      Joi.string().empty('').required(),
      Joi.array().items(Joi.string()).min(1).required(),
    ).required().messages({
      'any.required': postcodeMissing,
      'alternatives.types': postcodeMissing,
      'array.min': postcodeMissing,
    }),
  });

  return validateJoiSchema(schema, body, {
    errorMessageSummary: (key, errors) => {
      if (key === 'citizensToSummon' && errors[0].details === missingCitizens) {
        return 'Number of citizens to summon is missing';
      }

      if (key === 'postcodes') {
        return 'Postcodes to summon from is missing';
      }

      return errors[0].details;
    },
  });
};
