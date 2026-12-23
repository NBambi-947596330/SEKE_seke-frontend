/** Identidade pública do site, usada nos metadados e na pré-visualização de links. */

export const SITE_NAME = "Seke"

/** Domínio público; localmente pode apontar para localhost. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://seke-seke.com"
).replace(/\/+$/, "")

export const SITE_TITLE = "Seke — Profissionais de confiança em Angola"

export const SITE_DESCRIPTION =
  "Encontre profissionais em Angola para o seu serviço. Publique um pedido, compare propostas e fale directamente com quem vai fazer o trabalho."

export const SITE_IMAGE_ALT =
  "Seke — encontre o profissional certo para cada serviço"

/** Junta um caminho ao domínio, mesmo que venha sem barra inicial. */
export function absoluteUrl(path = "/"): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`
}
