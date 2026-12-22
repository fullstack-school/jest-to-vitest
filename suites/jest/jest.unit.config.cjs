// The two money test files alone, with no database: what the runner itself costs.
module.exports = {
  testEnvironment: 'node',
  transform: { '^.+\\.ts$': '@swc/jest' },
  testMatch: ['<rootDir>/__tests__/money.ts', '<rootDir>/test/money.test.ts'],
};
