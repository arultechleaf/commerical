"use client";

const labels: Record<string, string> = {
  new: "New",
  confirmed: "Confirmed",
  shipped: "Shipped",
  done: "Completed",
  cancelled: "Cancelled",
};

// Saves as soon as a new status is picked (submits the surrounding form).
export default function StatusSelect({ value, statuses }: { value: string; statuses: readonly string[] }) {
  return (
    <select
      name="status"
      defaultValue={value}
      aria-label="Status"
      className={`request-status-select is-${value}`}
      onChange={(event) => event.currentTarget.form?.requestSubmit()}
    >
      {statuses.map((status) => <option key={status} value={status}>{labels[status] ?? status}</option>)}
    </select>
  );
}
