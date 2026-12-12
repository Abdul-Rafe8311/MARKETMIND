// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ForgotPasswordForm } from "@/app/forgot-password/forgot-password-form";
import { LoginForm } from "@/app/login/login-form";
import { ResetPasswordForm } from "@/app/reset-password/reset-password-form";
import { SignupForm } from "@/app/signup/signup-form";

const auth = vi.hoisted(() => ({
  signUp: vi.fn(),
  signInWithOtp: vi.fn(),
  signInWithPassword: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  updateUser: vi.fn(),
  exchangeCodeForSession: vi.fn(),
}));
// Supabase is faked, so nothing is sent and no account is touched.
vi.mock("@/lib/supabase/browser", () => ({ createBrowserSupabase: () => ({ auth }) }));
vi.mock("@/lib/supabase/server", () => ({ createServerSupabase: async () => ({ auth }), clearSession: async () => {} }));
vi.mock("@/lib/public-env", () => ({ APP_URL: "https://live.marketmind.test", GOOGLE_CLIENT_ID: "", publicEnv: () => "test" }));

import { GET as callback } from "@/app/auth/callback/route";

const assign = vi.fn();
const PASSWORD = "correct horse";

beforeEach(() => {
  vi.stubEnv("MOCK_MODE", "true");
  vi.clearAllMocks();
  vi.stubGlobal("location", { origin: "http://localhost:3000", assign });
  auth.signUp.mockResolvedValue({ data: { session: null }, error: null });
  auth.signInWithOtp.mockResolvedValue({ error: null });
  auth.signInWithPassword.mockResolvedValue({ error: null });
  auth.resetPasswordForEmail.mockResolvedValue({ error: null });
  auth.updateUser.mockResolvedValue({ error: null });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const type = (label: string, text: string) => userEvent.type(screen.getByLabelText(label), text);
const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const href = (name: string) => screen.getByRole("link", { name }).getAttribute("href");

async function fillSignup() {
  await type("Full name", "Ayesha Khan");
  await type("Phone number", "3001234567");
  await type("Email", "ayesha@example.com");
}

const saved = { emailRedirectTo: "http://localhost:3000/auth/callback?next=%2Fdashboard", data: { full_name: "Ayesha Khan", phone: "+923001234567" } };

describe("signing up", () => {
  beforeEach(() => void render(<SignupForm nextPath="/dashboard" withGoogle />));

  it("creates a password account with the name and phone, and asks to confirm the email", async () => {
    await fillSignup();
    await type("Password", PASSWORD);
    await press("Create account");
    expect(auth.signUp).toHaveBeenCalledWith({ email: "ayesha@example.com", password: PASSWORD, options: saved });
    expect(screen.getByRole("status").textContent).toContain("to finish signing up");
    expect(auth.signInWithOtp).not.toHaveBeenCalled();
  });

  it("goes straight in when Supabase returns a session", async () => {
    auth.signUp.mockResolvedValue({ data: { session: {} }, error: null });
    await fillSignup();
    await type("Password", PASSWORD);
    await press("Create account");
    expect(assign).toHaveBeenCalledWith("/dashboard");
  });

  it("needs at least 8 characters", async () => {
    await fillSignup();
    await type("Password", "1234567");
    await press("Create account");
    expect(screen.getByText("Use at least 8 characters.")).toBeTruthy();
    expect(auth.signUp).not.toHaveBeenCalled();
  });

  it("shows and hides the password", async () => {
    const box = () => screen.getByLabelText("Password").getAttribute("type");
    expect(box()).toBe("password");
    await press("Show password");
    expect(box()).toBe("text");
    await press("Hide password");
    expect(box()).toBe("password");
  });

  it("offers a magic link that needs no password", async () => {
    await fillSignup();
    await press("Email me a magic link");
    expect(auth.signInWithOtp).toHaveBeenCalledWith({ email: "ayesha@example.com", options: saved });
    expect(auth.signUp).not.toHaveBeenCalled();
  });

  it("doesn't say that an address is already registered", async () => {
    auth.signUp.mockResolvedValue({ data: {}, error: { status: 422, code: "user_already_exists" } });
    await fillSignup();
    await type("Password", PASSWORD);
    await press("Create account");
    expect(screen.getByRole("alert").textContent).toBe("Your account wasn't created. If you already have one, log in instead.");
  });

  it("links to log in, and has Google", () => {
    expect(href("Log in")).toBe("/login");
    expect(screen.getByRole("button", { name: "Continue with Google" })).toBeTruthy();
  });
});

describe("logging in", () => {
  beforeEach(() => void render(<LoginForm nextPath="/dashboard" withGoogle />));

  async function logIn() {
    await type("Email", "ayesha@example.com");
    await type("Password", PASSWORD);
    await press("Log in");
  }

  it("asks only for email and password, with no email link", () => {
    expect(screen.queryByLabelText("Full name")).toBeNull();
    expect(screen.queryByLabelText("Phone number")).toBeNull();
    expect(screen.queryByRole("button", { name: /link/i })).toBeNull();
    expect(screen.getByRole("button", { name: "Continue with Google" })).toBeTruthy();
    expect(href("Forgot password?")).toBe("/forgot-password");
    expect(href("Sign up")).toBe("/signup");
  });

  it("logs in", async () => {
    await logIn();
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: "ayesha@example.com", password: PASSWORD });
    expect(assign).toHaveBeenCalledWith("/dashboard");
  });

  it.each([
    ["a wrong password or unknown email", { status: 400, code: "invalid_credentials" }, "Email or password is incorrect."],
    ["too many tries", { status: 429 }, "Too many tries. Wait a minute and try again."],
  ])("says one thing for %s", async (_case, error, message) => {
    auth.signInWithPassword.mockResolvedValue({ error });
    await logIn();
    expect(screen.getByRole("alert").textContent).toBe(message);
    expect(assign).not.toHaveBeenCalled();
  });
});

describe("a forgotten password", () => {
  it("sends the reset link back to the live site, without saying whether the account exists", async () => {
    render(<ForgotPasswordForm nextPath="/dashboard" />);
    await type("Email", "ayesha@example.com");
    await press("Send reset link");
    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith("ayesha@example.com", {
      redirectTo: "https://live.marketmind.test/auth/callback?next=%2Freset-password",
    });
    expect(screen.getByRole("status").textContent).toContain("If ayesha@example.com has an account");
  });

  it("sets only the password, so the rest of the account is left alone", async () => {
    render(<ResetPasswordForm email="ayesha@example.com" />);
    await type("New password", PASSWORD);
    await press("Save password");
    expect(auth.updateUser).toHaveBeenCalledWith({ password: PASSWORD });
    expect(assign).toHaveBeenCalledWith("/dashboard");
  });

  it("refuses a short new password", async () => {
    render(<ResetPasswordForm email="ayesha@example.com" />);
    await type("New password", "short");
    await press("Save password");
    expect(auth.updateUser).not.toHaveBeenCalled();
  });

  it("returns a dead reset link to the page that sends a new one", async () => {
    auth.exchangeCodeForSession.mockResolvedValue({ error: new Error("expired") });
    const response = await callback(new NextRequest("https://live.marketmind.test/auth/callback?code=old&next=%2Freset-password"));
    expect(response.headers.get("location")).toBe("https://live.marketmind.test/forgot-password?error=expired");
  });
});
