import { emptyHTML, esc } from "../utils.js";

/**
 * Render a data table.
 * columns: [{key, label, num?, render?(row)->html}]
 * rows: array of objects. rowActions(row)->html optional.
 */
export function dataTableHTML({ columns, rows, rowActions = null, emptyTitle = "Nothing here yet", emptySub = "" }) {
  if (!rows?.length) return `<div class="table-wrap">${emptyHTML(emptyTitle, emptySub)}</div>`;
  const head = columns
    .map((c) => `<th class="${c.num ? "num" : ""}">${esc(c.label)}</th>`)
    .join("") + (rowActions ? `<th class="num">Actions</th>` : "");
  const body = rows.map((row) => {
    const cells = columns.map((c) => {
      const html = c.render ? c.render(row) : esc(row[c.key] ?? "—");
      return `<td class="${c.num ? "num" : ""}">${html}</td>`;
    }).join("");
    return `<tr>${cells}${rowActions ? `<td><div class="row-actions">${rowActions(row)}</div></td>` : ""}</tr>`;
  }).join("");
  return `<div class="table-wrap"><table class="data"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}
