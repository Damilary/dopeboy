import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, renderHook, act } from "@testing-library/react";
import { LabModeProvider, useLabMode } from "./LabModeContext";
import LabPersistentSwitcher from "./LabPersistentSwitcher";

describe("LabModeContext & LabPersistentSwitcher", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it("provides default 'customer' view mode and updates correctly", () => {
    const { result } = renderHook(() => useLabMode(), {
      wrapper: ({ children }) => <LabModeProvider>{children}</LabModeProvider>,
    });

    expect(result.current.mode).toBe("customer");
    expect(result.current.isCustomer).toBe(true);
    expect(result.current.isLab).toBe(false);

    act(() => {
      result.current.setMode("lab");
    });

    expect(result.current.mode).toBe("lab");
    expect(result.current.isCustomer).toBe(false);
    expect(result.current.isLab).toBe(true);
    expect(window.localStorage.getItem("dopeboy_lab_view_mode")).toBe("lab");

    act(() => {
      result.current.toggleMode();
    });

    expect(result.current.mode).toBe("customer");
    expect(result.current.isCustomer).toBe(true);
    expect(window.localStorage.getItem("dopeboy_lab_view_mode")).toBe("customer");
  });

  it("hydrates stored mode from localStorage", () => {
    window.localStorage.setItem("dopeboy_lab_view_mode", "lab");

    const { result } = renderHook(() => useLabMode(), {
      wrapper: ({ children }) => <LabModeProvider>{children}</LabModeProvider>,
    });

    expect(result.current.mode).toBe("lab");
    expect(result.current.isLab).toBe(true);
  });

  it("renders LabPersistentSwitcher with accessible roles and switches mode on click", () => {
    render(
      <LabModeProvider defaultMode="customer">
        <LabPersistentSwitcher />
      </LabModeProvider>
    );

    const customerBtn = screen.getByRole("button", { name: /customer view/i });
    const labBtn = screen.getByRole("button", { name: /lab inspector/i });

    expect(customerBtn).toHaveAttribute("aria-pressed", "true");
    expect(labBtn).toHaveAttribute("aria-pressed", "false");

    // Click Lab Inspector
    fireEvent.click(labBtn);

    expect(labBtn).toHaveAttribute("aria-pressed", "true");
    expect(customerBtn).toHaveAttribute("aria-pressed", "false");
    expect(window.localStorage.getItem("dopeboy_lab_view_mode")).toBe("lab");

    // Click Customer View
    fireEvent.click(customerBtn);

    expect(customerBtn).toHaveAttribute("aria-pressed", "true");
    expect(labBtn).toHaveAttribute("aria-pressed", "false");
    expect(window.localStorage.getItem("dopeboy_lab_view_mode")).toBe("customer");
  });
});
