export const PAGE_SIZES = [5, 10, 15, 20, 50];
export const DEFAULT_PAGE_SIZE = 10;

// Reads ?per= and ?page= safely: unknown sizes fall back to the default, pages are clamped to what exists.
export function readPaging(total: number, per?: string, page?: string) {
  const perPage = PAGE_SIZES.includes(Number(per)) ? Number(per) : DEFAULT_PAGE_SIZE;
  const pages = Math.max(1, Math.ceil(total / perPage));
  const current = Math.min(Math.max(1, Math.floor(Number(page)) || 1), pages);
  return { perPage, pages, current, start: (current - 1) * perPage };
}

// Page numbers to show: first, last, and two either side of the current page, with gaps as "…".
function pageList(current: number, pages: number) {
  const list: (number | "…")[] = [];
  for (let n = 1; n <= pages; n++) {
    if (n === 1 || n === pages || Math.abs(n - current) <= 2) list.push(n);
    else if (list[list.length - 1] !== "…") list.push("…");
  }
  return list;
}

export default function AdminPagination({
  basePath, params, total, perPage, current, pages, anchor = "",
}: {
  basePath: string; params: URLSearchParams; total: number; perPage: number; current: number; pages: number; anchor?: string;
}) {
  const href = (page: number, per = perPage) => {
    const next = new URLSearchParams(params);
    next.delete("page"); next.delete("per");
    if (per !== DEFAULT_PAGE_SIZE) next.set("per", String(per));
    if (page > 1) next.set("page", String(page));
    const qs = next.toString();
    return `${basePath}${qs ? `?${qs}` : ""}${anchor}`;
  };
  const from = total ? (current - 1) * perPage + 1 : 0;
  const to = Math.min(current * perPage, total);

  return (
    <nav className="admin-pagination" aria-label="Pages">
      <div className="admin-page-size">
        <span>Rows per page</span>
        {PAGE_SIZES.map((size) => (
          <a key={size} href={href(1, size)} className={size === perPage ? "is-active" : ""} aria-current={size === perPage ? "true" : undefined}>{size}</a>
        ))}
      </div>
      <span className="admin-page-info">{from}–{to} of {total}</span>
      <div className="admin-page-links">
        {current > 1 ? <a href={href(current - 1)} aria-label="Previous page">‹</a> : <span className="is-disabled">‹</span>}
        {pageList(current, pages).map((item, index) =>
          item === "…" ? <span key={`gap${index}`} className="is-gap">…</span>
          : <a key={item} href={href(item)} className={item === current ? "is-active" : ""} aria-current={item === current ? "page" : undefined}>{item}</a>,
        )}
        {current < pages ? <a href={href(current + 1)} aria-label="Next page">›</a> : <span className="is-disabled">›</span>}
      </div>
    </nav>
  );
}
