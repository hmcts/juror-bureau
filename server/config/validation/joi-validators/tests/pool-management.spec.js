'use strict';

const validator = require('../pool-management').deferralMaintenance;

describe('Pool management validators:', () => {
  it('should validate the deferral maintenance court selection input', () => {
    const mockRequest = {
      courtNameOrLocationCode: 'Court Name (123)',
    };

    const validResult = validator.courtNameOrLocation(mockRequest);
    expect(validResult).to.be.undefined;

    const invalidResult = validator.courtNameOrLocation({});
    expect(invalidResult).to.be.an('object');
    expect(invalidResult.courtNameOrLocationCode[0]).to.have.ownPropertyDescriptor('summary');
    expect(invalidResult.courtNameOrLocationCode[0].summary).to.equal('Enter a court name or location code');
    expect(invalidResult.courtNameOrLocationCode[0]).to.have.ownPropertyDescriptor('details');
    expect(invalidResult.courtNameOrLocationCode[0].details).to.equal('Enter a court name or location code');
  });

  it('should validate the deferral maintenance active pool selection input', () => {
    const mockRequest = {
      poolNumber: '123456789',
    };

    const validResult = validator.selectedActivePool(mockRequest);
    expect(validResult).to.be.undefined;

    const invalidResult = validator.selectedActivePool({});
    expect(invalidResult).to.be.an('object');
    expect(invalidResult.poolNumber[0]).to.have.ownPropertyDescriptor('summary');
    expect(invalidResult.poolNumber[0].summary).to.equal('Choose an active pool to add selected jurors to');
    expect(invalidResult.poolNumber[0]).to.have.ownPropertyDescriptor('details');
    expect(invalidResult.poolNumber[0].details).to.equal('Choose an active pool to add selected jurors to');
  });
});
