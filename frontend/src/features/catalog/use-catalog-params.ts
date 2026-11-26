import { useSearchParams } from "react-router-dom";

/** ?id= opens a record's detail drawer, ?new=1 opens the create dialog — both deep-linkable from the command palette. */
export function useCatalogParams() {
  const [params, setParams] = useSearchParams();
  return {
    selectedId: params.get("id") ?? undefined,
    creating: params.get("new") === "1",
    open: (id: string) => setParams({ id }),
    create: () => setParams({ new: "1" }),
    close: () => setParams({}),
  };
}

export const lines = (s: string) =>
  s
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
export const commas = (s: string) =>
  s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
