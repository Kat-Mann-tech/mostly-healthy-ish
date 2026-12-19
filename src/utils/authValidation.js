export function validateNewPassword(
  password,
  confirmPassword
) {
  if (password.length < 8) {
    return 'Your password must be at least 8 characters.'
  }

  if (password !== confirmPassword) {
    return 'Your passwords do not match.'
  }

  return null
}