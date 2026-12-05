import type { ProblemKind, ProfileProblem } from '@zeroxsolutions/editor-core/profiles/index';
import { DEFAULT_PROFILE_MESSAGES, type ProfileEditorMessages } from '../profiles/messages';
import type { HostProfileWords, HostUploadWords, JSONObject, JSONValue } from './protocol';

/** Every problem a profile reports, which a host words before its words cross to the content. */
const PROBLEM_KINDS = Object.keys({
  'variable-undeclared': true,
  'href-invalid': true,
  'link-invalid': true,
  'required-variable-not-printed': true,
  'markup-malformed': true,
  'block-not-allowed': true,
  'unknown-block-type': true,
  'block-nested-too-deep': true,
  'lanes-mismatch': true,
  'lanes-count': true,
  'content-invalid': true,
  'attributes-invalid': true,
  'text-empty': true,
  'text-too-long': true,
  'list-too-long': true,
  'table-too-large': true,
  'too-many-blocks': true,
  'sms-segment-exceeded': true,
  'sms-placeholder-malformed': true,
  'block-not-carried': true,
} satisfies Record<ProblemKind, true>) as ProblemKind[];

/** The mark a host's worded problem holds where the variable's name goes. */
const NAME_MARK = '{name}';

/** `value` with each function dropped: the strings, and the records of them, that JSON carries. */
function stringsOf(value: object): JSONObject {
  const strings: JSONObject = {};
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry === 'string') strings[key] = entry;
    else if (typeof entry === 'object' && entry !== null && !Array.isArray(entry)) strings[key] = stringsOf(entry);
  }
  return strings;
}

/**
 * A host's `messages` as they cross to the content: every word that is a string, each problem worded with no
 * variable and with `{name}` where the variable's name goes, and an image address's refusal. A host's `problem` that
 * changes the name it is given, rather than placing it, shows the mark changed. The words that take a value, such as
 * `itemRow`, stay the English in the content.
 */
export function hostProfileWordsOf(messages: ProfileEditorMessages, uploads?: HostUploadWords): HostProfileWords {
  const problems: Record<string, { plain: string; named: string }> = {};
  for (const kind of PROBLEM_KINDS) {
    problems[kind] = {
      plain: messages.problem({ kind, block: null }),
      named: messages.problem({ kind, block: null, name: NAME_MARK }),
    };
  }
  return {
    strings: stringsOf(messages),
    problems,
    imageInvalid: { secure: messages.imageInvalid(true), open: messages.imageInvalid(false) },
    ...(uploads ? { uploads } : {}),
  };
}

/** `given`'s strings over `base`'s, where `base` holds a string or a record of them at the same name. */
function mergeStrings<T>(base: T, given: JSONValue | undefined): T {
  if (typeof base === 'string') return (typeof given === 'string' ? given : base) as T;
  if (
    typeof base !== 'object' ||
    base === null ||
    typeof given !== 'object' ||
    given === null ||
    Array.isArray(given)
  ) {
    return base;
  }
  const merged: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [key, entry] of Object.entries(base)) {
    if (typeof entry !== 'function') merged[key] = mergeStrings(entry, (given as JSONObject)[key]);
  }
  return merged as T;
}

/**
 * The content's messages from the words a host sent: its strings over the English, its problems and an image
 * address's refusal. The other words that take a value stay the English, and the content words its uploads from
 * `words.uploads` apart, as a pasted file's status needs the editor.
 */
export function profileMessagesOfHost(words: HostProfileWords | undefined): ProfileEditorMessages {
  if (words === undefined) return DEFAULT_PROFILE_MESSAGES;
  const merged = mergeStrings(DEFAULT_PROFILE_MESSAGES, words.strings);
  return {
    ...merged,
    problem: (problem: ProfileProblem) => {
      const worded = words.problems[problem.kind];
      if (worded === undefined) return DEFAULT_PROFILE_MESSAGES.problem(problem);
      return problem.name === undefined ? worded.plain : worded.named.split(NAME_MARK).join(problem.name);
    },
    imageInvalid: (secure) => (secure ? words.imageInvalid.secure : words.imageInvalid.open),
  };
}
