import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";

const h = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn(), signOut: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: h.push, refresh: h.refresh }) }));
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ auth: { signOut: h.signOut } }),
}));

import { SignOutButton } from "./sign-out-button";

test("로그아웃하면 세션을 끊고 홈으로 가서 서버 화면을 새로고친다", async () => {
  h.signOut.mockResolvedValue({ error: null });
  render(<SignOutButton />);
  fireEvent.click(screen.getByRole("button", { name: "로그아웃" }));
  await waitFor(() => expect(h.push).toHaveBeenCalledWith("/"));
  expect(h.signOut).toHaveBeenCalled();
  expect(h.refresh).toHaveBeenCalled();
});
