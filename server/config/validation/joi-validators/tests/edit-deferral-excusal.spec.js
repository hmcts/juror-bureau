/* eslint-disable */
(function() {
  'use strict';

  const validator = require('../edit-deferral-excusal');

  describe('Edit deferral and excusal validators:', function() {
    it('accepts a confirmed service date', function() {
      expect(validator({ confirmedDate: 'Yes' })).to.be.undefined;
    });

    it('requires a confirmation option', function() {
      const result = validator({ confirmedDate: '' });

      expect(result.confirmedDate[0].details).to.equal('Please choose an option');
    });

    it('requires a deferral reason when changing the service date', function() {
      const result = validator({ confirmedDate: 'Change', deferralReason: '' });

      expect(result.deferralReason[0].details).to.equal(
        'Please give a reason for asking for a later date for the person\'s jury service'
      );
    });

    it('accepts a reason for changing the service date', function() {
      expect(validator({
        confirmedDate: 'Change',
        deferralReason: 'The person is unavailable',
      })).to.be.undefined;
    });

    it('requires an excusal reason when the person cannot serve', function() {
      const result = validator({ confirmedDate: 'No', excusalReason: '' });

      expect(result.excusalReason[0].details).to.equal('Please check your reason for asking to be excused');
    });

    it('accepts a reason for an excusal request', function() {
      expect(validator({
        confirmedDate: 'No',
        excusalReason: 'The person cannot serve',
      })).to.be.undefined;
    });

    ['deferralReason', 'excusalReason'].forEach(function(field) {
      it(`limits ${field} to 1000 characters`, function() {
        const result = validator({ confirmedDate: 'Yes', [field]: 'a'.repeat(1001) });

        expect(result[field][0].details).to.equal('Please ensure that your reason is not too long');
      });
    });
  });
})();
