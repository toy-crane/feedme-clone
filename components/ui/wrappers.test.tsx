import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { AlertAction, Alert, AlertTitle } from "./alert";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "./alert-dialog";
import { Card, CardAction, CardContent, CardFooter, CardHeader } from "./card";

// shadcn이 만든 얇은 래퍼들이다. 슬롯 표시와 children 전달만 확인한다.
test("Card 조각들은 각자의 data-slot을 달고 children을 그린다", () => {
  render(
    <Card>
      <CardHeader>
        <CardAction>액션</CardAction>
      </CardHeader>
      <CardContent>내용</CardContent>
      <CardFooter>푸터</CardFooter>
    </Card>,
  );
  expect(screen.getByText("액션")).toHaveAttribute("data-slot", "card-action");
  expect(screen.getByText("푸터")).toHaveAttribute("data-slot", "card-footer");
  expect(screen.getByText("내용")).toHaveAttribute("data-slot", "card-content");
});

test("Alert는 알림 영역 안에 액션을 둘 수 있다", () => {
  render(
    <Alert>
      <AlertTitle>제목</AlertTitle>
      <AlertAction>되돌리기</AlertAction>
    </Alert>,
  );
  expect(screen.getByRole("alert")).toHaveTextContent("제목");
  expect(screen.getByText("되돌리기")).toHaveAttribute("data-slot", "alert-action");
});

test("AlertDialog는 트리거를 달고, 열려 있으면 미디어와 본문을 그린다", () => {
  render(
    <AlertDialog defaultOpen>
      <AlertDialogTrigger>열기</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia>아이콘</AlertDialogMedia>
          <AlertDialogTitle>제목</AlertDialogTitle>
          <AlertDialogDescription>설명</AlertDialogDescription>
        </AlertDialogHeader>
      </AlertDialogContent>
    </AlertDialog>,
  );
  // 모달이 열리면 트리거는 aria-hidden이 되므로 hidden 포함으로 찾는다.
  expect(screen.getByRole("button", { name: "열기", hidden: true })).toHaveAttribute(
    "data-slot",
    "alert-dialog-trigger",
  );
  expect(screen.getByText("아이콘")).toHaveAttribute("data-slot", "alert-dialog-media");
  expect(screen.getByRole("alertdialog")).toHaveTextContent("설명");
});
