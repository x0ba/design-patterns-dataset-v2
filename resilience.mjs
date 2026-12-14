// Claude can emit structured rate-limit events before exiting with a nonzero status.
export function cliError(stdout, stderr, error) {
  let detail = stderr.toString().slice(0, 1200),
    reset = 0
  if (stdout?.[0] === 123) {
    for (const line of stdout.toString().trim().split('\n')) {
      try {
        const v = JSON.parse(line)
        if (v.rate_limit_info?.status === 'rejected') {
          reset = v.rate_limit_info.resetsAt * 1000
          detail = 'Claude rate limit. ' + detail
        }
        if (v.type === 'result' && v.is_error)
          detail += String(v.result).slice(0, 400)
        if (v.message && typeof v.message === 'string')
          detail += v.message.slice(0, 200)
      } catch {}
    }
  }
  return Object.assign(Error(detail.trim() || error.message.slice(0, 200)), {
    reset,
  })
}
export function policy(kind, tries, e, now) {
  const limited =
    kind !== 'web' &&
    (kind !== 'setup' || e.fromClaude) &&
    (/rate.limit|too many requests|\b429\b|usage limit|overloaded|hit your limit|login required|not logged in|token expired|invalid api key|out of extra usage/i.test(
      e.message,
    ) ||
      e.reset > now)
  const retry =
    limited ||
    (tries < (kind === 'rate' ? 5 : kind === 'setup' ? 1 : 2) &&
      !/No new browser/.test(e.message) &&
      !(
        kind === 'web' && /HTTP (401|403|429)|No new qualifying/.test(e.message)
      ) &&
      !(
        ['setup', 'capture'].includes(kind) &&
        /^curl: \(63\) Exceeded the maximum allowed file size/.test(e.message)
      ))
  const until = limited
    ? e.reset > now
      ? e.reset + 15000
      : now + (kind === 'discover' ? 90000 : 300000)
    : 0
  return {
    retry,
    until,
    tries: tries + (limited ? 0 : 1),
    due: limited ? 0 : now + Math.min(600000, 15000 * 4 ** tries),
  }
}
