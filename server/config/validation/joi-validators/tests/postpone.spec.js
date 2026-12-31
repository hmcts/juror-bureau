'use strict';

const postponeValidator = require('../postpone');

const originalDate = '2024-04-02';
const missingDateMessage = 'Enter a new service start date to postpone to';
const invalidDateMessage = 'Enter a new service start date in the correct format, for example, 31/01/2023';
const earlierDateMessage = 'New service start date cannot be earlier than the original summons start date';
const laterDateMessage = 'New service start date cannot be more than 12 months after the original summons start date';

const expectPostponeError = (postponeTo, message) => {
  const result = postponeValidator.postponeDate({ postponeTo }, originalDate);

  expect(result).to.be.an('object');
  expect(result.postponeTo[0]).to.have.ownPropertyDescriptor('summary');
  expect(result.postponeTo[0]).to.have.ownPropertyDescriptor('details');
  expect(result.postponeTo[0].summary).to.equal(message);
  expect(result.postponeTo[0].details).to.equal(message);
};

describe('Juror postpone validators:', () => {
  it('should validate a valid request', () => {
    const result = postponeValidator.postponeDate({ postponeTo: '03/04/2024' }, originalDate);

    expect(result).to.be.undefined;
  });

  it('should try to validate an invalid request - missing all fields', () => {
    expectPostponeError('', missingDateMessage);
  });

  it('should try to validate an incorrect date with the incorrect length', () => {
    expectPostponeError('03/04', invalidDateMessage);
  });

  it('should try to validate an incorrect date with the incorrect format with characters', () => {
    expectPostponeError('03/04/a', invalidDateMessage);
  });

  it('should try to validate a date with the incorrect format', () => {
    expectPostponeError('03/2004/09', invalidDateMessage);
  });

  it('should try to validate a date earlier than the original summons date', () => {
    expectPostponeError('01/04/2024', earlierDateMessage);
  });

  it('should try to validate a date more than 12 months after the original summons date', () => {
    expectPostponeError('03/04/2025', laterDateMessage);
  });

  it('should validate a valid request for postponing a pool', () => {
    const result = postponeValidator.postponePool({
      deferralDateAndPool: '2024-03-21_415240302',
    });

    expect(result).to.be.undefined;
  });

  it('should validate selecting an empty pool', () => {
    const result = postponeValidator.postponePool({ deferralDateAndPool: '' });

    expect(result).to.be.an('object');
    expect(result.deferralDateAndPool[0]).to.have.ownPropertyDescriptor('summary');
    expect(result.deferralDateAndPool[0]).to.have.ownPropertyDescriptor('details');
    expect(result.deferralDateAndPool[0].summary).to.equal('Select a pool');
    expect(result.deferralDateAndPool[0].details).to.equal('Select a pool');
  });
});
