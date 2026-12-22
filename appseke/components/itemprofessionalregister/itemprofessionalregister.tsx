"use client"

import { useCallback, useMemo, useState } from "react"
import {
  Briefcase,
  Check,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Sparkles,
  UserRound,
  Wallet,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ProvinceSelect } from "@/components/province-select/province-select"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/components/ui/toaster"
import { CATEGORIES, categoryName } from "@/lib/categories"
import { parseSkills } from "@/lib/professional-client"
import { cn } from "@/lib/utils"
import { lightTheme } from "@/style/light"
import type { ProfessionalProfileInput } from "@/types/api"

export interface ProfessionalRegisterPayload extends ProfessionalProfileInput {
  bio: string
  province?: string
  municipality?: string
}

const authFieldClass =
  "border-0 bg-muted/50 shadow-none focus-visible:ring-2 focus-visible:ring-primary/20"

const STEPS = [
  {
    id: 1,
    title: "Apresentação",
    description: "Conte quem é e a sua experiência",
    icon: UserRound,
  },
  {
    id: 2,
    title: "Tarifas",
    description: "Defina preços e disponibilidade",
    icon: Wallet,
  },
  {
    id: 3,
    title: "Atividade",
    description: "O que faz, para os clientes o encontrarem",
    icon: Briefcase,
  },
  {
    id: 4,
    title: "Concluir",
    description: "Localização e revisão",
    icon: MapPin,
  },
] as const

function StepIndicator({
  currentStep,
  totalSteps,
}: {
  currentStep: number
  totalSteps: number
}) {
  return (
    <div className="space-y-3">
      <div className="flex gap-1.5">
        {Array.from({ length: totalSteps }, (_, index) => {
          const stepNumber = index + 1
          const isActive = stepNumber === currentStep
          const isCompleted = stepNumber < currentStep
          return (
            <div
              key={stepNumber}
              className={cn(
                "h-1.5 flex-1 rounded-full transition-all duration-300",
                isCompleted || isActive ? "bg-primary" : "bg-muted"
              )}
              aria-hidden
            />
          )
        })}
      </div>
      <div className="flex justify-between gap-2">
        {STEPS.map((step, index) => {
          const stepNumber = index + 1
          const isActive = stepNumber === currentStep
          const isCompleted = stepNumber < currentStep
          const Icon = step.icon
          return (
            <div
              key={step.id}
              className={cn(
                "flex min-w-0 flex-1 flex-col items-center gap-1 text-center",
                index < STEPS.length - 1 && "max-w-[25%]"
              )}
            >
              <div
                className={cn(
                  "flex size-7 items-center justify-center rounded-full border transition-colors sm:size-8",
                  isCompleted
                    ? "border-primary bg-primary text-primary-foreground"
                    : isActive
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-muted/40 text-muted-foreground"
                )}
              >
                {isCompleted ? (
                  <Check className="size-4" aria-hidden />
                ) : (
                  <Icon className="size-3.5" aria-hidden />
                )}
              </div>
              <span
                className={cn(
                  "hidden text-[10px] font-medium leading-tight sm:block",
                  isActive ? "text-foreground" : "text-muted-foreground"
                )}
              >
                {step.title}
              </span>
            </div>
          )
        })}
      </div>
      <p className="text-center text-xs text-muted-foreground sm:hidden">
        Passo {currentStep} de {totalSteps}: {STEPS[currentStep - 1]?.title}
      </p>
    </div>
  )
}

function SummaryRow({
  label,
  value,
  empty = "—",
}: {
  label: string
  value?: string | null
  empty?: string
}) {
  const display = value?.trim() || empty
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <dt className="text-xs font-medium text-muted-foreground shrink-0">
        {label}
      </dt>
      <dd className="text-sm text-foreground text-left sm:text-right break-words">
        {display}
      </dd>
    </div>
  )
}

interface ItemProfessionalRegisterProps {
  isLoading: boolean
  onSubmit: (payload: ProfessionalRegisterPayload) => void
  onSkip: () => void
}

export function ItemProfessionalRegister({
  isLoading,
  onSubmit,
  onSkip,
}: ItemProfessionalRegisterProps) {
  const toast = useToast()
  const [currentStep, setCurrentStep] = useState(1)
  const [hourlyRate, setHourlyRate] = useState("")
  const [bio, setBio] = useState("")
  const [province, setProvince] = useState("")
  const [municipality, setMunicipality] = useState("")
  const [isAvailable, setIsAvailable] = useState(true)
  const [title, setTitle] = useState("")
  const [category, setCategory] = useState("")
  const [skillsText, setSkillsText] = useState("")

  const totalSteps = STEPS.length
  const activeStep = STEPS[currentStep - 1]

  const validateStep = useCallback(
    (step: number): boolean => {
      if (step === 1) {
        if (!bio.trim()) {
          toast.error("Escreva uma breve biografia para continuar.")
          return false
        }
        return true
      }
      if (step === 2) {
        const rate = Number(hourlyRate)
        if (!hourlyRate.trim() || !Number.isFinite(rate) || rate < 0 || rate > 100000) {
          toast.error("Informe uma tarifa horária entre 0 e 100 000 Kz.")
          return false
        }
        return true
      }
      if (step === 3) {
        if (!title.trim() || !category) {
          toast.error("Indique o título e a categoria da sua atividade.")
          return false
        }
        const { error } = parseSkills(skillsText)
        if (error) {
          toast.error(error)
          return false
        }
        return true
      }
      return true
    },
    [bio, category, hourlyRate, skillsText, title, toast]
  )

  const goNext = useCallback(() => {
    if (!validateStep(currentStep)) return
    setCurrentStep((prev) => Math.min(prev + 1, totalSteps))
  }, [currentStep, totalSteps, validateStep])

  const goBack = useCallback(() => {
    setCurrentStep((prev) => Math.max(prev - 1, 1))
  }, [])

  const handleFinish = useCallback(() => {
    for (const step of [1, 2, 3]) {
      if (!validateStep(step)) {
        setCurrentStep(step)
        return
      }
    }

    onSubmit({
      title: title.trim(),
      category,
      skills: parseSkills(skillsText).skills,
      // A pesquisa de profissionais procura no título e na descrição.
      description: bio.trim(),
      hourly_rate: Number(hourlyRate),
      bio: bio.trim(),
      is_available: isAvailable,
      province: province.trim() || undefined,
      municipality: municipality.trim() || undefined,
    })
  }, [
    bio,
    category,
    hourlyRate,
    isAvailable,
    municipality,
    onSubmit,
    province,
    skillsText,
    title,
    validateStep,
  ])

  const locationLabel = useMemo(() => {
    const parts = [municipality.trim(), province.trim()].filter(Boolean)
    return parts.length > 0 ? parts.join(", ") : undefined
  }, [municipality, province])

  return (
    <>
      <Card
        className="w-full border-0 p-4 shadow-none sm:p-6"
        style={{
          borderRadius: lightTheme.borderRadius.small,
          fontFamily: lightTheme.typography.fontFamily,
        }}
      >
        <CardHeader className="space-y-5 px-0 pb-5 pt-0 sm:px-0">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 space-y-1.5">
              <div className="flex items-center gap-2">
                <Sparkles
                  className="size-4 shrink-0 text-primary"
                  aria-hidden
                />
                <CardTitle className="text-lg leading-snug sm:text-xl">
                  Perfil profissional
                </CardTitle>
              </div>
              <CardDescription className="text-sm leading-relaxed text-muted-foreground">
                Conta criada com sucesso. Complete em {totalSteps} passos
                simples ou salte e faça depois no login.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-9 w-full shrink-0 self-start px-3 text-xs text-muted-foreground hover:text-foreground sm:h-auto sm:w-auto sm:py-1"
              disabled={isLoading}
              onClick={onSkip}
            >
              Saltar por agora
            </Button>
          </div>

          <StepIndicator currentStep={currentStep} totalSteps={totalSteps} />
        </CardHeader>

        <CardContent className="px-0 pt-6 sm:px-0">
          <div
            key={currentStep}
            className="animate-in fade-in slide-in-from-right-2 duration-200"
          >
            <div className="mb-6 space-y-1.5">
              <h2 className="text-lg font-semibold">{activeStep?.title}</h2>
              <p className="text-sm text-muted-foreground">
                {activeStep?.description}
              </p>
            </div>

            {currentStep === 1 && (
              <div className="grid gap-2">
                <Label htmlFor="bio">Biografia</Label>
                <Textarea
                  id="bio"
                  rows={6}
                  maxLength={2000}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  disabled={isLoading}
                  className={cn(authFieldClass, "min-h-36 resize-y")}
                  placeholder="Ex.: Eletricista com 8 anos de experiência em instalações residenciais e comerciais em Luanda…"
                  autoFocus
                />
                <p className="text-xs text-muted-foreground">
                  {bio.trim().length > 0
                    ? `${bio.trim().length} caracteres`
                    : "Descreva a sua experiência, certificações e tipos de trabalho."}
                </p>
              </div>
            )}

            {currentStep === 2 && (
              <div className="space-y-5">
                <div className="grid gap-2">
                  <Label htmlFor="hourly_rate">Tarifa horária (Kz)</Label>
                  <Input
                    id="hourly_rate"
                    type="number"
                    min={0}
                    max={100000}
                    step={100}
                    inputMode="numeric"
                    value={hourlyRate}
                    onChange={(e) => setHourlyRate(e.target.value)}
                    disabled={isLoading}
                    className={authFieldClass}
                    placeholder="Ex.: 5000"
                    autoFocus
                  />
                  <p className="text-xs text-muted-foreground">
                    Valor médio que cobra por hora de trabalho.
                  </p>
                </div>
                <label className="flex items-start gap-3 cursor-pointer rounded-xl border border-border/40 bg-muted/20 p-4">
                  <input
                    type="checkbox"
                    checked={isAvailable}
                    onChange={(e) => setIsAvailable(e.target.checked)}
                    disabled={isLoading}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-0 bg-muted/50 ring-1 ring-muted-foreground/20"
                  />
                  <span className="space-y-0.5">
                    <span className="block text-sm font-medium text-foreground">
                      Disponível para novos pedidos
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      Clientes poderão solicitar os seus serviços na plataforma.
                    </span>
                  </span>
                </label>
              </div>
            )}

            {currentStep === 3 && (
              <div className="space-y-5">
                <div className="grid gap-2">
                  <Label htmlFor="pro-title">Título profissional</Label>
                  <Input
                    id="pro-title"
                    maxLength={150}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    disabled={isLoading}
                    className={authFieldClass}
                    placeholder="Ex.: Eletricista residencial"
                    autoFocus
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="pro-category">Categoria</Label>
                  <Select
                    value={category}
                    onValueChange={setCategory}
                    disabled={isLoading}
                  >
                    <SelectTrigger id="pro-category" className="w-full">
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
                <div className="grid gap-2">
                  <Label htmlFor="pro-skills">Competências (opcional)</Label>
                  <Input
                    id="pro-skills"
                    value={skillsText}
                    onChange={(e) => setSkillsText(e.target.value)}
                    disabled={isLoading}
                    className={authFieldClass}
                    placeholder="Ex.: Quadros elétricos, Iluminação"
                  />
                  <p className="text-xs text-muted-foreground">
                    Separe com vírgulas, até 20.
                  </p>
                </div>
              </div>
            )}

            {currentStep === 4 && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="grid gap-2 sm:col-span-2">
                    <Label htmlFor="province">Província (opcional)</Label>
                    <ProvinceSelect
                      id="province"
                      value={province}
                      onChange={setProvince}
                      disabled={isLoading}
                      placeholder="Selecione a província"
                      className={authFieldClass}
                    />
                  </div>
                  <div className="grid gap-2 sm:col-span-2">
                    <Label htmlFor="municipality">Município (opcional)</Label>
                    <Input
                      id="municipality"
                      type="text"
                      value={municipality}
                      onChange={(e) => setMunicipality(e.target.value)}
                      disabled={isLoading}
                      className={authFieldClass}
                      placeholder="Ex.: Talatona"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-border/40 bg-muted/20 p-5 space-y-4">
                  <h3 className="text-sm font-semibold">Resumo do perfil</h3>
                  <dl className="space-y-3 divide-y divide-border/30">
                    <div className="pt-0">
                      <SummaryRow
                        label="Biografia"
                        value={
                          bio.trim().length > 80
                            ? `${bio.trim().slice(0, 80)}…`
                            : bio.trim()
                        }
                      />
                    </div>
                    <div className="pt-3">
                      <SummaryRow
                        label="Tarifa horária"
                        value={
                          hourlyRate.trim()
                            ? `${Number(hourlyRate).toLocaleString("pt-AO")} Kz`
                            : undefined
                        }
                      />
                    </div>
                    <div className="pt-3">
                      <SummaryRow
                        label="Disponibilidade"
                        value={isAvailable ? "Disponível" : "Indisponível"}
                      />
                    </div>
                    <div className="pt-3">
                      <SummaryRow
                        label="Atividade"
                        value={[title.trim(), categoryName(category)]
                          .filter(Boolean)
                          .join(" · ")}
                      />
                    </div>
                    <div className="pt-3">
                      <SummaryRow label="Localização" value={locationLabel} />
                    </div>
                  </dl>
                </div>
              </div>
            )}
          </div>

          <div className="sticky bottom-0 z-10 -mx-4 mt-10 border-t border-border bg-background/95 px-4 py-3 backdrop-blur-sm supports-[backdrop-filter]:bg-background/80 sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
              <Button
                type="button"
                variant="ghost"
                className="h-11 w-full cursor-pointer bg-muted/50 hover:bg-muted sm:h-10 sm:w-auto"
                disabled={isLoading || currentStep === 1}
                onClick={goBack}
              >
                <ChevronLeft className="mr-1 size-4" aria-hidden />
                Voltar
              </Button>

              {currentStep < totalSteps ? (
                <Button
                  type="button"
                  className="h-11 w-full min-w-0 cursor-pointer text-white sm:h-10 sm:w-auto sm:min-w-[140px]"
                  style={{ backgroundColor: lightTheme.colors.primary }}
                  disabled={isLoading}
                  onClick={goNext}
                >
                  Continuar
                  <ChevronRight className="ml-1 size-4" aria-hidden />
                </Button>
              ) : (
                <Button
                  type="button"
                  className="h-11 w-full min-w-0 cursor-pointer text-white sm:h-10 sm:w-auto sm:min-w-[180px]"
                  style={{ backgroundColor: lightTheme.colors.primary }}
                  disabled={isLoading}
                  onClick={handleFinish}
                >
                  {isLoading ? "A guardar…" : "Concluir cadastro"}
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </>
  )
}
