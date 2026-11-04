import {
  createContext,
  createSignal,
  onCleanup,
  onMount,
  useContext,
  type ParentProps,
} from "solid-js"
import {
  COARSE_POINTER_QUERY,
  MOBILE_QUERY,
  matchesMobileWidth,
} from "../utils/responsive"

interface ResponsiveContextValue {
  isMobile: () => boolean
  isCoarsePointer: () => boolean
}

const ResponsiveContext = createContext<ResponsiveContextValue>()

export function ResponsiveProvider(props: ParentProps) {
  const [isMobile, setIsMobile] = createSignal(
    typeof window !== "undefined" ? matchesMobileWidth(window.innerWidth) : false,
  )
  const [isCoarsePointer, setIsCoarsePointer] = createSignal(false)

  onMount(() => {
    if (typeof window.matchMedia !== "function") return

    const mobile = window.matchMedia(MOBILE_QUERY)
    const coarse = window.matchMedia(COARSE_POINTER_QUERY)

    const sync = () => {
      setIsMobile(mobile.matches)
      setIsCoarsePointer(coarse.matches)
    }

    sync()
    mobile.addEventListener("change", sync)
    coarse.addEventListener("change", sync)

    onCleanup(() => {
      mobile.removeEventListener("change", sync)
      coarse.removeEventListener("change", sync)
    })
  })

  return (
    <ResponsiveContext.Provider value={{ isMobile, isCoarsePointer }}>
      {props.children}
    </ResponsiveContext.Provider>
  )
}

export function useResponsive() {
  const ctx = useContext(ResponsiveContext)
  if (!ctx) throw new Error("useResponsive must be used within ResponsiveProvider")
  return ctx
}
