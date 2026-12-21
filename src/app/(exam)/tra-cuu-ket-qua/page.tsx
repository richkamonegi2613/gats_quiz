import { ResultLookup } from "@/modules/exams/result-lookup";
import CandidatePageShell from "../../candidate-page-shell";
import styles from "../../home.module.css";

export const metadata = {
  title: "Tra cứu kết quả thi",
  description: "Tra cứu kết quả thi sát hạch gần nhất bằng CCCD và ngày sinh.",
};

export default function ResultLookupPage() {
  return (
    <CandidatePageShell>
      <main className={styles.examPage}>
        <ResultLookup />
      </main>
    </CandidatePageShell>
  );
}
