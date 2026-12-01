// Bold and italic: Ctrl+B and Ctrl+I, and Format ▸ Bold and Italic. Each acts on the
// selection, or on the word at the caret, and takes the mark off when all of it has it.
// Typing "**words**" or "*words*" is in editor.js.

import { markPlan, setMark } from '../doc/blocks.js';

export function initEmphasis({ editor, commands }) {
  for (const mark of ['bold', 'italic']) {
    commands.register(
      mark,
      () => {
        const selection = editor.selection();
        const plan = markPlan(editor.blocks, selection, mark);
        editor.change(mark, (draft) => {
          draft.blocks = setMark(draft.blocks, plan.start, plan.end, mark, plan.on);
          draft.selection = { start: selection.start, end: selection.end };
        });
      },
      { enabled: () => Boolean(markPlan(editor.blocks, editor.selection(), mark)) },
    );
  }
}
