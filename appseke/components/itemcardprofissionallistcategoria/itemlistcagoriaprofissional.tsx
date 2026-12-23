import Image from "next/image"
import Link from "next/link"
import { ArrowRight, BadgeCheck, MapPin } from "lucide-react"
import { Button } from "@/components/ui/button"
import { categoryName } from "@/lib/categories"
import { resolveUserAvatarUrl, userAvatarSrcUnoptimized } from "@/lib/user-avatar"
import { cn } from "@/lib/utils"
import type { PublicProfessional } from "@/types/api"

/** Uma linha da lista de profissionais, sem cartão à volta. */
export default function ItemlistcategoriaProfissional({
  professional,
}: {
  professional: PublicProfessional
}) {
  const avatarSrc = resolveUserAvatarUrl(professional.profile_photo_url)
  const location = [professional.municipality, professional.province]
    .filter(Boolean)
    .join(", ")
  const summary = professional.description?.trim() || professional.bio?.trim()
  const rate = professional.hourly_rate ?? 0

  return (
    <article className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
      <Image
        src={avatarSrc}
        alt=""
        width={48}
        height={48}
        className="size-12 shrink-0 rounded-full bg-muted object-cover"
        unoptimized={userAvatarSrcUnoptimized(avatarSrc)}
      />

      <div className="min-w-0 flex-1">
        <h2 className="flex items-center gap-1 text-base font-semibold leading-snug text-foreground">
          <span className="truncate">{professional.full_name}</span>
          {professional.is_verified ? (
            <BadgeCheck className="size-4 shrink-0 text-primary" aria-label="Verificado" />
          ) : null}
        </h2>
        <p className="text-sm text-muted-foreground">
          {professional.title ??
            categoryName(professional.category) ??
            "Profissional"}
        </p>

        {summary ? (
          <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{summary}</p>
        ) : null}

        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span
            className={cn(
              "inline-flex items-center gap-1.5",
              professional.is_available
                ? "text-emerald-700 dark:text-emerald-400"
                : ""
            )}
          >
            <span
              className={cn(
                "size-1.5 rounded-full",
                professional.is_available ? "bg-emerald-500" : "bg-muted-foreground/50"
              )}
              aria-hidden
            />
            {professional.is_available ? "Disponível" : "Indisponível"}
          </span>
          {location ? (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">{location}</span>
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-2">
        <p className="text-sm font-medium text-foreground">
          {rate > 0 ? `${rate.toLocaleString("pt-PT")} Kz/h` : "A combinar"}
        </p>
        <Button asChild size="sm" variant="outline">
          <Link href={`/categoria-profissional/${professional.id}`}>
            Ver perfil
            <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </Button>
      </div>
    </article>
  )
}
