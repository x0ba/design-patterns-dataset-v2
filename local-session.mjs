import { readFileSync } from 'node:fs'

// For the local layout audit and integration fixtures. Use the same form and
// cookie as a browser, and never follow a redirect with the passcode.
export async function localSession(origin) {
  if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(origin))
    throw Error('Expected local Atlas URL')
  const passcode = readFileSync(
    (process.env.ATLAS_DATA || 'data') + '/.atlas-passcode',
    'utf8',
  ).trim()
  const response = await fetch(origin, {
    method: 'POST',
    headers: { origin, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ passcode }),
    redirect: 'manual',
  })
  if (response.status !== 303) throw Error('Local Atlas sign-in failed')
  return response.headers.get('set-cookie').split(';')[0]
}
