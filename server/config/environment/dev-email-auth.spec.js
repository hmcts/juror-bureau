const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { it } = require('node:test');

const cases = [
  ['production', 'true', true],
  ['production', 'false', false],
  ['production', 'TRUE', false],
  ['production', undefined, false],
  [undefined, undefined, false],
  ['development', 'false', true],
];

for (const [nodeEnv, skipSso, expected] of cases) {
  it(`sets development email auth to ${expected} with NODE_ENV=${nodeEnv} and SKIP_SSO=${skipSso}`, () => {
    const env = { ...process.env };
    delete env.NODE_ENV;
    delete env.SKIP_SSO;
    if (nodeEnv !== undefined) {
      env.NODE_ENV = nodeEnv;
    }
    if (skipSso !== undefined) {
      env.SKIP_SSO = skipSso;
    }

    const value = execFileSync(process.execPath, [
      '-p', 'require(process.argv[1])().auth.devEmailAuthEnabled', require.resolve('.'),
    ], { env, encoding: 'utf8' });

    assert.equal(value.trim(), String(expected));
  });
}
