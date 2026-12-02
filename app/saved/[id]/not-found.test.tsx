import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import SavedPostNotFound from "./not-found";

test("찾을 수 없다는 안내와 목록으로 돌아가는 링크를 보여 준다", () => {
  render(<SavedPostNotFound />);
  expect(screen.getByText("찾을 수 없는 글이에요")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "저장한 글로 돌아가기" })).toHaveAttribute(
    "href",
    "/saved",
  );
});
