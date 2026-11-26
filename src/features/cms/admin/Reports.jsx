"use client";

import { useEffect, useRef, useState } from "react";
import { cmsPath, sections } from "./sections";
import { api, Busy, Dialog, Failure, Mark, stamp, useResource, words } from "./shared";

const actionNames = {
  "account.provision": ["สร้างบัญชีผู้ดูแลระบบ", "Provisioned developer account"],
  "account.signin": ["เข้าสู่ระบบ", "Signed in"],
  "account.signout": ["ออกจากระบบ", "Signed out"],
  "account.create": ["เพิ่มผู้ใช้", "Added user"],
  "account.edit": ["แก้ไขผู้ใช้", "Updated user"],
  "account.reset_password": ["ตั้งรหัสผ่านใหม่", "Reset password"],
  "account.trash": ["ย้ายผู้ใช้ไปถังขยะ", "Moved user to Trash"],
  "account.restore": ["กู้คืนผู้ใช้", "Restored user"],
  "account.purge": ["ลบผู้ใช้ถาวร", "Permanently deleted user"],
  publish: ["เผยแพร่เนื้อหา", "Published content"],
  restore: ["กู้คืนรายการ", "Restored item"],
  purge: ["ลบรายการถาวร", "Permanently deleted item"],
  "update usage": ["แก้ไขการติดตามบริการ", "Updated service monitoring"],
};
function actionName(action, lang) {
  return actionNames[action]?.[lang === "th" ? 0 : 1] || action;
}
function RecordState({ state, lang }) {
  return (
    <>
      <Failure message={state.error} retry={state.reload} lang={lang} />
      {state.busy && <Busy lang={lang} />}
    </>
  );
}

function Activity({ items, lang }) {
  const t = words(lang);
  if (!items.length) return <p className="cms-empty">{t("ยังไม่มีรายการ", "No activity to show.")}</p>;
  return (
    <ol className="cms-activity">
      {items.map((item) => (
        <li key={item.id}>
          <span className="cms-activity-mark" aria-hidden="true" />
          <div>
            <strong>{actionName(item.action, lang)}</strong>
            <p>
              {[item.actor, sections[item.target]?.[lang] || item.target].filter(Boolean).join(" · ")}
            </p>
          </div>
          <time>{stamp(item.at, lang)}</time>
        </li>
      ))}
    </ol>
  );
}

export function Dashboard({ lang, user }) {
  const t = words(lang);
  const state = useResource("dashboard");
  return (
    <section className="cms-stack">
      <RecordState state={state} lang={lang} />
      <div className="cms-dashboard-grid">
        {["products", "projects", "slides", "pages", "settings"].map((key) => (
          <a className="cms-dash-card" href={cmsPath(key)} key={key}>
            <span className="cms-dash-icon">
              <Mark name={sections[key].icon} />
            </span>
            <span>{sections[key][lang]}</span>
            <strong>{state.data?.counts?.[key] ?? "—"}</strong>
          </a>
        ))}
      </div>
      {state.data && user.role !== "Operator" && (
        <section className="cms-panel">
          <div className="cms-panel-head">
            <h2>{t("กิจกรรมล่าสุด", "Recent activity")}</h2>
            <a className="cms-link" href="/cms/logs/">
              {t("ดูทั้งหมด", "View all")}
            </a>
          </div>
          <Activity items={state.data.recent || []} lang={lang} />
        </section>
      )}
    </section>
  );
}

export function Logs({ lang }) {
  const state = useResource("logs");
  const t = words(lang);
  const [search, setSearch] = useState("");
  const [older, setOlder] = useState([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const [end, setEnd] = useState(false);
  const [error, setError] = useState("");
  const logRows = [...(state.data?.items || []), ...older];
  const items = logRows.filter((row) =>
    [row.actor, row.action, actionName(row.action, lang), row.target, sections[row.target]?.[lang]]
      .join(" ")
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  async function loadOlder() {
    if (loadingMore || !logRows.length) return;
    setLoadingMore(true);
    setError("");
    try {
      const payload = await api("logs?before=" + encodeURIComponent(logRows.at(-1).at));
      setOlder((rows) => [...rows, ...payload.items]);
      setEnd(payload.items.length < 250);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoadingMore(false);
    }
  }
  async function refresh() {
    setOlder([]);
    setEnd(false);
    setError("");
    await state.reload();
  }
  return (
    <section className="cms-stack">
      <div className="cms-toolbar">
        <label className="cms-field">
          {t("ค้นหาประวัติที่โหลดแล้ว", "Search loaded activity")}
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <button
          type="button"
          className="cms-secondary"
          disabled={state.busy || loadingMore}
          onClick={refresh}
        >
          {t("รีเฟรช", "Refresh")}
        </button>
      </div>
      <RecordState state={state} lang={lang} />
      {state.data && (
        <div className="cms-panel">
          <Activity items={items} lang={lang} />
        </div>
      )}
      <Failure message={error} lang={lang} />
      {state.data?.items?.length === 250 && !end && (
        <div>
          <button
            type="button"
            className="cms-secondary"
            disabled={loadingMore || state.busy}
            onClick={loadOlder}
          >
            {t("โหลดรายการก่อนหน้า", "Load older activity")}
          </button>
        </div>
      )}
    </section>
  );
}

export function Trash({ lang, user }) {
  const state = useResource("trash");
  const t = words(lang);
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("");
  const [action, setAction] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const all = state.data?.items || [];
  const kinds = [...new Set(all.map((row) => row.kind))].sort();
  const label = (key) => sections[key]?.[lang] || key;
  const list = all.filter(
    (row) =>
      (!kind || row.kind === kind) && row.title.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const purge = action?.type === "purge";
  async function perform() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const { row, type } = action;
      await api(["trash", row.kind, row.id, type].map(encodeURIComponent).join("/"), "POST", {
        version: row.version,
      });
      setNotice(purge ? t("ลบถาวรแล้ว", "Item permanently deleted.") : t("กู้คืนแล้ว", "Item restored."));
      setAction(null);
      await state.reload();
    } catch (e) {
      setError(e.message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function choose(row, type) {
    setNotice("");
    setError("");
    setAction({ row, type });
  }
  return (
    <section className="cms-stack">
      <p className="cms-muted">
        {t("กู้คืนรายการได้ภายใน 30 วันหลังจากลบ", "Items can be restored for 30 days after deletion.")}
      </p>
      <div className="cms-toolbar">
        <label className="cms-field">
          {t("ค้นหาถังขยะ", "Search Trash")}
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <div className="cms-field">
          <label htmlFor="cms-trash-type">{t("ประเภท", "Type")}</label>
          <select id="cms-trash-type" value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="">{t("ทั้งหมด", "All types")}</option>
            {kinds.map((key) => (
              <option key={key} value={key}>
                {label(key)}
              </option>
            ))}
          </select>
        </div>
      </div>
      <RecordState state={state} lang={lang} />
      {notice && <p role="status">{notice}</p>}
      {state.data && (
        <div className="cms-list">
          {list.map((row) => (
            <article className="cms-list-row" key={row.kind + "/" + row.id}>
              <div className="cms-row-copy">
                <strong>{row.title}</strong>
                <span>
                  {label(row.kind)} · {t("ลบเมื่อ", "Deleted")} {stamp(row.deletedAt, lang)}
                </span>
                <span>
                  {t("กู้คืนได้ถึง", "Recoverable until")} {stamp(row.expiresAt, lang)}
                </span>
              </div>
              <div className="cms-actions">
                <button
                  type="button"
                  className="cms-secondary"
                  disabled={row.expiresAt != null && new Date(row.expiresAt).getTime() <= Date.now()}
                  onClick={() => choose(row, "restore")}
                >
                  {t("กู้คืน", "Restore")}
                </button>
                {user.role !== "Operator" && (
                  <button
                    type="button"
                    className="cms-link cms-danger"
                    onClick={() => choose(row, "purge")}
                  >
                    {t("ลบถาวร", "Delete permanently")}
                  </button>
                )}
              </div>
            </article>
          ))}
          {!list.length && (
            <p className="cms-empty">
              {all.length
                ? t("ไม่พบรายการที่ค้นหา", "No matching items.")
                : t("ถังขยะว่าง", "Trash is empty.")}
            </p>
          )}
        </div>
      )}
      {action && (
        <Dialog
          title={
            purge
              ? t("ยืนยันการลบถาวร", "Permanently delete this item?")
              : t("กู้คืนรายการนี้หรือไม่", "Restore this item?")
          }
          lang={lang}
          locked={busy}
          onClose={() => setAction(null)}
        >
          <div className="cms-form">
            <p>
              <strong>{action.row.title}</strong>
            </p>
            <p>
              {purge
                ? t(
                    "รายการนี้จะถูกลบถาวรและกู้คืนไม่ได้",
                    "This item will be removed permanently. Recovery will no longer be possible.",
                  )
                : t("รายการนี้จะกลับไปยังหมวดเดิม", "This item will return to its original section.")}
            </p>
            <Failure message={error} lang={lang} />
            <div className="cms-actions">
              <button
                type="button"
                disabled={busy}
                className={purge ? "cms-destructive" : "cms-primary"}
                onClick={perform}
              >
                {purge ? t("ลบถาวร", "Delete permanently") : t("กู้คืน", "Restore")}
              </button>
              <button
                className="cms-secondary"
                type="button"
                disabled={busy}
                onClick={() => setAction(null)}
              >
                {t("ยกเลิก", "Cancel")}
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </section>
  );
}

function unitLabel(unit, lang) {
  if (lang === "en") return unit;
  return { bytes: "ไบต์", credits: "เครดิต", GB: "GB" }[unit] || unit;
}
function providerLabel(row, lang) {
  if (lang === "en") return row.name;
  return { d1: "ฐานข้อมูล CMS", r2: "พื้นที่เก็บรูป CMS" }[row.id] || row.name;
}
function sourceLabel(source, lang) {
  if (lang === "en") return source;
  return (
    {
      "CMS storage": "ระบบจัดเก็บข้อมูล CMS",
      "Manual reading": "บันทึกโดยผู้ดูแล",
      "Not connected": "ยังไม่ได้เชื่อมต่อ",
      "Last successful provider reading": "ค่าล่าสุดที่อ่านสำเร็จ",
      "Provider unavailable": "ติดต่อผู้ให้บริการไม่ได้",
      "Cloudinary Admin API": "API ผู้ดูแลของ Cloudinary",
      "MongoDB Atlas": "MongoDB Atlas",
    }[source] || source
  );
}
function UsageEdit({ row, lang, saved, close }) {
  const t = words(lang);
  const manual = row.id.toLowerCase() === "vercel";
  const [draft, setDraft] = useState({
    limit: row.limit ?? "",
    used: row.used ?? "",
    allowance: row.allowance ?? "",
    period: row.period ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const number = (value) => (value === "" ? null : Number(value));
  async function submit(e) {
    e.preventDefault();
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const body = { limit: number(draft.limit) };
      if (manual)
        Object.assign(body, {
          used: number(draft.used),
          allowance: number(draft.allowance),
          period: draft.period.trim(),
        });
      await api("usage/" + encodeURIComponent(row.id), "PATCH", body);
      await saved();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  return (
    <Dialog title={providerLabel(row, lang)} lang={lang} onClose={close} locked={busy}>
      <form className="cms-form" onSubmit={submit}>
        <p className="cms-muted">
          {t("ขีดจำกัดนี้ใช้ติดตามภายในเท่านั้น", "The monitoring threshold is an internal target.")}
        </p>
        {(manual ? ["limit", "used", "allowance", "period"] : ["limit"]).map((key) => (
          <label key={key} className="cms-field">
            {
              {
                limit: t("ขีดจำกัดที่ตั้งเอง", "Monitoring threshold"),
                used: t("ใช้ไปแล้ว", "Recorded usage"),
                allowance: t("โควตาผู้ให้บริการ", "Provider allowance"),
                period: t("รอบการใช้งาน", "Reporting period"),
              }[key]
            }
            {key === "period" ? "" : row.unit ? " (" + unitLabel(row.unit, lang) + ")" : ""}
            <input
              type={key === "period" ? "text" : "number"}
              step="any"
              min="0"
              maxLength={100}
              value={draft[key]}
              onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
            />
          </label>
        ))}
        <Failure message={error} lang={lang} />
        <div className="cms-actions">
          <button disabled={busy} className="cms-primary">
            {t("บันทึก", "Save")}
          </button>
          <button className="cms-secondary" type="button" disabled={busy} onClick={close}>
            {t("ยกเลิก", "Cancel")}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export function Usage({ lang }) {
  const state = useResource("usage");
  const t = words(lang);
  const [now, setNow] = useState(Date.now);
  const [manualUntil, setManualUntil] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [edit, setEdit] = useState(null);
  const lock = useRef(false);
  const until = Math.max(manualUntil, new Date(state.data?.nextRefreshAt || 0).getTime() || 0);
  const wait = Math.max(0, Math.ceil((until - now) / 1000));
  useEffect(() => {
    if (until <= Date.now()) return;
    const id = setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= until) clearInterval(id);
    }, 250);
    return () => clearInterval(id);
  }, [until]);
  async function refresh() {
    if (lock.current || Date.now() < until) return;
    lock.current = true;
    setRefreshing(true);
    setError("");
    setNow(Date.now());
    setManualUntil(Date.now() + 10000);
    try {
      const result = await api("usage/refresh", "POST", {});
      if (result.nextRefreshAt)
        setManualUntil((old) => Math.max(old, new Date(result.nextRefreshAt).getTime() || 0));
      await state.reload();
    } catch (e) {
      setError(e.message);
    } finally {
      lock.current = false;
      setRefreshing(false);
    }
  }
  function quantity(value, unit) {
    return value === null || value === undefined
      ? t("ไม่ทราบ", "Unknown")
      : new Intl.NumberFormat(lang, { maximumFractionDigits: 2 }).format(value) +
          (unit ? " " + unitLabel(unit, lang) : "");
  }
  function period(value) {
    return value === "1 hour" ? t("1 ชั่วโมง", "1 hour") : value;
  }
  return (
    <section className="cms-stack">
      <div className="cms-toolbar">
        <p className="cms-muted">
          {t(
            "ตรวจสอบยอดใช้งาน โควตา และขีดจำกัดของแต่ละบริการ",
            "Review each service’s usage, allowance and monitoring threshold.",
          )}
        </p>
        <button
          type="button"
          className="cms-secondary"
          disabled={state.busy || refreshing || wait > 0}
          onClick={refresh}
        >
          {t("รีเฟรช", "Refresh")}
          {wait > 0 ? " (" + wait + ")" : ""}
        </button>
      </div>
      <RecordState state={state} lang={lang} />
      <Failure message={error} lang={lang} />
      <div className="cms-usage-grid">
        {(state.data?.providers || []).map((row) => (
          <article className="cms-panel cms-provider" key={row.id}>
            <div className="cms-panel-head">
              <h2>{providerLabel(row, lang)}</h2>
              <button type="button" className="cms-link" onClick={() => setEdit(row)}>
                {t("แก้ไข", "Edit")}
              </button>
            </div>
            <dl>
              {[
                [t("ใช้ไปแล้ว", "Used"), quantity(row.used, row.unit)],
                [t("โควตาผู้ให้บริการ", "Provider allowance"), quantity(row.allowance, row.unit)],
                [
                  t("เหลือ", "Remaining"),
                  quantity(
                    row.used != null && row.allowance != null
                      ? Math.max(0, row.allowance - row.used)
                      : null,
                    row.unit,
                  ),
                ],
                [t("ขีดจำกัดที่ตั้งเอง", "Monitoring threshold"), quantity(row.limit, row.unit)],
                [t("แหล่งข้อมูล", "Source"), sourceLabel(row.source, lang)],
                [t("รอบการใช้งาน", "Reporting period"), period(row.period)],
                [t("อ่านค่าล่าสุด", "Last reading"), row.readAt ? stamp(row.readAt, lang) : null],
              ].map(([name, value]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{value || t("ไม่ทราบ", "Unknown")}</dd>
                </div>
              ))}
            </dl>
          </article>
        ))}
      </div>
      {edit && (
        <UsageEdit
          row={edit}
          lang={lang}
          close={() => setEdit(null)}
          saved={async () => {
            setEdit(null);
            await state.reload();
          }}
        />
      )}
    </section>
  );
}
