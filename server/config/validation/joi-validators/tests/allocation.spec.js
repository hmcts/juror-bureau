/* eslint-disable */
(function() {
    'use strict';
  
    var allocationValidator = require('../allocation')
      , validatorResult = null;
  
    describe('Assign replies validators:', function() {
  
      beforeEach(function() {
        validatorResult = null;
      });
  
      it('should validate a request', function() {
        var mockRequest = {
            allocateSuperUrgent: '3',
            allocateUrgent: '0',
            allocateNonUrgent: '30',
            selectedstaff: 'JOE',
        };
  
        validatorResult = allocationValidator(mockRequest);

        expect(validatorResult).to.be.undefined;
      });
  
      it('should try to validate an invalid request - empty replies', function() {
        var mockRequest = {
            allocateSuperUrgent: '',
            allocateUrgent: '',
            allocateNonUrgent: '',
            selectedstaff: 'JOE',
        };

        validatorResult = allocationValidator(mockRequest);
  
        expect(validatorResult).to.be.an('object');
        expect(validatorResult.replies[0]).to.have.ownPropertyDescriptor('summary');
        expect(validatorResult.replies[0].summary).to.equal('Enter how many replies you want to assign to each selected officer - you must enter a number in at least one box');
      });
      
      it('should try to validate an invalid request - staff not selected', function() {
        var mockRequest = {
            allocateSuperUrgent: '3',
            allocateUrgent: '0',
            allocateNonUrgent: '30',
        };

        validatorResult = allocationValidator(mockRequest);
  
        expect(validatorResult).to.be.an('object');
        expect(validatorResult.staff[0]).to.have.ownPropertyDescriptor('summary');
        expect(validatorResult.staff[0].summary).to.equal('Select at least 1 officer to assign replies to');
      });

      it('should return reply and staff errors together', function() {
        var mockRequest = {
            allocateSuperUrgent: '',
            allocateUrgent: '',
            allocateNonUrgent: '',
        };

        validatorResult = allocationValidator(mockRequest);

        expect(validatorResult).to.have.property('replies');
        expect(validatorResult).to.have.property('staff');
      });
  
    });
  
  })();
  
