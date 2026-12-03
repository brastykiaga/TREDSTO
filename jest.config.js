/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.test.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  transform: {
    '^.+\\.ts$': ['<rootDir>/node_modules/ts-jest/dist/index.js', { tsconfig: { module: 'commonjs', jsx: 'react-jsx' } }],
  },
};
