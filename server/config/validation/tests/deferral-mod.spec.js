/* eslint-disable max-len */
(function() {
  'use strict';

  const validate = require('validate.js');
  const moment = require('moment');
  const allocationValidator = require('../deferral-mod').deferralReasonAndDecision;
  const deferralDateAndReason = require('../deferral-mod').deferralDateAndReason;
  const deferralDateAndPool = require('../deferral-mod').deferralDateAndPool;

  describe('Deferral reason and decision validator:', function() {

    it('should validate a refused deferral without a deferral date', function() {
      const mockRequest = {
        deferralDecision: 'REFUSE',
        deferralReason: 'A',
      };

      const validatorResult = validate(mockRequest, allocationValidator(mockRequest));

      expect(validatorResult).to.be.undefined;
    });

    it('should try to validate an invalid request - empty fields', function() {
      const mockRequest = {
        deferralReason: '',
        deferralDecision: '',
        deferralDate: '',
      };

      const validatorResult = validate(mockRequest, allocationValidator(mockRequest));

      expect(validatorResult).to.be.an('object');
      expect(validatorResult).to.have.ownPropertyDescriptor('deferralReason');
      expect(validatorResult.deferralReason[0]).to.have.ownPropertyDescriptor('details');
      expect(validatorResult.deferralReason[0].details).to.equal('Select a reason for this deferral request');
      expect(validatorResult).to.have.ownPropertyDescriptor('deferralDecision');
      expect(validatorResult.deferralDecision[0]).to.have.ownPropertyDescriptor('details');
      expect(validatorResult.deferralDecision[0].details).to.equal('Select whether you want to grant or refuse this deferral');
    });

    it('should validate a granted deferral with a valid date', function() {
      const mockRequest = {
        deferralReason: 'A',
        deferralDecision: 'GRANT',
        deferralDate: '10/01/2025',
      };
      const minDate = new Date('2025-01-01T00:00:00Z');
      const maxDate = new Date('2026-01-01T00:00:00Z');

      const validatorResult = validate(mockRequest, allocationValidator(mockRequest, minDate, maxDate));

      expect(validatorResult).to.be.undefined;
    });

    it('should require a date for a granted deferral', function() {
      const mockRequest = {
        deferralReason: 'A',
        deferralDecision: 'GRANT',
        deferralDate: '',
      };

      const validatorResult = validate(mockRequest, allocationValidator(mockRequest));

      expect(validatorResult).to.be.an('object');
      expect(validatorResult).to.have.ownPropertyDescriptor('deferralDate');
      expect(validatorResult.deferralDate[0]).to.have.ownPropertyDescriptor('details');
      expect(validatorResult.deferralDate[0].details).to.equal('Enter a date to defer to');
    });

    it('should reject a granted deferral date before the minimum date', function() {
      const mockRequest = {
        deferralReason: 'A',
        deferralDecision: 'GRANT',
        deferralDate: '31/12/2024',
      };
      const minDate = new Date('2025-01-01T00:00:00Z');
      const maxDate = new Date('2026-01-01T00:00:00Z');

      const validatorResult = validate(mockRequest, allocationValidator(mockRequest, minDate, maxDate));

      expect(validatorResult.deferralDate[0].details).to.equal('Date cannot be earlier than original summons date');
    });

    it('should reject a granted deferral date after the maximum date', function() {
      const mockRequest = {
        deferralReason: 'A',
        deferralDecision: 'GRANT',
        deferralDate: '02/01/2026',
      };
      const minDate = new Date('2025-01-01T00:00:00Z');
      const maxDate = new Date('2026-01-01T00:00:00Z');

      const validatorResult = validate(mockRequest, allocationValidator(mockRequest, minDate, maxDate));

      expect(validatorResult.deferralDate[0].details).to.equal(
        'Date cannot be more than 12 months after the original summons date'
      );
    });

    it('should allow a manager to grant a deferral after the maximum date', function() {
      const mockRequest = {
        deferralReason: 'A',
        deferralDecision: 'GRANT',
        deferralDate: '02/01/2026',
      };
      const minDate = new Date('2025-01-01T00:00:00Z');
      const maxDate = new Date('2026-01-01T00:00:00Z');

      const validatorResult = validate(mockRequest, allocationValidator(mockRequest, minDate, maxDate, true));

      expect(validatorResult).to.be.undefined;
    });

  });

  describe('Deferral date and reason validator', () => {

    let minDate = new Date('12/12/2022'),
      maxDate = moment(minDate).add(12, 'M');

    it('should validate a valid request', () => {
      let mockRequest = {
        deferralDate: '01/01/2023',
        deferralReason: 'A',
      };

      const validatorResult = validate(mockRequest, deferralDateAndReason(minDate, maxDate));

      expect(validatorResult).to.be.undefined;
    });

    it('should validate an invalid request - empty fields', () => {
      let mockRequest = {
        deferralDate: '',
        deferralReason: '',
      };

      const validatorResult = validate(mockRequest, deferralDateAndReason(minDate, maxDate));

      expect(validatorResult).to.be.an('object');
      expect(validatorResult).to.have.ownPropertyDescriptor('deferralDate');
      expect(validatorResult.deferralDate[0]).to.have.ownPropertyDescriptor('details');
      expect(validatorResult.deferralDate[0].details).to.equal('Enter a date to defer this juror to');
      expect(validatorResult).to.have.ownPropertyDescriptor('deferralReason');
      expect(validatorResult.deferralReason[0]).to.have.ownPropertyDescriptor('details');
      expect(validatorResult.deferralReason[0].details).to.equal('Select a reason for the deferral request');
    });

    it('should validate an invalid request - missing deferral date', () => {
      let mockRequest = {
        deferralDate: '',
        deferralReason: 'A',
      };

      const validatorResult = validate(mockRequest, deferralDateAndReason(minDate, maxDate));

      expect(validatorResult).to.be.an('object');
      expect(validatorResult).to.have.ownPropertyDescriptor('deferralDate');
      expect(validatorResult.deferralDate[0]).to.have.ownPropertyDescriptor('details');
      expect(validatorResult.deferralDate[0].details).to.equal('Enter a date to defer this juror to');
    });

    it('should validate an invalid request - missing deferral reason', () => {
      let mockRequest = {
        deferralDate: '01/01/2023',
        deferralReason: '',
      };

      const validatorResult = validate(mockRequest, deferralDateAndReason(minDate, maxDate));

      expect(validatorResult).to.be.an('object');
      expect(validatorResult).to.have.ownPropertyDescriptor('deferralReason');
      expect(validatorResult.deferralReason[0]).to.have.ownPropertyDescriptor('details');
      expect(validatorResult.deferralReason[0].details).to.equal('Select a reason for the deferral request');
    });

  });

  describe('Deferral date and pool validator', () => {

    it('should validate a valid request', () => {
      let mockRequest = {
        deferralDateAndPool: '01/01/2023_123456789',
      };

      const validatorResult = validate(mockRequest, deferralDateAndPool());

      expect(validatorResult).to.be.undefined;
    });

    it('should validate a invalid request - empty field', () => {
      let mockRequest = {
        deferralDateAndPool: '',
      };

      const validatorResult = validate(mockRequest, deferralDateAndPool());

      expect(validatorResult).to.be.an('object');
      expect(validatorResult).to.have.ownPropertyDescriptor('deferralDateAndPool');
      expect(validatorResult.deferralDateAndPool[0]).to.have.ownPropertyDescriptor('details');
      expect(validatorResult.deferralDateAndPool[0].details).to.equal('Select a pool for this date');
    });

  });

})();
