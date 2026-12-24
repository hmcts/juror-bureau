'use strict';

const validator = require('../coroner-pool-search');

describe('Coroner pool search validators:', () => {
  it('accepts an empty search', () => {
    const body = {
      poolNumber: '',
      dateRequested: '',
    };

    expect(validator(body)).to.be.undefined;
  });

  it('accepts a valid pool number and requested date', () => {
    const body = {
      poolNumber: '123456789',
      dateRequested: '10/12/2023',
    };

    expect(validator(body)).to.be.undefined;
  });

  it('requires a pool number to contain only numbers', () => {
    const body = {
      poolNumber: '12345abcd',
      dateRequested: '',
    };

    const result = validator(body);

    expect(result.poolNumber[0].summary).to.equal('Pool number must only contain numbers');
  });

  ['12345678', '1234567890'].forEach((poolNumber) => {
    it(`requires ${poolNumber} to be exactly 9 characters long`, () => {
      const body = { poolNumber, dateRequested: '' };

      const result = validator(body);

      expect(result.poolNumber[0].summary).to.equal('Pool number must be 9 characters long');
    });
  });

  it('requires a requested date to contain only numbers and forward slashes', () => {
    const body = {
      poolNumber: '',
      dateRequested: '10/ab/2023',
    };

    const result = validator(body);

    expect(result.dateRequested[0].summary).to.equal('Dates must only include numbers and forward slashes');
  });

  it('requires a complete requested date', () => {
    const body = {
      poolNumber: '',
      dateRequested: '10/12',
    };

    const result = validator(body);

    expect(result.dateRequested[0].summary).to.equal(
      'Enter a date to defer to in the correct format, for example, 31/01/2023',
    );
  });

  it('rejects a requested date that does not exist', () => {
    const body = {
      poolNumber: '',
      dateRequested: '31/02/2023',
    };

    const result = validator(body);

    expect(result.dateRequested[0].summary).to.equal(
      'Enter a date in the correct format, for example, 31/01/2023',
    );
  });
});
