import { useEffect, useRef } from "react";

export default function useFocusTrap<T extends HTMLElement = HTMLElement>(isOpen: boolean, onClose?: () => void) {
  const containerRef = useRef<T | null>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const pendingRestore = useRef<{ timer: ReturnType<typeof setTimeout>; target: HTMLElement; container: HTMLElement } | null>(null);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;

    const active = document.activeElement as HTMLElement | null;
    const pending = pendingRestore.current;
    if (pending) {
      clearTimeout(pending.timer);
      pendingRestore.current = null;
    }
    // Preserve the opener across an immediate reopen or StrictMode effect replay.
    previousActiveElement.current = pending && (!active || active === document.body || pending.container.contains(active))
      ? pending.target
      : active;

    const container = containerRef.current;
    if (!container) return;

    // Find focusable elements
    const focusableElements = container.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const firstElement = focusableElements[0] as HTMLElement;

    if (firstElement) {
      firstElement.focus();
    } else {
      container.focus();
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && onCloseRef.current) {
        onCloseRef.current();
        return;
      }

      if (e.key !== "Tab") return;

      const elements = container.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (elements.length === 0) {
        e.preventDefault();
        return;
      }

      const first = elements[0] as HTMLElement;
      const last = elements[elements.length - 1] as HTMLElement;

      if (e.shiftKey) {
        if (document.activeElement === first) {
          last.focus();
          e.preventDefault();
        }
      } else {
        if (document.activeElement === last) {
          first.focus();
          e.preventDefault();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      const target = previousActiveElement.current;
      if (target) {
        // Delay until unmount, but never override a newer intentional focus.
        const timer = setTimeout(() => {
          pendingRestore.current = null;
          const focused = document.activeElement;
          if (target.isConnected && (!focused || focused === document.body || container.contains(focused))) {
            target.focus();
          }
        }, 0);
        pendingRestore.current = { timer, target, container };
      }
    };
  }, [isOpen]);

  return containerRef;
}
