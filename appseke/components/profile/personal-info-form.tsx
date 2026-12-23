"use client"

import { useState } from "react"
import { Loader2, MapPin } from "lucide-react"
import { ProvinceSelect } from "@/components/province-select/province-select"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/components/ui/toaster"
import { getClientGeolocation } from "@/lib/geolocation"
import {
  updateCoordinates,
  updateProfile,
  type UpdateProfileInput,
} from "@/lib/profile-client"
import { normalizePhone } from "@/lib/validation"
import type { User } from "@/types/api"

export function PersonalInfoForm({
  user,
  onSaved,
  showCoordinates = true,
}: {
  user: User
  onSaved: (user: User) => void
  showCoordinates?: boolean
}) {
  const toast = useToast()
  const [name, setName] = useState(user.full_name)
  const [phone, setPhone] = useState(user.phone ?? "")
  const [bio, setBio] = useState(user.bio ?? "")
  const [province, setProvince] = useState(user.province ?? "")
  const [municipality, setMunicipality] = useState(user.municipality ?? "")
  const [saving, setSaving] = useState(false)
  const [locating, setLocating] = useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (name.trim().length < 2) {
      toast.error("O nome deve ter pelo menos 2 caracteres.")
      return
    }
    const normalizedPhone = phone.trim() ? normalizePhone(phone) : null
    if (phone.trim() && !normalizedPhone) {
      toast.error("Telefone inválido. Use 9 dígitos começados por 9.")
      return
    }

    const next = {
      full_name: name.trim(),
      phone: normalizedPhone,
      bio: bio.trim() || null,
      province: province.trim() || null,
      municipality: municipality.trim() || null,
    }
    // Só enviar o que mudou.
    const changes = Object.fromEntries(
      Object.entries(next).filter(
        ([key, value]) => value !== (user[key as keyof typeof next] ?? null)
      )
    ) as UpdateProfileInput
    if (Object.keys(changes).length === 0) {
      toast.info("Não há alterações para guardar.")
      return
    }

    setSaving(true)
    const result = await updateProfile(changes)
    setSaving(false)
    if (!result.success) {
      toast.error(result.error)
      return
    }
    toast.success("Perfil atualizado.")
    onSaved(result.data)
  }

  const handleShareLocation = async () => {
    setLocating(true)
    const position = await getClientGeolocation()
    if (!position.success) {
      setLocating(false)
      toast.error(position.message)
      return
    }
    const result = await updateCoordinates({
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
    })
    setLocating(false)
    if (result.success) toast.success("Localização atualizada.")
    else toast.error(result.error)
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      className="grid gap-4 sm:grid-cols-2"
    >
      <div className="grid gap-1.5">
        <Label htmlFor="profile-name">Nome</Label>
        <Input
          id="profile-name"
          autoComplete="name"
          maxLength={120}
          value={name}
          onChange={(event) => setName(event.target.value)}
          disabled={saving}
          required
        />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="profile-phone">Telefone</Label>
        <Input
          id="profile-phone"
          type="tel"
          autoComplete="tel"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          disabled={saving}
          placeholder="923456789"
        />
      </div>
      <div className="grid gap-1.5 sm:col-span-2">
        <Label htmlFor="profile-bio">Biografia</Label>
        <Textarea
          id="profile-bio"
          rows={4}
          maxLength={2000}
          value={bio}
          onChange={(event) => setBio(event.target.value)}
          disabled={saving}
          placeholder="Fale sobre si"
        />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="profile-province">Província</Label>
        <ProvinceSelect
          id="profile-province"
          value={province}
          onChange={setProvince}
          disabled={saving}
          placeholder="Selecione a província"
        />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="profile-municipality">Município</Label>
        <Input
          id="profile-municipality"
          maxLength={100}
          value={municipality}
          onChange={(event) => setMunicipality(event.target.value)}
          disabled={saving}
          placeholder="Ex.: Talatona"
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
        {showCoordinates ? (
          <Button
            type="button"
            variant="outline"
            disabled={locating}
            onClick={() => void handleShareLocation()}
            title="Usada para mostrar a distância aos clientes"
          >
            {locating ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <MapPin className="size-4" aria-hidden />
            )}
            Atualizar posição GPS
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit" disabled={saving}>
          {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          {saving ? "A guardar…" : "Guardar"}
        </Button>
      </div>
    </form>
  )
}
