/**
 * The text fields of the plugin in a test (TASK-0213): each is plain text until it is tapped, and a text box while typed in.
 */
import type {ReactTestInstance} from 'react-test-renderer';

// Loaded at each use: some tests load the modules anew for every run of the plugin.
const native = () => require('react-native') as typeof import('react-native');
const isBox = (n: ReactTestInstance): boolean => (n.type as unknown) === native().TextInput;

/** True for the plain text of a field that nobody types in. */
export const isPlainField = (n: ReactTestInstance): boolean => (n.type as unknown) === native().Text && n.props.accessibilityRole === 'button' && n.props.accessibilityValue !== undefined;

/** The field of this name, as its plain text or its text box; undefined when the page has none. */
export const fieldNamed = (root: ReactTestInstance, name: string): ReactTestInstance | undefined =>
  root.findAll(n => (isBox(n) || isPlainField(n)) && n.props.accessibilityLabel === name)[0];

/** What the field of this name shows. */
export function fieldValue(root: ReactTestInstance, name: string): string {
  const field = fieldNamed(root, name)!;
  return (isBox(field) ? field.props.value : field.props.accessibilityValue.text) as string;
}

/** Taps the field of this name, when it is plain text, and gives its text box. */
export function openField(root: ReactTestInstance, name: string): ReactTestInstance {
  const field = fieldNamed(root, name)!;
  if (!isBox(field)) {
    const {act} = require('react-test-renderer') as typeof import('react-test-renderer');
    act(() => field.props.onPress());
  }
  return fieldNamed(root, name)!;
}
