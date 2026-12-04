import { useEffect, useRef, useState } from "preact/hooks";
import { playgroundDialog, type PlaygroundDialog } from "../../state/playgrounds";

export function usePlaygroundDialog(kind: PlaygroundDialog["kind"] | undefined) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const restoreFocusRef = useRef(true);
  const [mobile, setMobile] = useState(window.innerWidth <= 600);
  const isOpen = kind !== undefined;
  const modal = mobile || kind !== "browse";

  useEffect(() => {
    const resize = () => setMobile(window.innerWidth <= 600);
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    restoreFocusRef.current = true;
    return () => {
      if (!restoreFocusRef.current) return;
      const previous = previousFocusRef.current;
      if (previous?.isConnected && previous !== document.body && !previous.matches(":disabled")) previous.focus();
      else document.getElementById("playground-library")?.focus();
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const dialog = dialogRef.current;
    if (modal) dialog?.showModal();
    else dialog?.show();
    const input = dialog?.querySelector<HTMLInputElement>("#playground-name");
    input?.focus();
    input?.select();
    return () => dialog?.close();
  }, [isOpen, modal]);

  useEffect(() => {
    if (kind === "browse" || kind === "confirm") headingRef.current?.focus();
  }, [kind]);

  useEffect(() => {
    if (!isOpen || modal) return;
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (dialogRef.current?.contains(target) || document.getElementById("playground-library")?.contains(target)) return;
      restoreFocusRef.current = false;
      playgroundDialog.value = null;
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      playgroundDialog.value = null;
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [isOpen, modal]);

  return { dialogRef, headingRef };
}
