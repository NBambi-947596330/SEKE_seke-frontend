/** Regras do servidor aplicadas antes de enviar. Devolvem a mensagem de erro ou `null`. */

/** O login só aceita 72 caracteres, embora o registo aceite mais. */
const MAX_PASSWORD = 72

export function validatePassword(password: string): string | null {
  if (password.length < 8) return "A palavra-passe deve ter pelo menos 8 caracteres."
  if (password.length > MAX_PASSWORD) {
    return `A palavra-passe deve ter no máximo ${MAX_PASSWORD} caracteres.`
  }
  if (!/[a-zA-Z]/.test(password)) return "A palavra-passe deve ter pelo menos uma letra."
  if (!/[0-9]/.test(password)) return "A palavra-passe deve ter pelo menos um número."
  if (/(.)\1{3,}/.test(password)) {
    return "A palavra-passe não pode ter 4 caracteres iguais seguidos."
  }
  if (
    /1234|2345|3456|4567|5678|6789|abcd|bcde|cdef|qwert|asdfg/i.test(password)
  ) {
    return "A palavra-passe não pode ter sequências como 1234, abcd ou qwert."
  }
  return null
}

/** `change-password` é mais exigente do que o registo. */
export function validateNewPassword(
  current: string,
  next: string
): string | null {
  if (next.length < 12) {
    return "A nova palavra-passe deve ter pelo menos 12 caracteres."
  }
  if (/^\d/.test(next)) return "A nova palavra-passe não pode começar por um número."
  if (current === next) return "A nova palavra-passe tem de ser diferente da atual."
  return validatePassword(next)
}

/** Devolve `+244XXXXXXXXX`, ou `null` se não for um telefone angolano válido. */
export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/[\s().-]/g, "").replace(/^(\+|00)?244/, "")
  return /^9\d{8}$/.test(digits) ? `+244${digits}` : null
}
