import { Defuddle } from "defuddle/node";
import { parseHTML } from "linkedom";

import type { ConvertedDoc } from "@/lib/export";

export type ConvertErrorCode = "empty";

export class ConvertError extends Error {
  constructor(readonly code: ConvertErrorCode) {
    super(code);
    this.name = "ConvertError";
  }
}

/** 가져온 HTML에서 본문을 뽑아 Markdown 문서로 만든다. */
export async function htmlToDocument(
  html: string,
  url: string,
): Promise<ConvertedDoc> {
  const { document } = parseHTML(html);
  const result = await Defuddle(document as unknown as Document, url, {
    markdown: true,
  });

  const markdown = (result.content ?? "").trim();
  if (!markdown) throw new ConvertError("empty");

  const domain = new URL(url).hostname;
  return {
    title: (result.title ?? "").trim() || domain,
    author: (result.author ?? "").trim(),
    url,
    domain,
    markdown,
  };
}
