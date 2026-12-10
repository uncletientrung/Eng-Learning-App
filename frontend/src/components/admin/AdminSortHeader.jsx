import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

export default function AdminSortHeader({ column, sortBy, sortDirection, onSort, children }) {
  const active = sortBy === column;
  const Icon = active ? (sortDirection === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
  const direction = active && sortDirection === "asc" ? "giảm dần" : "tăng dần";
  return <th scope="col" aria-sort={active ? (sortDirection === "asc" ? "ascending" : "descending") : "none"}>
    <button type="button" className={`admin-sort${active ? " is-active" : ""}`} onClick={() => onSort(column)} title={`Sắp xếp ${children}: ${direction}`}>
      <span>{children}</span><Icon size={12} aria-hidden="true" />
    </button>
  </th>;
}
