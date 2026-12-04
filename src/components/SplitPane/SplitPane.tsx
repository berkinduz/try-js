import { useId, useLayoutEffect, useRef, useState } from "preact/hooks";
import { splitRatio, setSplitRatio } from "../../state/settings";
import { DEFAULT_SPLIT_RATIO, MIN_PANE_SIZE } from "../../utils/constants";
import "./SplitPane.css";

interface Props {
  left: preact.ComponentChildren;
  right: preact.ComponentChildren;
}

interface Drag {
  pointerId: number;
  startX: number;
  startY: number;
  grabOffset: number;
  ratio: number;
  moved: boolean;
}

const keyboardStep = 0.05;
const clickMovementThreshold = 3;

function hasDragged(event: PointerEvent, drag: Drag) {
  return drag.moved || Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > clickMovementThreshold;
}

export function SplitPane({ left, right }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const dividerRef = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const stationaryPresses = useRef<[boolean, boolean]>([false, false]);
  const [availableWidth, setAvailableWidth] = useState(0);
  const [dragRatio, setDragRatio] = useState<number | null>(null);
  const editorId = useId();

  useLayoutEffect(() => {
    const container = containerRef.current;
    const divider = dividerRef.current;
    if (!container || !divider) return;
    const measure = () => setAvailableWidth(container.clientWidth - divider.offsetWidth);
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(container);
    return () => resize.disconnect();
  }, []);

  const min = availableWidth > 0 ? Math.min(0.5, MIN_PANE_SIZE / availableWidth) : 0;
  const max = 1 - min;
  const clamp = (value: number) => Math.max(min, Math.min(max, value));
  const savedRatio = Number.isFinite(splitRatio.value) ? splitRatio.value : DEFAULT_SPLIT_RATIO;
  const ratio = clamp(dragRatio ?? savedRatio);
  const percent = (value: number) => Math.round(value * 100);

  function startDrag(event: PointerEvent & { currentTarget: HTMLDivElement }) {
    if (event.button !== 0 || drag.current) return;
    const divider = event.currentTarget;
    drag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      grabOffset: event.clientX - divider.getBoundingClientRect().left,
      ratio,
      moved: false,
    };
    divider.setPointerCapture(event.pointerId);
    divider.focus({ preventScroll: true });
    setDragRatio(ratio);
  }

  function moveDrag(event: PointerEvent) {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    current.moved = hasDragged(event, current);
    const container = containerRef.current;
    if (!container || availableWidth <= 0) return;
    const width = event.clientX - container.getBoundingClientRect().left - current.grabOffset;
    current.ratio = clamp(width / availableWidth);
    setDragRatio(current.ratio);
  }

  function finishDrag(event: PointerEvent, save: boolean) {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    // A captured drag can still generate a click after pointerup.
    stationaryPresses.current = [stationaryPresses.current[1], save && !hasDragged(event, current)];
    if (save) setSplitRatio(clamp(current.ratio));
    drag.current = null;
    setDragRatio(null);
  }

  function resizeWithKeyboard(event: KeyboardEvent) {
    if (drag.current) return;
    let next: number;
    switch (event.key) {
      case "ArrowLeft": next = ratio - keyboardStep; break;
      case "ArrowRight": next = ratio + keyboardStep; break;
      case "Home": next = min; break;
      case "End": next = max; break;
      default: return;
    }
    event.preventDefault();
    const clamped = clamp(next);
    if (clamped !== savedRatio) setSplitRatio(clamped);
  }

  return (
    <div class="split-pane-scroll-boundary">
      <div
        class={dragRatio === null ? "split-pane" : "split-pane split-pane--resizing"}
        ref={containerRef}
        style={{ "--split-left": `${ratio}fr`, "--split-right": `${1 - ratio}fr` }}
      >
        <div class="split-pane__left" id={editorId}>
          {left}
        </div>
        <div
          class="split-pane__divider"
          ref={dividerRef}
          role="separator"
          tabIndex={0}
          aria-label="Editor width"
          title="Drag to resize or double-click to reset"
          aria-controls={editorId}
          aria-orientation="vertical"
          aria-valuemin={percent(min)}
          aria-valuemax={percent(max)}
          aria-valuenow={percent(ratio)}
          onDblClick={() => {
            if (stationaryPresses.current.every(Boolean)) setSplitRatio(0.5);
          }}
          onKeyDown={resizeWithKeyboard}
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={(event) => finishDrag(event, true)}
          onPointerCancel={(event) => finishDrag(event, false)}
          onLostPointerCapture={(event) => finishDrag(event, false)}
        >
          <div class="split-pane__divider-line" />
        </div>
        <div class="split-pane__right">
          {right}
        </div>
      </div>
    </div>
  );
}
