import type { VariableDeclaration } from '@zeroxsolutions/editor-core/profiles/index';

/** The text a variable reads as: its declaration's label, or its name when it has none. */
export function variableLabel(declaration: VariableDeclaration): string {
  return declaration.label || declaration.name;
}

/** Whether `query` finds `declaration`: a case-insensitive match on its label or its name. */
export function matchesVariable(declaration: VariableDeclaration, query: string): boolean {
  const needle = query.trim().toLowerCase();
  return variableLabel(declaration).toLowerCase().includes(needle) || declaration.name.toLowerCase().includes(needle);
}
