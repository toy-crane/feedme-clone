"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { postMeta } from "../format";
import { DeletePostButton } from "./delete-post-button";

export type SavedPostRow = {
  id: number;
  title: string;
  author: string;
  url: string;
  savedAt: string;
};

export function SavedPostList({ posts }: { posts: SavedPostRow[] }) {
  const router = useRouter();

  return (
    <ul className="flex flex-col divide-y overflow-hidden rounded-xl ring-1 ring-foreground/10">
      {posts.map((post) => (
        <li key={post.id} className="flex items-center gap-2 pr-2 hover:bg-muted">
          <Link
            href={`/saved/${post.id}`}
            className="flex min-w-0 flex-1 flex-col gap-1 py-3.5 pl-4 outline-none focus-visible:underline"
          >
            <span className="line-clamp-2 font-medium text-balance">{post.title}</span>
            <span className="truncate text-sm text-muted-foreground">{postMeta(post)}</span>
          </Link>
          <DeletePostButton
            id={post.id}
            title={post.title}
            onDeleted={() => router.refresh()}
          />
        </li>
      ))}
    </ul>
  );
}
