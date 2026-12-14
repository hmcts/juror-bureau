'use strict';

const allocationValidator = require('../allocation');

describe('Assign replies validators:', () => {
  it('should validate a request', () => {
    const mockRequest = {
      allocateSuperUrgent: '3',
      allocateUrgent: '0',
      allocateNonUrgent: '30',
      selectedstaff: 'JOE',
    };

    const validatorResult = allocationValidator(mockRequest);

    expect(validatorResult).to.be.undefined;
  });

  it('should try to validate an invalid request - empty replies', () => {
    const mockRequest = {
      allocateSuperUrgent: '',
      allocateUrgent: '',
      allocateNonUrgent: '',
      selectedstaff: 'JOE',
    };

    const validatorResult = allocationValidator(mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult.replies[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.replies[0].summary).to.equal(
      'Enter how many replies you want to assign to each selected officer - '
        + 'you must enter a number in at least one box',
    );
  });

  it('should try to validate an invalid request - staff not selected', () => {
    const mockRequest = {
      allocateSuperUrgent: '3',
      allocateUrgent: '0',
      allocateNonUrgent: '30',
    };

    const validatorResult = allocationValidator(mockRequest);

    expect(validatorResult).to.be.an('object');
    expect(validatorResult.staff[0]).to.have.ownPropertyDescriptor('summary');
    expect(validatorResult.staff[0].summary).to.equal('Select at least 1 officer to assign replies to');
  });

  it('should return reply and staff errors together', () => {
    const mockRequest = {
      allocateSuperUrgent: '',
      allocateUrgent: '',
      allocateNonUrgent: '',
    };

    const validatorResult = allocationValidator(mockRequest);

    expect(validatorResult).to.have.property('replies');
    expect(validatorResult).to.have.property('staff');
  });

});
