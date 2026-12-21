"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Picture } from "@/modules/questions/presentation";
import {
  examResultKey,
  examSessionKey,
  type ExamResult,
} from "@/modules/exams/exam-session";
import CandidatePageShell from "../../candidate-page-shell";
import homeStyles from "../../home.module.css";

export default function ExamResultPage() {
  const router = useRouter();
  const [result] = useState<ExamResult | undefined>(() => {
    if (typeof window === "undefined") return undefined;
    const raw = sessionStorage.getItem(examResultKey);
    if (!raw) return undefined;
    try {
      return JSON.parse(raw) as ExamResult;
    } catch {
      sessionStorage.removeItem(examResultKey);
      return undefined;
    }
  });

  useEffect(() => {
    if (!result) {
      if (sessionStorage.getItem(examSessionKey)) {
        router.replace("/lam-bai");
      } else {
        router.replace("/thi");
      }
    }
  }, [result, router]);

  function exit() {
    sessionStorage.removeItem(examResultKey);
    router.replace("/thi");
  }

  if (!result) return null;

  return (
    <CandidatePageShell>
      <main className={homeStyles.examPage}>
        <div className={homeStyles.examContent}>
          <div className="space-y-6 rounded-2xl border border-white/70 bg-white/20 p-4 shadow-2xl backdrop-blur-xl sm:p-6">
            <section aria-label="Kết quả thi">
              <Card className="p-5 sm:p-6">
                <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-center">
                  <h1
                    className={`text-xl font-bold break-words ${result.isPassed ? "text-emerald-700" : "text-rose-700"}`}
                  >
                    {result.isPassed ? "Đạt" : "Chưa đạt"}
                  </h1>
                  <div className="rounded-xl bg-slate-50 px-6 py-3 text-center">
                    <strong className="block text-3xl tabular-nums">
                      {result.correctCount}/{result.total}
                    </strong>
                    <span className="text-sm text-slate-600">
                      câu trả lời đúng
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                    <Button className="bg-blue-700" onClick={exit}>
                      Kết thúc
                    </Button>
                  </div>
                </div>
              </Card>
            </section>
            <section className="space-y-4" aria-label="Chi tiết kết quả">
              <div className="flex flex-wrap items-end justify-between gap-2 text-white">
                <h2 className="text-xl font-bold">Xem lại bài thi</h2>
                <p className="text-sm text-white/85">
                  {result.questions.length} câu hỏi
                </p>
              </div>
              {result.questions.map((question, questionIndex) => (
                <Card key={question.id} className="overflow-hidden gap-0 p-0 py-0">
                  <div className="flex items-center justify-between gap-3 border-b bg-slate-50 px-5 py-4">
                    <h3 className="min-w-0 flex-1 leading-relaxed font-semibold break-words whitespace-pre-wrap">
                      Câu {questionIndex + 1}: {question.content}
                    </h3>
                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-sm font-semibold ${question.isCorrect ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"}`}
                    >
                      {question.isCorrect
                        ? "Đúng"
                        : question.selectedOptionId
                          ? "Sai"
                          : "Chưa trả lời"}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0 p-5 sm:p-6">
                    <Picture src={question.imageUrl} />
                    <ul className="m-0 space-y-3">
                      {question.options.map((option, optionIndex) => {
                        const selected =
                          option.id === question.selectedOptionId;
                        const correct = option.id === question.correctOptionId;
                        return (
                          <li
                            key={option.id}
                            className={`rounded-xl border p-4 ${correct ? "border-emerald-300 bg-emerald-50" : selected ? "border-rose-300 bg-rose-50" : "border-slate-200 bg-white"}`}
                          >
                            <div className="grid grid-cols-[1.75rem_minmax(0,1fr)] items-center gap-3">
                              <span
                                className={`flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${correct ? "bg-emerald-200 text-emerald-900" : selected ? "bg-rose-200 text-rose-900" : "bg-slate-100 text-slate-600"}`}
                              >
                                {"ABCD"[optionIndex]}
                              </span>
                              <div className="min-w-0 flex-1 space-y-2">
                                <p className="break-words whitespace-pre-wrap">
                                  {option.content}
                                </p>
                                <Picture src={option.imageUrl} />
                                {(selected || correct) && (
                                  <p
                                    className={`text-sm font-semibold ${correct ? "text-emerald-800" : "text-rose-800"}`}
                                  >
                                    {selected && correct
                                      ? "Bạn đã chọn · Đáp án đúng"
                                      : correct
                                        ? "Đáp án đúng"
                                        : "Bạn đã chọn · Đáp án sai"}
                                  </p>
                                )}
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </Card>
              ))}
            </section>
          </div>
        </div>
      </main>
    </CandidatePageShell>
  );
}
