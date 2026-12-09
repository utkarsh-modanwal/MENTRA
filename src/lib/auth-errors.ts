export function getAuthErrorMessage(error: unknown) {
  if (
    typeof error !== 'object' ||
    error === null ||
    !('message' in error) ||
    typeof error.message !== 'string'
  ) {
    return 'Something went wrong. Please try again.'
  }

  const message = error.message.toLowerCase()
  const status =
    'status' in error && typeof error.status === 'number' ? error.status : undefined
  const code =
    'code' in error && typeof error.code === 'string'
      ? error.code.toLowerCase()
      : ''

  if (
    code === 'pgrst205' &&
    message.includes('journal_entries') &&
    message.includes('schema cache')
  ) {
    return 'The journal table is not available in Supabase yet. Apply the journal migration and refresh the schema cache, then try again.'
  }

  if (
    status === 429 ||
    code.includes('rate') ||
    message.includes('rate limit') ||
    message.includes('too many requests')
  ) {
    return 'Too many requests were made. Please wait a little while before trying again.'
  }

  if (
    message.includes('already registered') ||
    message.includes('already exists') ||
    message.includes('user already')
  ) {
    return 'An account with this email may already exist. Try logging in instead.'
  }

  if (message.includes('invalid login credentials')) {
    return 'The email or password is incorrect. Check your details and try again.'
  }

  return error.message
}
