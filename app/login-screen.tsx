"use client";

import { useState, type FormEvent } from "react";

export default function LoginScreen({ onSuccess }: { onSuccess: () => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/demo-auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ username, password }),
      });
      const result = await response.json() as { message?: string; authenticated?: boolean };
      if (!response.ok || !result.authenticated) {
        setError(result.message || "아이디 또는 비밀번호를 확인해 주세요.");
        return;
      }
      onSuccess();
    } catch {
      setError("서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card" aria-labelledby="login-title">
        <div className="auth-emblem" aria-hidden="true"><img src="/robots/boramae-cleaning-robot-mark-v1.png" alt="" /></div>
        <h1 id="login-title">정비 관리 시스템</h1>
        <p className="auth-description">등록된 계정으로 로그인해 주세요.</p>
        <form onSubmit={submit}>
          <label htmlFor="login-username">아이디</label>
          <input
            id="login-username"
            name="username"
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            maxLength={80}
            required
          />
          <label htmlFor="login-password">비밀번호</label>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            maxLength={200}
            required
          />
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button type="submit" className="auth-submit" disabled={busy}>
            {busy ? "확인 중..." : "로그인"}
          </button>
        </form>
        <p className="auth-footnote">시연용 단일 계정 · 로그인 정보는 브라우저에 저장되지 않습니다.</p>
      </section>
    </main>
  );
}
