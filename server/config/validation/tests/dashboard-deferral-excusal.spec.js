/* eslint-disable */
(function() {
  'use strict';

  const validate = require('validate.js');
  const validator = require('../dashboard-deferral-excusal');

  const validateRequest = (body) => validate(body, validator({ body }));

  describe('Deferral and excusal dashboard validators:', function() {
    it('accepts a valid date range', function() {
      expect(validateRequest({ startDate: '01/01/2025', endDate: '31/01/2025' })).to.be.undefined;
    });

    it('requires both dates', function() {
      const result = validateRequest({ startDate: '', endDate: '' });

      expect(result.startDate[0].summary).to.equal('Enter the start date');
      expect(result.endDate[0].summary).to.equal('Enter the end date');
    });

    it('rejects an invalid start date', function() {
      const result = validateRequest({ startDate: 'not-a-date', endDate: '31/01/2025' });

      expect(result.startDate[0].summary).to.equal('Check the start date');
    });

    it('rejects an invalid end date', function() {
      const result = validateRequest({ startDate: '01/01/2025', endDate: 'not-a-date' });

      expect(result.endDate[0].summary).to.equal('Check the end date');
    });

    it('rejects an end date before the start date', function() {
      const result = validateRequest({ startDate: '31/01/2025', endDate: '01/01/2025' });

      expect(result.endDate[0].summary).to.equal('Check the end date is not earlier than the start date');
    });
  });
})();
