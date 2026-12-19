import { activePanel, scrollKey, stopScroll } from "./scroll.js";
import {
  advanceHintBuffer, automaticHintCodes, clampBadgePosition, isEditableElement,
  normalizeActionHintKey, sortByVisualOrder, visibleTargetRect,
} from "./hint-model.js";

const dialog = document.querySelector<HTMLDialogElement>(".action-hint-dialog")!;
let composing: EventTarget | null = null;
let buffer = "";
let targets = new Map<string, HTMLElement>();
let scrollAtOpen = new Map<Element, number>();

function dismiss() {
  if (!dialog.open) return;
  dialog.close();
  dialog.replaceChildren();
  targets.clear();
  scrollAtOpen.clear();
  buffer = "";
}

function activate(control: HTMLElement) {
  dismiss();
  control.focus({ preventScroll: true });
  if (!isEditableElement(control)) control.click();
}

function show() {
  const scope = activePanel() ?? document.querySelector("caffold-site")!;
  const viewport = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
  const visible = [];
  for (const control of scope.querySelectorAll<HTMLElement>("[data-hint]")) {
    if (control.matches(":disabled") || !control.checkVisibility()) continue;
    const box = (control.querySelector(".play-pill") ?? control).getBoundingClientRect();
    const rect = visibleTargetRect(box, [], viewport);
    if (!rect || !control.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2))) continue;
    visible.push({ control, visibleRect: rect });
  }
  if (!visible.length) return;
  const codes = automaticHintCodes(visible.length);
  const rtl = document.dir === "rtl";
  sortByVisualOrder(visible, rtl).forEach(({ control, visibleRect }, i) => {
    const code = codes[i];
    targets.set(code, control);
    const badge = document.createElement("button");
    badge.className = "action-hint-badge";
    badge.textContent = code;
    badge.ariaLabel = code + " · " + (control.ariaLabel || control.innerText.trim());
    const { left, top } = clampBadgePosition(
      { left: (rtl ? visibleRect.right : visibleRect.left) - 6, top: visibleRect.top - 5 },
      { width: 30, height: 22 }, viewport,
    );
    badge.style.left = left + "px";
    badge.style.top = top + "px";
    badge.onclick = () => activate(control);
    dialog.append(badge);
  });
  for (const port of [document.documentElement,...document.querySelectorAll("[data-scroll]")]) {
    scrollAtOpen.set(port, port.scrollTop);
  }
  dialog.showModal();
  dialog.focus({ preventScroll: true });
}

export function resetKeys() {
  dismiss();
  stopScroll();
}

export function installHints(enabled: () => boolean, toggleHelp: () => void) {
  document.addEventListener("compositionstart", e => { composing = e.target; resetKeys(); });
  document.addEventListener("compositionend", () => { composing = null; });
  document.addEventListener("focusout", e => { if (e.target === composing) composing = null; });
  document.addEventListener("focusin", e => {
    if (isEditableElement(e.target as Element)) stopScroll();
  });
  document.addEventListener("keydown", event => {
    if (!enabled() || event.defaultPrevented || event.isComposing || composing ||
        event.keyCode === 229 || event.ctrlKey || event.metaKey || event.altKey ||
        isEditableElement(event.target as Element) ||
        isEditableElement(document.activeElement) || document.querySelector(".player[open]")) return;
    // Use the typed character: the question mark needs Shift on many layouts.
    if (["?", "؟", "？"].includes(event.key) ||
        (event.shiftKey && event.code === "Slash" && event.key === "/")) {
      event.preventDefault();
      if (!event.repeat) {
        resetKeys();
        toggleHelp();
      }
      return;
    }
    if (event.shiftKey) return;
    const key = normalizeActionHintKey(event,{allowRepeat:true});
    if (!dialog.open && scrollKey(event,key,show)) return;
    if (event.repeat) return;
    if (!dialog.open) {
      if (key === "F" && !document.querySelector(".player[open]")) {
        event.preventDefault();
        show();
      }
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      dismiss();
      return;
    }
    if (!key && event.key !== "Backspace") return;
    event.preventDefault();
    const step = advanceHintBuffer(buffer, key || event.key, targets.keys());
    if (step.exact) return activate(targets.get(step.exact)!);
    if (step.status === "no-match") return dismiss();
    buffer = step.buffer;
    for (const badge of dialog.querySelectorAll("button")) {
      badge.hidden = !step.matches.includes(badge.textContent!);
    }
  });
  dialog.addEventListener("click", event => { if (event.target === dialog) dismiss(); });
  dialog.addEventListener("cancel", dismiss);
  window.addEventListener("resize", resetKeys);
  window.addEventListener("popstate", resetKeys);
  window.addEventListener("scroll", () => {
    for (const [port,top] of scrollAtOpen) if (port.scrollTop !== top) return dismiss();
  }, true);
}
