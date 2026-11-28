"use client";

import { useId, useRef, useState } from "react";
import Icon from "../../components/Icon";
import { tr } from "../../lib/site";
import styles from "./ChoiceDialog.module.css";

export default function ChoiceDialog({ name, lang, label, placeholder, value, options, onChange, custom }) {
  const id = useId();
  const trigger = useRef(null);
  const dialog = useRef(null);
  const [open, setOpen] = useState(false);
  const [customText, setCustomText] = useState("");
  const t = (en, th) => tr(lang, en, th);
  const selected = options.find(option => option.value === value);
  const customValue = custom && !selected ? value : "";
  const displayValue = selected?.label || customValue || placeholder;
  const choices = [{ value: "", label: t("No selection", "ไม่เลือก") }, ...options];

  function openDialog() {
    setCustomText(customValue || "");
    dialog.current.showModal();
    setOpen(true);
    dialog.current.querySelector('[aria-current="true"]')?.focus();
  }

  function choose(next) {
    dialog.current.close();
    if (next !== value) onChange(next);
  }

  function dismissBackdrop(event) {
    if (event.target !== event.currentTarget) return;
    const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
    if (event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom) {
      event.currentTarget.close();
    }
  }

  function applyCustom() {
    const text = customText.trim();
    if (text) choose(text);
  }

  return <div className={styles.field}>
    <span id={`${id}-label`}>{label}</span>
    <button ref={trigger} type="button" name={name} value={value} className={styles.trigger}
      aria-labelledby={`${id}-label ${id}-value`} aria-haspopup="dialog" aria-expanded={open}
      aria-controls={`${id}-dialog`} onClick={openDialog}>
      {selected?.thumbnail && <img className={styles.thumbnail} src={selected.thumbnail} alt="" decoding="async" />}
      <span id={`${id}-value`}>{displayValue}</span><Icon name="grid" size={16} />
    </button>
    <dialog ref={dialog} id={`${id}-dialog`} className={styles.dialog} data-choice-dialog={name}
      aria-labelledby={`${id}-title`} onClick={dismissBackdrop}
      onClose={() => { setOpen(false); trigger.current?.focus({ preventScroll: true }); }}>
      <header className={styles.header}>
        <h2 id={`${id}-title`}>{label}</h2>
        <button type="button" name={`${name}-close`} className={styles.close} onClick={() => dialog.current.close()}>
          {t("Close", "ปิด")}
        </button>
      </header>
      <div className={styles.content}>
        <ul className={styles.options}>
          {choices.map(option => <li key={option.value}>
            <button type="button" name={`${name}-option`} value={option.value} className={styles.option}
              aria-current={option.value === value ? "true" : undefined} onClick={() => choose(option.value)}>
              {option.thumbnail && <img className={styles.thumbnail} src={option.thumbnail} alt="" loading="lazy" decoding="async" />}
              <span>{option.label}</span>{option.value === value && <Icon name="check" size={18} />}
            </button>
          </li>)}
        </ul>
        {custom && <div className={styles.custom}>
          <label htmlFor={`${id}-custom`}>{custom.label}</label>
          <input id={`${id}-custom`} type="text" name={`${name}-custom`} placeholder={custom.placeholder}
            maxLength={custom.maxLength} value={customText} onChange={event => {
              event.stopPropagation();
              setCustomText(event.target.value);
            }} onKeyDown={event => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
              event.preventDefault();
              applyCustom();
            }} />
          <button type="button" name={`${name}-apply`} className={styles.apply} disabled={!customText.trim()} onClick={applyCustom}>
            {t("Use this text", "ใช้ข้อความนี้")}
          </button>
        </div>}
      </div>
    </dialog>
  </div>;
}
