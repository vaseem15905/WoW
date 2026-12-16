"use client";

import { createElement, useMemo, type ReactNode } from "react";
import { isRich } from "@/lib/rich";

const ALLOWED = new Set(["p", "br", "strong", "em", "u", "s", "h3", "ul", "ol", "li", "blockquote"]);

/**
 * Rebuilds the stored HTML from an allow-list, without any attributes, so nothing
 * in an entry can ever run as code. DOMParser does not execute what it reads.
 */
function build(node: Node, key: number): ReactNode {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent;
  if (!(node instanceof Element)) return null;
  const tag = node.tagName.toLowerCase();
  const children = Array.from(node.childNodes, build);
  if (!ALLOWED.has(tag)) return children;
  if (tag === "br") return <br key={key} />;
  // An empty paragraph is a blank line and needs height.
  return createElement(tag, { key }, tag === "p" && !children.length ? <br /> : children);
}

export default function RichText({ body }: { body: string }) {
  const content = useMemo(
    () =>
      isRich(body)
        ? Array.from(new DOMParser().parseFromString(body, "text/html").body.childNodes, build)
        : body,
    [body],
  );
  return <div className={`rich${isRich(body) ? "" : " plain"}`}>{content}</div>;
}
