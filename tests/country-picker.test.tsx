// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CountryPicker } from "@/components/research/country-picker";
import { ResearchForm } from "@/components/research-form";
import type { CountryCode } from "@/lib/countries";

const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const picker = () => screen.getByRole("button", { name: "Country to research" });

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("the country picker", () => {
  it("shows a flag and a short name, closed", () => {
    render(<CountryPicker value="WW" onChange={() => {}} />);
    expect(picker().textContent).toContain("🌍");
    expect(picker().textContent).toContain("Worldwide");
    expect(picker().getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("shortens long names so the closed pill can't overflow", () => {
    render(<CountryPicker value="AE" onChange={() => {}} />);
    expect(picker().textContent).toContain("UAE");
    expect(picker().textContent).not.toContain("United Arab Emirates");
  });

  it("opens with all twenty countries, and picks one", async () => {
    const onChange = vi.fn();
    render(<CountryPicker value="WW" onChange={onChange} />);
    await userEvent.click(picker());
    expect(picker().getAttribute("aria-expanded")).toBe("true");
    const options = within(screen.getByRole("listbox")).getAllByRole("option");
    expect(options).toHaveLength(20);
    expect(screen.getByRole("option", { name: /United Arab Emirates/ })).toBeTruthy();

    await userEvent.click(screen.getByRole("option", { name: /France/ }));
    expect(onChange).toHaveBeenCalledWith("FR");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(document.activeElement).toBe(picker());
  });

  it("filters by country name as you type", async () => {
    render(<CountryPicker value="WW" onChange={() => {}} />);
    await userEvent.click(picker());
    await userEvent.type(screen.getByRole("combobox"), "ger");
    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(1);
    expect(options[0].textContent).toContain("Germany");
  });

  it("says when nothing matches", async () => {
    render(<CountryPicker value="WW" onChange={() => {}} />);
    await userEvent.click(picker());
    await userEvent.type(screen.getByRole("combobox"), "zzz");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    expect(screen.getByText(/Nothing matches/)).toBeTruthy();
  });

  it("works from the keyboard: arrows move, Enter picks", async () => {
    const onChange = vi.fn();
    render(<CountryPicker value="WW" onChange={onChange} />);
    picker().focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(screen.getByRole("listbox")).toBeTruthy();
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    expect(onChange).toHaveBeenCalledWith("GB");
  });

  it("closes on Escape and gives focus back, without choosing", async () => {
    const onChange = vi.fn();
    render(<CountryPicker value="WW" onChange={onChange} />);
    await userEvent.click(picker());
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(document.activeElement).toBe(picker());
    expect(onChange).not.toHaveBeenCalled();
  });

  it("closes on a click outside", async () => {
    render(
      <>
        <CountryPicker value="WW" onChange={() => {}} />
        <p>Elsewhere</p>
      </>,
    );
    await userEvent.click(picker());
    await userEvent.click(screen.getByText("Elsewhere"));
    expect(screen.queryByRole("listbox")).toBeNull();
  });
});

describe("the research form", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset().mockResolvedValue(new Response(JSON.stringify({ reportId: "r1" }), { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
  });

  async function research(country?: CountryCode) {
    render(<ResearchForm initialQuery="" />);
    if (country) {
      await userEvent.click(picker());
      await userEvent.click(screen.getByRole("option", { name: new RegExp(country === "FR" ? "France" : "Japan") }));
    }
    await userEvent.type(screen.getByLabelText("Product name or link"), "ice roller");
    await userEvent.click(screen.getByRole("button", { name: "Research it" }));
  }

  it("sends worldwide by default", async () => {
    await research();
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ query: "ice roller", country: "WW" });
    expect(router.push).toHaveBeenCalledWith("/researching?task=r1");
  });

  it("sends the chosen country, and remembers it", async () => {
    await research("FR");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ query: "ice roller", country: "FR" });
    expect(localStorage.getItem("marketmind:country")).toBe("FR");
  });

  it("starts from the last choice", async () => {
    localStorage.setItem("marketmind:country", "JP");
    render(<ResearchForm initialQuery="" />);
    const pill = await screen.findByRole("button", { name: "Country to research" });
    await waitFor(() => expect(pill.textContent).toContain("Japan"));
  });

  it("ignores a remembered value that isn't a country", async () => {
    localStorage.setItem("marketmind:country", "Narnia");
    render(<ResearchForm initialQuery="" />);
    expect(picker().textContent).toContain("Worldwide");
  });

  it("still works when storage is blocked", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    await research("FR");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).country).toBe("FR");
    vi.restoreAllMocks();
  });
});
