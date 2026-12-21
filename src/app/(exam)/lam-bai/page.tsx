"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "antd";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Picture } from "@/modules/questions/presentation";
import {
  examCandidateKey,
  examResultKey,
  examSessionKey,
  type ExamCandidate,
  type ExamPaper,
  type ExamResult,
} from "@/modules/exams/exam-session";
import CandidatePageShell from "../../candidate-page-shell";
import homeStyles from "../../home.module.css";

export default function ExamTakePage() {
  const router = useRouter();
  const [sessionKey, setSessionKey] = useState("");
  const [paper, setPaper] = useState<ExamPaper>();
  const [index, select] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [remaining, setRemaining] = useState(0);
  const lock = useRef(false);
  const deadline = useRef(0);

  const request = useCallback(async function request(
    method: "GET" | "POST" | "PATCH" | "PUT",
    key: string,
    answer?: { questionId: string; optionId: string | null },
    identity?: string,
  ) {
    if (lock.current) return;
    if (!/^[1-9]\d{0,18}\.[\w-]{43}$/.test(key)) {
      sessionStorage.removeItem(examSessionKey);
      setSessionKey("");
      setMessage("Phiên thi không hợp lệ.");
      return;
    }
    lock.current = true;
    setBusy(true);
    setMessage("");
    const [id, token] = key.split(".");
    try {
      const response = await fetch("/api/exams/" + id, {
        method,
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body:
          method === "POST"
            ? JSON.stringify({ citizenId: identity })
            : answer
              ? JSON.stringify(answer)
              : undefined,
        signal: AbortSignal.timeout(15000),
      });
      const data = await response.json();
      if (!response.ok) {
        if (method === "GET" && [401, 403, 404].includes(response.status)) {
          sessionStorage.removeItem(examSessionKey);
          setSessionKey("");
          sessionStorage.removeItem(examCandidateKey);
          router.replace("/thi");
        }
        setMessage(data.message);
        return;
      }
      if ("correctCount" in data) {
        sessionStorage.setItem(
          examResultKey,
          JSON.stringify(data as ExamResult),
        );
        sessionStorage.removeItem(examSessionKey);
        sessionStorage.removeItem(examCandidateKey);
        router.replace("/ket-qua");
        return;
      }
      if (answer) {
        setMessage("");
        setPaper(
          (old) =>
            old && {
              ...old,
              questions: old.questions.map((question) =>
                question.id === answer.questionId
                  ? { ...question, selectedOptionId: answer.optionId }
                  : question,
              ),
            },
        );
        return;
      }
      const session = id + "." + data.sessionToken;
      setSessionKey(session);
      sessionStorage.setItem(examSessionKey, session);
      deadline.current =
        performance.now() +
        Date.parse(data.endAt) -
        Number(response.headers.get("X-Server-Time"));
      setRemaining(
        Math.max(0, Math.ceil((deadline.current - performance.now()) / 1000)),
      );
      setPaper(data as ExamPaper);
    } catch {
      setMessage(
        method === "PATCH" || method === "PUT"
          ? "Mất kết nối trước khi nhận xác nhận. Tải lại bài để kiểm tra đáp án và kết quả đã lưu."
          : "Chưa xác nhận được thao tác. Kiểm tra kết nối và thử lại.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }, [router]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const storedSession = sessionStorage.getItem(examSessionKey);
      if (storedSession) {
        setSessionKey(storedSession);
        void request("GET", storedSession);
        return;
      }
      const rawCandidate = sessionStorage.getItem(examCandidateKey);
      if (!rawCandidate) {
        router.replace("/thi");
        return;
      }
      try {
        const candidate = JSON.parse(rawCandidate) as ExamCandidate;
        if (
          !candidate.enteredCitizenId ||
          !/^\d{12}$/.test(candidate.enteredCitizenId)
        ) {
          sessionStorage.removeItem(examCandidateKey);
          setMessage("Thông tin CCCD đã hết hạn. Vui lòng xác nhận lại.");
          router.replace("/thi");
          return;
        }
        void request(
          "POST",
          candidate.examId + "." + candidate.token,
          undefined,
          candidate.enteredCitizenId,
        );
      } catch {
        sessionStorage.removeItem(examCandidateKey);
        router.replace("/thi");
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [request, router]);

  useEffect(() => {
    if (!paper) return;
    const timer = setInterval(() => {
      const seconds = Math.max(
        0,
        Math.ceil((deadline.current - performance.now()) / 1000),
      );
      setRemaining(seconds);
      if (!seconds && !lock.current) {
        clearInterval(timer);
        void request("PUT", sessionKey);
      }
    }, 500);
    return () => clearInterval(timer);
  }, [paper, sessionKey, request]);

  function exit() {
    sessionStorage.removeItem(examSessionKey);
    sessionStorage.removeItem(examCandidateKey);
    router.replace("/thi");
  }

  const question = paper?.questions[index];
  const unanswered =
    paper?.questions.filter((item) => !item.selectedOptionId).length ?? 0;

  if (!paper || !question) {
    return (
      <CandidatePageShell>
        <main className={homeStyles.examPage}>
          <div className={homeStyles.examContent}>
            <Card className="mx-auto w-full max-w-lg space-y-5 p-6 sm:p-8">
              <div className="space-y-3" aria-live="polite">
                <p className="text-sm font-semibold tracking-wide text-amber-700">
                  {busy ? "ĐANG XÁC NHẬN PHIÊN THI" : "TRẠNG THÁI BÀI THI"}
                </p>
                <h1 className="text-2xl font-semibold">
                  {busy ? "Đang tải bài thi" : "Không thể tải bài thi"}
                </h1>
                <p className="rounded-lg bg-amber-50 p-4 text-sm leading-6 text-amber-950">
                  {message ||
                    (busy
                      ? "Vui lòng đợi trong khi hệ thống xác nhận phiên thi."
                      : "Vui lòng quay lại trang vào thi để tiếp tục.")}
                </p>
              </div>
              {!busy && (
                <Button onClick={exit} variant="outline">
                  Quay lại trang vào thi
                </Button>
              )}
            </Card>
          </div>
        </main>
      </CandidatePageShell>
    );
  }

  return (
    <CandidatePageShell>
      <main className={homeStyles.examPage}>
        <div className={homeStyles.examContent}>
          <div className="space-y-5 rounded-2xl border border-white/70 bg-white/20 p-5 shadow-2xl backdrop-blur-xl">
            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div>
              <Card className="min-w-0 space-y-5 p-5 sm:p-7">
                <div className="space-y-3">
                  <h2 className="text-lg leading-relaxed font-semibold break-words whitespace-pre-wrap">
                    Câu {index + 1}: {question.content}
                  </h2>
                  <Picture src={question.imageUrl} />
                </div>
                <fieldset
                  className="space-y-3"
                  disabled={busy || remaining === 0}
                >
                  <legend className="mb-3 text-sm font-medium text-slate-500">
                    Chọn một đáp án
                  </legend>
                  {question.options.map((option, optionIndex) => (
                    <label
                      key={option.id}
                      className={`grid cursor-pointer grid-cols-[1rem_1.5rem_minmax(0,1fr)] items-center gap-3 rounded-xl border p-4 transition-colors ${question.selectedOptionId === option.id ? "border-blue-600 bg-blue-50 ring-1 ring-blue-600" : "border-slate-200 hover:border-blue-300 hover:bg-slate-50"}`}
                    >
                      <input
                        type="radio"
                        className="size-4 accent-blue-700"
                        name="answer"
                        checked={question.selectedOptionId === option.id}
                        onChange={() =>
                          void request("PATCH", sessionKey, {
                            questionId: question.id,
                            optionId: option.id,
                          })
                        }
                      />
                      <strong className="text-center text-blue-800">
                        {"ABCD"[optionIndex]}.
                      </strong>
                      <span className="min-w-0 break-words whitespace-pre-wrap">
                        {option.content}
                        <Picture src={option.imageUrl} />
                      </span>
                    </label>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    disabled={
                      question.selectedOptionId === null ||
                      busy ||
                      remaining === 0
                    }
                    onClick={() =>
                      void request("PATCH", sessionKey, {
                        questionId: question.id,
                        optionId: null,
                      })
                    }
                  >
                    Bỏ chọn đáp án
                  </Button>
                </fieldset>
                {remaining === 0 && (
                  <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                    Đã hết giờ. Bài thi đang được nộp.
                  </p>
                )}
                <div className="flex justify-between border-t pt-4">
                  <Button
                    variant="outline"
                    disabled={!index || busy}
                    onClick={() => select(index - 1)}
                  >
                    Câu trước
                  </Button>
                  <Button
                    className="bg-blue-700"
                    disabled={index === paper.questions.length - 1 || busy}
                    onClick={() => select(index + 1)}
                  >
                    Câu tiếp theo
                  </Button>
                </div>
              </Card>
            </div>
            <Card className="space-y-4 p-5">
              <div
                className={`rounded-xl border px-4 py-2 text-center ${remaining <= 300 ? "border-rose-200 bg-rose-50 text-rose-800" : "border-slate-200 bg-slate-50 text-slate-900"}`}
                aria-live="polite"
              >
                <p className="text-xs font-medium">Thời gian còn lại</p>
                <p className="text-2xl font-bold tabular-nums">
                  {Math.floor(remaining / 60)}:
                  {String(remaining % 60).padStart(2, "0")}
                </p>
              </div>
              <h2 className="font-semibold">Danh sách câu hỏi</h2>
              <nav
                className="grid grid-cols-6 gap-2 sm:grid-cols-8 lg:grid-cols-5"
                aria-label="Chuyển đến câu hỏi"
              >
                {paper.questions.map((item, questionIndex) => (
                  <button
                    key={item.id}
                    type="button"
                    disabled={busy}
                    aria-label={`Câu ${questionIndex + 1}${item.selectedOptionId ? ", đã trả lời" : ", chưa trả lời"}`}
                    aria-current={
                      questionIndex === index ? "step" : undefined
                    }
                    className={`rounded-lg border py-2 text-sm font-semibold transition-colors disabled:opacity-60 aria-current:border-blue-700 aria-current:bg-blue-700 aria-current:text-white ${item.selectedOptionId ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-slate-200 bg-white text-slate-600"}`}
                    onClick={() => select(questionIndex)}
                  >
                    {questionIndex + 1}
                  </button>
                ))}
              </nav>
              <div className="flex items-center gap-5 text-sm text-slate-600">
                <span className="flex items-center gap-2">
                  <span
                    className="size-4 rounded border border-slate-300 bg-white"
                    aria-hidden="true"
                  />
                  Chưa làm
                </span>
                <span className="flex items-center gap-2">
                  <span
                    className="size-4 rounded border border-emerald-300 bg-emerald-100"
                    aria-hidden="true"
                  />
                  Đã làm
                </span>
              </div>
              <Button
                className="w-full bg-blue-700"
                disabled={busy}
                onClick={() => {
                  if (remaining === 0) {
                    void request("PUT", sessionKey);
                    return;
                  }
                  Modal.confirm({
                    title: "Xác nhận nộp bài?",
                    content: unanswered
                      ? `Còn ${unanswered} câu chưa trả lời. Sau khi nộp, đáp án không thể thay đổi.`
                      : `Bạn đã trả lời tất cả ${paper.questions.length} câu. Sau khi nộp, đáp án không thể thay đổi.`,
                    okText: "Nộp bài",
                    cancelText: "Kiểm tra lại",
                    centered: true,
                    onOk: () => {
                      void request("PUT", sessionKey);
                    },
                  });
                }}
              >
                {busy ? "Đang lưu / nộp bài…" : "Nộp bài"}
              </Button>
            </Card>
            </div>
          </div>
          <p className="text-center text-sm text-white" role="status">
            {message}
          </p>
        </div>
      </main>
    </CandidatePageShell>
  );
}
