"use client";
export default function ErrorView({ retry }: { retry: () => void }) {
  return (
    <div role="alert" className="rounded-xl border bg-white p-6">
      <p>Không thể tải dữ liệu câu hỏi.</p>
      <button className="mt-3 text-blue-700" onClick={retry}>
        Thử lại
      </button>
    </div>
  );
}
