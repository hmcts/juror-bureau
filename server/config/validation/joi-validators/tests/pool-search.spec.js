'use strict';

const poolSearchValidator = require('../pool-search');

describe('Pool search validators:', () => {
  it('should validate a valid date', () => {
    const mockRequest = {
      serviceStartDate: '10/12/2023',
      poolNumber: '123456789',
    };

    const validatorResult = poolSearchValidator(mockRequest);

    expect(validatorResult).to.be.undefined;
  });

  it('should allow an empty optional search', () => {
    const mockRequest = {
      serviceStartDate: '',
      poolNumber: '',
    };

    const validatorResult = poolSearchValidator(mockRequest);

    expect(validatorResult).to.be.undefined;
  });

  it('should try to validate an invalid date', () => {
    const mockRequest = {
      poolNumber: '123456789',
      serviceStartDate: '10/13/2023',
    };

    const validatorResult = poolSearchValidator(mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult.serviceStartDate[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.serviceStartDate[0].summary).to.equal('Enter a valid service start date');
  });

  it('should try to validate an invalid date - letters', () => {
    const mockRequest = {
      poolNumber: '123456789',
      serviceStartDate: '10/ab/2023',
    };

    const validatorResult = poolSearchValidator(mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult.serviceStartDate[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.serviceStartDate[0].summary).to.equal('Service start date must only include numbers');
  });

  it('should try to validate an invalid date - invalid format', () => {
    const mockRequest = {
      poolNumber: '123456789',
      serviceStartDate: '10/12',
    };

    const validatorResult = poolSearchValidator(mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult.serviceStartDate[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.serviceStartDate[0].summary).to.equal(
      'Enter a service start date in the correct format, for example, 31/01/2023',
    );
  });

  it('should try to validate an invalid pool number', () => {
    const mockRequest = {
      poolNumber: 'fouronefive',
      serviceStartDate: '10/12/2023',
    };

    const validatorResult = poolSearchValidator(mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult.poolNumber[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.poolNumber[0].summary).to.equal('Pool number must only contain numbers');
  });

  it('should try to validate an invalid pool number - chars < 3', () => {
    const mockRequest = {
      poolNumber: '41',
      serviceStartDate: '10/12/2023',
    };

    const validatorResult = poolSearchValidator(mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult.poolNumber[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.poolNumber[0].summary).to.equal('Pool number must have between 3 and 9 numbers');
  });

  it('should try to validate an invalid pool number - chars > 9', () => {
    const mockRequest = {
      poolNumber: '4152305019',
      serviceStartDate: '10/12/2023',
    };

    const validatorResult = poolSearchValidator(mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult.poolNumber[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.poolNumber[0].summary).to.equal('Pool number must have between 3 and 9 numbers');
  });

});
