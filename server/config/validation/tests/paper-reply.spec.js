/* eslint-disable no-undef */
(function() {
  'use strict';

  const validate = require('validate.js');
  const validator = require('../paper-reply');

  const expectError = function(result, field, message) {
    expect(result).to.have.property(field);
    expect(result[field][0].details).to.deep.equal(message);
  };

  describe('Paper reply validators:', function() {
    describe('juror name', function() {
      const validName = {
        title: 'Mr',
        firstName: 'Alex',
        lastName: 'Example',
      };

      it('accepts a valid juror name', function() {
        expect(validate(validName, validator.jurorName())).to.be.undefined;
      });

      it('requires a first and last name', function() {
        const result = validate({ title: 'Mr', firstName: '', lastName: '' }, validator.jurorName());

        expectError(result, 'firstName', 'Please provide the first name');
        expectError(result, 'lastName', 'Please provide the last name');
      });

      [
        ['title', 'a'.repeat(11), 'Please check the title'],
        ['firstName', 'a'.repeat(21), 'Please check the first name'],
        ['lastName', 'a'.repeat(26), 'Please check the last name'],
      ].forEach(function([field, value, message]) {
        it(`enforces the maximum length for ${field}`, function() {
          const result = validate({ ...validName, [field]: value }, validator.jurorName());

          expectError(result, field, message);
        });
      });

      it('rejects unsupported characters in a name', function() {
        const result = validate({ ...validName, firstName: 'Alex|Example' }, validator.jurorName());

        expectError(result, 'firstName', 'Please check the first name');
      });

      it('rejects leading and trailing spaces in a name', function() {
        const leadingResult = validate({ ...validName, firstName: ' Alex' }, validator.jurorName());
        const trailingResult = validate({ ...validName, lastName: 'Example ' }, validator.jurorName());

        expectError(leadingResult, 'firstName', 'There is a leading space before the first name, remove before saving');
        expectError(trailingResult, 'lastName', 'There is a trailing space after the last name, remove before saving');
      });
    });

    describe('juror address', function() {
      const validAddress = {
        address1: '1 High Street',
        address2: '',
        address3: '',
        address4: 'Chester',
        address5: 'Cheshire',
        postcode: 'CH1 2AN',
      };

      it('accepts a valid juror address', function() {
        expect(validate(validAddress, validator.jurorAddress())).to.be.undefined;
      });

      it('requires the first address line, town or city, and postcode', function() {
        const result = validate(
          { ...validAddress, address1: '', address4: '', postcode: '' },
          validator.jurorAddress()
        );

        expectError(result, 'address1', 'Please provide the first line of the address');
        expectError(result, 'address4', 'Please provide the Town or City');
        expectError(result, 'postcode', 'Please provide the postcode');
      });

      it('limits address lines to 35 characters', function() {
        const result = validate({ ...validAddress, address2: 'a'.repeat(36) }, validator.jurorAddress());

        expectError(result, 'address2', 'Please check the second line of the address');
      });

      it('rejects pipe and quote characters in address lines', function() {
        const result = validate({ ...validAddress, address3: 'Flat | 2' }, validator.jurorAddress());

        expectError(result, 'address3', 'Please check the third line of the address');
      });

      it('rejects an invalid postcode', function() {
        const result = validate({ ...validAddress, postcode: 'invalid' }, validator.jurorAddress());

        expectError(result, 'postcode', 'Please check the postcode');
      });
    });

    describe('juror details', function() {
      const validDetails = {
        primaryPhone: '',
        secondaryPhone: '',
        emailAddress: '',
        dateOfBirth: '01/01/2000',
        relationship: '',
        otherDetails: '',
      };

      it('accepts valid contact details and date of birth', function() {
        expect(validate(validDetails, validator.jurorDetails())).to.be.undefined;
      });

      it('accepts common UK and international UK phone formats', function() {
        ['07123456789', '+447123456789', '00447123456789'].forEach(function(primaryPhone) {
          expect(validate({ ...validDetails, primaryPhone }, validator.jurorDetails())).to.be.undefined;
        });
      });

      [
        ['99123456789', 'Enter a UK telephone number'],
        ['0712345678', 'UK mobile number can only contain 11 digits'],
        ['012345678', 'UK telephone number must contain 10 to 13 digits'],
        [
          '01234abcde',
          ['Telephone number cannot contain letters or special characters apart from hyphens, dashes, brackets or a plus sign.'],
        ],
      ].forEach(function([primaryPhone, message]) {
        it(`rejects the invalid phone number ${primaryPhone}`, function() {
          const result = validate({ ...validDetails, primaryPhone }, validator.jurorDetails());

          expectError(result, 'primaryPhone', Array.isArray(message) ? message : [message]);
        });
      });

      it('rejects an invalid email address', function() {
        const result = validate({ ...validDetails, emailAddress: 'not-an-email' }, validator.jurorDetails());

        expectError(result, 'emailAddress', ['Enter a valid email address']);
      });

      it('requires a date of birth in the past and no more than 125 years ago', function() {
        const futureResult = validate({ ...validDetails, dateOfBirth: '01/01/2999' }, validator.jurorDetails());
        const oldResult = validate({ ...validDetails, dateOfBirth: '01/01/1800' }, validator.jurorDetails());

        expectError(futureResult, 'dateOfBirth', 'Date of birth must be in the past');
        expectError(oldResult, 'dateOfBirth', 'Date of birth cannot be more than 125 years ago');
      });

      it('limits relationship and other details', function() {
        const result = validate({
          ...validDetails,
          relationship: 'a'.repeat(51),
          otherDetails: 'a'.repeat(2001),
        }, validator.jurorDetails());

        expectError(
          result,
          'relationship',
          'The character limit for the \'Relationship\' field has been exceeded. Please reduce your input to complete the juror service response.'
        );
        expectError(result, 'otherDetails', 'Third party details must be 2000 characters or less');
      });
    });

    describe('submitted date of birth', function() {
      const constraints = {
        dateOfBirth: {
          submitPaperDateOfBirth: {},
        },
      };
      const validDate = {
        dateOfBirth: '01/01/2000',
        dateOfBirthDay: '01',
        dateOfBirthMonth: '01',
        dateOfBirthYear: '2000',
      };

      it('accepts a valid submitted date of birth', function() {
        expect(validate(validDate, constraints)).to.be.undefined;
      });

      it('returns a validation error when the date components are missing', function() {
        const result = validate({ dateOfBirth: '' }, constraints);

        expect(result.dateOfBirth[0].summary).to.equal('Date of birth must include a valid day and month');
      });

      [
        ['dateOfBirthDay', '32', 'Date of birth must include a valid day'],
        ['dateOfBirthMonth', '13', 'Date of birth must include a valid month'],
        ['dateOfBirthYear', '20', 'Date of birth must include a valid year'],
      ].forEach(function([field, value, message]) {
        it(`rejects an invalid ${field}`, function() {
          const result = validate({ ...validDate, [field]: value }, constraints);

          expectError(result, 'dateOfBirth', [message]);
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
      ].forEach(function([invalidFields, message]) {
        it(`combines component errors as: ${message}`, function() {
          const result = validate({ ...validDate, ...invalidFields }, constraints);

          expect(result.dateOfBirth[0].summary).to.equal(message);
        });
      });

      it('rejects a submitted date of birth in the future', function() {
        const result = validate({
          ...validDate,
          dateOfBirthYear: '2999',
        }, constraints);

        expect(result.dateOfBirth[0].summary).to.equal('Date of birth cannot be in the future');
        expect(result.dateOfBirth[0].details).to.deep.equal(['Enter a date of birth that\'s in the past']);
      });
    });

    describe('third party details', function() {
      const validThirdParty = {
        relationship: '',
        thirdPartyFName: '',
        thirdPartyLName: '',
        thirdPartyMainPhone: '',
        thirdPartyOtherPhone: '',
        thirdPartyEmailAddress: '',
        otherDetails: '',
      };

      it('accepts empty optional third party details', function() {
        expect(validate(validThirdParty, validator.thirdParty())).to.be.undefined;
      });

      [
        ['relationship', 51, 'Please check the third party relationship'],
        ['thirdPartyFName', 51, 'Please check the third party first name'],
        ['thirdPartyLName', 51, 'Please check the third party last name'],
        ['otherDetails', 1001, 'Please check the third party other reason'],
      ].forEach(function([field, length, message]) {
        it(`enforces the maximum length for third party ${field}`, function() {
          const result = validate({ ...validThirdParty, [field]: 'a'.repeat(length) }, validator.thirdParty());

          expectError(result, field, message);
        });
      });

      it('validates third party phone and email fields', function() {
        const result = validate({
          ...validThirdParty,
          thirdPartyMainPhone: 'not-a-phone',
          thirdPartyEmailAddress: 'not-an-email',
        }, validator.thirdParty());

        expectError(result, 'thirdPartyMainPhone', ['Enter a UK telephone number']);
        expectError(result, 'thirdPartyEmailAddress', ['Enter a valid third party email address']);
      });
    });

    describe('free text sections', function() {
      [
        ['livedConsecutiveDetails', 'Details about where the person has lived since their 13th birthday'],
        ['mentalHealthActDetails', 'Details about how they\'re being detained, looked after or treated under the Mental Health Act'],
        ['mentalHealthCapacityDetails', 'Details about why it was decided they lack mental capacity'],
        ['onBailDetails', 'Details about their bail and criminal offence'],
        ['convictedDetails', 'Details about their criminal offence'],
      ].forEach(function([field, label]) {
        it(`limits eligibility field ${field} to 1000 characters`, function() {
          const result = validate({ [field]: 'a'.repeat(1001) }, validator.eligibility());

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
      ].forEach(function([field, label]) {
        it(`limits CJS employment field ${field} to 2000 characters`, function() {
          const result = validate({ [field]: 'a'.repeat(2001) }, validator.cjsEmployment());

          expectError(result, field, `${label} must be 2000 characters or less`);
        });
      });

      it('limits reasonable adjustment details to 2000 characters', function() {
        const result = validate(
          { assistanceTypeDetails: 'a'.repeat(2001) },
          validator.reasonableAdjustments()
        );

        expectError(result, 'assistanceTypeDetails', 'Help details must be 2000 characters or less');
      });

      it('accepts free text at each maximum length', function() {
        expect(validate(
          {
            livedConsecutiveDetails: 'a'.repeat(1000),
            mentalHealthActDetails: '',
            mentalHealthCapacityDetails: '',
            onBailDetails: '',
            convictedDetails: '',
          },
          validator.eligibility()
        )).to.be.undefined;
        expect(validate(
          {
            cjsSystemPoliceDetails: 'a'.repeat(2000),
            cjsSystemHmPrisonDetails: '',
            cjsSystemNationalCrimeDetails: '',
            cjsSystemJudiciaryDetails: '',
            cjsSystemCourtsDetails: '',
            cjsSystemOtherDetails: '',
          },
          validator.cjsEmployment()
        )).to.be.undefined;
        expect(validate(
          { assistanceTypeDetails: 'a'.repeat(2000) },
          validator.reasonableAdjustments()
        )).to.be.undefined;
      });
    });
  });
})();
