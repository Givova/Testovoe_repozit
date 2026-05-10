module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  testRegex: '.*\\.spec\\.ts$',
  transform: {
    '^.+\\.(t|j)s$': 'ts-jest',
  },
  moduleNameMapper: {
    '^@app/common$': '<rootDir>/libs/common/src',
    '^@app/rabbitmq$': '<rootDir>/libs/rabbitmq/src',
    '^@app/telegram$': '<rootDir>/libs/telegram/src',
    '^@app/idempotency$': '<rootDir>/libs/idempotency/src',
  },
  collectCoverageFrom: ['apps/**/*.ts', 'libs/**/*.ts'],
  testEnvironment: 'node',
};
