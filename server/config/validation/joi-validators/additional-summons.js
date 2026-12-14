'use strict';

const { Joi, errorMessage, validate } = require('./joi-components');

module.exports = function (body, total) {
  const citizensField = ['citizensToSummon'];
  const missingCitizens = errorMessage(
    'Number of citizens to summon is missing',
    ['Enter the number of citizens to summon'],
    { fields: citizensField },
  );
  const invalidCitizens = errorMessage(
    'Number of citizens to summon is wrong',
    ['Number of citizens to summon is wrong'],
    { fields: citizensField },
  );
  const exceedsYield = errorMessage(
    'The number of citizens summoned is too high and exceeds the yield',
    ['The number of citizens summoned is too high and exceeds the yield'],
    { fields: citizensField },
  );
  const postcodeMissing = errorMessage(
    'Postcodes to summon from is missing',
    'Select at least one postcode to summon from',
  );
  const schema = Joi.object({
    citizensToSummon: Joi.number().min(0).max(total).required(),
    postcodes: Joi.alternatives().try(
      Joi.string().required(),
      Joi.array().items(Joi.string()).min(1).required(),
    ).required(),
  });

  return validate(body, schema, {
    citizensToSummon: (detail) => {
      if (detail.type === 'any.required' || detail.context.value === '') {
        return missingCitizens;
      }

      if (detail.type === 'number.max') {
        return exceedsYield;
      }

      return invalidCitizens;
    },
    postcodes: postcodeMissing,
  });
};
