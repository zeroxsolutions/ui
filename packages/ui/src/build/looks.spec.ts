import { describe, expect, it } from 'vitest';

import { drawnBy, lookOf, looksOutsideSlots } from './looks';

describe('a look', () => {
  it.each([
    ['border', ['border', 'border-b', 'border-dashed', 'border-border', 'outline-2', 'hover:border', 'divide-y']],
    ['radius', ['rounded-md', 'rounded-[4px]', 'rounded-t-lg', '*:rounded-sm']],
    ['shadow', ['shadow', 'shadow-md', 'inset-shadow-xs', 'drop-shadow-md']],
    ['ring', ['ring-1', 'ring-ring', 'focus-visible:inset-ring-2']],
    ['backdrop', ['backdrop-blur-sm', 'blur-sm']],
    ['fill', ['bg-muted', 'hover:bg-muted', 'bg-muted/50', 'bg-(--x)', 'from-current', '[&_a]:bg-card']],
    ['faded colour', ['text-foreground/80', 'placeholder:text-current/60', 'stroke-border/50']],
    ['opacity', ['opacity-50', 'data-disabled:opacity-50']],
    ['type size', ['text-xs', 'text-sm/relaxed', 'text-[13px]', 'md:text-2xl']],
    ['weight', ['font-medium', 'font-semibold!']],
    ['leading', ['leading-none', 'leading-6']],
    ['tracking', ['tracking-tight']],
    ['colour', ['text-muted-foreground', 'hover:text-primary', 'fill-primary', 'text-(--x)']],
    ['underline offset', ['underline-offset-4']],
    ['margin', ['my-3', '-ms-6', 'mt-1', 'first:mt-0.5', 'm-[3px]', 'mbs-2', '-mbe-1']],
    ['padding', ['p-2', 'ps-[calc(var(--a)*2)]', 'py-0.5', 'sm:px-4']],
    ['gap', ['gap-2', 'gap-x-1.5', 'space-y-2']],
    ['size', ['h-8', 'w-px', 'w-1', 'size-4', 'min-h-28', 'max-w-lg', 'max-w-80', 'h-(--h)', 'w-[3px]', 'max-w-2xl']],
    ['inset', ['-start-3', 'top-1', 'inset-x-2', 'right-[3px]', '-inset-px']],
  ])('is %s in each utility that draws it', (kind, names) => {
    expect(names.filter((name) => lookOf(name) !== kind)).toEqual([]);
  });

  it.each([
    'border-0 rounded-none shadow-none ring-0 bg-transparent opacity-0 opacity-100 p-0 gap-0',
    'flex grid w-full h-full size-full max-w-full min-w-0 min-h-0 h-auto w-fit h-dvh max-w-none w-1/2',
    'inset-0 top-0 start-full left-1/2 top-auto inset-y-0',
    'text-center text-balance font-mono truncate text-inherit text-current text-ellipsis fill-none underline',
    'mbs-0 mbe-auto m-0 mx-auto -mt-0 order-1 z-10 transition-all duration-200 cn-card bg-clip-padding',
  ])('is none of %s', (names) => {
    expect(names.split(' ').filter((name) => lookOf(name) !== undefined)).toEqual([]);
  });

  it('is what an inline style draws, and not what it only places', () => {
    const drawn = [
      'paddingInlineStart',
      'borderRadius',
      'boxShadow',
      'backgroundColor',
      'opacity',
      'fontSize',
      'gap',
      'marginTop',
      'color',
    ];
    expect(drawn.filter((property) => lookOf(`style:${property}`) === undefined)).toEqual([]);
    const placed = ['display', 'transform', 'zIndex', 'overflow'];
    expect(placed.filter((property) => lookOf(`style:${property}`) !== undefined)).toEqual([]);
  });
});

describe('the looks a source draws outside a slot', () => {
  it.each([
    ['a class', '<div className="flex p-2" />', ['<div> p-2']],
    ['another class of an element', '<A bodyClassName="p-2" />', ['<A> p-2']],
    ['a class merge', "<div className={cn('flex', on && 'p-2', off ? 'gap-1' : 'h-8')} />", ['p-2', 'gap-1', 'h-8']],
    [
      'an object a class merge takes',
      "<div className={cn('flex', { 'p-2': on, rounded: off })} />",
      ['p-2', 'rounded'],
    ],
    ['a template', '<div className={`flex p-2 ${on ? "gap-1" : ""}`} />', ['p-2', 'gap-1']],
    ['a recipe', "const a = cva('p-2', { variants: { size: { sm: 'gap-1' } } })", ['<cva> p-2', '<cva> gap-1']],
    ['a recipe in a template', 'const a = cva(`p-2 ${b}`, { variants: { s: { a: `gap-1` } } })', ['p-2', 'gap-1']],
    ['a constant', "const a = 'p-2'; const A = () => <div className={cn(a, 'flex')} />", ['p-2']],
    ['a constant of a class merge', "const a = cn('flex', 'p-2'); const A = () => <div className={a} />", ['p-2']],
    [
      'a constant inside its component',
      "function A() { const a = on ? 'p-2' : 'h-8'; return <b className={a} /> }",
      ['p-2', 'h-8'],
    ],
    ['a map', "const M = { a: 'p-2', b: 'gap-1' }; const A = () => <div className={M[kind]} />", ['p-2', 'gap-1']],
    ['a property of a map', "const M = { a: 'p-2' } as const; const A = () => <div className={cn(M.a)} />", ['p-2']],
    [
      'a function',
      "function f(on) { return on ? 'p-2' : 'gap-1' } const A = () => <div className={f(on)} />",
      ['p-2', 'gap-1'],
    ],
    ['a function of an expression', "const f = () => 'p-2'; const A = () => <div className={f()} />", ['p-2']],
    [
      'an array that is joined',
      "<div className={['p-2', on && 'gap-1'].filter(Boolean).join(' ')} />",
      ['p-2', 'gap-1'],
    ],
    [
      'a variable set later',
      "function A() { let a = ''; if (on) a = 'p-2'; a += ' gap-1'; return <b className={a} /> }",
      ['p-2', 'gap-1'],
    ],
    ['a default of a parameter', "const f = (a = 'p-2') => cn(a); const A = () => <b className={f()} />", ['p-2']],
    [
      'a default of a prop',
      "function A({ className = 'p-2' }) { return <b className={cn('flex', className)} /> }",
      ['p-2'],
    ],
    ['a property called className', "useRender({ props: { className: cn('p-2') } })", ['<className> p-2']],
    ['a class a script writes', "element.className = 'p-2'", ['<className> p-2']],
    ['a class merge on its own', "export const a = (x) => merge(cn('p-2', x))", ['<cn> p-2']],
    ['a style', '<div style={{ paddingInlineStart: `calc(${a} * 2)`, ...style }} />', ['style:paddingInlineStart']],
    ['a style of a constant', 'const s = { opacity: 0.5 }; const A = () => <div style={s} />', ['style:opacity']],
    ['a style of a condition', '<div style={on ? { gap: 4 } : undefined} />', ['style:gap']],
    ['a style of a function', '<A style={(state) => [{ paddingStart: 4 }, style(state)]} />', ['style:paddingStart']],
    [
      'a style of a sheet',
      'const S = make({ a: { borderWidth: 1 } }); const A = () => <B style={S.a} />',
      ['style:borderWidth'],
    ],
    ['a constant width in a style', '<div style={{ width: 24, top: 4 }} />', ['style:width', 'style:top']],
  ])('are those of %s', (_, text, looks) => {
    const found = looksOutsideSlots(text);
    expect(looks.filter((look) => !found.some((entry) => entry.endsWith(look)))).toEqual([]);
    expect(found).toHaveLength(looks.length);
  });

  it('are none of what a script measures, clears or places', () => {
    expect(looksOutsideSlots('<div style={{ width, top: box.top, height: 0, opacity: 0, left: "50%" }} />')).toEqual(
      [],
    );
  });

  it('are counted as often as they are written', () => {
    const text = '<><div className="p-2" /><div className="p-2" /></>';
    expect(looksOutsideSlots(text)).toEqual(['<div> p-2', '<div> p-2']);
  });

  it('come from a source that names itself', () => {
    expect(looksOutsideSlots("const a = () => cn('p-2', a()); const A = () => <div className={a()} />")).toEqual([
      '<div> p-2',
    ]);
  });

  it('are those of the elements asked for', () => {
    const text = '<><div className="cn-a p-2" /><p className="gap-1" /></>';
    expect(looksOutsideSlots(text, ({ names }) => names.includes('cn-a'))).toEqual(['<div> p-2']);
    expect(drawnBy(text).map(({ element }) => element)).toEqual(['div', 'p']);
  });
});
