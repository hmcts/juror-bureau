'use strict';

const excusalValidator = require('../excusal-mod');

describe('Excusal form validators:', () => {
  it('should validate a valid request', () => {
    const mockRequest = {
      excusalDecision: 'REFUSE',
      excusalCode: 'A',
    };

    const validatorResult = excusalValidator(mockRequest);

    expect(validatorResult).to.be.undefined;
  });

  it('should try to validate an invalid request - empty fields', () => {
    const mockRequest = {
      excusalDecision: '',
      excusalCode: '',
    };

    const validatorResult = excusalValidator(mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('excusalCode');
    expect(validatorResult.excusalCode[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.excusalCode[0].details).to.equal('Select the juror’s reason for requesting this excusal');
    expect(validatorResult).to.have.ownPropertyDescriptor('excusalDecision');
    expect(validatorResult.excusalDecision[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.excusalDecision[0].details).to.equal(
      'Select whether you want to grant or refuse an excusal for this juror',
    );
  });

  it('should try to validate an invalid request - missing excusal code', () => {
    const mockRequest = {
      excusalDecision: 'REFUSE',
      excusalCode: '',
    };

    const validatorResult = excusalValidator(mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('excusalCode');
    expect(validatorResult.excusalCode[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.excusalCode[0].details).to.equal('Select the juror’s reason for requesting this excusal');
  });

  it('should try to validate an invalid request - missing excusal decision', () => {
    const mockRequest = {
      excusalDecision: '',
      excusalCode: 'A',
    };

    const validatorResult = excusalValidator(mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult).to.have.ownPropertyDescriptor('excusalDecision');
    expect(validatorResult.excusalDecision[0]).to.have.ownPropertyDescriptor('details');
    expect(validatorResult.excusalDecision[0].details).to.equal(
      'Select whether you want to grant or refuse an excusal for this juror',
    );
  });

});
