export function postDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function savedDateLabel(savedAt: string): string {
  const date = new Date(savedAt);
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
}

export function postMeta(post: { author: string; url: string; savedAt: string }): string {
  return [post.author, postDomain(post.url), savedDateLabel(post.savedAt)]
    .filter(Boolean)
    .join(" · ");
}
