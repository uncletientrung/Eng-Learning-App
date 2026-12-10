import { useState } from "react";

const collator = new Intl.Collator("vi", { numeric: true, sensitivity: "base" });

export default function useAdminTableSort(onChange, initialColumn = "", initialDirection = "asc") {
  const [sorting, setSorting] = useState({ sortBy: initialColumn, sortDirection: initialDirection });
  const onSort = (column) => {
    setSorting((current) => ({ sortBy: column, sortDirection: current.sortBy === column && current.sortDirection === "asc" ? "desc" : "asc" }));
    onChange?.();
  };
  const sortRows = (rows, columns = {}) => {
    if (!sorting.sortBy) return rows;
    const value = columns[sorting.sortBy] || ((row) => row[sorting.sortBy]);
    return [...rows].sort((a, b) => {
      const normalize = (item) => typeof item === "number" && !Number.isFinite(item) ? null : item;
      const left = normalize(value(a)), right = normalize(value(b));
      if (left == null || right == null) return left == null ? (right == null ? 0 : 1) : -1;
      const result = typeof left === "number" && typeof right === "number" ? left - right : collator.compare(String(left), String(right));
      return sorting.sortDirection === "desc" ? -result : result;
    });
  };
  return { ...sorting, onSort, sortRows };
}
