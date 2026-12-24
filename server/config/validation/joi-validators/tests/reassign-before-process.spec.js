'use strict';

const validator = require('../reassign-before-process');

describe('Reassign before process validators:', () => {
  it('accepts a selected court', () => {
    const result = validator.reassignBeforeProcess({ selectCourt: '415' });

    expect(result).to.be.undefined;
  });

  it('requires a court selection', () => {
    const result = validator.reassignBeforeProcess({ selectCourt: '' });

    expect(result.selectCourt[0].details).to.equal('Select the court that this juror should be assigned to');
  });

  it('accepts a deferral reason and decision', () => {
    const result = validator.deferralReasonAndDecision({ deferralReason: 'A', deferralDecision: 'GRANT' });

    expect(result).to.be.undefined;
  });

  it('requires both a deferral reason and decision', () => {
    const result = validator.deferralReasonAndDecision({ deferralReason: '', deferralDecision: '' });

    expect(result.deferralReason[0].details).to.equal('Select a reason for this deferral request');
    expect(result.deferralDecision[0].details).to.equal('Select whether you want to grant or refuse this deferral');
  });

  describe('deferral date and reason', () => {
    const minDate = new Date('2025-01-01T00:00:00Z');
    const maxDate = new Date('2026-01-01T00:00:00Z');

    it('accepts a date within the permitted range', () => {
      const result = validator.deferralDateAndReason(
        { deferralDate: '01/06/2025', deferralReason: 'A' },
        minDate,
        maxDate,
      );

      expect(result).to.be.undefined;
    });

    it('requires both the date and reason', () => {
      const result = validator.deferralDateAndReason(
        { deferralDate: '', deferralReason: '' },
        minDate,
        maxDate,
      );

      expect(result.deferralDate[0].details).to.equal('Enter a date to defer this juror to');
      expect(result.deferralReason[0].details).to.equal('Select a reason for the deferral request');
    });

    it('rejects a date in an invalid format', () => {
      const result = validator.deferralDateAndReason(
        { deferralDate: 'not-a-date', deferralReason: 'A' },
        minDate,
        maxDate,
      );

      expect(result.deferralDate[0].details).to.equal('Dates must only include numbers and forward slashes');
    });

    it('rejects an overlong date', () => {
      const result = validator.deferralDateAndReason(
        { deferralDate: '01/01/20255', deferralReason: 'A' },
        minDate,
        maxDate,
      );

      expect(result.deferralDate[0].details).to.equal(
        'Enter a date to defer to in the correct format, for example, 31/01/2023',
      );
    });

    it('rejects a date that does not exist', () => {
      const result = validator.deferralDateAndReason(
        { deferralDate: '31/02/2025', deferralReason: 'A' },
        minDate,
        maxDate,
      );

      expect(result.deferralDate[0].details).to.equal(
        'Enter a date in the correct format, for example, 31/01/2023',
      );
    });

    it('rejects a date before the original summons date', () => {
      const result = validator.deferralDateAndReason(
        { deferralDate: '31/12/2024', deferralReason: 'A' },
        minDate,
        maxDate,
      );

      expect(result.deferralDate[0].details).to.equal('Date cannot be earlier than original summons date');
    });

    it('rejects a date more than 12 months after the original summons date', () => {
      const result = validator.deferralDateAndReason(
        { deferralDate: '02/01/2026', deferralReason: 'A' },
        minDate,
        maxDate,
      );

      expect(result.deferralDate[0].details).to.equal(
        'Date cannot be more than 12 months after the original summons date',
      );
    });

    it('allows a manager to select a date after the maximum date', () => {
      const result = validator.deferralDateAndReason(
        { deferralDate: '02/01/2026', deferralReason: 'A' },
        minDate,
        maxDate,
        true,
      );

      expect(result).to.be.undefined;
    });
  });

  it('accepts a selected pool for the deferral date', () => {
    const result = validator.deferralDateAndPool({ deferralDateAndPool: '01/06/2025_123456789' });

    expect(result).to.be.undefined;
  });

  it('requires a pool for the deferral date', () => {
    const result = validator.deferralDateAndPool({ deferralDateAndPool: '' });

    expect(result.deferralDateAndPool[0].details).to.equal('Select a pool for this date');
  });
});
