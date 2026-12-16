'use strict';

const validator = require('../dashboard-deferral-excusal');

const validateRequest = (body) => validator(body);

describe('Deferral and excusal dashboard validators:', () => {
  it('accepts a valid date range', () => {
    expect(validateRequest({ startDate: '01/01/2025', endDate: '31/01/2025' })).to.be.undefined;
  });

  it('requires both dates', () => {
    const result = validateRequest({ startDate: '', endDate: '' });

    expect(result.startDate[0].summary).to.equal('Enter the start date');
    expect(result.endDate[0].summary).to.equal('Enter the end date');
  });

  it('rejects an invalid start date', () => {
    const result = validateRequest({ startDate: 'not-a-date', endDate: '31/01/2025' });

    expect(result.startDate[0].summary).to.equal('Check the start date');
  });

  it('rejects an invalid end date', () => {
    const result = validateRequest({ startDate: '01/01/2025', endDate: 'not-a-date' });

    expect(result.endDate[0].summary).to.equal('Check the end date');
  });

  it('rejects an end date before the start date', () => {
    const result = validateRequest({ startDate: '31/01/2025', endDate: '01/01/2025' });

    expect(result.endDate[0].summary).to.equal('Check the end date is not earlier than the start date');
  });
});
