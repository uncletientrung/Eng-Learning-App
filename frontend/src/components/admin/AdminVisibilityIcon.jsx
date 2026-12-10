export default function AdminVisibilityIcon({ active, pending = false }) {
  return <span aria-hidden="true" className={`admin-visibility-icon${active ? " is-on" : ""}${pending ? " is-pending" : ""}`}><span /></span>;
}
