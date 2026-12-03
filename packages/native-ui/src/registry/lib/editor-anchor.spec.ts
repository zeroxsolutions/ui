import { anchorOf } from './editor-anchor';

describe('anchorOf', () => {
  it("offsets a request's rect by the content's layout", () => {
    const word = { x: 12, y: 40, width: 30, height: 18 };
    const content = { x: 16, y: 220, width: 343, height: 400 };

    expect(anchorOf(word, content)).toEqual({ x: 28, y: 260, width: 30, height: 18 });
  });
});
