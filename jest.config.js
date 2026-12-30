module.exports = {
  preset: 'react-native',
  // testing/timeLimit.js says when a whole `npm test` takes too long; it never changes the result (TASK-0123).
  reporters: ['default', '<rootDir>/testing/timeLimit.js'],
  // tools/ holds the project-os template's own scripts and tests, not app code.
  // __tests__/speed/ holds the measurement of how long a tap takes, run with `npm run speed`, not with `npm test`.
  // __tests__/both-ways/ holds many random plans worked out on cells and on outlines, run with `npm run both-ways`.
  testPathIgnorePatterns: ['/node_modules/', '/tools/', '/__tests__/speed/', '/__tests__/both-ways/'],
};
