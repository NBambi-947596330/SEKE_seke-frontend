import Image from "next/image"
import Link from "next/link"
import { BadgeCheck, MapPin, Navigation } from "lucide-react"
import { Button } from "@/components/ui/button"
import { categoryName } from "@/lib/categories"
import {
  formatDistanceKm,
  type ListedProfessional,
} from "@/lib/professional-distance"
import { resolveUserAvatarUrl, userAvatarSrcUnoptimized } from "@/lib/user-avatar"
import { cn } from "@/lib/utils"

/** Cartão de um profissional na listagem. */
export default function ItemlistcategoriaProfissional({
  professional,
}: {
  professional: ListedProfessional
}) {
  const avatarSrc = resolveUserAvatarUrl(professional.profile_photo_url)
  const location = [professional.municipality, professional.province]
    .filter(Boolean)
    .join(", ")
  const summary = professional.description?.trim() || professional.bio?.trim()
  const rate = professional.hourly_rate ?? 0
  const available = professional.is_available

  return (
    <article className="flex w-full flex-col overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-md">
      <div className="flex items-start gap-3 p-4 pb-3">
        <Image
          src={avatarSrc}
          alt=""
          width={56}
          height={56}
          className="size-14 shrink-0 rounded-full bg-muted object-cover ring-2 ring-border"
          unoptimized={userAvatarSrcUnoptimized(avatarSrc)}
        />
        <div className="min-w-0 flex-1 pt-0.5">
          <h3 className="flex items-center gap-1 text-sm font-semibold leading-snug text-foreground">
            <span className="truncate">{professional.full_name}</span>
            {professional.is_verified ? (
              <BadgeCheck
                className="size-4 shrink-0 text-primary"
                aria-label="Verificado"
              />
            ) : null}
          </h3>
          <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
            {professional.title ??
              categoryName(professional.category) ??
              "Perfil por completar"}
          </p>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 px-4 pb-3">
        <span
          className={cn(
            "inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
            available
              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
              : "bg-secondary text-muted-foreground"
          )}
        >
          {available ? "Disponível" : "Indisponível"}
        </span>
        {summary ? (
          <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {summary}
          </p>
        ) : null}
        {location ? (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{location}</span>
          </p>
        ) : null}
        {professional.distance_km !== null ? (
          <p className="flex items-center gap-1.5 text-xs font-medium text-primary">
            <Navigation className="size-3.5 shrink-0" aria-hidden />
            Cerca de {formatDistanceKm(professional.distance_km)}
          </p>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-border bg-muted/70 px-4 py-3">
        <p className="truncate text-sm font-semibold text-foreground">
          {rate > 0 ? `${rate.toLocaleString("pt-PT")} Kz/h` : "A combinar"}
        </p>
        <Button asChild size="xs" className="h-8 shrink-0 px-3 text-xs">
          <Link href={`/categoria-profissional/${professional.id}`}>Ver perfil</Link>
        </Button>
      </div>
    </article>
  )
}
