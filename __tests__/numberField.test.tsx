/**
 * TASK-0162: a margin or a gap is a number field: −, the number with "px", and +; a tap on the number types it.
 * @format
 */
import React, {useState} from 'react';
import {Keyboard, Pressable, TextInput} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {NumberField, commitTypedNumber} from '../src/NumberField';
import {STRAY_HIDE_MS} from '../src/TapToType';
import {fieldNamed, fieldValue, openField} from '../testing/fields';

let tree: TestRenderer.ReactTestRenderer;
const sent: number[] = [];
let hide: (() => void)[] = [];
let came: (() => void)[] = [];

beforeEach(() => {
  sent.length = 0;
  hide = [];
  came = [];
  jest.spyOn(Keyboard, 'addListener').mockImplementation(((event: string, run: () => void) => {
    if (event === 'keyboardDidHide') {
      hide.push(run);
    }
    if (event === 'keyboardDidShow') {
      came.push(run);
    }
    return {
      remove: () => {
        hide = hide.filter(h => h !== run);
        came = came.filter(h => h !== run);
      },
    };
  }) as never);
});
afterEach(() => jest.restoreAllMocks());

function Held({start, min = 12, max = 96}: {start: number | 'mixed'; min?: number; max?: number}) {
  const [value, setValue] = useState(start);
  return (
    <NumberField
      name="Horizontal gap"
      value={value}
      min={min}
      max={max}
      onNumber={n => {
        sent.push(n);
        setValue(n);
      }}
    />
  );
}
const show = (start: number | 'mixed' = 48, min?: number, max?: number) =>
  act(() => {
    tree = TestRenderer.create(<Held start={start} min={min} max={max} />);
  });
/** The text box of the field, tapped first when nobody types in it. */
const input = () => openField(tree.root, 'Horizontal gap');
const shown = () => fieldValue(tree.root, 'Horizontal gap');
const boxes = () => tree.root.findAllByType(TextInput).length;
const button = (label: string) => tree.root.findAllByType(Pressable).find(p => p.props.accessibilityLabel === label)!;
const press = (label: string) => act(() => button(label).props.onPress());
const off = (label: string) => !!button(label).props.disabled;
const type = (text: string) => {
  const box = input();
  act(() => box.props.onChangeText(text));
};
const done = () => {
  const box = input();
  act(() => box.props.onSubmitEditing());
};
const keyboardShows = () => act(() => came.forEach(h => h()));
const keyboardHides = () => act(() => [...hide].forEach(h => h()));

it('shows the number with px, and − and + change it by 1 up to the limits', () => {
  show(13);
  expect(shown()).toBe('13 px');
  press('Horizontal gap −');
  expect([shown(), off('Horizontal gap −'), off('Horizontal gap +')]).toEqual(['12 px', true, false]);
  press('Horizontal gap +');
  press('Horizontal gap +');
  expect([shown(), sent]).toEqual(['14 px', [12, 13, 14]]);
  show(96);
  expect([off('Horizontal gap −'), off('Horizontal gap +')]).toEqual([false, true]);
});

it('takes a typed number on "done", and the keyboard is the one for numbers', () => {
  show();
  expect(input().props.keyboardType).toBe('number-pad');
  type('37');
  expect([shown(), sent]).toEqual(['37', []]);
  done();
  expect([shown(), sent, boxes()]).toEqual(['37 px', [37], 0]);
});

it('takes it when the field is left, when the keyboard is closed and when the page is left, once each', () => {
  show();
  type('20');
  const box = input();
  act(() => box.props.onBlur());
  expect(boxes()).toBe(0);
  type('30');
  keyboardShows();
  keyboardHides();
  expect(boxes()).toBe(0);
  type('40');
  act(() => tree.unmount());
  expect(sent).toEqual([20, 30, 40]);
});

it('− and + go on from a number that is typed and not yet taken', () => {
  show(48, 0, 600);
  type('137');
  press('Horizontal gap +');
  expect([shown(), sent]).toEqual(['138 px', [138]]);
  type('600');
  press('Horizontal gap +');
  expect(shown()).toBe('600 px');
  type('abc');
  press('Horizontal gap −');
  expect(shown()).toBe('599 px');
});

it('takes what is typed when another control asks for it first', () => {
  show();
  type('33');
  let had = false;
  act(() => {
    had = commitTypedNumber();
  });
  expect([had, sent, shown()]).toEqual([true, [33], '33 px']);
  expect(commitTypedNumber()).toBe(false);
});

it('makes a number beyond a limit the limit, and ignores what is no whole number', () => {
  show(48, 0, 600);
  for (const [text, result] of [['5000', 600], ['0', 0], ['12.5', 0], ['-4', 0], ['abc', 0], ['', 0], [' 7 px', 7]] as const) {
    type(text);
    done();
    expect([text, shown()]).toEqual([text, result + ' px']);
  }
});

it('a gap that differs among the lines shows "Mixed": − and + are off, and a typed number sets all', () => {
  show('mixed');
  expect([shown(), off('Horizontal gap −'), off('Horizontal gap +')]).toEqual(['Mixed', true, true]);
  type('24');
  done();
  expect([shown(), sent]).toEqual(['24 px', [24]]);
});

it('a number typed that is the number shown changes nothing', () => {
  show(48);
  type('48');
  done();
  expect(sent).toEqual([]);
});

// TASK-0164, review finding 7.
it('a field that was only tapped counts for nothing, also when the number changed under it', () => {
  const field = (value: number) => <NumberField name="Horizontal gap" value={value} min={12} max={96} onNumber={n => sent.push(n)} />;
  act(() => {
    tree = TestRenderer.create(field(48));
  });
  const box = input();
  act(() => tree.update(field(30)));
  expect(shown()).toBe('30');
  act(() => box.props.onBlur());
  expect([sent, shown()]).toEqual([[], '30 px']);
  input();
  act(() => tree.update(field(96)));
  press('Horizontal gap −');
  expect(sent).toEqual([95]);
});

// TASK-0213: the number is plain text until it is tapped, so the Supernote has no text box to show in black and white.
it('is plain text until tapped, named and with its value for a screen reader, and a text box with everything selected after', () => {
  show(48);
  const plain = () => fieldNamed(tree.root, 'Horizontal gap')!;
  expect([boxes(), plain().props.accessibilityRole, plain().props.accessibilityValue, plain().props.children]).toEqual([0, 'button', {text: '48 px'}, '48 px']);
  const box = input();
  expect([boxes(), box.props.value, box.props.autoFocus, box.props.selectTextOnFocus, box.props.returnKeyType]).toEqual([1, '48', true, true, 'done']);
});

it('a "keyboard closed" that still comes from the box before does not close a box just opened; a later one does', () => {
  let now = 1000;
  jest.spyOn(Date, 'now').mockImplementation(() => now);
  show(48);
  type('20');
  keyboardHides();
  expect([boxes(), sent]).toEqual([1, []]);
  now += STRAY_HIDE_MS;
  keyboardHides();
  expect([boxes(), sent, shown()]).toEqual([0, [20], '20 px']);
});

it('− or + while typing leaves the box', () => {
  show(48);
  type('20');
  press('Horizontal gap +');
  expect([boxes(), sent, shown()]).toEqual([0, [21], '21 px']);
});
