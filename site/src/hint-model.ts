/* Caffold v0.36.0 · Apache-2.0 · frontend/action-hints/model.ts
   Site adaptation: extracted automatic codes, keys and geometry; omitted Task-specific policies. */

export const TASK_HINT_ALPHABET = "ASDFGHJKLQWERTYUIOPZXCVBNM";

const RESERVED_AUTOMATIC_PREFIXES = Object.freeze(["N", "M", "P", "T"]);
const AUTOMATIC_HINT_ROOT_ALPHABET = [...TASK_HINT_ALPHABET]
  .filter((key) => !RESERVED_AUTOMATIC_PREFIXES.includes(key))
  .join("");

export function automaticHintCodes(
  count: number,
  reserved: readonly string[] = [],
) {
  if (!Number.isInteger(count) || count < 0) {
    throw new Error("Automatic Hint count must be a non-negative integer.");
  }
  const rootAlphabet = [...AUTOMATIC_HINT_ROOT_ALPHABET]
    .filter((key) => !reserved.includes(key))
    .join("");
  return compactHintCodes(count, rootAlphabet);
}

function compactHintCodes(count: number, rootAlphabet: string): string[] {
  if (count === 0) {
    return [];
  }
  const continuationCapacity = TASK_HINT_ALPHABET.length;
  let maximumDepth = 1;
  let maximumCapacity = rootAlphabet.length;
  while (count > maximumCapacity) {
    maximumDepth += 1;
    maximumCapacity *= continuationCapacity;
  }
  if (maximumDepth === 1) {
    return [...rootAlphabet].slice(0, count);
  }

  const shallowCodes = fixedWidthHintCodes(rootAlphabet, maximumDepth - 1);
  const additionalLeaves = count - shallowCodes.length;
  // Replacing one shallow leaf with every continuation adds up to one less
  // than the continuation capacity. Expand as few tail leaves as possible.
  const expandedCount = Math.ceil(
    additionalLeaves / (continuationCapacity - 1),
  );
  const retainedCount = shallowCodes.length - expandedCount;
  const codes = shallowCodes.slice(0, retainedCount);
  const expandedCodes = shallowCodes.slice(retainedCount);
  let childrenNeeded = count - retainedCount;

  for (let index = 0; index < expandedCodes.length; index += 1) {
    const remainingParents = expandedCodes.length - index - 1;
    const childCount = Math.min(
      continuationCapacity,
      childrenNeeded - remainingParents * 2,
    );
    const parent = expandedCodes[index] as string;
    for (const key of TASK_HINT_ALPHABET.slice(0, childCount)) {
      codes.push(`${parent}${key}`);
    }
    childrenNeeded -= childCount;
  }
  return codes;
}

function fixedWidthHintCodes(rootAlphabet: string, width: number) {
  let codes = [...rootAlphabet];
  for (let depth = 1; depth < width; depth += 1) {
    codes = codes.flatMap((prefix) =>
      [...TASK_HINT_ALPHABET].map((key) => `${prefix}${key}`),
    );
  }
  return codes;
}

export function normalizeActionHintKey(
  event: Partial<
    Pick<
      KeyboardEvent,
      | "isComposing"
      | "repeat"
      | "ctrlKey"
      | "altKey"
      | "metaKey"
      | "key"
      | "code"
    >
  > | null,
  {
    compositionActive = false,
    allowRepeat = false,
  }: { compositionActive?: boolean; allowRepeat?: boolean } = {},
) {
  if (
    compositionActive ||
    event?.isComposing ||
    (!allowRepeat && event?.repeat) ||
    event?.ctrlKey ||
    event?.altKey ||
    event?.metaKey
  ) {
    return "";
  }
  const key = `${event?.key ?? ""}`;
  if (/^[a-z]$/i.test(key)) {
    return key.toUpperCase();
  }
  const code = `${event?.code ?? ""}`;
  return /^Key[A-Z]$/.test(code) ? code.slice(3) : "";
}

export interface HintProgress {
  buffer: string;
  matches: string[];
  exact: string;
  status: "idle" | "partial" | "exact" | "no-match";
}

export function advanceHintBuffer(
  buffer: unknown,
  key: string,
  codes: Iterable<string>,
): HintProgress {
  const previous = `${buffer ?? ""}`;
  const availableCodes = [...codes];
  const next =
    key === "Backspace"
      ? previous.slice(0, -1)
      : /^[A-Z]$/.test(key)
        ? `${previous}${key}`
        : previous;
  const matches = availableCodes.filter((code) => code.startsWith(next));
  const exact = matches.find((code) => code === next) ?? "";
  return {
    buffer: next,
    matches,
    exact,
    status:
      next && matches.length === 0
        ? "no-match"
        : exact
          ? "exact"
          : next
            ? "partial"
            : "idle",
  };
}

export function isEditableElement(element: Element | null | undefined) {
  if (!element || typeof element.matches !== "function") {
    return false;
  }
  return element.matches(
    "input:not([type='button']):not([type='submit']):not([type='reset']), textarea, select, [contenteditable]:not([contenteditable='false'])",
  );
}

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

// Anything that carries the four edges, such as a `DOMRect`.
export type RectLike =
  | Partial<Record<"left" | "top" | "right" | "bottom", unknown>>
  | null
  | undefined;

export function normalizeRect(rect: RectLike): Rect | null {
  const left = Number(rect?.left);
  const top = Number(rect?.top);
  const right = Number(rect?.right);
  const bottom = Number(rect?.bottom);
  if (
    ![left, top, right, bottom].every(Number.isFinite) ||
    right <= left ||
    bottom <= top
  ) {
    return null;
  }
  return {
    left,
    top,
    right,
    bottom,
    width: right - left,
    height: bottom - top,
  };
}

export function intersectRects(rects: RectLike[]) {
  const normalized = rects.map(normalizeRect);
  if (!normalized.every((rect) => rect !== null) || normalized.length === 0) {
    return null;
  }
  return normalizeRect({
    left: Math.max(...normalized.map((rect) => rect.left)),
    top: Math.max(...normalized.map((rect) => rect.top)),
    right: Math.min(...normalized.map((rect) => rect.right)),
    bottom: Math.min(...normalized.map((rect) => rect.bottom)),
  });
}

export function visibleTargetRect(
  anchorRect: RectLike,
  clipRects: RectLike[],
  viewportRect: RectLike,
  occlusionRects: RectLike[] = [],
) {
  const anchor = normalizeRect(anchorRect);
  if (!anchor) {
    return null;
  }
  const visible = intersectRects([anchor, ...clipRects, viewportRect]);
  if (!visible) {
    return null;
  }
  if (occlusionRects.some((rect) => intersectRects([visible, rect]))) {
    return null;
  }
  const centerX = anchor.left + anchor.width / 2;
  const centerY = anchor.top + anchor.height / 2;
  return centerX >= visible.left &&
    centerX <= visible.right &&
    centerY >= visible.top &&
    centerY <= visible.bottom
    ? visible
    : null;
}

export function clampBadgePosition(
  position: { left?: unknown; top?: unknown } | null | undefined,
  badgeSize: { width?: unknown; height?: unknown } | null | undefined,
  viewportRect: RectLike,
  margin = 4,
) {
  const viewport = normalizeRect(viewportRect);
  if (!viewport) {
    return {
      left: Number(position?.left) || 0,
      top: Number(position?.top) || 0,
    };
  }
  const width = Math.max(0, Number(badgeSize?.width) || 0);
  const height = Math.max(0, Number(badgeSize?.height) || 0);
  const minimumLeft = viewport.left + margin;
  const minimumTop = viewport.top + margin;
  const maximumLeft = Math.max(minimumLeft, viewport.right - width - margin);
  const maximumTop = Math.max(minimumTop, viewport.bottom - height - margin);
  return {
    left: clamp(Number(position?.left) || 0, minimumLeft, maximumLeft),
    top: clamp(Number(position?.top) || 0, minimumTop, maximumTop),
  };
}

export function sortByVisualOrder<Target extends { visibleRect: Rect }>(
  targets: Target[],
  rightToLeft = false,
) {
  return targets
    .map((target, index) => ({ target, index }))
    .sort((left, right) => {
      const vertical =
        left.target.visibleRect.top - right.target.visibleRect.top;
      if (Math.abs(vertical) > 0.5) {
        return vertical;
      }
      const horizontal =
        left.target.visibleRect.left - right.target.visibleRect.left;
      return Math.abs(horizontal) > 0.5
        ? horizontal * (rightToLeft ? -1 : 1)
        : left.index - right.index;
    })
    .map(({ target }) => target);
}

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value));
}
