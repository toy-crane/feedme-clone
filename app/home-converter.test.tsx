import { render } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";

const h = vi.hoisted(() => ({
  push: vi.fn(),
  savePost: vi.fn(),
  onSave: undefined as undefined | ((post: unknown) => Promise<string>),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: h.push }) }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ client: true }) }));
vi.mock("@/features/saved-posts/saved-posts", () => ({ savePost: h.savePost }));
vi.mock("@/features/url-to-markdown/ui/converter", () => ({
  Converter: (props: { onSave: (post: unknown) => Promise<string> }) => {
    h.onSave = props.onSave;
    return null;
  },
}));

import { HomeConverter } from "./home-converter";

const post = { url: "https://a.example", title: "t", author: "a", markdown: "m" };

beforeEach(() => {
  h.push.mockReset();
  h.savePost.mockReset();
});

test("로그인하지 않았으면 저장 대신 로그인 화면으로 보낸다", async () => {
  render(<HomeConverter userId={null} />);
  expect(await h.onSave!(post)).toBe("skipped");
  expect(h.push).toHaveBeenCalledWith("/auth/login?next=/");
  expect(h.savePost).not.toHaveBeenCalled();
});

test("로그인했으면 내 id로 저장하고 결과를 saved/failed로 알린다", async () => {
  render(<HomeConverter userId="u1" />);

  h.savePost.mockResolvedValue(true);
  expect(await h.onSave!(post)).toBe("saved");
  expect(h.savePost).toHaveBeenCalledWith({ client: true }, "u1", post);

  h.savePost.mockResolvedValue(false);
  expect(await h.onSave!(post)).toBe("failed");
  expect(h.push).not.toHaveBeenCalled();
});
