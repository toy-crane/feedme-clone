"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { postDomain, savedDateLabel } from "@/features/saved-posts/format";
import { DeletePostButton } from "@/features/saved-posts/ui/delete-post-button";
import { ResultPanel } from "@/features/url-to-markdown/ui/result-panel";

type Props = {
  post: {
    id: number;
    title: string;
    author: string;
    url: string;
    markdown: string;
    savedAt: string;
  };
};

// 저장한 글(saved-posts)에 변환 결과의 읽기 화면(url-to-markdown)을 이어 붙인다.
export function SavedPostView({ post }: Props) {
  const router = useRouter();

  return (
    <>
      <Link
        href="/saved"
        className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-2 self-start" })}
      >
        <ArrowLeftIcon data-icon="inline-start" />
        저장한 글
      </Link>
      <ResultPanel
        title={post.title}
        author={post.author}
        markdown={post.markdown}
        meta={
          <p className="flex flex-wrap items-baseline gap-x-1.5">
            {post.author ? <span>{post.author}</span> : null}
            {post.author ? <span aria-hidden>·</span> : null}
            <a
              href={post.url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4"
            >
              {postDomain(post.url)}
            </a>
            <span aria-hidden>·</span>
            <span>{savedDateLabel(post.savedAt)}에 저장</span>
          </p>
        }
        actions={
          <DeletePostButton
            id={post.id}
            title={post.title}
            labeled
            onDeleted={() => {
              router.push("/saved");
              router.refresh();
            }}
          />
        }
      />
    </>
  );
}
