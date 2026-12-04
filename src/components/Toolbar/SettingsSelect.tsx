import { useId, useLayoutEffect, useRef, useState } from "preact/hooks";

interface Option<Value> { value: Value; label: string }
interface Group<Value> { label?: string; options: readonly Option<Value>[] }

interface Props<Value> {
  label: string;
  value: Value;
  choices: readonly Group<Value>[];
  onChange: (value: Value) => void;
  disabled?: boolean;
  description?: string;
}

export function SettingsSelect<Value extends string | number>({
  label, value, choices, onChange, disabled = false, description,
}: Props<Value>) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const search = useRef({ text: "", time: 0 });
  const [active, setActive] = useState<number | null>(null);
  const expanded = active !== null;
  const options = choices.flatMap(group => group.options);
  const selected = Math.max(0, options.findIndex(option => option.value === value));
  const optionId = (index: number) => `${id}-option-${index}`;

  useLayoutEffect(() => {
    if (active === null) return;
    list.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function choose(index: number) {
    onChange(options[index].value);
    setActive(null);
    search.current.text = "";
  }

  function handleKey(event: KeyboardEvent) {
    const { key } = event;
    if (event.isComposing || event.metaKey || event.ctrlKey) return;
    if (key === "Tab" && active !== null) {
      choose(active);
      return;
    }
    if (key === "Escape" && expanded) {
      event.preventDefault();
      event.stopPropagation();
      setActive(null);
      return;
    }
    if (key === "Enter" || key === " ") {
      event.preventDefault();
      if (active === null) setActive(selected);
      else choose(active);
      return;
    }
    if (key === "ArrowDown" || key === "ArrowUp" || key === "Home" || key === "End") {
      event.preventDefault();
      if (key === "Home") setActive(0);
      else if (key === "End") setActive(options.length - 1);
      else if (active === null) setActive(selected);
      else setActive(Math.max(0, Math.min(options.length - 1, active + (key === "ArrowDown" ? 1 : -1))));
      return;
    }
    if (key.length !== 1 || event.altKey) return;
    const now = Date.now();
    const text = (now - search.current.time <= 500 ? search.current.text : "") + key.toLowerCase();
    search.current = { text, time: now };
    const match = options.findIndex(option => option.label.toLowerCase().startsWith(text));
    if (match !== -1) {
      event.preventDefault();
      setActive(match);
    }
  }

  return <div class="settings-panel__row">
    <span><span id={`${id}-label`}>{label}</span>{description && <small id={`${id}-description`}>{description}</small>}</span>
    <div class="settings-choice">
      <button ref={button} type="button" class="ui-button settings-choice__button" role="combobox"
        aria-labelledby={`${id}-label`} aria-describedby={description ? `${id}-description` : undefined}
        aria-haspopup="listbox" aria-expanded={expanded} aria-controls={expanded ? `${id}-list` : undefined}
        aria-activedescendant={active === null ? undefined : optionId(active)} disabled={disabled}
        onBlur={() => setActive(null)} onKeyDown={handleKey}
        onClick={() => {
          button.current?.focus({ preventScroll: true });
          setActive(expanded ? null : selected);
        }}>
        <span>{options[selected].label}</span>
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor"
          stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="m4 6 4 4 4-4" />
        </svg>
      </button>
      {expanded && <div ref={list} id={`${id}-list`} class="settings-choice__options" role="listbox" aria-labelledby={`${id}-label`}>
        {choices.map((group, groupIndex) => <div key={group.label ?? groupIndex} role={group.label ? "group" : undefined} aria-label={group.label}>
          {group.label && <span class="settings-choice__group" aria-hidden="true">{group.label}</span>}
          {group.options.map(option => {
            const index = options.indexOf(option);
            return <div key={option.value} id={optionId(index)} role="option" aria-selected={value === option.value}
              data-active={active === index ? "true" : undefined}
              onPointerDown={event => event.preventDefault()} onClick={() => choose(index)}>
              {option.label}
            </div>;
          })}
        </div>)}
      </div>}
    </div>
  </div>;
}
