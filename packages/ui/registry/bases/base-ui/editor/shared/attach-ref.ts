import type { Ref } from 'react';

/**
 * A ref callback that gives the element to a component's own setter and then to the ref a host passed, so a part
 * that reads its element still hands it to the host.
 * @param own - the component's own setter, called first
 * @param ref - the host's ref, a callback or an object; absent leaves only `own`
 */
function attachRef<T>(own: (element: T | null) => void, ref: Ref<T> | undefined): (element: T | null) => void {
  return (element) => {
    own(element);
    if (typeof ref === 'function') ref(element);
    else if (ref) ref.current = element;
  };
}

export { attachRef };
