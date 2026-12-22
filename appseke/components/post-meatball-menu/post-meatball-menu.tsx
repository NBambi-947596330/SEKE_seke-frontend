"use client"

import { MoreVertical, Trash2 } from "lucide-react"

/** Menu ⋮ das publicações do próprio utilizador. A API não permite editar. */
export function PostMeatballMenu({ onDelete }: { onDelete: () => void }) {
  return (
    <details className="relative">
      <summary
        className="cursor-pointer list-none rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground [&::-webkit-details-marker]:hidden"
        aria-label="Opções da publicação"
      >
        <MoreVertical className="size-5" aria-hidden />
      </summary>
      <div
        className="absolute right-0 z-20 mt-1 min-w-[11rem] rounded-md border border-border bg-popover py-1 text-popover-foreground shadow-md"
        role="menu"
      >
        <button
          type="button"
          role="menuitem"
          className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-destructive hover:bg-destructive/10"
          onClick={(event) => {
            event.currentTarget.closest("details")?.removeAttribute("open")
            onDelete()
          }}
        >
          <Trash2 className="size-4 shrink-0" aria-hidden />
          Eliminar
        </button>
      </div>
    </details>
  )
}
