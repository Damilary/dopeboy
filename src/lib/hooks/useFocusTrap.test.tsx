import { StrictMode } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import useFocusTrap from "./useFocusTrap";

function Dialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useFocusTrap<HTMLDivElement>(open, onClose);
  return open ? <div ref={ref} role="dialog" tabIndex={-1}><button>First</button><button>Last</button></div> : null;
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => { vi.runOnlyPendingTimers(); vi.useRealTimers(); document.body.innerHTML = ""; });
const flush = () => act(() => { vi.runOnlyPendingTimers(); });
function opener() { const button = document.createElement("button"); button.textContent = "Opener"; document.body.append(button); button.focus(); return button; }

describe("focus trap restoration", () => {
  it("does not steal focus on rapid close and reopen, and later restores the original opener", () => {
    const button = opener();
    const view = render(<Dialog open onClose={() => {}} />);
    expect(screen.getByText("First")).toHaveFocus();
    view.rerender(<Dialog open={false} onClose={() => {}} />);
    view.rerender(<Dialog open onClose={() => {}} />);
    flush();
    expect(screen.getByText("First")).toHaveFocus();
    view.rerender(<Dialog open={false} onClose={() => {}} />);
    flush();
    expect(button).toHaveFocus();
  });

  it("does not steal focus from a deliberately focused other surface", () => {
    opener();
    const other = document.createElement("button"); other.textContent = "Other"; document.body.append(other);
    const view = render(<Dialog open onClose={() => {}} />);
    view.rerender(<Dialog open={false} onClose={() => {}} />);
    other.focus(); flush();
    expect(other).toHaveFocus();
  });

  it("does not focus a disconnected opener", () => {
    const button = opener(); const focus = vi.spyOn(button, "focus");
    const view = render(<Dialog open onClose={() => {}} />);
    view.rerender(<Dialog open={false} onClose={() => {}} />);
    button.remove(); flush();
    expect(focus).not.toHaveBeenCalled();
  });

  it("restores on close and unmount", () => {
    const button = opener();
    const view = render(<Dialog open onClose={() => {}} />);
    view.rerender(<Dialog open={false} onClose={() => {}} />); flush(); expect(button).toHaveFocus();
    view.rerender(<Dialog open onClose={() => {}} />);
    view.unmount(); flush(); expect(button).toHaveFocus();
  });

  it("wraps Tab and Shift+Tab and calls the latest Escape handler", () => {
    opener(); const old = vi.fn(), latest = vi.fn();
    const view = render(<Dialog open onClose={old} />);
    const first = screen.getByText("First"), last = screen.getByText("Last");
    last.focus(); fireEvent.keyDown(document, { key: "Tab" }); expect(first).toHaveFocus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true }); expect(last).toHaveFocus();
    view.rerender(<Dialog open onClose={latest} />); fireEvent.keyDown(document, { key: "Escape" });
    expect(latest).toHaveBeenCalledOnce(); expect(old).not.toHaveBeenCalled();
  });

  it("preserves opener and focus across StrictMode effect replay", () => {
    const button = opener();
    const view = render(<StrictMode><Dialog open onClose={() => {}} /></StrictMode>);
    flush(); expect(screen.getByText("First")).toHaveFocus();
    view.unmount(); flush(); expect(button).toHaveFocus();
  });
});
