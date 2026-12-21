"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  examCandidateKey,
  examResultKey,
  examSessionKey,
  type ExamCandidate,
  type ExamResult,
} from "@/modules/exams/exam-session";
import { formatTime } from "@/modules/questions/schema";
import CandidatePageShell from "../../candidate-page-shell";
import homeStyles from "../../home.module.css";

export default function ExamConfirmationPage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [candidate] = useState<ExamCandidate | undefined>(() => {
    if (typeof window === "undefined") return undefined;
    const raw = sessionStorage.getItem(examCandidateKey);
    if (!raw) return undefined;
    try {
      return JSON.parse(raw) as ExamCandidate;
    } catch {
      sessionStorage.removeItem(examCandidateKey);
      return undefined;
    }
  });

  useEffect(() => {
    if (!candidate) {
      router.replace("/thi");
    }
  }, [candidate, router]);

  async function startExam() {
    if (!candidate || busy) return;
    const citizenId = candidate.enteredCitizenId;
    if (!citizenId || !/^\d{12}$/.test(citizenId)) {
      setMessage("Thông tin CCCD đã hết hạn. Vui lòng xác nhận lại.");
      return;
    }

    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/exams/${candidate.examId}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${candidate.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ citizenId }),
        signal: AbortSignal.timeout(15000),
      });
      const data: unknown = await response.json();
      if (!response.ok) {
        setMessage(
          typeof data === "object" &&
            data !== null &&
            "message" in data &&
            typeof data.message === "string"
            ? data.message
            : "Không thể bắt đầu bài thi. Vui lòng thử lại.",
        );
        return;
      }
      if (typeof data !== "object" || data === null) {
        setMessage("Phản hồi không hợp lệ. Vui lòng thử lại.");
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

      const sessionToken =
        "sessionToken" in data ? data.sessionToken : undefined;
      if (typeof sessionToken !== "string" || !/^[\w-]{43}$/.test(sessionToken)) {
        setMessage("Không nhận được phiên làm bài hợp lệ. Vui lòng thử lại.");
        return;
      }
      sessionStorage.setItem(
        examSessionKey,
        `${candidate.examId}.${sessionToken}`,
      );
      router.push("/lam-bai");
    } catch {
      setMessage(
        "Không thể kiểm tra điều kiện dự thi. Vui lòng kiểm tra kết nối và thử lại.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <CandidatePageShell>
      <main className={homeStyles.examPage}>
        <div className={homeStyles.examContent}>
          {candidate ? (
            <section
              className={`${homeStyles.formPanel} mx-auto max-w-lg space-y-5`}
            >
              <h1 className="text-2xl font-semibold">Xác nhận thông tin</h1>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <dt className="text-slate-500">Phòng thi</dt>
                <dd className="font-semibold">{candidate.roomName}</dd>
                <dt className="text-slate-500">Thí sinh</dt>
                <dd>{candidate.candidate.fullName}</dd>
                <dt className="text-slate-500">CCCD</dt>
                <dd>{candidate.candidate.citizenId}</dd>
                {candidate.candidate.phoneNumber && (
                  <>
                    <dt className="text-slate-500">Số điện thoại</dt>
                    <dd>{candidate.candidate.phoneNumber}</dd>
                  </>
                )}
                <dt className="text-slate-500">Kỳ thi</dt>
                <dd>{candidate.examName}</dd>
                <dt className="text-slate-500">Số câu</dt>
                <dd>{candidate.total}</dd>
                <dt className="text-slate-500">Điểm đạt</dt>
                <dd>{candidate.passingScore} câu đúng</dd>
                <dt className="text-slate-500">Thời gian</dt>
                <dd>
                  {formatTime(new Date(candidate.startAt))} –{" "}
                  {formatTime(new Date(candidate.endAt))}
                </dd>
              </dl>
              <section className="space-y-2 text-sm">
                <h2 className="font-semibold">Cách làm bài</h2>
                <p>
                  Mỗi câu có thể chọn một đáp án hoặc bỏ trống. Hệ thống tự động
                  lưu lựa chọn.
                </p>
                <p>
                  Có thể chuyển câu và đổi đáp án trong thời gian làm bài. Nhấn
                  “Nộp bài” để kết thúc.
                </p>
              </section>
              {message && (
                <p
                  className="rounded-lg border border-rose-200/50 bg-rose-950/25 p-3 text-sm"
                  role="alert"
                >
                  {message}
                </p>
              )}
              <div className="flex gap-3">
                <Button
                  className="bg-blue-700"
                  onClick={startExam}
                  disabled={busy}
                >
                  {busy ? "Đang kiểm tra giờ thi…" : "Bắt đầu làm bài"}
                </Button>
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() => {
                    sessionStorage.removeItem(examCandidateKey);
                    router.push("/thi");
                  }}
                >
                  Không phải tôi
                </Button>
              </div>
            </section>
          ) : null}
        </div>
      </main>
    </CandidatePageShell>
  );
}
