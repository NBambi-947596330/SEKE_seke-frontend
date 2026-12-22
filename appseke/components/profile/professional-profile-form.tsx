"use client"

import { useState } from "react"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/components/ui/toaster"
import { CATEGORIES } from "@/lib/categories"
import { parseSkills, updateProfessionalProfile } from "@/lib/professional-client"
import type { ProfessionalProfile } from "@/types/api"

const MAX_RATE = 100_000

export function ProfessionalProfileForm({
  profile,
  onSaved,
}: {
  profile: ProfessionalProfile
  onSaved: (profile: ProfessionalProfile) => void
}) {
  const toast = useToast()
  const [title, setTitle] = useState(profile.title ?? "")
  const [category, setCategory] = useState(profile.category ?? "")
  const [description, setDescription] = useState(profile.description ?? "")
  const [skillsText, setSkillsText] = useState((profile.skills ?? []).join(", "))
  const [rate, setRate] = useState(profile.hourly_rate?.toString() ?? "")
  const [isAvailable, setIsAvailable] = useState(profile.is_available)
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const { skills, error } = parseSkills(skillsText)
    if (error) {
      toast.error(error)
      return
    }
    const hourlyRate = rate.trim() ? Number(rate.replace(",", ".")) : null
    if (
      hourlyRate !== null &&
      (!Number.isFinite(hourlyRate) || hourlyRate < 0 || hourlyRate > MAX_RATE)
    ) {
      toast.error("A tarifa horária deve estar entre 0 e 100 000 Kz.")
      return
    }

    setSaving(true)
    const result = await updateProfessionalProfile({
      title: title.trim() || null,
      category: category || null,
      description: description.trim() || null,
      skills,
      hourly_rate: hourlyRate,
      is_available: isAvailable,
    })
    setSaving(false)
    if (!result.success) {
      toast.error(result.error)
      return
    }
    toast.success("Perfil profissional atualizado.")
    onSaved(result.data)
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      className="grid gap-4 sm:grid-cols-2"
    >
      <div className="grid gap-1.5 sm:col-span-2">
        <Label htmlFor="pro-form-title">Título profissional</Label>
        <Input
          id="pro-form-title"
          maxLength={150}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          disabled={saving}
          placeholder="Ex.: Eletricista residencial"
        />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="pro-form-category">Categoria</Label>
        <Select value={category} onValueChange={setCategory} disabled={saving}>
          <SelectTrigger id="pro-form-category" className="w-full">
            <SelectValue placeholder="Selecione a categoria" />
          </SelectTrigger>
          <SelectContent>
            {CATEGORIES.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.icon} {item.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="pro-form-rate">Tarifa horária (Kz)</Label>
        <Input
          id="pro-form-rate"
          type="number"
          min={0}
          max={MAX_RATE}
          value={rate}
          onChange={(event) => setRate(event.target.value)}
          disabled={saving}
          placeholder="Vazio: a combinar"
        />
      </div>
      <div className="grid gap-1.5 sm:col-span-2">
        <Label htmlFor="pro-form-description">Descrição dos serviços</Label>
        <Textarea
          id="pro-form-description"
          rows={4}
          maxLength={2000}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          disabled={saving}
          placeholder="O que faz e que experiência tem"
        />
        <p className="text-xs text-muted-foreground">
          Os clientes pesquisam pelo título e por esta descrição.
        </p>
      </div>
      <div className="grid gap-1.5 sm:col-span-2">
        <Label htmlFor="pro-form-skills">Competências</Label>
        <Input
          id="pro-form-skills"
          value={skillsText}
          onChange={(event) => setSkillsText(event.target.value)}
          disabled={saving}
          placeholder="Separe com vírgulas, até 20"
        />
      </div>
      <label className="flex cursor-pointer items-center gap-3 text-sm sm:col-span-2">
        <input
          type="checkbox"
          checked={isAvailable}
          onChange={(event) => setIsAvailable(event.target.checked)}
          disabled={saving}
          className="size-4"
        />
        Disponível para novos serviços
      </label>
      <Button type="submit" disabled={saving} className="sm:col-span-2 sm:justify-self-end">
        {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
        {saving ? "A guardar…" : "Guardar perfil profissional"}
      </Button>
    </form>
  )
}
