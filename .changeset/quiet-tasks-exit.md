---
'prosemirror-suggest': patch
'@remirror/react-hooks': patch
---

Calling `useSuggest().addIgnored` for the active suggestion now clears its decoration and reports an exit immediately, without waiting for another keystroke.
