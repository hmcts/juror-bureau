'use strict';

const validator = require('../paper-reply');

const expectError = (result, field, message) => {
  expect(result).to.have.property(field);
  expect(result[field][0].details).to.deep.equal(message);
};

describe('Paper reply validators:', () => {
  describe('juror name', () => {
    const validName = {
      title: 'Mr',
      firstName: 'Alex',
      lastName: 'Example',
    };

    it('accepts a valid juror name', () => {
      expect(validator.jurorName(validName)).to.be.undefined;
    });

    it('requires a first and last name', () => {
      const result = validator.jurorName({ title: 'Mr', firstName: '', lastName: '' });

      expectError(result, 'firstName', 'Please provide the first name');
      expectError(result, 'lastName', 'Please provide the last name');
    });

    [
      ['title', 'a'.repeat(11), 'Please check the title'],
      ['firstName', 'a'.repeat(21), 'Please check the first name'],
      ['lastName', 'a'.repeat(26), 'Please check the last name'],
    ].forEach(([field, value, message]) => {
      it(`enforces the maximum length for ${field}`, () => {
        const result = validator.jurorName({ ...validName, [field]: value });

        expectError(result, field, message);
      });
    });

    it('rejects unsupported characters in a name', () => {
      const result = validator.jurorName({ ...validName, firstName: 'Alex|Example' });

      expectError(result, 'firstName', 'Please check the first name');
    });

    it('rejects leading and trailing spaces in a name', () => {
      const leadingResult = validator.jurorName({ ...validName, firstName: ' Alex' });
      const trailingResult = validator.jurorName({ ...validName, lastName: 'Example ' });

      expectError(leadingResult, 'firstName', 'There is a leading space before the first name, remove before saving');
      expectError(trailingResult, 'lastName', 'There is a trailing space after the last name, remove before saving');
    });
  });

  describe('juror address', () => {
    const validAddress = {
      address1: '1 High Street',
      address2: '',
      address3: '',
      address4: 'Chester',
      address5: 'Cheshire',
      postcode: 'CH1 2AN',
    };

    it('accepts a valid juror address', () => {
      expect(validator.jurorAddress(validAddress)).to.be.undefined;
    });

    it('requires the first address line, town or city, and postcode', () => {
      const result = validator.jurorAddress(
        { ...validAddress, address1: '', address4: '', postcode: '' },
      );

      expectError(result, 'address1', 'Please provide the first line of the address');
      expectError(result, 'address4', 'Please provide the Town or City');
      expectError(result, 'postcode', 'Please provide the postcode');
    });

    it('limits address lines to 35 characters', () => {
      const result = validator.jurorAddress({ ...validAddress, address2: 'a'.repeat(36) });

      expectError(result, 'address2', 'Please check the second line of the address');
    });

    it('rejects pipe and quote characters in address lines', () => {
      const result = validator.jurorAddress({ ...validAddress, address3: 'Flat | 2' });

      expectError(result, 'address3', 'Please check the third line of the address');
    });

    it('rejects an invalid postcode', () => {
      const result = validator.jurorAddress({ ...validAddress, postcode: 'invalid' });

      expectError(result, 'postcode', 'Please check the postcode');
    });
  });

  describe('juror details', () => {
    const validDetails = {
      primaryPhone: '',
      secondaryPhone: '',
      emailAddress: '',
      dateOfBirth: '01/01/2000',
      relationship: '',
      otherDetails: '',
    };

    it('accepts valid contact details and date of birth', () => {
      expect(validator.jurorDetails(validDetails)).to.be.undefined;
    });

    it('accepts a valid email address', () => {
      const result = validator.jurorDetails({ ...validDetails, emailAddress: 'alex@example.com' });

      expect(result).to.be.undefined;
    });

    it('accepts common UK and international UK phone formats', () => {
      ['07123456789', '+447123456789', '00447123456789'].forEach((primaryPhone) => {
        expect(validator.jurorDetails({ ...validDetails, primaryPhone })).to.be.undefined;
      });
    });

    [
      ['99123456789', 'Enter a UK telephone number'],
      ['0712345678', 'UK mobile number can only contain 11 digits'],
      ['012345678', 'UK telephone number must contain 10 to 13 digits'],
      [
        '01234abcde',
        'Telephone number cannot contain letters or special characters apart from hyphens, dashes, '
          + 'brackets or a plus sign.',
      ],
    ].forEach(([primaryPhone, message]) => {
      it(`rejects the invalid phone number ${primaryPhone}`, () => {
        const result = validator.jurorDetails({ ...validDetails, primaryPhone });

        expectError(result, 'primaryPhone', message);
      });
    });

    it('rejects an invalid email address', () => {
      const result = validator.jurorDetails({ ...validDetails, emailAddress: 'not-an-email' });

      expectError(result, 'emailAddress', 'Enter a valid email address');
    });

    it('requires a date of birth in the past and no more than 125 years ago', () => {
      const futureResult = validator.jurorDetails({ ...validDetails, dateOfBirth: '01/01/2999' });
      const oldResult = validator.jurorDetails({ ...validDetails, dateOfBirth: '01/01/1800' });

      expectError(futureResult, 'dateOfBirth', 'Date of birth must be in the past');
      expectError(oldResult, 'dateOfBirth', 'Date of birth cannot be more than 125 years ago');
    });

    it('rejects invalid date of birth characters and calendar dates', () => {
      const charactersResult = validator.jurorDetails({ ...validDetails, dateOfBirth: '01/ab/2000' });
      const calendarResult = validator.jurorDetails({ ...validDetails, dateOfBirth: '31/02/2000' });

      expectError(charactersResult, 'dateOfBirth', 'Dates must only include numbers and forward slashes');
      expectError(calendarResult, 'dateOfBirth', 'Enter a date in the correct format, for example, 31/01/2023');
    });

    it('limits relationship and other details', () => {
      const result = validator.jurorDetails({
        ...validDetails,
        relationship: 'a'.repeat(51),
        otherDetails: 'a'.repeat(2001),
      });

      expectError(
        result,
        'relationship',
        'The character limit for the \'Relationship\' field has been exceeded. '
          + 'Please reduce your input to complete the juror service response.',
      );
      expectError(result, 'otherDetails', 'Third party details must be 2000 characters or less');
    });
  });

  describe('submitted date of birth', () => {
    const validDate = {
      dateOfBirth: '01/01/2000',
      dateOfBirthDay: '01',
      dateOfBirthMonth: '01',
      dateOfBirthYear: '2000',
    };

    it('accepts a valid submitted date of birth', () => {
      expect(validator.submitPaperDateOfBirth(validDate)).to.be.undefined;
    });

    it('returns a validation error when the date components are missing', () => {
      const result = validator.submitPaperDateOfBirth({ dateOfBirth: '' });

      expect(result.dateOfBirth[0].summary).to.equal('Date of birth must include a valid day and month');
    });

    [
      ['dateOfBirthDay', '32', 'Date of birth must include a valid day'],
      ['dateOfBirthMonth', '13', 'Date of birth must include a valid month'],
      ['dateOfBirthYear', '20', 'Date of birth must include a valid year'],
    ].forEach(([field, value, message]) => {
      it(`rejects an invalid ${field}`, () => {
        const result = validator.submitPaperDateOfBirth({ ...validDate, [field]: value });

        expectError(result, 'dateOfBirth', message);
      });
    });

    [
      [
        { dateOfBirthDay: '32', dateOfBirthMonth: '13' },
        'Date of birth must include a valid day and month',
      ],
      [
        { dateOfBirthDay: '32', dateOfBirthYear: '20' },
        'Date of birth must include a valid day and year',
      ],
      [
        { dateOfBirthMonth: '13', dateOfBirthYear: '20' },
        'Date of birth must include a valid month and year',
      ],
    ].forEach(([invalidFields, message]) => {
      it(`combines component errors as: ${message}`, () => {
        const result = validator.submitPaperDateOfBirth({ ...validDate, ...invalidFields });

        expect(result.dateOfBirth[0].summary).to.equal(message);
      });
    });

    it('rejects a submitted date of birth in the future', () => {
      const result = validator.submitPaperDateOfBirth({
        ...validDate,
        dateOfBirthYear: '2999',
      });

      expect(result.dateOfBirth[0].summary).to.equal('Date of birth cannot be in the future');
      expect(result.dateOfBirth[0].details).to.equal('Enter a date of birth that\'s in the past');
    });
  });

  describe('third party details', () => {
    const validThirdParty = {
      relationship: '',
      thirdPartyFName: '',
      thirdPartyLName: '',
      thirdPartyMainPhone: '',
      thirdPartyOtherPhone: '',
      thirdPartyEmailAddress: '',
      otherDetails: '',
    };

    it('accepts empty optional third party details', () => {
      expect(validator.thirdParty(validThirdParty)).to.be.undefined;
    });

    [
      ['relationship', 51, 'Please check the third party relationship'],
      ['thirdPartyFName', 51, 'Please check the third party first name'],
      ['thirdPartyLName', 51, 'Please check the third party last name'],
      ['otherDetails', 1001, 'Please check the third party other reason'],
    ].forEach(([field, length, message]) => {
      it(`enforces the maximum length for third party ${field}`, () => {
        const result = validator.thirdParty({ ...validThirdParty, [field]: 'a'.repeat(length) });

        expectError(result, field, message);
      });
    });

    it('validates third party phone and email fields', () => {
      const result = validator.thirdParty({
        ...validThirdParty,
        thirdPartyMainPhone: 'not-a-phone',
        thirdPartyEmailAddress: 'not-an-email',
      });

      expectError(result, 'thirdPartyMainPhone', 'Enter a UK telephone number');
      expectError(result, 'thirdPartyEmailAddress', 'Enter a valid third party email address');
    });
  });

  describe('free text sections', () => {
    [
      ['livedConsecutiveDetails', 'Details about where the person has lived since their 13th birthday'],
      [
        'mentalHealthActDetails',
        'Details about how they\'re being detained, looked after or treated under the Mental Health Act',
      ],
      ['mentalHealthCapacityDetails', 'Details about why it was decided they lack mental capacity'],
      ['onBailDetails', 'Details about their bail and criminal offence'],
      ['convictedDetails', 'Details about their criminal offence'],
    ].forEach(([field, label]) => {
      it(`limits eligibility field ${field} to 1000 characters`, () => {
        const result = validator.eligibility({ [field]: 'a'.repeat(1001) });

        expectError(result, field, `${label} must be 1000 characters or fewer`);
      });
    });

    [
      ['cjsSystemPoliceDetails', 'Police force details'],
      ['cjsSystemHmPrisonDetails', 'HM Prison Service details'],
      ['cjsSystemNationalCrimeDetails', 'National Crime Agency details'],
      ['cjsSystemJudiciaryDetails', 'Judiciary details'],
      ['cjsSystemCourtsDetails', 'HMCTS details'],
      ['cjsSystemOtherDetails', 'Other details'],
    ].forEach(([field, label]) => {
      it(`limits CJS employment field ${field} to 2000 characters`, () => {
        const result = validator.cjsEmployment({ [field]: 'a'.repeat(2001) });

        expectError(result, field, `${label} must be 2000 characters or less`);
      });
    });

    it('limits reasonable adjustment details to 2000 characters', () => {
      const result = validator.reasonableAdjustments(
        { assistanceTypeDetails: 'a'.repeat(2001) },
      );

      expectError(result, 'assistanceTypeDetails', 'Help details must be 2000 characters or less');
    });

    it('accepts free text at each maximum length', () => {
      expect(validator.eligibility({
        livedConsecutiveDetails: 'a'.repeat(1000),
        mentalHealthActDetails: '',
        mentalHealthCapacityDetails: '',
        onBailDetails: '',
        convictedDetails: '',
      })).to.be.undefined;
      expect(validator.cjsEmployment({
        cjsSystemPoliceDetails: 'a'.repeat(2000),
        cjsSystemHmPrisonDetails: '',
        cjsSystemNationalCrimeDetails: '',
        cjsSystemJudiciaryDetails: '',
        cjsSystemCourtsDetails: '',
        cjsSystemOtherDetails: '',
      })).to.be.undefined;
      expect(validator.reasonableAdjustments(
        { assistanceTypeDetails: 'a'.repeat(2000) },
      )).to.be.undefined;
    });
  });
});
