import { Children, cloneElement, Fragment, isValidElement, useEffect, useRef } from "react";
import { ArrowUpRight, Check, Eye, EyeOff, Pencil, Trash2, X } from "lucide-react";
import AdminVisibilityIcon from "./AdminVisibilityIcon";

function textContent(value) {
  return Children.toArray(value).map((item) => isValidElement(item) ? textContent(item.props.children) : String(item)).join(" ").trim();
}

function flatten(value) {
  return Children.toArray(value).flatMap((item) => isValidElement(item) && item.type === Fragment ? flatten(item.props.children) : [item]);
}

const columnLayouts = new WeakMap();
const scheduledLayouts = new WeakMap();
const actionPriority = ["delete", "edit", "visibility", "other", "view"];

/** Chiều rộng theo px của CSS: getBoundingClientRect trả về kích thước sau khi trang bị zoom. */
function layoutWidth(element) {
  return element.getBoundingClientRect().width / (element.currentCSSZoom ?? 1);
}

function contentWidth(row) {
  const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
  return [...row.children].reduce((sum, action) => sum + layoutWidth(action), gap * Math.max(0, row.children.length - 1));
}

function requiredColumnWidth(rows) {
  return Math.max(...rows.map((row) => {
    const cellStyle = getComputedStyle(row.closest("td"));
    return Math.ceil(contentWidth(row)) + 1 + parseFloat(cellStyle.paddingLeft) + parseFloat(cellStyle.paddingRight);
  }));
}

function fitActionColumn(rows, minimumWidth) {
  const table = rows[0].closest(".admin-data-table");
  const columns = table?.querySelector("colgroup")?.children;
  if (!columns?.length || !table.clientWidth) return;
  let layout = columnLayouts.get(table);
  if (!layout) {
    const weights = [...columns].map((column) => parseFloat(column.style.width));
    if (weights.some((weight) => !Number.isFinite(weight))) return;
    layout = { weights, total: weights.reduce((sum, weight) => sum + weight, 0) };
    columnLayouts.set(table, layout);
  }
  const needed = requiredColumnWidth(rows);
  const last = columns.length - 1;
  const maxShare = Math.max(minimumWidth / table.clientWidth, layout.weights[last] / layout.total);
  const share = Math.min(needed / table.clientWidth, maxShare);
  if (layout.share === share) return;
  layout.share = share;
  [...columns].forEach((column, index) => {
    const fraction = index === last ? share : (1 - share) * layout.weights[index] / (layout.total - layout.weights[last]);
    column.style.width = `${fraction * 100}%`;
  });
}

function layoutActions(container) {
  const rows = container.matches(".admin-row-actions") ? [container] : [...container.querySelectorAll(".admin-row-actions")];
  if (!rows.length) return;
  const actions = rows.flatMap((row) => [...row.children]);
  const alignWidths = () => {
    const widths = new Map();
    actions.forEach((action) => { action.style.removeProperty("width"); });
    actions.forEach((action) => {
      const kind = action.dataset.action;
      widths.set(kind, Math.max(widths.get(kind) || 0, Math.ceil(layoutWidth(action))));
    });
    actions.forEach((action) => { action.style.width = `${widths.get(action.dataset.action)}px`; });
  };
  actions.forEach((action) => { action.dataset.iconOnly = "true"; });
  alignWidths();
  const minimumWidth = requiredColumnWidth(rows);
  actions.forEach((action) => { delete action.dataset.iconOnly; });
  alignWidths();
  fitActionColumn(rows, minimumWidth);
  // Use one label/width decision per action across the table, including different status labels.
  for (const kind of actionPriority) {
    if (rows.every((row) => contentWidth(row) <= layoutWidth(row) - 1)) break;
    actions.filter((action) => action.dataset.action === kind).forEach((action) => { action.dataset.iconOnly = "true"; });
    alignWidths();
  }
}

function scheduleLayout(row) {
  const container = row.closest(".admin-data-table") || row;
  if (scheduledLayouts.has(container)) return;
  scheduledLayouts.set(container, requestAnimationFrame(() => {
    scheduledLayouts.delete(container);
    if (container.isConnected) layoutActions(container);
  }));
}

export default function AdminRowActions({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    const row = ref.current;
    const resize = () => scheduleLayout(row);
    const observer = new ResizeObserver(resize);
    observer.observe(row);
    resize();
    document.fonts.ready.then(() => { if (row.isConnected) resize(); });
    return () => observer.disconnect();
  }, [children]);

  return <div ref={ref} className="admin-row-actions">{flatten(children).map((child) => {
    if (!isValidElement(child)) return child;
    if (typeof child.props.isActive === "boolean") return child;
    const parts = flatten(child.props.children);
    const text = textContent(child.props.children) || child.props.title || child.props["aria-label"] || "Thao tác";
    const kind = /xóa/i.test(text) ? "delete" : /sửa/i.test(text) ? "edit" : /ẩn|hiện|khóa|công khai|kích hoạt/i.test(text) ? "visibility" : /^xem |chi tiết|quản lý/i.test(text) ? "view" : "other";
    const label = parts.some((part) => typeof part === "string" && part.trim()) ? text : kind === "delete" ? "Xóa" : kind === "edit" ? "Sửa" : text;
    const icons = parts.filter(isValidElement);
    const isVisibilityToggle = kind === "visibility" && !/khóa/i.test(text);
    const active = !/hiện|công khai|kích hoạt/i.test(text);
    const Icon = kind === "delete" ? Trash2 : kind === "edit" ? Pencil : kind === "visibility" ? (/hiện|công khai|mở khóa|kích hoạt/i.test(text) ? Eye : EyeOff) : /từ chối/i.test(text) ? X : kind === "view" ? ArrowUpRight : Check;
    return cloneElement(child, {
      className: `${child.props.className || ""} admin-row-action`,
      "data-action": kind,
      title: child.props.title || text,
      "aria-label": child.props["aria-label"] || text,
      ...(isVisibilityToggle ? { role: "switch", "aria-checked": active } : {}),
    }, <>{isVisibilityToggle ? <AdminVisibilityIcon active={active} pending={child.props.disabled} /> : (kind === "other" || /khóa/i.test(text)) && icons.length ? icons : <Icon size={15} aria-hidden="true" />}<span className="admin-action-label">{label}</span></>);
  })}</div>;
}
