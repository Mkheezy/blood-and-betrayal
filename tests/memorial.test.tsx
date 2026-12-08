// @vitest-environment jsdom
import React from "react";
import { expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { FilterCatalogue } from "../components/FilterCatalogue";
it("keeps memorial matches tied to individual profile routes", () => {
  render(<FilterCatalogue mode="memorial" />);
  fireEvent.change(screen.getByRole("searchbox"), {
    target: { value: "Calata" },
  });
  expect(screen.getByRole("status").textContent).toBe("1 name");
  expect(screen.getByRole("link").getAttribute("href")).toBe(
    "/memorial/fort-calata",
  );
});
