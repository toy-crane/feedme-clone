import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";

const h = vi.hoisted(() => ({
  refresh: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn() },
  update: vi.fn(),
  eq: vi.fn(),
  result: { data: [{ id: "u1" }], error: null } as unknown,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: h.refresh }) }));
vi.mock("sonner", () => ({ toast: h.toast }));
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    from: () => ({
      update: (values: unknown) => {
        h.update(values);
        return {
          eq: (...args: unknown[]) => {
            h.eq(...args);
            return { select: async () => h.result };
          },
        };
      },
    }),
  }),
}));

import { SettingsForm } from "./settings-form";

beforeEach(() => {
  Object.values(h.toast).forEach((fn) => fn.mockReset());
  h.refresh.mockReset();
  h.update.mockReset();
  h.eq.mockReset();
  h.result = { data: [{ id: "u1" }], error: null };
});

function setup(displayName = "민지") {
  render(<SettingsForm userId="u1" email="me@example.com" displayName={displayName} />);
  return screen.getByLabelText("표시 이름");
}

test("이메일은 읽기 전용으로, 표시 이름은 기존 값으로 채워 보여 준다", () => {
  const name = setup();
  expect(screen.getByLabelText("이메일")).toHaveValue("me@example.com");
  expect(screen.getByLabelText("이메일")).toBeDisabled();
  expect(name).toHaveValue("민지");
});

test("저장하면 앞뒤 공백을 지운 이름으로 내 프로필을 갱신한다", async () => {
  const name = setup();
  fireEvent.change(name, { target: { value: "  지수  " } });
  fireEvent.submit(name.closest("form")!);
  await waitFor(() => expect(h.toast.success).toHaveBeenCalledWith("저장했어요."));
  expect(h.update).toHaveBeenCalledWith({ display_name: "지수" });
  expect(h.eq).toHaveBeenCalledWith("id", "u1");
  expect(h.refresh).toHaveBeenCalled();
});

test("이름을 비우면 null로 저장한다", async () => {
  const name = setup();
  fireEvent.change(name, { target: { value: "   " } });
  fireEvent.submit(name.closest("form")!);
  await waitFor(() => expect(h.toast.success).toHaveBeenCalled());
  expect(h.update).toHaveBeenCalledWith({ display_name: null });
});

test("오류가 나면 실패를 알리고 새로고침하지 않는다", async () => {
  h.result = { data: null, error: { message: "boom" } };
  const name = setup();
  fireEvent.submit(name.closest("form")!);
  await waitFor(() => expect(h.toast.error).toHaveBeenCalled());
  expect(h.toast.success).not.toHaveBeenCalled();
  expect(h.refresh).not.toHaveBeenCalled();
});

test("갱신된 행이 없으면(남의 프로필 등) 실패로 본다", async () => {
  h.result = { data: [], error: null };
  const name = setup();
  fireEvent.submit(name.closest("form")!);
  await waitFor(() => expect(h.toast.error).toHaveBeenCalled());
  expect(h.toast.success).not.toHaveBeenCalled();
});
