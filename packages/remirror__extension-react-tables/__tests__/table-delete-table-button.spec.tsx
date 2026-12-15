import { jest } from '@jest/globals';
import React from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { defaultAbsolutePosition } from '@remirror/extension-positioner';

import { TableDeleteInnerButton } from '../src/components/table-delete-table-button';

test('gives the icon-only table delete button an accessible name', () => {
  const onAction = jest.fn();
  const container = document.createElement('div');
  const root = createRoot(container);

  try {
    flushSync(() => {
      root.render(
        <TableDeleteInnerButton
          position={{
            ...defaultAbsolutePosition,
            active: false,
            data: {},
            key: 'delete-table',
            ref: undefined,
          }}
          onClick={onAction}
          onMouseDown={onAction}
          onMouseEnter={onAction}
          onMouseLeave={onAction}
        />,
      );
    });

    expect(container.querySelector('button')).toHaveAccessibleName('Remove table');
  } finally {
    root.unmount();
  }
});
