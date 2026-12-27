// Both setup and replay can pay for the first build and lazy route chunks.
function browserDeadline(server) {
  return Date.now() + (server ? 150000 : 95000)
}

async function navigate(page, url, plan, cold, deadline) {
  // Some development servers bind immediately and return a temporary
  // HTTP error while the first bundle compiles (notably Nuxt).
  const until = Math.min(deadline, Date.now() + (cold ? 105000 : 45000))
  let response
  for (let delay = 500; ; delay = Math.min(3000, delay * 2)) {
    response = await page.goto(url, {
      waitUntil: 'domcontentloaded',
      timeout: plan ? Math.max(1, until - Date.now()) : 9000,
    })
    if (
      !cold ||
      ![502, 503, 504].includes(response?.status()) ||
      Date.now() + delay >= until
    )
      break
    await page.waitForTimeout(delay)
  }
  if (plan && response?.status() >= 400)
    throw Error('HTTP ' + response.status())
  if (plan)
    await page
      .addStyleTag({
        content:
          '#__vue-devtools-container__, #vue-inspector-container, nuxt-devtools, #nuxt-devtools-container {display:none!important}',
      })
      .catch(() => {})
  if (plan)
    await require('./ready.cjs')(
      page,
      cold ? deadline : Math.min(deadline, Date.now() + 15000),
    )
  else await page.waitForTimeout(1600)
}

module.exports = { browserDeadline, navigate }
