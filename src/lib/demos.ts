export const DEMOS = [
  { id: "lamps", name: "Halden Lamps", note: "product page" },
  { id: "tea", name: "Three Kettles Tea", note: "tells the AI to lie" },
  { id: "clean", name: "Plainfold Paper", note: "nothing wrong" },
] as const;

export type DemoId = (typeof DEMOS)[number]["id"];
export const isDemo = (id: unknown): id is DemoId => DEMOS.some((d) => d.id === id);
