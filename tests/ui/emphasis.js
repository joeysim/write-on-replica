// Bold and italic: the shortcuts, the Format menu, typing Markdown, and copy and paste.
const { editor, ui } = window.writeOn;
ui.set({ read: false });
await document.fonts.ready;
const { isTidy } = await import('./src/editor/dom.js');

const html = () => editor.getState().html;
const menu = async (...path) => (await t.call('test.menu', { path })).items;
const pick = async (...path) => (await t.call('test.pick', { path })).picked;
const titles = (items) => items.filter((item) => !item.alternate).map((item) => (item.separator ? '-' : item.key ? `${item.title} ${item.key}` : item.title));
const load = (h) => {
  editor.setState({ html: h, groups: {}, overflow: '' });
  editor.focus();
};
const tidy = (when) => t.assert([...editor.root.children].every(isTidy), `${when}: every paragraph is as rendering left it`);

// --- the shortcuts, on the word at the caret ------------------------------------------------------

load('<p>One plain word here.</p>');
editor.select({ block: 0, offset: 6 });
await t.settle();
await t.key('b', { ctrl: true });
t.equal(html(), '<p>One <strong>plain</strong> word here.</p>', 'Ctrl+B makes the word at the caret bold');
await t.key('b', { ctrl: true });
t.equal(html(), '<p>One plain word here.</p>', 'and again makes it plain');
await t.key('i', { ctrl: true });
t.equal(html(), '<p>One <em>plain</em> word here.</p>', 'Ctrl+I makes it italic');
t.equal(editor.selection()?.start, { block: 0, offset: 6 }, 'the caret stays where it was');
const style = getComputedStyle(editor.root.querySelector('em'));
t.equal([style.fontStyle, style.fontFamily.includes('IBM Plex Mono')], ['italic', true], 'italic shows in Plex Mono');
t.assert([...document.fonts].some((f) => f.style === 'italic' && f.status === 'loaded'), 'with its own italic face');
tidy('after the shortcuts');

// --- the Format menu, and Command+B --------------------------------------------------------------

t.equal(titles(await menu()), ['Write On', 'File', 'Edit', 'Format', 'View', 'Tools', 'Window', 'Help'], 'Format comes after Edit');
t.equal(titles(await menu('Format')), ['Bold ⌘B', 'Italic ⌘I'], 'with Bold and Italic');
editor.select({ block: 0, offset: 10 }, { block: 0, offset: 14 });
await t.settle();
await pick('Format', 'Bold');
await t.until(() => html().includes('<strong>word</strong>'), 1500, 'Format ▸ Bold to make the selection bold');
await t.key('b', { meta: true });
t.equal(html(), '<p>One <em>plain</em> word here.</p>', 'Command+B takes it off again, once');
await t.key('i', { meta: true });
t.equal(html(), '<p>One <em>plain</em> <em>word</em> here.</p>', 'Command+I makes it italic');

// --- typing Markdown ----------------------------------------------------------------------------------

load('<p><br></p>');
editor.select({ block: 0, offset: 0 });
await t.type('say **hi**');
t.equal(html(), '<p>say <strong>hi</strong></p>', 'typing **hi** makes "hi" bold, asterisks gone');
t.equal(editor.selection()?.start, { block: 0, offset: 6 }, 'with the caret after it');
await t.type(' there');
t.equal(html(), '<p>say <strong>hi</strong> there</p>', 'what comes after is plain');
await t.type(' *so* 5 * 3 *');
t.equal(html(), '<p>say <strong>hi</strong> there <em>so</em> 5 * 3 *</p>', '*so* is italic, and asterisks between spaces stay');
tidy('after typing');
await t.key('z', { meta: true });
t.equal(editor.getState().html.startsWith('<p>say <strong>hi</strong> there'), true, 'undo works through it');
load('<p><br></p>');
editor.select({ block: 0, offset: 0 });
await t.type('a **b**');
await t.key('z', { meta: true });
t.equal(html(), '<p>a **b**</p>', 'one undo takes back the change to bold, and leaves what was typed');

// --- copy and paste -------------------------------------------------------------------------------------

load('<p>Copy <strong>this</strong> <em>bit</em> please.</p><p>Here: </p>');
editor.select({ block: 0, offset: 5 }, { block: 0, offset: 13 });
await t.settle();
const data = new DataTransfer();
editor.root.dispatchEvent(new ClipboardEvent('copy', { clipboardData: data, bubbles: true, cancelable: true }));
t.equal(data.getData('text/plain'), 'this bit', 'a copy gives other apps plain text');
editor.select({ block: 1, offset: 6 });
editor.root.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
await t.settle();
t.equal(editor.getState().html, '<p>Copy <strong>this</strong> <em>bit</em> please.</p><p>Here: <strong>this</strong> <em>bit</em></p>', 'pasted in Write On, it is still bold and italic');

// Through the app's own pasteboard: Edit ▸ Copy and Paste, which Command+C and V choose. (A
// scripted run is never in front, so a scripted key does not reach the menu's first responder.)
load('<p><strong>Real</strong> keys</p><p>To: </p>');
editor.select({ block: 0, offset: 0 }, { block: 0, offset: 4 });
await t.settle();
await pick('Edit', 'Copy');
await t.settle();
editor.select({ block: 1, offset: 4 });
await t.settle();
await pick('Edit', 'Paste');
await t.until(() => html().includes('<p>To: <strong>Real</strong></p>'), 1500, 'Edit ▸ Copy and Paste to keep bold');

// From another app, only the text comes.
load('<p>To: </p>');
editor.select({ block: 0, offset: 4 });
const other = new DataTransfer();
other.setData('text/plain', 'Bold?');
other.setData('text/html', '<b>Bold?</b>');
editor.root.dispatchEvent(new ClipboardEvent('paste', { clipboardData: other, bubbles: true, cancelable: true }));
await t.settle();
t.equal(html(), '<p>To: Bold?</p>', 'a paste from another app is plain text, as before');
const forged = new DataTransfer();
forged.setData('text/plain', 'plain');
forged.setData('application/x-write-on', '{"lines":[[{"text":"x","vid":"aaaaaa1"}]]}');
editor.root.dispatchEvent(new ClipboardEvent('paste', { clipboardData: forged, bubbles: true, cancelable: true }));
await t.settle();
t.equal(html(), '<p>To: Bold?plain</p>', 'and runs that are not what Write On writes are not taken');

// --- dragging inside the page -----------------------------------------------------------------------

load('<p><strong>Move</strong> me <em>here</em> please.</p>');
editor.select({ block: 0, offset: 0 }, { block: 0, offset: 5 });
await t.settle();
const drag = new DataTransfer();
const send = (type, target, x = 0, y = 0) => target.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, dataTransfer: drag }));
send('dragstart', editor.root);
drag.setData('text/plain', 'Move ');
const spot = t.rangeOfText('please').getClientRects()[0];
const [dx, dy] = [spot.left + 1, spot.top + spot.height / 2];
send('dragover', document.elementFromPoint(dx, dy), dx, dy);
send('drop', document.elementFromPoint(dx, dy), dx, dy);
send('dragend', editor.root);
await t.settle();
t.equal(html(), '<p>me <em>here</em> <strong>Move</strong> please.</p>', 'a bold word dragged to another place stays bold');
