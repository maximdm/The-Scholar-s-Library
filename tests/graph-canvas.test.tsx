// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { GraphCanvas } from "@/components/atlas/GraphCanvas";
import type { ConceptEdge, ConceptNode } from "@/components/atlas/GraphCanvas";

afterEach(cleanup);
beforeEach(() => window.history.replaceState(null, "", "/"));

const nodes: ConceptNode[] = [
  {
    id: "pythagoras",
    label: "Pythagoras",
    kind: "thinker",
    href: "/atlas/thinkers/pythagoras",
    era: "ancient-greece",
    school: "Pythagoreanism",
    scenarioId: "king-of-elements",
  },
  {
    id: "flux",
    label: "Flux",
    kind: "idea",
    href: "/atlas/ideas/flux",
    era: "ancient-greece",
  },
  {
    id: "stoicism",
    label: "Stoicism",
    kind: "school",
    href: "/atlas/schools/stoicism",
    era: "rome",
    school: "Stoicism",
  },
];

const edges: ConceptEdge[] = [
  { source: "pythagoras", target: "flux", kind: "influenced" },
  { source: "pythagoras", target: "stoicism", kind: "influenced" },
];

describe("GraphCanvas", () => {
  it("renders nodes and filters them by kind", () => {
    render(<GraphCanvas nodes={nodes} edges={edges} />);
    expect(screen.getByLabelText("thinker: Pythagoras")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "idea" }));

    expect(screen.queryByLabelText("thinker: Pythagoras")).toBeNull();
    expect(screen.getByLabelText("idea: Flux")).toBeTruthy();
  });

  it("narrows the graph with search and era filters", () => {
    render(<GraphCanvas nodes={nodes} edges={edges} />);

    fireEvent.change(screen.getByLabelText("Search nodes"), { target: { value: "Flux" } });
    expect(screen.getByLabelText("idea: Flux")).toBeTruthy();
    expect(screen.queryByLabelText("thinker: Pythagoras")).toBeNull();

    fireEvent.change(screen.getByLabelText("Search nodes"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Filter by era"), { target: { value: "rome" } });
    expect(screen.queryByLabelText("thinker: Pythagoras")).toBeNull();
    expect(screen.getByLabelText("school: Stoicism")).toBeTruthy();
  });

  it("shows node detail, updates the URL and links to the campaign", () => {
    render(<GraphCanvas nodes={nodes} edges={edges} />);

    fireEvent.click(screen.getByLabelText("thinker: Pythagoras"));

    expect(screen.getByRole("heading", { name: "Pythagoras" })).toBeTruthy();
    expect(window.location.search).toContain("node=pythagoras");
    expect(screen.getByRole("link", { name: /Open in campaign/ }).getAttribute("href")).toBe(
      "/campaign/king-of-elements",
    );
    expect(screen.getByRole("link", { name: /Read the full article/ }).getAttribute("href")).toBe(
      "/atlas/thinkers/pythagoras",
    );
  });

  it("opens a node from a ?node= deep link", () => {
    window.history.replaceState(null, "", "/?node=flux");
    render(<GraphCanvas nodes={nodes} edges={edges} />);

    expect(screen.getByRole("heading", { name: "Flux" })).toBeTruthy();
  });

  it("selects nodes by keyboard", () => {
    render(<GraphCanvas nodes={nodes} edges={edges} />);
    const node = screen.getByLabelText("thinker: Pythagoras");

    node.focus();
    fireEvent.keyDown(node, { key: "Enter" });
    expect(node.getAttribute("aria-pressed")).toBe("true");

    fireEvent.keyDown(node, { key: "Escape" });
    expect(node.getAttribute("aria-pressed")).toBe("false");
  });

  it("opens a context menu with node info and closes on Escape", () => {
    render(<GraphCanvas nodes={nodes} edges={edges} />);

    fireEvent.contextMenu(screen.getByLabelText("thinker: Pythagoras"));

    const menu = screen.getByRole("menu", { name: "Information for Pythagoras" });
    expect(screen.getByText("ancient greece · Pythagoreanism")).toBeTruthy();
    expect(screen.getByText("2 connections in view")).toBeTruthy();
    expect(screen.getByRole("menuitem", { name: "Read the full article" }).getAttribute("href")).toBe(
      "/atlas/thinkers/pythagoras",
    );
    expect(screen.getByRole("menuitem", { name: "Open in campaign" }).getAttribute("href")).toBe(
      "/campaign/king-of-elements",
    );

    fireEvent.keyDown(menu, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("opens the context menu from the keyboard", () => {
    render(<GraphCanvas nodes={nodes} edges={edges} />);
    const node = screen.getByLabelText("thinker: Pythagoras");

    node.focus();
    fireEvent.keyDown(node, { key: "F10", shiftKey: true });

    expect(screen.getByRole("menu", { name: "Information for Pythagoras" })).toBeTruthy();
  });

  it("renders edge labels and can hide them", () => {
    render(<GraphCanvas nodes={nodes} edges={edges} />);
    expect(screen.getAllByText("influenced")).toHaveLength(edges.length);

    fireEvent.click(screen.getByRole("button", { name: "Labels" }));
    expect(screen.queryAllByText("influenced")).toHaveLength(0);
  });

  it("zooms with the controls and resets the view", () => {
    render(<GraphCanvas nodes={nodes} edges={edges} />);

    fireEvent.click(screen.getByLabelText("Zoom in"));
    expect(screen.getByText("125%")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Reset view" }));
    expect(screen.getByText("100%")).toBeTruthy();
  });
});
