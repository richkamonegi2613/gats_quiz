"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  examCandidateKey,
  type ExamCandidate,
} from "@/modules/exams/exam-session";
import CandidatePageShell from "../../candidate-page-shell";
import homeStyles from "../../home.module.css";

export default function ExamEntryPage() {
  const router = useRouter();
  const [citizenId, setCitizenId] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function identify(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/exams/identify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          citizenId,
          roomId: new URLSearchParams(location.search).get("phong"),
        }),
        signal: AbortSignal.timeout(15000),
      });
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.message);
        return;
      }
      sessionStorage.setItem(
        examCandidateKey,
        JSON.stringify({
          ...(data as ExamCandidate),
          enteredCitizenId: citizenId,
        }),
      );
      router.push("/xac-nhan-thong-tin");
    } catch {
      setMessage("Chưa xác nhận được thao tác. Kiểm tra kết nối và thử lại.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <CandidatePageShell>
      <main className={homeStyles.examPage}>
        <div className={homeStyles.examContent}>
          <section className={`${homeStyles.formPanel} mx-auto max-w-lg`}>
            <h1 className={homeStyles.formTitle}>Vào phòng thi</h1>
            <p className={homeStyles.formDescription}>
              Nhập CCCD đã dùng khi ghi danh để xác nhận thông tin.
            </p>
            <form className="space-y-4" onSubmit={identify}>
              <label className={homeStyles.formLabel}>
                <span>Số CCCD</span>
                <Input
                  type="text"
                  required
                  inputMode="numeric"
                  autoComplete="off"
                  pattern="[0-9]{12}"
                  maxLength={12}
                  value={citizenId}
                  onChange={(event) => setCitizenId(event.target.value)}
                  placeholder="Nhập 12 số CCCD"
                />
              </label>
              <Button
                type="submit"
                disabled={busy}
                className={homeStyles.formSubmit}
              >
                {busy ? "Đang kiểm tra…" : "Kiểm tra thông tin"}
              </Button>
            </form>
          </section>
          <p className={homeStyles.formStatus} role="status">
            {busy ? "Đang xử lý…" : message}
          </p>
        </div>
      </main>
    </CandidatePageShell>
  );
}
