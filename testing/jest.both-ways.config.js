/**
 * The jest setup of `npm run both-ways` only (`scripts/both-ways.js`); `npm test` keeps `jest.config.js`. The comparison
 * draws nothing and calls no device, so it needs no React Native setup. Only the types are taken out of the code, and
 * `import` turned into `require`: the React Native preset also turns `const [a, b] = c` into calls of helper functions, which
 * took about a fifth of the run (TASK-0123).
 */
module.exports = {
  rootDir: '..',
  testEnvironment: 'node',
  testPathIgnorePatterns: ['/node_modules/', '/tools/'],
  transform: {
    '\\.tsx?$': [
      'babel-jest',
      {
        babelrc: false,
        configFile: false,
        plugins: [[require.resolve('@babel/plugin-transform-typescript'), {isTSX: true, allExtensions: true}], require.resolve('@babel/plugin-transform-modules-commonjs')],
      },
    ],
  },
};
