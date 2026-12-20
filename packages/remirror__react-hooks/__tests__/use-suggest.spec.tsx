import { RemirrorTestChain } from 'jest-remirror';
import React, { FC } from 'react';
import { act, DefaultEditor, strictRender } from 'testing/react';
import type { RemirrorManager } from '@remirror/core';
import { getSuggestPluginState } from '@remirror/pm/suggest';
import { createReactManager, Remirror } from '@remirror/react-core';

import { useSuggest, UseSuggestReturn } from '../src/use-suggest';

const result: { current: UseSuggestReturn | undefined } = {
  current: undefined,
};

const HookConsumer = () => {
  result.current = useSuggest({ char: '/', name: 'test' });

  return null;
};

interface Props {
  manager: RemirrorManager<any>;
}

const Wrapper: FC<Props> = ({ manager }) => (
  <Remirror manager={manager} autoFocus={true}>
    <DefaultEditor />
    <HookConsumer />
  </Remirror>
);

test('should update the query for each keypress', () => {
  const editor = RemirrorTestChain.create(createReactManager([]));

  strictRender(<Wrapper manager={editor.manager} />);

  act(() => {
    editor.insertText(' ');
  });

  expect(result.current?.change?.text.full).toBeUndefined();

  act(() => {
    editor.insertText('/');
  });

  expect(result.current?.change?.text.full).toBe('/');

  act(() => {
    editor.insertText('a');
  });

  expect(result.current?.change?.text.full).toBe('/a');

  act(() => {
    editor.insertText('b');
  });

  expect(result.current?.change?.text.full).toBe('/ab');

  act(() => {
    editor.insertText('c');
  });

  expect(result.current?.change?.text.full).toBe('/abc');
});

test('should not break when deleting content', () => {
  const editor = RemirrorTestChain.create(createReactManager([]));
  const { doc, p } = editor.nodes;
  strictRender(<Wrapper manager={editor.manager} />);

  act(() => {
    editor.insertText('/');
  });

  act(() => {
    editor.add(doc(p('')));
  });

  expect(result.current?.change).toBeUndefined();
});

test('addIgnored immediately exits the active match without editing the document', () => {
  const editor = RemirrorTestChain.create(createReactManager([]));
  strictRender(<Wrapper manager={editor.manager} />);
  act(() => {
    editor.insertText('/abc');
  });
  const { view } = editor.manager;
  const before = view.state;
  const change = result.current?.change;
  expect(change?.text.full).toBe('/abc');
  expect(view.dom.querySelector('.suggest-test')).not.toBeNull();
  const target = { from: 1, name: 'test' };
  act(() => {
    result.current?.addIgnored(target);
  });
  expect(result.current?.change).toBeUndefined();
  expect(result.current?.exit).toEqual({ ...change, reason: 'delete' });
  expect(view.dom.querySelector('.suggest-test')).toBeNull();
  expect(view.state).toBe(before);
  const exit = result.current?.exit;
  act(() => {
    editor.insertText('d');
  });
  expect(result.current?.change).toBeUndefined();
  expect(result.current?.exit).toBe(exit);
  act(() => {
    result.current?.removeIgnored(target);
    editor.insertText('e');
  });
  expect(result.current?.change?.text.full).toBe('/abcde');
  expect(result.current?.exit).toBeUndefined();
});

test('ignoring another position leaves the current suggestion active', () => {
  const editor = RemirrorTestChain.create(createReactManager([]));
  strictRender(<Wrapper manager={editor.manager} />);
  act(() => {
    editor.insertText('/old /new');
  });
  expect(result.current?.change?.text.full).toBe('/new');
  const change = result.current?.change;
  act(() => {
    result.current?.addIgnored({ from: 1, name: 'test' });
  });
  expect(result.current?.change).toBe(change);
  expect(result.current?.exit).toBeUndefined();
});

test('ignoreNextExit suppresses only the dismissal event', () => {
  const editor = RemirrorTestChain.create(createReactManager([]));
  strictRender(<Wrapper manager={editor.manager} />);
  act(() => {
    editor.insertText('/abc');
  });
  act(() => {
    result.current?.ignoreNextExit();
    result.current?.addIgnored({ from: 1, name: 'test', specific: true });
  });
  expect(result.current?.change).toBeUndefined();
  expect(result.current?.exit).toBeUndefined();
  act(() => {
    editor.insertText(' /next');
  });
  expect(result.current?.change?.text.full).toBe('/next');
  act(() => {
    editor.insertText(' ');
  });
  expect(result.current?.exit?.text.full).toBe('/next');
});

test('specific ignores respect the suggester name and shared ignores dismiss the active match', () => {
  const editor = RemirrorTestChain.create(createReactManager([]));
  const Other = () => {
    useSuggest({ char: '/', name: 'other', priority: 1 });
    return null;
  };
  strictRender(
    <Remirror manager={editor.manager} autoFocus={true}>
      <DefaultEditor />
      <HookConsumer />
      <Other />
    </Remirror>,
  );
  act(() => {
    editor.insertText('/abc');
  });
  expect(editor.manager.view.dom.querySelector('.suggest-test')).not.toBeNull();
  act(() => {
    result.current?.addIgnored({ from: 1, name: 'other', specific: true });
  });
  expect(result.current?.change?.text.full).toBe('/abc');
  act(() => {
    result.current?.addIgnored({ from: 1, name: 'other' });
  });
  expect(result.current?.change).toBeUndefined();
  expect(result.current?.exit?.text.full).toBe('/abc');
  const exit = result.current?.exit;
  act(() => {
    result.current?.addIgnored({ from: 1, name: 'other' });
  });
  expect(result.current?.exit).toBe(exit);
});

test('addIgnored still records the ignore with an older suggestion plugin', () => {
  const editor = RemirrorTestChain.create(createReactManager([]));
  strictRender(<Wrapper manager={editor.manager} />);
  act(() => {
    editor.insertText('/abc');
  });

  const { view } = editor.manager;
  const before = view.state;
  // Only this editor lacks the optional dismissal method.
  Object.defineProperty(getSuggestPluginState(before), 'dismissIgnored', { value: undefined });

  act(() => {
    result.current?.addIgnored({ from: 1, name: 'test' });
  });
  expect(view.state).toBe(before);
  expect(result.current?.change?.text.full).toBe('/abc');

  act(() => {
    editor.insertText('d');
  });
  expect(result.current?.change).toBeUndefined();
  expect(view.dom.querySelector('.suggest-test')).toBeNull();
  expect(view.state.doc.textContent).toBe('/abcd');
});
