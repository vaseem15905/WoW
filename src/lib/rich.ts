/** Entries are stored as simple HTML. Older ones are plain text. */
export const isRich = (body: string) => /^<(p|h3|ul|ol|blockquote)>[\s\S]*>$/.test(body);

const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** What the editor should open with. */
export const toHtml = (body: string) =>
  !body || isRich(body)
    ? body
    : body
        .split("\n")
        .map((line) => `<p>${escape(line)}</p>`)
        .join("");
