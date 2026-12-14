/* eslint-disable */
(function() {
  'use strict';

  const validate = require('validate.js');
  const validator = require('../coroner-pool-search');

  describe('Coroner pool search validators:', function() {
    it('accepts an empty search', function() {
      const body = {
        poolNumber: '',
        dateRequested: '',
      };

      expect(validate(body, validator(body))).to.be.undefined;
    });

    it('accepts a valid pool number and requested date', function() {
      const body = {
        poolNumber: '123456789',
        dateRequested: '10/12/2023',
      };

      expect(validate(body, validator(body))).to.be.undefined;
    });

    it('requires a pool number to contain only numbers', function() {
      const body = {
        poolNumber: '12345abcd',
        dateRequested: '',
      };

      const result = validate(body, validator(body));

      expect(result.poolNumber[0].summary).to.equal('Pool number must only contain numbers');
    });

    ['12345678', '1234567890'].forEach(function(poolNumber) {
      it(`requires ${poolNumber} to be exactly 9 characters long`, function() {
        const body = { poolNumber, dateRequested: '' };

        const result = validate(body, validator(body));

        expect(result.poolNumber[0].summary).to.equal('Pool number must be 9 characters long');
      });
    });

    it('requires a requested date to contain only numbers and forward slashes', function() {
      const body = {
        poolNumber: '',
        dateRequested: '10/ab/2023',
      };

      const result = validate(body, validator(body));

      expect(result.dateRequested[0].summary).to.equal('Dates must only include numbers and forward slashes');
    });

    it('requires a complete requested date', function() {
      const body = {
        poolNumber: '',
        dateRequested: '10/12',
      };

      const result = validate(body, validator(body));

      expect(result.dateRequested[0].summary).to.equal(
        'Enter a date to defer to in the correct format, for example, 31/01/2023'
      );
    });

    it('rejects a requested date that does not exist', function() {
      const body = {
        poolNumber: '',
        dateRequested: '31/02/2023',
      };

      const result = validate(body, validator(body));

      expect(result.dateRequested[0].summary).to.equal(
        'Enter a date in the correct format, for example, 31/01/2023'
      );
    });
  });
})();
