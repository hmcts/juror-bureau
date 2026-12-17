'use strict';

const Joi = require('joi');
const { validateJoiSchema } = require('../index');

describe('Joi validation error mapping:', () => {
  const schema = Joi.object({
    name: Joi.string().empty('').min(3).required().messages({
      'any.required': 'Enter a name',
      'string.min': 'Name must be at least 3 characters',
    }),
  });

  it('returns undefined for valid input', () => {
    expect(validateJoiSchema(schema, { name: 'Alex' })).to.be.undefined;
  });

  it('maps Joi errors to the template error contract', () => {
    const result = validateJoiSchema(schema, { name: '' });

    expect(result).to.deep.equal({
      name: [{
        summary: 'Enter a name',
        details: 'Enter a name',
      }],
    });
  });

  it('supports separate summary messages and summary links', () => {
    const result = validateJoiSchema(schema, { name: '' }, {
      errorMessageSummary: { name: 'Name is missing' },
      summaryLinks: { name: 'name-input' },
    });

    expect(result.name[0]).to.deep.equal({
      summary: 'Name is missing',
      details: 'Enter a name',
      summaryLink: 'name-input',
    });
  });

  it('supports functions for summary messages and links', () => {
    const result = validateJoiSchema(schema, { name: 'A' }, {
      errorMessageSummary: (key, errors) => `${key}: ${errors[0].details}`,
      summaryLinks: (key) => `${key}-input`,
    });

    expect(result.name[0]).to.deep.equal({
      summary: 'name: Name must be at least 3 characters',
      details: 'Name must be at least 3 characters',
      summaryLink: 'name-input',
    });
  });

  it('supports legacy array summary messages', () => {
    const firstSummary = validateJoiSchema(schema, { name: '' }, {
      errorMessageSummary: { name: ['Name is required', 'Fallback summary'] },
    });
    const fallbackSummary = validateJoiSchema(schema, { name: '' }, {
      errorMessageSummary: { name: [undefined, 'Fallback summary'] },
    });

    expect(firstSummary.name[0].summary).to.equal('Name is required');
    expect(fallbackSummary.name[0].summary).to.equal('Fallback summary');
  });

  it('supports legacy object summary messages', () => {
    const summaryResult = validateJoiSchema(schema, { name: '' }, {
      errorMessageSummary: { name: { summary: 'Name is required', details: 'Fallback summary' } },
    });
    const detailsResult = validateJoiSchema(schema, { name: '' }, {
      errorMessageSummary: { name: { details: 'Fallback summary' } },
    });

    expect(summaryResult.name[0].summary).to.equal('Name is required');
    expect(detailsResult.name[0].summary).to.equal('Fallback summary');
  });

  it('leaves the default summary and link unchanged when no override is supplied', () => {
    const result = validateJoiSchema(schema, { name: '' }, {
      errorMessageSummary: {},
      summaryLinks: {},
    });

    expect(result.name[0]).to.deep.equal({
      summary: 'Enter a name',
      details: 'Enter a name',
    });
  });
});
