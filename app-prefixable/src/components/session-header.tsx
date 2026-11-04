import { Show, createMemo, createSignal, createEffect, onCleanup, on } from "solid-js"
import { Portal } from "solid-js/web"
import { useNavigate, useParams } from "@solidjs/router"
import { Spinner } from "./ui/spinner"
import { useLayout } from "../context/layout"
import { useMCP } from "../context/mcp"
import { usePermission } from "../context/permission"
import { useTerminal } from "../context/terminal"
import { useSDK } from "../context/sdk"
import { useResponsive } from "../context/responsive"
import { PanelBottom, FileCode, ListTodo, Plug, ArrowLeft, Users, BookOpen, CheckCheck, ChevronDown, MoreHorizontal, X } from "lucide-solid"
import { base64Encode } from "../utils/path"
import { lockBodyScroll } from "../utils/scroll-lock"
import type { Session } from "../sdk/client"

interface SessionHeaderProps {
  session: Session | null | undefined
  modelLabel: string | null
  variantLabel: string | undefined
  canPickVariant: boolean
  processing: boolean
  onOpenMCPDialog: () => void
  onOpenVariantPicker: () => void
  instructionsActive: boolean
  onOpenInstructions: () => void
}

export function SessionHeader(props: SessionHeaderProps) {
  const layout = useLayout()
  const mcp = useMCP()
  const permission = usePermission()
  const terminal = useTerminal()
  const { directory } = useSDK()
  const { isMobile } = useResponsive()
  const navigate = useNavigate()
  const params = useParams<{ dir: string }>()

  const dirSlug = () => (directory ? base64Encode(directory) : params.dir)
  const parentId = () => props.session?.parentID
  const [actionsOpen, setActionsOpen] = createSignal(false)

  const pendingPermissions = createMemo(() => permission.pendingForSession(props.session?.id ?? ""))

  createEffect(() => {
    if (!isMobile()) setActionsOpen(false)
  })

  createEffect(
    on(
      () => props.session?.id,
      () => setActionsOpen(false),
      { defer: true },
    ),
  )

  createEffect(() => {
    if (!actionsOpen()) return
    const release = lockBodyScroll()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActionsOpen(false)
    }
    document.addEventListener("keydown", onKeyDown)
    onCleanup(() => {
      document.removeEventListener("keydown", onKeyDown)
      release()
    })
  })

  function navigateToParent() {
    const id = parentId()
    if (!id) return
    navigate(`/${dirSlug()}/session/${id}`)
  }

  return (
    <header
      class="flex items-center justify-between gap-2 px-2 sm:px-4 h-12"
      style={{
        background: "var(--background-base)",
        "border-bottom": "1px solid var(--border-base)",
      }}
    >
      {/* Left side: Session info (read-only) */}
      <div class="flex items-center gap-2 sm:gap-3 min-w-0">
        {/* Back button for child sessions */}
        <Show when={parentId()}>
          <button
            onClick={navigateToParent}
            class="flex items-center justify-center gap-1.5 p-2 sm:px-2 sm:py-1 text-xs rounded-md transition-colors shrink-0 mobile:w-10 mobile:h-10"
            style={{
              border: "1px solid var(--border-base)",
              color: "var(--text-base)",
              background: "transparent",
            }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.background = "var(--surface-inset)")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.background = "transparent")}
            title="Return to parent session"
            aria-label="Return to parent session"
          >
            <ArrowLeft class="w-3.5 h-3.5" />
            <span class="mobile:hidden">Back</span>
          </button>
        </Show>

        <div class="min-w-0">
          <div class="flex items-center gap-2">
            {/* Sub-agent indicator */}
            <Show when={parentId()}>
              <Users class="w-3.5 h-3.5 shrink-0" style={{ color: "var(--text-interactive-base)" }} />
            </Show>
            <h1
              class="text-sm font-medium truncate"
              style={{ color: "var(--text-strong)" }}
            >
              {props.session?.title || "New Session"}
            </h1>
          </div>
          <Show when={props.session}>
            <div class="flex items-center gap-2 text-[11px] truncate" style={{ color: "var(--text-weak)" }}>
              <Show when={!isMobile()}>
                <span class="truncate">{parentId() ? "Sub-agent session" : props.session?.id}</span>
                <Show when={props.modelLabel}>
                  <span aria-hidden="true">-</span>
                </Show>
              </Show>
              <Show when={props.modelLabel}>
                <Show
                  when={props.canPickVariant}
                  fallback={
                    <span class="truncate" style={{ color: "var(--text-base)" }}>
                      {props.modelLabel}
                    </span>
                  }
                >
                  <button
                    type="button"
                    class="inline-flex items-center gap-1 min-w-0 max-w-full px-2 py-0.5 rounded-md transition-colors cursor-pointer"
                    style={{
                      color: "var(--text-interactive-base)",
                      border: "1px solid var(--border-base)",
                      background: "var(--surface-inset)",
                    }}
                    onClick={props.onOpenVariantPicker}
                    onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.borderColor = "var(--interactive-base)")}
                    onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.borderColor = "var(--border-base)")}
                    title="Select model variant"
                    aria-label="Select model variant"
                    aria-haspopup="dialog"
                  >
                    <span class="min-w-0 truncate">
                      {props.modelLabel}
                      <Show when={props.variantLabel}>
                        <span style={{ color: "var(--text-interactive-base)" }}> [{props.variantLabel}]</span>
                      </Show>
                    </span>
                    <ChevronDown class="w-3 h-3 shrink-0" aria-hidden="true" />
                  </button>
                </Show>
              </Show>
            </div>
          </Show>
        </div>
      </div>

      {/* Status indicators */}
      <div class="flex items-center gap-3 mobile:gap-2 shrink-0">
        {/* Permission Auto-Accept Indicator */}
        <Show when={permission.autoAcceptEnabled()}>
          <button
            onClick={permission.toggleAutoAccept}
            class="flex items-center gap-1.5 px-2 py-1 mobile:p-1 mobile:w-9 mobile:h-9 mobile:justify-center text-xs rounded-md transition-colors"
            style={{
              border: "1px solid var(--border-base)",
              color: "var(--text-base)",
            }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.background = "var(--surface-inset)")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.background = "transparent")}
            title="Auto-accepting file operation permissions (click to disable)"
            aria-label="Auto-approve permissions"
          >
            <div class="w-1.5 h-1.5 rounded-full mobile:hidden" style={{ background: "var(--icon-success-base)" }} />
            <CheckCheck class="w-4 h-4 hidden mobile:block" style={{ color: "var(--icon-success-base)" }} />
            <span class="mobile:hidden">Auto-approve</span>
          </button>
        </Show>

        {/* Pending Permissions Indicator */}
        <Show when={!permission.autoAcceptEnabled() && pendingPermissions().length > 0}>
          <div
            class="flex items-center gap-1.5 px-2 py-1 mobile:p-1 mobile:w-9 mobile:h-9 mobile:justify-center text-xs rounded-md"
            style={{
              border: "1px solid var(--interactive-base)",
              color: "var(--text-interactive-base)",
              background: "var(--surface-inset)",
            }}
            role="status"
            aria-label={`${pendingPermissions().length} pending permissions`}
          >
            <div class="w-1.5 h-1.5 rounded-full animate-pulse mobile:hidden" style={{ background: "var(--interactive-base)" }} />
            <span class="hidden mobile:inline text-[11px] font-medium">{pendingPermissions().length}</span>
            <span class="mobile:hidden">{pendingPermissions().length} pending</span>
          </div>
        </Show>

        {/* Instructions active indicator */}
        <Show when={props.instructionsActive}>
          <button
            onClick={props.onOpenInstructions}
            class="flex items-center gap-1.5 px-2 py-1 mobile:p-1 mobile:w-9 mobile:h-9 mobile:justify-center text-xs rounded-md transition-colors"
            style={{
              border: "1px solid var(--border-base)",
              color: "var(--text-base)",
            }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.background = "var(--surface-inset)")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.background = "transparent")}
            title="Project instructions are active — click to view"
            aria-label="Project instructions are active"
          >
            <BookOpen class="w-3 h-3" style={{ color: "var(--icon-success-base)" }} />
            <span class="mobile:hidden">Instructions</span>
          </button>
        </Show>

        {/* Processing indicator */}
        <Show when={props.processing}>
          <div class="flex items-center gap-1.5 text-xs" style={{ color: "var(--text-interactive-base)" }}>
            <Spinner class="w-3.5 h-3.5" />
            <span class="mobile:hidden">Processing...</span>
          </div>
        </Show>

      </div>

      {/* Right side: panel toggles */}
      <div class="hidden mobile:flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => setActionsOpen(true)}
          class="w-10 h-10 flex items-center justify-center rounded-md transition-colors"
          style={{ color: "var(--icon-base)" }}
          title="Session actions"
          aria-label="Session actions"
          aria-haspopup="dialog"
          aria-expanded={actionsOpen()}
          aria-controls="session-actions-sheet"
        >
          <MoreHorizontal class="w-5 h-5" />
        </button>
      </div>
      <div class="flex items-center gap-1 mobile:hidden">
        {/* MCP toggle */}
        <button
          onClick={props.onOpenMCPDialog}
          class="p-1.5 rounded-md transition-colors relative"
          style={{
            color: mcp.stats().enabled > 0 ? "var(--text-interactive-base)" : "var(--icon-base)",
            background: mcp.stats().enabled > 0 ? "var(--surface-inset)" : "transparent",
          }}
          onMouseEnter={(e) => {
            if (mcp.stats().enabled === 0) (e.currentTarget as HTMLElement).style.background = "var(--surface-inset)"
          }}
          onMouseLeave={(e) => {
            if (mcp.stats().enabled === 0) (e.currentTarget as HTMLElement).style.background = "transparent"
          }}
          title="MCP Servers"
          aria-label="MCP Servers"
        >
          <Plug class="w-4 h-4" />
          <Show when={mcp.stats().failed}>
            <div
              class="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full"
              style={{ background: "var(--icon-critical-base)" }}
            />
          </Show>
        </button>

        {/* Review panel toggle */}
        <button
          onClick={layout.review.toggle}
          class="p-1.5 rounded-md transition-colors"
          style={{
            color: layout.review.opened() ? "var(--text-interactive-base)" : "var(--icon-base)",
            background: layout.review.opened() ? "var(--surface-inset)" : "transparent",
          }}
          onMouseEnter={(e) => {
            if (!layout.review.opened()) (e.currentTarget as HTMLElement).style.background = "var(--surface-inset)"
          }}
          onMouseLeave={(e) => {
            if (!layout.review.opened()) (e.currentTarget as HTMLElement).style.background = "transparent"
          }}
          title="Toggle Review Panel (Cmd+Shift+R)"
          aria-label="Toggle Review Panel"
        >
          <FileCode class="w-4 h-4" />
        </button>

        {/* Info panel toggle */}
        <button
          onClick={layout.info.toggle}
          class="p-1.5 rounded-md transition-colors"
          style={{
            color: layout.info.opened() ? "var(--text-interactive-base)" : "var(--icon-base)",
            background: layout.info.opened() ? "var(--surface-inset)" : "transparent",
          }}
          onMouseEnter={(e) => {
            if (!layout.info.opened()) (e.currentTarget as HTMLElement).style.background = "var(--surface-inset)"
          }}
          onMouseLeave={(e) => {
            if (!layout.info.opened()) (e.currentTarget as HTMLElement).style.background = "transparent"
          }}
          title="Toggle Info Panel (Cmd+Shift+I)"
          aria-label="Toggle Info Panel"
        >
          <ListTodo class="w-4 h-4" />
        </button>

        {/* Terminal toggle */}
        <button
          onClick={() => terminal.toggle(directory)}
          class="p-1.5 rounded-md transition-colors"
          style={{
            color: terminal.opened() ? "var(--text-interactive-base)" : "var(--icon-base)",
            background: terminal.opened() ? "var(--surface-inset)" : "transparent",
          }}
          onMouseEnter={(e) => {
            if (!terminal.opened()) (e.currentTarget as HTMLElement).style.background = "var(--surface-inset)"
          }}
          onMouseLeave={(e) => {
            if (!terminal.opened()) (e.currentTarget as HTMLElement).style.background = "transparent"
          }}
          title="Toggle Terminal (Ctrl+`)"
          aria-label="Toggle Terminal"
        >
          <PanelBottom class="w-4 h-4" />
        </button>

      </div>

      <Show when={actionsOpen()}>
        <Portal>
          <div
            class="fixed inset-0 z-[90] bg-black/40"
            onClick={() => setActionsOpen(false)}
            aria-hidden="true"
          />
          <div
            id="session-actions-sheet"
            class="fixed inset-x-0 bottom-0 z-[91] rounded-t-2xl border-t shadow-2xl pb-safe"
            role="dialog"
            aria-modal="true"
            aria-label="Session actions"
            style={{
              background: "var(--background-base)",
              "border-color": "var(--border-base)",
            }}
          >
            <div
              class="flex items-center justify-between px-4 h-12 border-b"
              style={{ "border-color": "var(--border-base)" }}
            >
              <span class="text-sm font-medium" style={{ color: "var(--text-strong)" }}>
                Session actions
              </span>
              <button
                type="button"
                onClick={() => setActionsOpen(false)}
                class="p-2 -mr-2 rounded-md transition-colors"
                style={{ color: "var(--icon-base)" }}
                aria-label="Close session actions"
              >
                <X class="w-5 h-5" />
              </button>
            </div>
            <div class="grid grid-cols-2 gap-2 p-3">
              <button
                type="button"
                onClick={() => {
                  setActionsOpen(false)
                  props.onOpenMCPDialog()
                }}
                class="flex items-center gap-3 min-h-12 px-3 rounded-lg text-sm text-left transition-colors"
                style={{
                  background: mcp.stats().enabled > 0 ? "var(--surface-inset)" : "var(--surface-base)",
                  color: mcp.stats().enabled > 0 ? "var(--text-interactive-base)" : "var(--text-base)",
                  border: "1px solid var(--border-base)",
                }}
              >
                <Plug class="w-4 h-4 shrink-0" />
                <span class="truncate">MCP servers</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActionsOpen(false)
                  layout.review.toggle()
                }}
                class="flex items-center gap-3 min-h-12 px-3 rounded-lg text-sm text-left transition-colors"
                style={{
                  background: layout.review.opened() ? "var(--surface-inset)" : "var(--surface-base)",
                  color: layout.review.opened() ? "var(--text-interactive-base)" : "var(--text-base)",
                  border: "1px solid var(--border-base)",
                }}
              >
                <FileCode class="w-4 h-4 shrink-0" />
                <span class="truncate">Review panel</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActionsOpen(false)
                  layout.info.toggle()
                }}
                class="flex items-center gap-3 min-h-12 px-3 rounded-lg text-sm text-left transition-colors"
                style={{
                  background: layout.info.opened() ? "var(--surface-inset)" : "var(--surface-base)",
                  color: layout.info.opened() ? "var(--text-interactive-base)" : "var(--text-base)",
                  border: "1px solid var(--border-base)",
                }}
              >
                <ListTodo class="w-4 h-4 shrink-0" />
                <span class="truncate">Info panel</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActionsOpen(false)
                  terminal.toggle(directory)
                }}
                class="flex items-center gap-3 min-h-12 px-3 rounded-lg text-sm text-left transition-colors"
                style={{
                  background: terminal.opened() ? "var(--surface-inset)" : "var(--surface-base)",
                  color: terminal.opened() ? "var(--text-interactive-base)" : "var(--text-base)",
                  border: "1px solid var(--border-base)",
                }}
              >
                <PanelBottom class="w-4 h-4 shrink-0" />
                <span class="truncate">Terminal</span>
              </button>
            </div>
          </div>
        </Portal>
      </Show>
    </header>
  )
}
