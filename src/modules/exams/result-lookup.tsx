"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { lookupLatestResult, type ResultLookupState } from "./result-actions";
import styles from "@/app/home.module.css";

const initialState: ResultLookupState = { status: "idle" };
const dateFormatter = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "long",
  timeZone: "Asia/Ho_Chi_Minh",
});

export function ResultLookup() {
  const [state, action, pending] = useActionState(
    lookupLatestResult,
    initialState,
  );
  const result = state.status === "success" ? state.result : null;

  return (
    <div className={styles.lookupContent}>
      <section className={styles.formPanel}>
        <div>
          <h1 className={styles.formTitle}>Tra cứu kết quả thi</h1>
          <p className={styles.formDescription}>
            Nhập CCCD và ngày sinh đã dùng khi ghi danh để xem kết quả thi gần
            nhất.
          </p>
        </div>
        <form action={action} className={styles.lookupForm}>
          <label className={styles.formLabel}>
            <span>Số CCCD</span>
            <Input
              name="citizenId"
              inputMode="numeric"
              autoComplete="off"
              pattern="[0-9]{12}"
              maxLength={12}
              required
            />
          </label>
          <label className={styles.formLabel}>
            <span>Ngày sinh</span>
            <Input name="dateOfBirth" type="date" required />
          </label>
          {state.status === "error" && (
            <p role="alert" className={styles.formError}>
              {state.message}
            </p>
          )}
          <Button
            type="submit"
            disabled={pending}
            className={styles.formSubmit}
          >
            {pending ? "Đang tra cứu…" : "Tra cứu kết quả"}
          </Button>
        </form>
      </section>

      {result && (
        <section
          aria-live="polite"
          className={`${styles.formPanel} space-y-5`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className={styles.resultEyebrow}>Kết quả thi gần nhất</p>
              <h2 className={styles.resultTitle}>{result.roomName}</h2>
            </div>
            <span
              className={`${styles.resultBadge} ${result.isPassed ? styles.resultPassed : styles.resultFailed}`}
            >
              {result.isPassed ? "Đạt" : "Chưa đạt"}
            </span>
          </div>
          <dl className={styles.resultDetails}>
            <div>
              <dt>Ngày thi</dt>
              <dd>
                {dateFormatter.format(new Date(result.examDate))}
              </dd>
            </div>
            <div>
              <dt>Số câu đúng</dt>
              <dd>{result.correctCount}</dd>
            </div>
            <div>
              <dt>Số câu sai</dt>
              <dd>{result.wrongCount}</dd>
            </div>
          </dl>
        </section>
      )}

    </div>
  );
}
