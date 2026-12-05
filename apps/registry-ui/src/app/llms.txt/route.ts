import { docsLlms } from '@/lib/source';
import { editorLlmsRoute } from '@/routes/editor-paths';

// Unset, the handler runs on every request; `false` runs it once at build and the worker serves the file.
export const revalidate = false;

/** `index` with its first heading, which fumadocs names `Docs` for every tree, replaced by `title`. */
function titled(index: string, title: string): string {
  return index.replace(/^# .*/, `# ${title}`);
}

/** This app's pages, and a link to the editor zone's own index of its pages. */
export async function GET(): Promise<Response> {
  const web = titled(await docsLlms.index(), 'Web docs');
  return new Response(`${web}\n\n# Editor docs\n\n- [Editor docs](${editorLlmsRoute.build()})`);
}
