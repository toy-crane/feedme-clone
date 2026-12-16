import type { ComponentProps } from "react";
import Markdown from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";

// 변환 결과는 외부 페이지에서 온 내용이다. 원시 HTML은 렌더링하지 않고,
// 남는 요소도 rehype-sanitize로 걸러서 스크립트가 실행될 길을 막는다.
const components: ComponentProps<typeof Markdown>["components"] = {
  h1: (props) => <h2 className="mt-7 mb-2 text-xl font-semibold tracking-tight" {...props} />,
  h2: (props) => <h2 className="mt-7 mb-2 text-lg font-semibold tracking-tight" {...props} />,
  h3: (props) => <h3 className="mt-5 mb-1.5 text-base font-semibold" {...props} />,
  h4: (props) => <h4 className="mt-4 mb-1 font-semibold" {...props} />,
  p: (props) => <p className="mb-3.5" {...props} />,
  ul: (props) => <ul className="mb-3.5 list-disc pl-5" {...props} />,
  ol: (props) => <ol className="mb-3.5 list-decimal pl-5" {...props} />,
  li: (props) => <li className="my-0.5" {...props} />,
  a: ({ href, ...props }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="underline underline-offset-3"
      {...props}
    />
  ),
  blockquote: (props) => (
    <blockquote className="mb-3.5 border-l-3 border-border pl-3.5 text-muted-foreground" {...props} />
  ),
  pre: (props) => (
    <pre className="mb-3.5 overflow-x-auto rounded-lg bg-muted px-3.5 py-3 text-[13px] leading-relaxed [&_code]:bg-transparent [&_code]:p-0" {...props} />
  ),
  code: (props) => (
    <code className="rounded bg-muted px-1.5 py-px font-mono text-[0.87em]" {...props} />
  ),
  // eslint-disable-next-line @next/next/no-img-element -- 임의 사이트의 이미지라 next/image 최적화 대상이 아니다.
  img: ({ alt, ...props }) => <img alt={alt ?? ""} loading="lazy" className="my-2 h-auto max-w-full rounded-lg" {...props} />,
  table: (props) => (
    <div className="mb-3.5 overflow-x-auto">
      <table className="w-full border-collapse text-sm" {...props} />
    </div>
  ),
  th: (props) => <th className="border border-border bg-muted px-2.5 py-1.5 text-left font-medium" {...props} />,
  td: (props) => <td className="border border-border px-2.5 py-1.5" {...props} />,
  hr: (props) => <hr className="my-6 border-border" {...props} />,
};

export function MarkdownView({ markdown }: { markdown: string }) {
  return (
    <div className="text-[15px] leading-[1.75] wrap-anywhere [&>:first-child]:mt-0">
      <Markdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSanitize]}
        components={components}
      >
        {markdown}
      </Markdown>
    </div>
  );
}
