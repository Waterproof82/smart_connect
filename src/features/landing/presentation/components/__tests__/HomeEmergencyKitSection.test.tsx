import { render, screen, within } from "@testing-library/react";
import { LanguageProvider } from "@shared/context/LanguageContext";
import HomeEmergencyKitSection from "../HomeEmergencyKitSection";

describe("HomeEmergencyKitSection", () => {
  it("explains the smart 72-hour backpack and links to Kit Emergencia Canarias", () => {
    render(
      <LanguageProvider>
        <HomeEmergencyKitSection />
      </LanguageProvider>,
    );

    const section = within(
      screen.getByRole("region", {
        name: "Mochila inteligente de emergencia de 72 horas",
      }),
    );

    expect(
      section.getByRole("img", { name: /símbolo de kit emergencia canarias/i }),
    ).toBeInTheDocument();
    expect(
      section.getByText(/avisos antes de que caduquen/i),
    ).toBeInTheDocument();
    expect(
      section.getByText(/cuando compartan su ubicación/i),
    ).toBeInTheDocument();
    expect(section.getByText(/respaldo de carga/i)).toBeInTheDocument();
    expect(
      section.getByRole("link", { name: /descubre la mochila inteligente/i }),
    ).toHaveAttribute("href", "https://kitemergenciacanarias.es/");
  });
});
