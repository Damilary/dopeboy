import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SearchPage from "./page";

const product = { id: "one", slug: "tee", publicName: "Test Tee", category: "Tees", retailPrice: 1200, images: [] };
const response = (body: unknown, ok = true) => ({ ok, json: async () => body }) as Response;
const input = () => screen.getByPlaceholderText("Search products, categories, tags…");
const search = (value: string) => fireEvent.change(input(), { target: { value } });

afterEach(() => vi.unstubAllGlobals());

describe("search catalogue integration", () => {
  it("does not fetch for blank input and retains popular searches", () => {
    const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
    render(<SearchPage />); search("   ");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByText("Popular Searches")).toBeInTheDocument();
  });

  it("encodes the trimmed query, renders returned card data and authoritative total", async () => {
    const fetchMock = vi.fn().mockResolvedValue(response({ products: Array.from({ length: 12 }, (_, index) => ({ ...product, id: String(index), publicName: index === 0 ? "Test Tee" : `Tee ${index}` })), total: 19 }));
    vi.stubGlobal("fetch", fetchMock); render(<SearchPage />); search("  tee & coat  ");
    await screen.findByText("Test Tee");
    expect(fetchMock.mock.calls[0][0]).toBe("/api/products?q=tee+%26+coat&limit=12&searchMode=literal");
    expect(screen.getByText(/19 results.*showing first 12/)).toBeInTheDocument();
    expect(screen.getAllByText("₦1,200")).toHaveLength(12);
    expect(screen.getByRole("link", { name: "Test Tee" })).toHaveAttribute("href", "/product/tee");
  });

  it("shows loading separately from an empty response", async () => {
    let resolve!: (value: Response) => void;
    vi.stubGlobal("fetch", vi.fn().mockReturnValue(new Promise<Response>((r) => { resolve = r; })));
    render(<SearchPage />); search("missing");
    expect(screen.getByRole("status")).toHaveTextContent("Searching");
    expect(screen.queryByText("No results found")).not.toBeInTheDocument();
    await act(async () => resolve(response({ products: [], total: 0 })));
    expect(await screen.findByText("No results found")).toBeInTheDocument();
  });

  it.each([response({ error: "secret" }, false), response({ products: [{ ...product, images: null }], total: 1 })])("handles failed or malformed response and retries safely", async (failed) => {
    const fetchMock = vi.fn().mockResolvedValueOnce(failed).mockResolvedValueOnce(response({ products: [product], total: 1 }));
    vi.stubGlobal("fetch", fetchMock); render(<SearchPage />); search("tee");
    expect(await screen.findByRole("alert")).toHaveTextContent("Search is unavailable");
    expect(screen.queryByText("secret")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry search" }));
    expect(await screen.findByText("Test Tee")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("aborts previous requests and ignores late responses after change, clear and unmount", async () => {
    const pending: Array<{ resolve: (value: Response) => void; signal: AbortSignal }> = [];
    vi.stubGlobal("fetch", vi.fn((_url, options: RequestInit) => new Promise<Response>((resolve) => pending.push({ resolve, signal: options.signal as AbortSignal }))));
    const view = render(<SearchPage />); search("old"); search("new");
    expect(pending[0].signal.aborted).toBe(true);
    await act(async () => pending[1].resolve(response({ products: [{ ...product, publicName: "New Tee" }], total: 1 })));
    await screen.findByText("New Tee");
    await act(async () => pending[0].resolve(response({ products: [product], total: 1 })));
    expect(screen.queryByText("Test Tee")).not.toBeInTheDocument();
    search("third"); fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(pending[2].signal.aborted).toBe(true);
    await act(async () => pending[2].resolve(response({ products: [product], total: 1 })));
    expect(screen.queryByText("Test Tee")).not.toBeInTheDocument();
    search("last"); view.unmount(); expect(pending[3].signal.aborted).toBe(true);
    await act(async () => pending[3].resolve(response({ products: [product], total: 1 })));
    await waitFor(() => expect(screen.queryByText("Test Tee")).not.toBeInTheDocument());
  });
});

