/**
 * What the plugin registers at its start (TASK-0155).
 * @format
 */

const mockPlugin = {
  init: jest.fn(),
  registerButton: jest.fn(),
  unregisterButton: jest.fn(),
};
jest.mock('sn-plugin-lib', () => ({PluginManager: mockPlugin}));
jest.mock('react-native', () => ({AppRegistry: {registerComponent: jest.fn()}, Image: {resolveAssetSource: () => ({uri: 'file:///icon.png'})}}));
jest.mock('../App', () => () => null);

/** Runs index.js as at a start of the plugin. */
const start = () =>
  jest.isolateModules(() => {
    require('../index');
  });
const registered = () => mockPlugin.registerButton.mock.calls.map(c => ({type: c[0], id: c[2].id, name: c[2].name}));

beforeEach(() => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  mockPlugin.registerButton.mockReset().mockResolvedValue(true);
  mockPlugin.unregisterButton.mockReset().mockResolvedValue(true);
});

it('registers only the button in the toolbar, and none in the lasso menu', () => {
  start();
  expect(registered()).toEqual([{type: 1, id: 100, name: 'Comic panels'}]);
});

it('takes away the lasso button of an earlier version, id 101, and never button 100', () => {
  start();
  expect(mockPlugin.unregisterButton.mock.calls).toEqual([[101]]);
});

it.each([
  ['refuses', () => Promise.reject(new Error('no'))],
  ['gives no answer', () => new Promise<boolean>(() => {})],
  [
    'throws',
    () => {
      throw new Error('no such call');
    },
  ],
])('still registers the button in the toolbar when the Supernote %s', async (_name, answer) => {
  mockPlugin.unregisterButton.mockImplementation(answer);
  expect(start).not.toThrow();
  await Promise.resolve();
  expect(registered()).toEqual([{type: 1, id: 100, name: 'Comic panels'}]);
});
