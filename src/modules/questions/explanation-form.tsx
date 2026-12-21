"use client";

import { useState, useTransition } from "react";
import { Button, Input } from "antd";
import { saveExplanation } from "./actions";

export function ExplanationForm({
  optionId,
  initial,
}: {
  optionId: string;
  initial: string;
}) {
  const [text, setText] = useState(initial);
  const [message, report] = useState("");
  const [pending, start] = useTransition();
  return (
    <form
      className="grid justify-items-start gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () =>
          report((await saveExplanation(optionId, text)).message),
        );
      }}
    >
      <label className="grid w-full gap-2">
        Giải thích (tùy chọn)
        <Input.TextArea
          rows={3}
          value={text}
          disabled={pending}
          onChange={(e) => {
            setText(e.target.value);
            report("");
          }}
        />
      </label>
      <Button type="primary" htmlType="submit" loading={pending}>
        {pending ? "Đang lưu…" : "Lưu lời giải"}
      </Button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
