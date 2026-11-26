"use client";

import { useEffect, useRef, useState } from "react";
import { prepareImage, uploadImage } from "./media";
import { api, Avatar, Busy, Dialog, Failure, Mark, PasswordField, useResource, words } from "./shared";

const emptyAccount = { username: "", displayName: "", role: "Operator", photo: "" };

function AccountForm({ lang, actor, account, close, saved, changeMode }) {
  const t = words(lang);
  const [draft, setDraft] = useState({ ...(account || emptyAccount), password: "" });
  const [prepared, setPrepared] = useState(null);
  const [preview, setPreview] = useState("");
  const [uploaded, setUploaded] = useState("");
  const [busy, setBusy] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [needsCleanup, setNeedsCleanup] = useState(false);
  const pending = useRef(new Set());
  const attempts = useRef(0);
  const selection = useRef(0);
  const lock = useRef(false);
  const roles = actor.role === "Dev" ? ["Operator", "Admin", "Dev"] : ["Operator", "Admin"];
  useEffect(() => {
    if (!prepared) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(prepared);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [prepared]);
  function edit(key, value) {
    setDirty(true);
    attempts.current = 0;
    setDraft((previous) => ({ ...previous, [key]: value }));
  }
  async function cleanup() {
    for (const url of [...pending.current]) {
      try {
        await api("media?url=" + encodeURIComponent(url), "DELETE", {});
        pending.current.delete(url);
        if (url === uploaded) setUploaded("");
      } catch {
        setNeedsCleanup(true);
        throw new Error(
          t(
            "ตรวจสอบการบันทึกก่อนล้างรูปที่ค้างอยู่ แล้วลองอีกครั้ง",
            "Check the saved account and retry cleanup of its pending upload.",
          ),
        );
      }
    }
    setNeedsCleanup(false);
  }
  async function discard(action) {
    if (dirty && !window.confirm(t("ทิ้งการแก้ไขที่ยังไม่ได้บันทึกหรือไม่", "Discard your unsaved changes?")))
      return;
    try {
      await cleanup();
      action();
    } catch (e) {
      setError(e.message);
    }
  }
  async function selectPhoto(file) {
    if (!file) return;
    const id = ++selection.current;
    setProcessing(true);
    setError("");
    try {
      const blob = await prepareImage(file, 640);
      if (id === selection.current) {
        setPrepared(blob);
        setUploaded("");
        setDirty(true);
        attempts.current = 0;
      }
    } catch (e) {
      if (id === selection.current) setError(e.message);
    } finally {
      if (id === selection.current) setProcessing(false);
    }
  }
  async function submit(e) {
    e.preventDefault();
    if (lock.current || processing) return;
    lock.current = true;
    setBusy(true);
    setError("");
    let photo = uploaded || draft.photo || "";
    try {
      if (prepared && !uploaded) {
        photo = await uploadImage(prepared);
        setUploaded(photo);
        pending.current.add(photo);
      }
      const values = { displayName: draft.displayName.trim(), role: draft.role, photo };
      if (account) await api("users/" + account.id, "PATCH", { ...values, version: account.version });
      else
        await api("users", "POST", {
          ...values,
          username: draft.username.trim(),
          password: draft.password,
        });
      pending.current.delete(photo);
      await cleanup();
      await saved();
    } catch (e) {
      setError(e.message);
      attempts.current++;
      if (pending.current.size && attempts.current >= 3) {
        try {
          const result = await api("users");
          const matches = result.users.find(
            (person) => person.username.toLowerCase() === draft.username.trim().toLowerCase(),
          );
          if (
            matches &&
            matches.photo === photo &&
            matches.displayName === draft.displayName.trim() &&
            matches.role === draft.role
          ) {
            pending.current.delete(photo);
            await cleanup();
            await saved();
          } else {
            await cleanup();
            setUploaded("");
            attempts.current = 0;
          }
        } catch {
          setNeedsCleanup(true);
        }
      }
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <Dialog
      title={account ? t("แก้ไขผู้ใช้", "Edit user") : t("เพิ่มผู้ใช้", "Add user")}
      lang={lang}
      onClose={() => discard(close)}
      locked={busy}
    >
      <form className="cms-form" onSubmit={submit}>
        <div className="cms-photo-row">
          <Avatar user={{ ...draft, photo: preview || draft.photo }} />
          <label className="cms-file">
            {t("เลือกรูปโปรไฟล์", "Choose profile photo")}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={busy || processing}
              onChange={(e) => selectPhoto(e.target.files?.[0])}
            />
          </label>
          {(preview || draft.photo) && (
            <button
              type="button"
              className="cms-link"
              disabled={busy || processing}
              onClick={() => {
                setPrepared(null);
                setUploaded("");
                edit("photo", "");
              }}
            >
              {t("ลบรูป", "Remove photo")}
            </button>
          )}
        </div>
        <label className="cms-field">
          {t("ชื่อผู้ใช้", "Username")}
          <input
            required
            readOnly={Boolean(account)}
            minLength={3}
            maxLength={40}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck="false"
            value={draft.username}
            onChange={(e) => edit("username", e.target.value)}
          />
        </label>
        <label className="cms-field">
          {t("ชื่อที่แสดง", "Display name")}
          <input
            maxLength={80}
            required
            value={draft.displayName}
            onChange={(e) => edit("displayName", e.target.value)}
          />
        </label>
        <div className="cms-field">
          <label htmlFor="cms-account-role">{t("สิทธิ์การใช้งาน", "Role")}</label>
          <select
            id="cms-account-role"
            value={draft.role}
            onChange={(e) => edit("role", e.target.value)}
          >
            {roles.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
        </div>
        {!account && (
          <PasswordField
            lang={lang}
            label={t("รหัสผ่าน (อย่างน้อย 12 ตัวอักษร)", "Password (at least 12 characters)")}
            minLength={12}
            maxLength={128}
            required
            autoComplete="new-password"
            value={draft.password}
            onChange={(e) => edit("password", e.target.value)}
          />
        )}
        <Failure message={error} lang={lang} />
        {needsCleanup && (
          <button
            type="button"
            className="cms-secondary"
            disabled={busy}
            onClick={async () => {
              try {
                await cleanup();
                setUploaded("");
                attempts.current = 0;
                setError("");
              } catch (e) {
                setError(e.message);
              }
            }}
          >
            {t("ล้างรูปที่ยังไม่ได้บันทึก", "Clean up pending uploads")}
          </button>
        )}
        <div className="cms-actions">
          <button className="cms-primary" disabled={busy || processing}>
            {busy ? t("กำลังบันทึก…", "Saving…") : t("บันทึก", "Save")}
          </button>
          {account && (
            <button
              className="cms-secondary"
              disabled={busy}
              type="button"
              onClick={() => discard(() => changeMode("reset"))}
            >
              {t("ตั้งรหัสผ่านใหม่", "Reset password")}
            </button>
          )}
          {account && account.id !== actor.id && (
            <button
              className="cms-link cms-danger"
              disabled={busy}
              type="button"
              onClick={() => discard(() => changeMode("delete"))}
            >
              {t("ย้ายไปถังขยะ", "Move to Trash")}
            </button>
          )}
        </div>
      </form>
    </Dialog>
  );
}

function AccountAction({ account, lang, mode, saved, close }) {
  const t = words(lang);
  const reset = mode === "reset";
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const title = reset ? t("ตั้งรหัสผ่านใหม่", "Reset password") : t("ย้ายผู้ใช้ไปถังขยะ", "Move user to Trash");
  async function submit(e) {
    e.preventDefault();
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      if (reset)
        await api("users/" + account.id + "/reset", "POST", { password, version: account.version });
      else await api("users/" + account.id, "DELETE", { version: account.version });
      await saved();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  return (
    <Dialog lang={lang} title={title} onClose={close} locked={busy}>
      <form onSubmit={submit} className="cms-form">
        <p>
          <strong>{account.username}</strong> ·{" "}
          {reset
            ? t("ผู้ใช้นี้จะต้องเข้าสู่ระบบใหม่ทุกอุปกรณ์", "This user will need to sign in again on all devices.")
            : t(
                "ผู้ใช้นี้จะเสียสิทธิ์เข้าระบบทันที กู้คืนได้ภายใน 30 วัน",
                "Access ends immediately. You can restore this account for 30 days.",
              )}
        </p>
        {reset && (
          <PasswordField
            lang={lang}
            required
            label={t("รหัสผ่านใหม่ (อย่างน้อย 12 ตัวอักษร)", "New password (at least 12 characters)")}
            autoComplete="new-password"
            minLength={12}
            maxLength={128}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        )}
        <Failure message={error} lang={lang} />
        <div className="cms-actions">
          <button className={reset ? "cms-primary" : "cms-destructive"} disabled={busy}>
            {title}
          </button>
          <button type="button" className="cms-secondary" disabled={busy} onClick={close}>
            {t("ยกเลิก", "Cancel")}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export default function Users({ lang, user, onSessionChange }) {
  const t = words(lang);
  const state = useResource("users");
  const [dialog, setDialog] = useState(null);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const list = (state.data?.users || []).filter((person) =>
    [person.username, person.role, person.displayName]
      .join(" ")
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  async function saved() {
    const self = dialog?.account?.id === user.id;
    setDialog(null);
    setNotice(t("บันทึกแล้ว", "Changes saved."));
    if (self) await onSessionChange();
    await state.reload();
  }
  return (
    <section className="cms-stack">
      <div className="cms-toolbar">
        <label className="cms-field">
          {t("ค้นหาผู้ใช้", "Search users")}
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <button
          type="button"
          className="cms-primary"
          onClick={() => {
            setNotice("");
            setDialog({ mode: "edit", account: null });
          }}
        >
          <Mark name="plus" />
          {t("เพิ่มผู้ใช้", "Add user")}
        </button>
      </div>
      <Failure message={state.error} retry={state.reload} lang={lang} />
      {notice && <p role="status">{notice}</p>}
      {state.busy && <Busy lang={lang} />}
      {state.data && (
        <div className="cms-list">
          {list.map((person) => (
            <div className="cms-list-row" key={person.id}>
              <Avatar user={person} />
              <div className="cms-row-copy">
                <strong>{person.displayName || person.username}</strong>
                <span>
                  {person.username} · {person.role}
                </span>
              </div>
              {(user.role === "Dev" || person.role !== "Dev") && (
                <button
                  type="button"
                  className="cms-secondary"
                  onClick={() => {
                    setNotice("");
                    setDialog({ mode: "edit", account: person });
                  }}
                >
                  {t("แก้ไข", "Edit")}
                </button>
              )}
            </div>
          ))}
          {!list.length && <p className="cms-empty">{t("ไม่พบผู้ใช้", "No matching users.")}</p>}
        </div>
      )}
      {dialog?.mode === "edit" && (
        <AccountForm
          key={dialog.account?.id || "new"}
          actor={user}
          lang={lang}
          account={dialog.account}
          close={() => setDialog(null)}
          saved={saved}
          changeMode={(mode) => setDialog({ ...dialog, mode })}
        />
      )}
      {dialog && dialog.mode !== "edit" && (
        <AccountAction
          key={dialog.mode}
          account={dialog.account}
          lang={lang}
          mode={dialog.mode}
          saved={saved}
          close={() => setDialog({ ...dialog, mode: "edit" })}
        />
      )}
    </section>
  );
}
