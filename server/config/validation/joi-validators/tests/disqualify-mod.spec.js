'use strict';

const disqualifyValidator = require('../disqualify-mod');

describe('Disqualify form validators:', () => {
  it('should validate a valid request', () => {
    const mockRequest = {
      disqualifyReason: 'A',
    };

    const validatorResult = disqualifyValidator(mockRequest);

    expect(validatorResult).to.be.undefined;
  });

  it('should return an error when disqualify reason is missing', () => {
    const mockRequest = {
      disqualifyReason: '',
    };

    const validatorResult = disqualifyValidator(mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('disqualifyReason');
    expect(validatorResult.disqualifyReason[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.disqualifyReason[0].details).to.equal(
      'Select the reason why you\'re disqualifying this juror',
    );
  });
});
