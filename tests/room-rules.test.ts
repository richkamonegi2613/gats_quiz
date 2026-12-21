import assert from "node:assert/strict";
import test from "node:test";
import { validPaperQuestion } from "../src/modules/exams/questions";
import { rosterClosedReason } from "../src/modules/rooms/schema";

test("categorized database questions with nullable images are eligible for opening and issuing papers", () => {
  const question = {
    id: BigInt(1),
    categoryId: BigInt(2),
    content: "Câu hỏi",
    imageUrl: null,
    isActive: true,
    options: [1, 2, 3, 4].map((n) => ({
      id: BigInt(n),
      sortOrder: n,
      content: String(n),
      imageUrl: null,
      isCorrect: n === 1,
    })),
  };
  for (const count of [2, 3, 4]) {
    assert.ok(
      validPaperQuestion({
        ...question,
        options: question.options.slice(0, count),
      }),
    );
  }
  assert.equal(
    validPaperQuestion({ ...question, options: question.options.slice(0, 1) }),
    false,
  );
  assert.equal(
    validPaperQuestion({ ...question, options: question.options.slice(1) }),
    false,
  );
});

test("roster closes at the exact start time and stays locked after manual closure", () => {
  const room = {
    status: "OPEN" as const,
    startAt: new Date(1000),
    endAt: new Date(2000),
  };
  assert.equal(rosterClosedReason(room, new Date(999)), null);
  assert.ok(rosterClosedReason(room, new Date(1000)));
  assert.ok(rosterClosedReason({ ...room, status: "CLOSED" }, new Date(999)));
});
