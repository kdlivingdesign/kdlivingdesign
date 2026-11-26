"use client";

import { useRef, useState } from "react";
import { api, Dialog, Failure, PasswordField, words } from "./shared";

export default function SignIn({ lang, onLogin }) {
  const t = words(lang);
  const [credentials, setCredentials] = useState({ username: "", password: "" });
  const [challenge, setChallenge] = useState(null);
  const [position, setPosition] = useState(0);
  const [answer, setAnswer] = useState("");
  const [mode, setMode] = useState("slider");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);

  async function newChallenge() {
    const value = await api("auth/challenge", "POST", { username: credentials.username.trim() });
    setPosition(0);
    setAnswer("");
    setChallenge(value);
  }
  async function begin(event) {
    event.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      await newChallenge();
    } catch (e) {
      setError(e.message);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  async function verify(value) {
    if (!challenge || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await api("auth/login", "POST", {
        ...credentials,
        username: credentials.username.trim(),
        id: challenge.id,
        mode,
        answer: value,
      });
      onLogin(result.user);
    } catch (e) {
      if (e.status === 429) {
        setChallenge(null);
        setError(
          t("ลองหลายครั้งเกินไป กรุณารอสักครู่แล้วลองใหม่", "Too many attempts. Wait a moment and try again."),
        );
      } else {
        setError(
          t(
            "เข้าสู่ระบบไม่สำเร็จ ตรวจสอบชื่อผู้ใช้ รหัสผ่าน และทำแบบยืนยันอีกครั้ง",
            "Sign-in failed. Check your username and password and complete the new challenge.",
          ),
        );
        try {
          await newChallenge();
        } catch {
          setChallenge(null);
        }
      }
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <main id="cms-main" className="cms-login">
      <div className="cms-login-image" aria-hidden="true">
        <img src="/assets/limestone-living.jpg" alt="" fetchPriority="high" />
      </div>
      <section className="cms-login-form">
        <h1>{t("เข้าสู่ระบบ", "Staff sign-in")}</h1>
        <p className="cms-muted">{t("เข้าสู่ระบบเพื่อจัดการเว็บไซต์", "Sign in to manage the website.")}</p>
        <form onSubmit={begin} className="cms-form">
          <label className="cms-field">
            {t("ชื่อผู้ใช้", "Username")}
            <input
              required
              autoComplete="username"
              autoCapitalize="none"
              spellCheck="false"
              maxLength={40}
              value={credentials.username}
              onChange={(e) => setCredentials({ ...credentials, username: e.target.value })}
            />
          </label>
          <PasswordField
            lang={lang}
            required
            autoComplete="current-password"
            maxLength={128}
            value={credentials.password}
            onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
          />
          {!challenge && <Failure lang={lang} message={error} />}
          <button className="cms-primary" disabled={busy}>
            {t("เข้าสู่ระบบ", "Sign in")}
          </button>
        </form>
      </section>
      {challenge && (
        <Dialog
          title={t("ยืนยันตัวตน", "Verify sign-in")}
          onClose={() => {
            setChallenge(null);
            setError("");
          }}
          locked={busy}
          lang={lang}
        >
          <div className="cms-form">
            {mode === "slider" ? (
              <>
                <p id="cms-slider-help">
                  {t(
                    "เลื่อนวงกลมให้ตรงเป้า แล้วปล่อยเพื่อยืนยัน หากใช้แป้นพิมพ์ ใช้ปุ่มลูกศรแล้วกด Enter",
                    "Slide the ring over the target and release. With a keyboard, use the arrow keys and press Enter.",
                  )}
                </p>
                <div aria-hidden="true" className="cms-puzzle">
                  <img src={challenge.image} alt="" />
                  <img src={challenge.overlay} alt="" />
                  <span style={{ left: position + "%" }} />
                </div>
                <input
                  type="range"
                  className="cms-range"
                  min="0"
                  max="100"
                  value={position}
                  aria-label={t("ตำแหน่งวงกลม", "Ring position")}
                  aria-describedby="cms-slider-help"
                  disabled={busy}
                  onChange={(e) => setPosition(Number(e.target.value))}
                  onPointerUp={(e) => verify(Number(e.currentTarget.value))}
                  onKeyUp={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      verify(Number(e.currentTarget.value));
                    }
                  }}
                />
              </>
            ) : (
              <form
                className="cms-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  verify(answer);
                }}
              >
                <label className="cms-field">
                  {t("ตอบคำถาม", "Solve the question")} <strong>{challenge.question}</strong>
                  <input
                    required
                    inputMode="numeric"
                    autoComplete="off"
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                  />
                </label>
                <button className="cms-primary" disabled={busy}>
                  {t("เข้าสู่ระบบ", "Sign in")}
                </button>
              </form>
            )}
            <Failure message={error} lang={lang} />
            {busy && <p role="status">{t("กำลังตรวจสอบ…", "Verifying…")}</p>}
            <button
              className="cms-link"
              type="button"
              disabled={busy}
              onClick={() => setMode(mode === "text" ? "slider" : "text")}
            >
              {mode === "slider"
                ? t("ใช้คำถามแทน", "Use a question instead")
                : t("ใช้ภาพแทน", "Use the image instead")}
            </button>
          </div>
        </Dialog>
      )}
    </main>
  );
}
