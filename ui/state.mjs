// The server hashes precisely the fields the browser will reuse. Everything
// else is replaced together, including optional fields that may disappear.
export function splitState({
  screens,
  topics,
  catalog,
  curatedSources,
  ...rest
}) {
  return { base: { screens, topics, catalog, curatedSources }, rest }
}

// sourceInfo derives rows from both the screen and the source registry.
export function sameScreenInputs(previous, next) {
  return (
    previous &&
    ['screens', 'catalog'].every(
      (key) =>
        previous[key] === next[key] ||
        JSON.stringify(previous[key]) === JSON.stringify(next[key]),
    )
  )
}

export function stateResponse(value, headers, previous) {
  const base = headers.get('Atlas-State-Base')
  if (!('reuse' in value))
    return { data: value, etag: headers.get('ETag'), base }

  if (
    !base ||
    base !== previous?.base ||
    base !== value.reuse ||
    !value.etag ||
    !Array.isArray(value.state?.jobs)
  )
    throw Error('Invalid dashboard update')
  return {
    data: { ...splitState(previous.data).base, ...value.state },
    etag: value.etag,
    base,
  }
}
