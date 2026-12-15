import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

export function AdminSortButton({ column, sortBy, sortDirection, onSort, children }) {
  const active = sortBy === column;
  const Icon = active ? (sortDirection === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
  const direction = active && sortDirection === "asc" ? "giảm dần" : "tăng dần";
  return <button type="button" className={`admin-sort${active ? " is-active" : ""}`} onClick={() => onSort(column)} title={`Sắp xếp ${children}: ${direction}`}>
    <span>{children}</span><Icon size={12} aria-hidden="true" />
  </button>;
}

export default function AdminSortHeader(props) {
  const active = props.sortBy === props.column;
  return <th scope="col" aria-sort={active ? (props.sortDirection === "asc" ? "ascending" : "descending") : "none"}>
    <AdminSortButton {...props} />
  </th>;
}
