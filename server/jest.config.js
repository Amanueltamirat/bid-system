export default {
  testEnvironment: 'node',
  transform: {}, 
  testMatch: ['**/tests/**/*.test.js'],
  setupFilesAfterEnv: ['./tests/setup.js'],
//   extensionsToTreatAsEsm: ['.js'], 
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1', 
  },
  testTimeout: 60000
};