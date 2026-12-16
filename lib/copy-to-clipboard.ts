/**
 * `navigator.clipboard` requires a secure context and can be missing or
 * throw depending on browser/embedding; falls back to the legacy
 * execCommand approach so the copy action keeps working regardless.
 */
function copyWithFallback(value: string): boolean {
  const textarea = document.createElement('textarea')
  textarea.value = value
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.focus()
  textarea.select()

  let succeeded: boolean
  try {
    succeeded = document.execCommand('copy')
  } catch {
    succeeded = false
  }

  document.body.removeChild(textarea)
  return succeeded
}

/** Copies `value` to the clipboard and tells whether it worked. */
export async function copyToClipboard(value: string): Promise<boolean> {
  try {
    if (!navigator.clipboard?.writeText) throw new Error('unsupported')
    await navigator.clipboard.writeText(value)
    return true
  } catch {
    return copyWithFallback(value)
  }
}
