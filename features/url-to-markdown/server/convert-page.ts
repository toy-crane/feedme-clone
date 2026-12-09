import { Defuddle } from "defuddle/node";
import { parseHTML } from "linkedom";

import { ConvertError } from "./errors";
import { fetchPage } from "./fetch-page";

export type ConvertedPage = {
  title: string;
  author: string;
  markdown: string;
};

export async function convertHtml(
  html: string,
  pageUrl: string
): Promise<ConvertedPage> {
  const { document } = parseHTML(html);
  // useAsync를 끄면 입력한 주소 외의 제3자 API를 호출하지 않는다.
  const result = await Defuddle(document as unknown as Document, pageUrl, {
    markdown: true,
    useAsync: false,
  });
  const markdown = (result.content ?? "").trim();
  if (!markdown) {
    throw new ConvertError("NO_CONTENT", "본문을 찾지 못했어요.");
  }
  return {
    title: (result.title ?? "").trim(),
    author: (result.author ?? "").trim(),
    markdown,
  };
}

export async function convertUrl(url: string): Promise<ConvertedPage> {
  const { html, finalUrl } = await fetchPage(url);
  return convertHtml(html, finalUrl);
}
