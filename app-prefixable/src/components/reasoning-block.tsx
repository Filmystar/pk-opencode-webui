import { createEffect, createSignal, Show } from "solid-js"
import { Brain, ChevronDown } from "lucide-solid"
import { Spinner } from "./ui/spinner"

export function ReasoningBlock(props: { text: string; streaming: boolean }) {
  const [expanded, setExpanded] = createSignal(props.streaming)
  const [touched, setTouched] = createSignal(false)

  createEffect(() => {
    if (!props.streaming && !touched()) setExpanded(false)
  })

  function toggle() {
    setTouched(true)
    setExpanded((value) => !value)
  }

  return (
    <div
      class="mb-2 rounded-md overflow-hidden"
      style={{
        background: "var(--surface-inset)",
        border: "1px solid var(--border-base)",
      }}
    >
      <button
        type="button"
        onClick={toggle}
        class="w-full flex items-center gap-2 px-3 py-2 mobile:min-h-11 text-xs text-left"
        style={{ color: "var(--text-weak)" }}
        aria-expanded={expanded()}
      >
        <Brain class="w-3.5 h-3.5 shrink-0" style={{ color: "var(--text-interactive-base)" }} />
        <span class="font-medium">{props.streaming ? "Thinking..." : "Thought process"}</span>
        <Show when={props.streaming}>
          <Spinner class="w-3 h-3 shrink-0" />
        </Show>
        <ChevronDown
          class="w-3.5 h-3.5 shrink-0 ml-auto transition-transform"
          style={{ transform: expanded() ? "rotate(180deg)" : "rotate(0deg)" }}
        />
      </button>
      <Show when={expanded()}>
        <div
          class="px-3 pb-3 text-[13px] leading-relaxed whitespace-pre-wrap break-words max-h-72 overflow-y-auto"
          style={{ color: "var(--text-base)" }}
        >
          {props.text}
        </div>
      </Show>
    </div>
  )
}
