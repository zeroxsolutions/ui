import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { userEvent } from 'vitest/browser';
import type { IEditor } from '@zeroxsolutions/editor-core/document/core/index';
import { smsProfile, toSmsText, type VariableDeclaration } from '@zeroxsolutions/editor-core/profiles/index';
import '../../../../../test/nova-style.css';
import '../styles.css';
import { caretAfter, mountEmail, mountSms } from '../../../../../test/chrome-host.testing';
import { SmsEditor } from '../profiles/sms/sms-editor';
import type { ChromeSource } from './chrome-source';
import { createContentBridge, type ContentBridge, type ContentSnapshot } from './content-bridge';
import type { ChromeRequest } from './protocol';

const DECLARATIONS: VariableDeclaration[] = [
  { name: 'first_name', label: 'First name', type: 'string' },
  { name: 'code', label: 'Code', type: 'string' },
  { name: 'link', type: 'url' },
];

/** An SMS whose profile declares `DECLARATIONS`, asking a host for its chrome, with a bridge whose frames the spec runs. */
async function mountBridgedSms(): Promise<{
  editor: IEditor;
  bridge: ContentBridge;
  requests: ChromeRequest[];
  /** Runs the frames the bridge asked for, and answers the snapshot it last sent. */
  frame(): ContentSnapshot;
}> {
  const requests: ChromeRequest[] = [];
  let ready: IEditor | null = null;
  let handed: ChromeSource | null = null;
  await render(
    <div className="style-nova p-12">
      <SmsEditor
        chrome="host"
        profile={smsProfile({ variables: DECLARATIONS })}
        value="Hello"
        label="Body"
        onChromeRequest={(request) => requests.push(request)}
        onChromeSource={(given) => (handed = given)}
        onReady={(editor) => (ready = editor)}
      />
    </div>,
  );
  const [editor, source] = await vi.waitFor(() => {
    if (!ready || !handed) throw new Error('the editor is not ready');
    return [ready, handed] as const;
  });
  const held: (() => void)[] = [];
  const emitted: ContentSnapshot[] = [];
  const bridge = createContentBridge(editor, {
    source,
    emit: (snapshot) => emitted.push(snapshot),
    frame: (callback) => held.push(callback),
  });
  const frame = () => {
    for (const callback of held.splice(0)) callback();
    return emitted.at(-1)!;
  };
  return { editor, bridge, requests, frame };
}

const namesOf = (snapshot: ContentSnapshot): string[] => snapshot.variables.map(({ name }) => name);

describe('an editor whose chrome a host draws', () => {
  it.each([
    ['sms', mountSms],
    ['email', mountEmail.bind(null, 'host')],
  ])('asks the host for the variable menu with the typed query, in the %s editor', async (_, mount) => {
    const { requests } = await mount();
    await caretAfter('Hello');

    // `{{` types one `{` through userEvent.
    await userEvent.keyboard(' {{{{fi');
    await vi.waitFor(() => expect(requests.at(-1)).toMatchObject({ type: 'variable', query: 'fi' }));
    await userEvent.keyboard('{Escape}');

    await vi.waitFor(() => expect(requests.at(-1)).toEqual({ type: 'variable-closed' }));
    expect(
      requests.map((request) => (request.type === 'variable' ? `variable '${request.query}'` : request.type)),
    ).toEqual(["variable ''", "variable 'f'", "variable 'fi'", 'variable-closed']);
    for (const request of requests) {
      if (request.type === 'variable') expect(request.rect).toEqual(expect.objectContaining({ x: expect.any(Number) }));
    }
  });

  it('lists the declared variables only while a variable menu is open, filtered by the typed query', async () => {
    const { bridge, frame } = await mountBridgedSms();
    expect(namesOf(frame())).toEqual([]);
    await caretAfter('Hello');

    await userEvent.keyboard(' {{{{fi');
    await vi.waitFor(() => expect(namesOf(frame())).toEqual(['first_name']));
    await userEvent.keyboard('{Escape}');
    await vi.waitFor(() => expect(namesOf(frame())).toEqual([]));

    expect(bridge.run({ name: 'setVariablePanel', args: { open: true } })).toBe(true);
    expect(namesOf(frame())).toEqual(['first_name', 'code', 'link']);
    expect(bridge.run({ name: 'setVariablePanel', args: { open: false } })).toBe(true);
    expect(namesOf(frame())).toEqual([]);
  });

  it("reports the SMS's body as the editor reports it", async () => {
    const { frame } = await mountBridgedSms();
    expect(frame().body).toBe('Hello');
    await caretAfter('Hello');

    await userEvent.keyboard(' there');

    await vi.waitFor(() => expect(frame().body).toBe('Hello there'));
  });

  it('inserts the declared variable the host picks in place of the typed query', async () => {
    const { editor, bridge } = await mountBridgedSms();
    await caretAfter('Hello');
    await userEvent.keyboard(' {{{{co');
    await vi.waitFor(() => expect(toSmsText(editor.getJSON())).toBe('Hello {{co'));

    expect(bridge.run({ name: 'insertVariable', args: { name: 'code' } })).toBe(true);

    expect(toSmsText(editor.getJSON())).toBe('Hello {{code}}');
  });

  it("undoes the host's variable and its typed query together, in one step", async () => {
    const { editor, bridge } = await mountBridgedSms();
    await caretAfter('Hello');
    await userEvent.keyboard(' {{{{co');
    await vi.waitFor(() => expect(toSmsText(editor.getJSON())).toBe('Hello {{co'));
    // The pause between the typing and the pick, after which the history starts a new step.
    vi.setSystemTime(Date.now() + 60_000);
    try {
      bridge.run({ name: 'insertVariable', args: { name: 'code' } });
      expect(editor.run('undo')).toBe(true);
    } finally {
      vi.useRealTimers();
    }

    expect(toSmsText(editor.getJSON())).toBe('Hello {{co');
  });

  // A name of another type, or none, the variable's own command refuses as well; its spec holds those.
  it.each([
    ['a name the profile does not declare', { name: 'coupon' }],
    ['arguments of its own beside the name', { name: 'code', at: 1 }],
  ])('refuses to insert a variable given %s', async (_, args) => {
    const { editor, bridge } = await mountBridgedSms();
    await caretAfter('Hello');

    expect(bridge.run({ name: 'insertVariable', args })).toBe(false);

    expect(toSmsText(editor.getJSON())).toBe('Hello');
  });

  it.each([
    ['whether it is open as no boolean', { open: 'no' }],
    ['arguments of its own beside whether it is open', { open: false, query: '' }],
  ])('leaves the open variable menu open given %s', async (_, args) => {
    const { bridge, frame } = await mountBridgedSms();
    expect(bridge.run({ name: 'setVariablePanel', args: { open: true } })).toBe(true);

    expect(bridge.run({ name: 'setVariablePanel', args })).toBe(false);

    expect(namesOf(frame())).toEqual(['first_name', 'code', 'link']);
  });
});
