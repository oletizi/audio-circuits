/** A Markdown table cell: a pipe would end the cell and a newline would end the row, so each is escaped. */
export function escapeCell(text: string): string {
  return text.replace(/\|/g, "\\|").replace(/\n/g, "<br>")
}
