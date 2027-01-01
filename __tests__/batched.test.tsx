/**
 * A typed or stepped gap is taken from a timer or from the keyboard closing, outside any tap handler. There the Supernote
 * draws the whole page at once for every value that is set, 6 times about 0.3 s, unless the work is batched (TASK-0199).
 * @format
 */
import React from 'react';
import {Keyboard} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {QUICK_PICK_PAUSE_MS, useQuickPick} from '../src/quickPick';
import {TapToType} from '../src/TapToType';

/** How deep inside `unstable_batchedUpdates` the code is now. */
let mockBatched = 0;
jest.mock('react-native/Libraries/ReactNative/RendererProxy', () => ({
  ...jest.requireActual('react-native/Libraries/ReactNative/RendererProxy'),
  unstable_batchedUpdates: (run: () => void) => {
    mockBatched++;
    try {
      run();
    } finally {
      mockBatched--;
    }
  },
}));

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it('plans a tapped gap in one batch when its pause ends', () => {
  const planned: number[] = [];
  let step = (_px: number) => {};
  function Page() {
    const quick = useQuickPick<string>(() => planned.push(mockBatched), () => false, false, () => {});
    step = px => quick.step('stacked', px);
    return null;
  }
  act(() => void TestRenderer.create(<Page />));
  act(() => step(30));
  act(() => void jest.advanceTimersByTime(QUICK_PICK_PAUSE_MS));
  expect(planned).toEqual([1]);
});

it('takes a typed text in one batch when the keyboard closes', () => {
  const hidden: (() => void)[] = [];
  const listen = jest.spyOn(Keyboard, 'addListener').mockImplementation(((event: string, run: () => void) => {
    if (event === 'keyboardDidHide') {
      hidden.push(run);
    }
    return {remove: () => {}};
  }) as typeof Keyboard.addListener);
  const ended: number[] = [];
  act(() => void TestRenderer.create(<TapToType openAtStart onEnd={() => ended.push(mockBatched)} />));
  act(() => void jest.advanceTimersByTime(1000));
  act(() => hidden[0]());
  expect(ended).toEqual([1]);
  listen.mockRestore();
});
