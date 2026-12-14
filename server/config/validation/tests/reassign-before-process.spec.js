/* eslint-disable no-undef */
(function() {
  'use strict';

  const validate = require('validate.js');
  const validator = require('../reassign-before-process');

  describe('Reassign before process validators:', function() {
    it('accepts a selected court', function() {
      const result = validate({ selectCourt: '415' }, validator.reassignBeforeProcess());

      expect(result).to.be.undefined;
    });

    it('requires a court selection', function() {
      const result = validate({ selectCourt: '' }, validator.reassignBeforeProcess());

      expect(result.selectCourt[0].details).to.equal('Select the court that this juror should be assigned to');
    });

    it('accepts a deferral reason and decision', function() {
      const result = validate({ deferralReason: 'A', deferralDecision: 'GRANT' }, validator.deferralReasonAndDecision());

      expect(result).to.be.undefined;
    });

    it('requires both a deferral reason and decision', function() {
      const result = validate({ deferralReason: '', deferralDecision: '' }, validator.deferralReasonAndDecision());

      expect(result.deferralReason[0].details).to.equal('Select a reason for this deferral request');
      expect(result.deferralDecision[0].details).to.equal('Select whether you want to grant or refuse this deferral');
    });

    describe('deferral date and reason', function() {
      const minDate = new Date('2025-01-01T00:00:00Z');
      const maxDate = new Date('2026-01-01T00:00:00Z');

      it('accepts a date within the permitted range', function() {
        const result = validate(
          { deferralDate: '01/06/2025', deferralReason: 'A' },
          validator.deferralDateAndReason(minDate, maxDate)
        );

        expect(result).to.be.undefined;
      });

      it('requires both the date and reason', function() {
        const result = validate(
          { deferralDate: '', deferralReason: '' },
          validator.deferralDateAndReason(minDate, maxDate)
        );

        expect(result.deferralDate[0].details).to.equal('Enter a date to defer this juror to');
        expect(result.deferralReason[0].details).to.equal('Select a reason for the deferral request');
      });

      it('rejects a date in an invalid format', function() {
        const result = validate(
          { deferralDate: 'not-a-date', deferralReason: 'A' },
          validator.deferralDateAndReason(minDate, maxDate)
        );

        expect(result.deferralDate[0].details).to.equal('Dates must only include numbers and forward slashes');
      });

      it('rejects a date before the original summons date', function() {
        const result = validate(
          { deferralDate: '31/12/2024', deferralReason: 'A' },
          validator.deferralDateAndReason(minDate, maxDate)
        );

        expect(result.deferralDate[0].details).to.equal('Date cannot be earlier than original summons date');
      });

      it('rejects a date more than 12 months after the original summons date', function() {
        const result = validate(
          { deferralDate: '02/01/2026', deferralReason: 'A' },
          validator.deferralDateAndReason(minDate, maxDate)
        );

        expect(result.deferralDate[0].details).to.equal('Date cannot be more than 12 months after the original summons date');
      });

      it('allows a manager to select a date after the maximum date', function() {
        const result = validate(
          { deferralDate: '02/01/2026', deferralReason: 'A' },
          validator.deferralDateAndReason(minDate, maxDate, true)
        );

        expect(result).to.be.undefined;
      });
    });

    it('accepts a selected pool for the deferral date', function() {
      const result = validate({ deferralDateAndPool: '01/06/2025_123456789' }, validator.deferralDateAndPool());

      expect(result).to.be.undefined;
    });

    it('requires a pool for the deferral date', function() {
      const result = validate({ deferralDateAndPool: '' }, validator.deferralDateAndPool());

      expect(result.deferralDateAndPool[0].details).to.equal('Select a pool for this date');
    });
  });
})();
