/* eslint-disable */
(function() {
  'use strict';

  const validate = require('validate.js');
  const validator = require('../edit-deferral-excusal');

  describe('Edit deferral and excusal validators:', function() {
    it('accepts a confirmed service date', function() {
      expect(validate({ confirmedDate: 'Yes' }, validator())).to.be.undefined;
    });

    it('requires a confirmation option', function() {
      const result = validate({ confirmedDate: '' }, validator());

      expect(result.confirmedDate[0].details).to.equal('Please choose an option');
    });

    it('requires a deferral reason when changing the service date', function() {
      const result = validate({ confirmedDate: 'Change', deferralReason: '' }, validator());

      expect(result.deferralReason[0].details).to.equal(
        'Please give a reason for asking for a later date for the person\'s jury service'
      );
    });

    it('accepts a reason for changing the service date', function() {
      expect(validate({
        confirmedDate: 'Change',
        deferralReason: 'The person is unavailable',
      }, validator())).to.be.undefined;
    });

    it('requires an excusal reason when the person cannot serve', function() {
      const result = validate({ confirmedDate: 'No', excusalReason: '' }, validator());

      expect(result.excusalReason[0].details).to.equal('Please check your reason for asking to be excused');
    });

    it('accepts a reason for an excusal request', function() {
      expect(validate({
        confirmedDate: 'No',
        excusalReason: 'The person cannot serve',
      }, validator())).to.be.undefined;
    });

    ['deferralReason', 'excusalReason'].forEach(function(field) {
      it(`limits ${field} to 1000 characters`, function() {
        const result = validate({ confirmedDate: 'Yes', [field]: 'a'.repeat(1001) }, validator());

        expect(result[field][0].details).to.equal('Please ensure that your reason is not too long');
      });
    });
  });
})();
