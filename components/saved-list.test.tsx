import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

const refresh = vi.fn();
let search = "";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh }),
  useSearchParams: () => new URLSearchParams(search),
}));

import { SavedList } from "@/components/saved-list";

const DOCS = [
  {
    id: "b2",
    title: "Small pull requests ship faster, and it is not about the code",
    domain: "notes.lindqvist.dev",
    saved_at: "2026-12-16T00:41:00Z",
  },
  {
    id: "a1",
    title: "Postgres 인덱스, 언제 만들고 언제 지울까",
    domain: "tech.harubase.co.kr",
    saved_at: "2026-12-15T03:00:00Z",
  },
];

describe("저장한 글 목록", () => {
  test("받은 순서대로 제목, 도메인, 저장한 날짜를 보여 주고 다시 보기로 연결한다", () => {
    render(<SavedList docs={DOCS} />);
    const list = screen.getByRole("list", { name: "저장한 글 목록" });
    const links = within(list).getAllByRole("link");

    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute("href", "/saved/b2");
    expect(links[0]).toHaveTextContent(DOCS[0].title);
    expect(links[0]).toHaveTextContent("notes.lindqvist.dev");
    expect(links[0]).toHaveTextContent("2026. 12. 16.");
    expect(links[1]).toHaveAttribute("href", "/saved/a1");
    expect(links[1]).toHaveTextContent("2026. 12. 15.");
  });

  test("저장한 글이 없으면 빈 상태와 변환하러 가는 링크를 보여 준다", () => {
    render(<SavedList docs={[]} />);
    expect(screen.getByText("아직 저장한 글이 없어요")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "변환하러 가기" })).toHaveAttribute("href", "/");
    expect(screen.queryByRole("list", { name: "저장한 글 목록" })).not.toBeInTheDocument();
  });

  test("목록을 불러오지 못하면 알리고, 다시 시도하면 화면을 새로 받는다", () => {
    render(<SavedList docs={null} />);
    expect(screen.getByRole("alert")).toHaveTextContent("저장한 글을 불러오지 못했어요");
    expect(screen.queryByText("아직 저장한 글이 없어요")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "다시 시도" }));
    expect(refresh).toHaveBeenCalled();
  });

  test("방금 삭제한 글이 있으면 목록 위에 삭제했다는 안내를 보여 주고 주소에서 지운다", () => {
    search = "deleted=Writing";
    window.history.pushState(null, "", "/saved?deleted=Writing");
    render(<SavedList docs={[]} deletedTitle="Writing for busy readers" />);
    expect(screen.getByRole("status")).toHaveTextContent("“Writing for busy readers”을(를) 삭제했어요");
    expect(screen.getByText("아직 저장한 글이 없어요")).toBeInTheDocument();
    expect(window.location.search).toBe("");
  });

  test("뒤로 가기로 돌아와 주소에 삭제 표시가 없으면 안내를 다시 보여 주지 않는다", () => {
    search = "";
    render(<SavedList docs={[]} deletedTitle="Writing for busy readers" />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  test("삭제 안내가 없으면 상태 알림도 없다", () => {
    render(<SavedList docs={DOCS} />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
