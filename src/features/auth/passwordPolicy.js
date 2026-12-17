const commonPasswords = new Set([
  '12345678',
  '123456789',
  'password',
  'password1',
  'password123',
  'qwerty123',
  'admin123',
  'welcome1',
  'letmein',
  'iloveyou',
])

export function getPasswordValidationError(password) {
  if (Array.from(password).length < 8) return 'Kata sandi minimal 8 karakter.'
  if (commonPasswords.has(password.toLowerCase())) return 'Kata sandi terlalu umum. Pilih kata sandi yang tidak mudah ditebak.'
  return ''
}
