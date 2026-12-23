import Image from "next/image"
import { cn } from "@/lib/utils"

type SekeMarkProps = {
  variant?: "light" | "dark"
  className?: string
  size?: "sm" | "md"
}

const boxSizes = { sm: "size-9 rounded-xl", md: "size-11 rounded-2xl" } as const
const imgSizes = { sm: 30, md: 38 } as const
const wordSizes = { sm: "text-xl", md: "text-2xl" } as const

/** Marca Seke com o símbolo novo em destaque. */
export function SekeMark({
  variant = "dark",
  className,
  size = "sm",
}: SekeMarkProps) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "flex shrink-0 items-center justify-center bg-white shadow-sm ring-1 ring-black/5",
          boxSizes[size]
        )}
      >
        <Image
          src="/brand/seke-mark.png"
          alt=""
          width={imgSizes[size]}
          height={imgSizes[size]}
          className="object-contain"
          priority
        />
      </span>
      <span
        className={cn(
          "font-bold leading-none tracking-tight",
          wordSizes[size],
          variant === "light" ? "text-white" : "text-foreground"
        )}
      >
        Seke
      </span>
    </div>
  )
}
