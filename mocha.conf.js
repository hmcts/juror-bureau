import { assert, expect, should, use } from 'chai';
import chaiAsPromised from 'chai-as-promised';
import chaiThings from 'chai-things';
import sinon from 'sinon';
import sinonChai from 'sinon-chai';

;(function(){
  'use strict';

  // Load Chai assertions
  global.expect = expect;
  global.assert = assert;
  should();

  // Load Sinon
  global.sinon = sinon;

  // Initialize Chai plugins
  use(sinonChai);
  use(chaiAsPromised);
  use(chaiThings);

})();
