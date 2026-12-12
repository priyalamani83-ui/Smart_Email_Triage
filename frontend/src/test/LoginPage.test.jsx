import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { ThemeProvider } from "../context/ThemeContext";
import LoginPage from "../pages/LoginPage";

describe("LoginPage", () => {
  it("renders JWT login form and activates Demo Mode on click", async () => {
    const user = userEvent.setup();
    const qc = new QueryClient();

    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={["/login"]}>
          <ThemeProvider>
            <AuthProvider>
              <LoginPage />
            </AuthProvider>
          </ThemeProvider>
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(screen.getByText(/Sign in to Workspace/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Sign in with JWT/i })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Try Demo Mode/i }));
    expect(localStorage.getItem("triage_demo_mode")).toBe("true");
  });
});
