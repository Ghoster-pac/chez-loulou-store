import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HomePage from "@/app/page";

describe("HomePage foundation", () => {
  it("renders the Chez LouLou architectural foundation heading", () => {
    render(<HomePage />);

    const heading = screen.getByRole("heading", {
      level: 1,
      name: /Chez LouLou/i,
    });

    expect(heading).toBeDefined();
    expect(screen.getByText(/Socle technique initialisé/i)).toBeDefined();
    expect(screen.getAllByText(/Côte d'Ivoire \(XOF\)/i).length).toBeGreaterThanOrEqual(1);
  });
});
