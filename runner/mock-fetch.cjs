// Inject exact synthetic JSON responses into server-side Node fetch as well.
const responses = JSON.parse(process.env.ATLAS_FETCH_MOCKS)
const original = globalThis.fetch
globalThis.fetch = async function (input, ...args) {
  const url = typeof input === 'string' ? input : (input?.url ?? input?.href)
  if (Object.hasOwn(responses, url)) return Response.json(responses[url])
  return original.call(this, input, ...args)
}
