let cleanup
export function dispose() {
  cleanup?.()
  cleanup = null
}
const same = (a, b) =>
  JSON.stringify([...(a || [])].sort()) ===
  JSON.stringify([...(b || [])].sort())
const image = (id, generated = false) =>
  '/' + (generated ? 'cf' : 'screens') + '/' + id + '.jpg'
const area = (l) => (l.box[2] - l.box[0]) * (l.box[3] - l.box[1])
const signature = (l) => l.entry.name + ' · ' + (l.index + 1)
export async function workspace({ main, esc, icon, api, toast, state }) {
  const [, screen, index, branch] = location.hash.split('/')
  let closed = false,
    timer,
    run,
    parent,
    region,
    expanded,
    changes,
    locks,
    allow,
    intent,
    engine,
    refs,
    ignored,
    axes,
    zoom = 1,
    visible = true,
    ticket = 0
  const live = new Set()
  function stop() {
    for (const token of live)
      api('cf/preview', { token, action: 'close' }).catch(() => {})
    live.clear()
  }
  cleanup = () => {
    closed = true
    clearTimeout(timer)
    stop()
  }
  main.innerHTML = '<p class="cf-loading">Opening design workspace…</p>'
  const data = await api('cf/design?id=' + (Number(screen) || 0))
  if (closed) return
  if (!data.s)
    return (main.innerHTML =
      '<p class="cf-loading">Design opens after an eligible screen has a classified region.</p>')
  const { s, screens, counts } = data
  let matrices = await api('cf/matrices?id=' + s.id)
  if (closed) return
  const labels = s.labels.filter((l) => l.entry?.dims.length)
  const root = document.createElement('div')
  root.className = 'cf'
  main.replaceChildren(root)
  const $ = (selector) => root.querySelector(selector)
  const post = (kind, detail = {}) =>
    api('cf/event', {
      screen: s.id,
      branch: run?.id || parent?.id,
      kind,
      detail,
    }).catch(() => {})
  const button = (key, label, k = '', cls = '', extra = '') =>
    `<button type="button" data-cf="${esc(key)}" class="${cls}" ${extra}>${k ? icon(k) : ''}${label}</button>`
  const title = (key) =>
    region.entry.dims.find((d) => d.key === key)?.name || key
  const display = (vs) => esc(vs?.join(' · ') || 'Not recorded')
  const request = () => ({
    screen: s.id,
    instance: region.instance,
    parent: parent?.id,
    changes,
    locks: [...locks],
    allow: [...allow],
    intent,
    engine: engine || undefined,
  })
  function reset(l) {
    region = l
    expanded =
      l.entry.dims.find((d) => l.attrs[d.key])?.key || l.entry.dims[0].key
    changes = {}
    locks = new Set()
    allow = new Set()
    intent = ''
    engine = ''
    refs = []
    ignored = new Set()
    axes = null
    ticket++
  }
  reset(
    labels.find((l) => index !== '' && l.index === Number(index)) ||
      labels.find((l) => l.id === 'plan-picker') ||
      labels.find((l) => ['text-field', 'card'].includes(l.id)) ||
      labels[0],
  )
  function showGrid(id) {
    const m = matrices.find((x) => x.id === id)
    const axes = Object.entries(m.axes)
    const cols = axes.at(-1)[1].length
    const names = axes.reduce(
      (rows, [k, choices]) =>
        rows.flatMap((r) =>
          choices.map((v) => r.concat(k + ' · ' + v.join(', '))),
        ),
      [[]],
    )
    const target = $('#cf-grid')
    const original = m.parent
      ? data.history.find((h) => h.id === m.parent)?.image
      : s.image
    target.innerHTML = `<div class="cf-line"><h2>Design matrix</h2>${button('closegrid', 'Close', 'X')}</div>
 <select id="cf-matrix-id" aria-label="Matrix">${matrices.map((x) => `<option value="${x.id}" ${x.id === id ? 'selected' : ''}>#${x.id} · ${esc(Object.keys(x.axes).join(' × '))}</option>`).join('')}</select>
 <div class="cf-cells" style="grid-template-columns:repeat(${cols},minmax(205px,1fr))">${m.ids
   .map((job, i) => {
     const h = data.history.find((h) => h.id === job)
     const img = h ? h.image : original
     return button(
       'open/' + (job || m.parent || 0),
       `<b>${esc(names[i].join(' / '))}</b>${img ? `<img alt="" src="${image(img, !!(job || m.parent))}">` : ''}<small>${h ? '#' + job + ' · ' + esc(status(h)) : 'Baseline'}</small>`,
       '',
       'cf-cell',
     )
   })
   .join('')}</div>`
    target.dataset.matrix = id
    if (!target.open) target.showModal()
  }
  function strip() {
    const item = (id, img, name, detail) =>
      `<button class="cf-item ${(run?.id || parent?.id || 0) === id ? 'selected' : ''}" data-cf="open/${id}">${img ? `<img src="${image(img, !!id)}" alt="">` : icon('Clock3')}<span><b>${esc(name)}</b><small>${esc(detail)}</small></span></button>`
    return (
      item(0, s.image, 'Original', 'Screen ' + s.id) +
      data.history
        .map((h) =>
          item(
            h.id,
            h.image,
            h.changes.map((c) => c.to.join(', ')).join(' + '),
            '#' +
              h.id +
              ' · ' +
              (h.stage === 'done'
                ? h.parent
                  ? 'from #' + h.parent
                  : 'from original'
                : status(h)),
          ),
        )
        .join('')
    )
  }
  function status(h) {
    return h.stage === 'queued'
      ? (h.engine || h.spec?.engine) !== 'recipe' && state.until > Date.now()
        ? 'Waiting for AI'
        : 'Queued'
      : h.stage === 'running'
        ? h.phase
        : h.stage
  }
  function canvas(id, generated, l, interactive = false) {
    const shapes = interactive
      ? [...labels].sort((a, b) => area(b) - area(a))
      : []
    return `<div class="cf-frame"><svg viewBox="0 0 1280 800" style="width:${zoom * 100}%" aria-label="Interface screenshot"><image href="${image(id, generated)}" width="1280" height="800"/>${visible ? shapes.map((a) => `<polygon class="cf-hit" data-cf="region/${a.index}" points="${esc(a.p.join(' '))}"><title>${esc(signature(a))}</title></polygon>`).join('') + (l ? `<polygon class="cf-outline" points="${esc(l.p.join(' '))}"/>` : '') : ''}</svg></div>`
  }
  function pane(shot, label, l, side) {
    return `<div class="cf-pane"><div class="cf-line"><b>${label}</b>${button('live/' + side, 'Try live', 'Play', 'mini')}</div><div data-side="${side}">${canvas(shot.image, true, l)}</div></div>`
  }
  function stage() {
    const compare = run?.stage === 'done'
    const label = compare
      ? 'Compare'
      : parent
        ? 'Branch from #' + parent.id
        : 'Inspect'
    const draft =
      run && !compare
        ? `<div class="cf-job"><strong>${esc(status(run))}</strong><p>${esc(run.error || run.spec.interventions.map((i) => i.to.join(', ')).join(' + '))}</p>${['failed', 'cancelled'].includes(run.stage) ? button('retry', 'Retry', 'RefreshCw') : button('cancel', 'Cancel', 'X')}</div>`
        : ''
    return `<div class="cf-toolbar"><strong>${label}</strong>${!run && !parent ? `<select aria-label="Region" id="cf-region">${labels.map((l) => `<option value="${l.index}" ${l === region ? 'selected' : ''}>${esc(signature(l))}</option>`).join('')}</select>` : ''}<span class="cf-spacer"></span>${button('visible', '', visible ? 'Eye' : 'EyeOff', 'plain', 'aria-label="Toggle regions"')}${button('zoomout', '', 'Minus', 'plain', 'aria-label="Zoom out"')}<small>${Math.round(100 * zoom)}%</small>${button('zoomin', '', 'Plus', 'plain', 'aria-label="Zoom in"')}</div>
 <div class="cf-paper ${compare ? 'cf-split' : ''}">${compare ? pane(run.before, run.parent ? 'Parent #' + run.parent : 'Original', run.spec.region, 'before') + pane(run.result, 'Generated #' + run.id, run.result.annotation, 'after') : canvas(parent?.result.image || s.image, !!parent, region, !parent)}${draft}</div>
 <div class="cf-caption"><span>${esc(s.route)} · 1280 × 800</span>${s.sha ? `<a href="https://github.com/${esc(s.repo)}/tree/${esc(s.sha)}" target="_blank" rel="noreferrer">${esc(s.sha.slice(0, 8))} ↗</a>` : 'Reference only'}</div>`
  }
  function examples(list, editable = false) {
    return list
      .map((r, i) => {
        const [x, y, right, bottom] = r.region.box
        return `<div class="cf-example"><a target="_blank" rel="noreferrer" href="${image(r.image)}"><svg viewBox="${x} ${y} ${right - x} ${bottom - y}"><image href="${image(r.image)}" width="1280" height="800"/></svg></a><div><a class="link" href="#screen/${r.screen}/${r.region.index}" target="_blank">${esc(r.repo)} ↗</a><small>${esc(r.why)}</small></div>${editable ? `<input type="checkbox" data-ref="${i}" aria-label="Use example ${i + 1}" ${ignored.has(r.region.instance) ? '' : 'checked'}>` : ''}</div>`
      })
      .join('')
  }
  function dimension(d) {
    const key = d.key,
      selected = changes[key] || region.attrs[key] || [],
      open = expanded === key
    const votes = region.votes.filter(
      (a) => a[key] && same(a[key], region.attrs[key]),
    ).length
    const options = d.values
      .map((v, i) => {
        const n =
          counts[JSON.stringify([region.version, region.id, key, v])] || 0
        const checked = axes
          ? axes[key]?.some((values) => same(values, [v]))
          : selected.includes(v)
        return `<label class="cf-choice ${checked ? 'chosen' : ''}"><input type="${d.sel === 'one' && !axes ? 'radio' : 'checkbox'}" name="cf-${esc(key)}" data-dim="${esc(key)}" value="${i}" ${checked ? 'checked' : ''} ${locks.has(key) ? 'disabled' : ''}><span>${esc(v)}</span><small title="Regions in current Atlas labels">${n ? n + ' observed' : 'Catalog only'}</small></label>`
      })
      .join('')
    const vote =
      region.votes.length && region.attrs[key]
        ? votes + '/3 for ' + region.attrs[key].join(', ')
        : parent
          ? 'Generated · ' + parent.result.method
          : !region.attrs[key]
            ? 'Not recorded'
            : s.origin
    const hint = data.links[region.id]?.[key] || []
    return `<section class="cf-dim"><div class="cf-line">${button('expand/' + key, `<span>${esc(d.name)}<small class="${changes[key] ? 'cf-changed' : ''}">${axes?.[key]?.length ? axes[key].length + ' choices' : display(selected)}</small></span>`, open ? 'ChevronDown' : 'ChevronRight', 'cf-expand', `aria-expanded="${open}"`)}
 ${!axes && region.attrs[key] && !changes[key] ? button('lock/' + key, locks.has(key) ? 'Locked' : 'Lock', '', locks.has(key) ? 'mini cf-locked' : 'mini plain', `aria-pressed="${locks.has(key)}"`) : changes[key] ? button('reset/' + key, 'Undo', '', 'mini plain') : ''}</div>
 ${open ? `<div class="cf-choices"><small>${esc(vote)}${d.sel !== 'one' ? ' · Multiple choices' : ''}</small>${options}${hint.length ? `<p>May affect ${esc(hint.map(title).join(', '))}.</p>` : ''}</div>` : ''}</section>`
  }
  function controls() {
    const changed = Object.keys(changes),
      n = axes
        ? Object.values(axes).reduce((a, b) => a * b.length, 1)
        : changed.length
    const candidates = [
      ...new Set(changed.flatMap((k) => data.links[region.id]?.[k] || [])),
    ].filter((k) => !changes[k] && !locks.has(k))
    const editable = s.sha
    return `<div class="cf-top"><div class="cf-line"><h2>${esc(region.entry.name)}</h2>${!parent ? `<a class="link" href="#screen/${s.id}/${region.index}">Review label ↗</a>` : ''}</div><p>${esc(region.entry.def)}</p>
 <div class="cf-line"><small>${parent ? 'Generated' : esc(s.origin)} · ${esc(region.entry.level)}</small>${button('matrix', axes ? 'Single design' : 'Matrix', 'LayoutGrid', 'mini')}</div></div>
 <div class="cf-scroll">${region.entry.dims.map((d) => dimension(d) + (expanded === d.key ? '<div id="cf-examples">' + examples(refs, true) + '</div>' : '')).join('')}
 ${!expanded ? '<div id="cf-examples">' + examples(refs, true) + '</div>' : ''}
 ${candidates.map((k) => `<label class="cf-check"><input type="checkbox" data-allow="${esc(k)}" ${allow.has(k) ? 'checked' : ''}>Allow changes to ${esc(title(k))}</label>`).join('')}

 <div class="cf-more"><textarea rows="2" maxlength="1500" id="cf-intent" aria-label="Additional intent" placeholder="Additional intent (optional)">${esc(intent)}</textarea>
 <select id="cf-engine" aria-label="Generation method"><option value="">Automatic generation</option><option value="ai" ${engine === 'ai' ? 'selected' : ''}>Project AI model · use examples</option><option value="recipe" ${engine === 'recipe' ? 'selected' : ''}>Offline recipe only</option></select></div></div>
 <div class="cf-bottom"><small id="cf-method">${!editable ? 'No pinned implementation' : axes ? 'Each choice becomes a separate branch.' : 'Preserve content, task, behavior and surrounding regions.'}</small>${button('generate', axes ? 'Generate matrix · ' + n : 'Generate alternative', 'GitBranch', 'primary', !editable || (axes ? !Object.keys(axes).length || n > 24 : !changed.length) ? 'disabled' : '')}</div>`
  }

  function report() {
    const v = run.verification
    const check = (label, pass) =>
      `<div class="cf-line"><span>${esc(label)}</span><b class="cf-${pass == null ? 'unverified' : pass ? 'preserved' : 'failed'}">${pass == null ? 'Unverified' : pass ? 'Passed' : 'Failed'}</b></div>`
    return `<div class="cf-top"><h2>${esc(run.spec.region.entry.name)}</h2><p>Generated · ${run.spec.engine === 'recipe' ? 'Offline recipe' : esc(run.generation?.model)} · #${run.id}</p></div>
 <div class="cf-scroll"><div class="cf-report">
 ${
   v
     ? `<h3>Design decisions</h3>
 ${v.diff.map((d) => `<div class="cf-result"><div class="cf-line"><b>${esc(title(d.key))}</b><span class="cf-${d.status}">${esc(d.status)}</span></div><p>${display(d.from)} ${d.status === 'preserved' ? '' : ' → ' + (d.actual ? display(d.actual) : 'Unverified')}</p>${d.to && d.status !== 'realized' ? `<small>Requested ${display(d.to)}</small>` : ''}</div>`).join('')}
 <h3>Evidence</h3><small>${run.result.method === 'model' ? 'Independent model annotation' : 'Browser measurements'} · ${run.before.image === run.spec.source.image ? 'Exact source replay' : run.parent ? 'Parent replay' : 'Similar source replay'}</small>
 ${check('Visible content', v.content)}${check('Outside region · ' + v.external_nodes + ' nodes', v.change_locality)}
 ${v.functional_tests.map((t) => check(t.name, t.pass)).join('')}${check('End-to-end task', v.user_task)}
 ${run.spec.references.length ? '<h3>Retrieved examples</h3>' + examples(run.spec.references) : ''}
 <details><summary>Human review</summary><input placeholder="Reviewer ID" id="cf-reviewer" aria-label="Reviewer ID"><label>Requested change achieved?<select id="cf-fidelity"><option>unsure</option><option>yes</option><option>no</option></select></label><label>Quality (1–5)<input type="number" min="1" max="5" id="cf-score"></label><textarea placeholder="Observations or rationale" aria-label="Review notes" id="cf-note"></textarea>${button('review', 'Save judgment')}</details>
 <a class="link" href="/cf/patch?id=${run.id}">Download source edits</a>`
     : run.spec.interventions
         .map((i) => `<p>${esc(i.key)} · ${display(i.to)}</p>`)
         .join('')
 }
 <a class="link" href="/cf/run?id=${run.id}" target="_blank">Full record ↗</a></div></div>
 <div class="cf-bottom">${run.result?.annotation ? button('branch', 'Branch from this design', 'GitBranch', 'primary') : button('open/0', 'Back to source', 'ArrowLeft')}</div>`
  }
  function render() {
    if (closed) return
    stop()
    root.innerHTML = `<div class="cf-heading"><h1>Design</h1><select id="cf-screen" aria-label="Source screen">${screens
      .slice()
      .sort(
        (a, b) =>
          Number(!!b.match) - Number(!!a.match) ||
          Number(b.pinned) - Number(a.pinned),
      )
      .map(
        (x) =>
          `<option value="${x.id}" ${s.id === x.id ? 'selected' : ''}>#${x.id} · ${esc(x.repo)} ${esc(x.route)}${x.match ? ' · Replayed' : !x.pinned ? ' · Reference only' : x.match === false ? ' · Drift' : ''}</option>`,
      )
      .join(
        '',
      )}</select><a class="btn" href="/cf/export">${icon('Download')}Export</a></div>
 <div class="cf-work"><div class="cf-left"><div id="cf-stage">${stage()}</div>
 <div class="cf-branches"><div class="cf-line"><b>${icon('GitBranch')} Exploration</b>${matrices.length ? button('grid', 'View matrices', 'LayoutGrid', 'mini') : '<small>' + data.history.length + ' alternatives</small>'}</div><div id="cf-strip">${strip()}</div></div></div>
 <aside class="cf-inspect">${run ? report() : controls()}</aside></div><dialog id="cf-grid" aria-label="Design matrix"></dialog>`
    const item = $('.cf-item.selected')
    if (item)
      $('#cf-strip').scrollLeft =
        item.offsetLeft - $('#cf-strip').offsetLeft - 10
    if (!run) method()
    poll()
  }
  function method() {
    const keys = Object.keys(axes || changes)
    const offline =
      !intent &&
      engine !== 'ai' &&
      ((s.repo === 'gergely-nagy/react-pricing-table' &&
        region.id === 'plan-picker' &&
        keys.every(
          (k) =>
            ['presentation', 'recommendation'].includes(k) &&
            (axes?.[k]?.flat() || changes[k]).every((v) =>
              [
                'Comparison table',
                'Tier cards side by side',
                'None',
                'Most popular highlight',
              ].includes(v),
            ),
        )) ||
        (!s.setup &&
          ['card', 'text-field'].includes(region.id) &&
          keys.join() === 'style'))
    if (keys.length && s.sha)
      $('#cf-method').textContent = offline
        ? 'Offline source edits · examples for inspection'
        : engine === 'recipe'
          ? 'No offline recipe for this change'
          : state.until > Date.now()
            ? 'AI provider paused · jobs will queue'
            : 'Project AI model · uses the selected examples'
  }
  function inspector() {
    const offset = $('.cf-scroll').scrollTop
    $('.cf-inspect').innerHTML = controls()
    $('.cf-scroll').scrollTop = offset
    method()
  }
  async function refreshRefs() {
    const current = ++ticket
    refs = []
    ignored.clear()
    if (!Object.keys(changes).length || axes) return
    const el = $('#cf-examples')
    el.textContent = 'Finding examples…'
    const found = await api('cf/examples', request())
    if (closed || ticket !== current || run) return
    refs = found
    $('#cf-examples').innerHTML = refs.length
      ? '<h3>Reference examples</h3>' + examples(refs, true)
      : '<p>No matching examples from other eligible repositories. You can still generate this change.</p>'
  }
  async function open(id) {
    stop()
    if (!id) {
      parent = null
      run = null
      reset(labels.find((l) => l.index === region.index) || labels[0])
    } else {
      run = await api('cf/run?id=' + id)
      parent = null
      reset(run.spec.region)
      post('compare')
    }
    history.replaceState(
      null,
      '',
      '#design/' + s.id + '/' + region.index + (id ? '/' + id : ''),
    )
    render()
  }
  function poll() {
    clearTimeout(timer)
    if (!data.history.some((h) => ['queued', 'running'].includes(h.stage)))
      return
    timer = setTimeout(async () => {
      try {
        data.history = await api('cf/history?id=' + s.id)
        if (closed) return
        $('#cf-strip').innerHTML = strip()
        if ($('#cf-grid')?.open) {
          showGrid(+$('#cf-grid').dataset.matrix)
          poll()
          return
        }
        const h = data.history.find((x) => x.id === run?.id)
        if (h && (h.stage !== run.stage || h.phase !== run.phase))
          await open(h.id)
      } catch (e) {
        toast(e.message)
      }
      if (!closed) poll()
    }, 2000)
  }
  async function play(side) {
    const el = $('[data-side="' + side + '"]')
    el.innerHTML = '<p class="cf-wait">Starting isolated browser…</p>'
    post('preview', { side })
    try {
      const frame = await api('cf/preview', { id: run.id, side })
      if (!el.isConnected) {
        await api('cf/preview', { token: frame.token, action: 'close' })
        return
      }
      live.add(frame.token)
      el.innerHTML = `<img tabindex="0" class="cf-live" alt="Live browser. Click and type to interact."><small>Click or type in this preview.</small>${button('stop', 'End preview', '', 'mini')}`
      const img = el.querySelector('img')
      let chain = Promise.resolve()
      function show(f) {
        img.src = 'data:image/jpeg;base64,' + f.image
        if (f.dialog) toast(f.dialog)
      }
      function send(action) {
        chain = chain
          .then(async () => {
            if (el.isConnected)
              show(await api('cf/preview', { token: frame.token, action }))
          })
          .catch((e) => toast(e.message))
      }
      show(frame)
      img.onclick = (e) => {
        img.focus()
        send({
          x: (e.offsetX / img.clientWidth) * 1280,
          y: (e.offsetY / img.clientHeight) * 800,
        })
      }
      img.onwheel = (e) => {
        e.preventDefault()
        send({ scroll: Math.sign(e.deltaY) * 180 })
      }
      img.onkeydown = (e) => {
        if (
          !e.ctrlKey &&
          !e.metaKey &&
          e.key !== 'Tab' &&
          (e.key.length === 1 ||
            [
              'Backspace',
              'Enter',
              'Escape',
              'Delete',
              'ArrowLeft',
              'ArrowRight',
              'ArrowDown',
              'ArrowUp',
            ].includes(e.key))
        ) {
          e.preventDefault()
          send(e.key.length === 1 ? { text: e.key } : { key: e.key })
        }
      }
    } catch (e) {
      el.textContent = e.message
    }
  }
  async function click(target) {
    const [action, key] = target.dataset.cf.split('/')
    if (action === 'grid') return showGrid(matrices[0].id)
    if (action === 'closegrid') {
      $('#cf-grid').close()
      if (run) await open(run.id)
      return
    }
    if (action === 'open') return open(+key)
    if (action === 'live') {
      target.disabled = true
      return play(key)
    }
    if (action === 'region') {
      reset(labels.find((l) => l.index === +key))
      post('select', { instance: region.instance })
      history.replaceState(null, '', '#design/' + s.id + '/' + region.index)
      render()
      return
    }
    if (action === 'branch') {
      parent = run
      run = null
      const l = parent.spec.region
      reset({
        ...l,
        ...parent.result.annotation,
        votes: [],
        instance: 'generated/' + parent.id + '/' + parent.result.image,
      })
      post('branch')
      render()
      return
    }
    if (action === 'expand') {
      expanded = expanded === key ? null : key
      post('explore', { key })
      inspector()
      return
    }
    if (action === 'matrix') {
      const on = !axes
      reset(region)
      axes = on ? {} : null
      inspector()
      return
    }
    if (action === 'lock') {
      allow.delete(key)
      locks.has(key) ? locks.delete(key) : locks.add(key)
      inspector()
      return
    }
    if (action === 'reset') {
      delete changes[key]
      allow.clear()
      refs = []
      inspector()
      return refreshRefs()
    }
    if (action === 'generate') {
      target.disabled = true
      try {
        const body = request()
        if (axes) body.axes = axes
        else if (refs.length)
          body.references = refs
            .filter((r) => !ignored.has(r.region.instance))
            .map((r) => r.region.instance)
        const { ids } = await api('cf/generate', body)
        data.history = await api('cf/history?id=' + s.id)
        if (axes) {
          matrices = await api('cf/matrices?id=' + s.id)
          render()
          showGrid(matrices[0].id)
          return
        }
        return open(ids.find(Boolean))
      } finally {
        target.disabled = false
      }
    }
    if (action === 'cancel' || action === 'retry') {
      await api('cf/' + action, { id: run.id })
      data.history = await api('cf/history?id=' + s.id)
      return open(run.id)
    }
    if (action === 'review') {
      await api('cf/review', {
        id: run.id,
        quality: +$('#cf-score').value,
        fidelity: $('#cf-fidelity').value,
        note: $('#cf-note').value,
        reviewer: $('#cf-reviewer').value,
      })
      toast('Review saved')
      target.disabled = true
      return
    }
    if (action === 'zoomin' || action === 'zoomout')
      zoom = Math.max(1, Math.min(3, zoom + (action === 'zoomin' ? 0.5 : -0.5)))
    if (action === 'visible') visible = !visible
    stop()
    $('#cf-stage').innerHTML = stage()
  }
  root.onclick = (e) => {
    const t = e.target.closest('[data-cf]')
    if (t) click(t).catch((e) => toast(e.message))
  }
  root.oninput = (e) => {
    if (e.target.id === 'cf-intent') {
      intent = e.target.value
      method()
    }
  }
  root.onchange = (e) => {
    const t = e.target,
      k = t.dataset.dim
    if (t.id === 'cf-matrix-id') showGrid(+t.value)
    if (t.id === 'cf-screen') location.hash = '#design/' + t.value
    if (t.id === 'cf-region') click({ dataset: { cf: 'region/' + t.value } })
    if (t.id === 'cf-engine') {
      engine = t.value
      method()
    }
    if (t.dataset.ref != null) {
      const id = refs[t.dataset.ref].region.instance
      t.checked ? ignored.delete(id) : ignored.add(id)
    }
    if (t.dataset.allow)
      t.checked ? allow.add(t.dataset.allow) : allow.delete(t.dataset.allow)
    if (!k) return
    const d = region.entry.dims.find((x) => x.key === k)
    const vs = [...root.querySelectorAll('[data-dim]:checked')]
      .filter((n) => n.dataset.dim === k)
      .map((n) => d.values[+n.value])
    if (axes) {
      if (vs.length) axes[k] = vs.map((v) => [v])
      else delete axes[k]
    } else {
      if (!vs.length || same(vs, region.attrs[k])) delete changes[k]
      else changes[k] = vs
      allow.delete(k)
      for (const a of allow)
        if (
          !Object.keys(changes).some((ch) =>
            data.links[region.id]?.[ch]?.includes(a),
          )
        )
          allow.delete(a)
    }
    post('explore', { key: k, values: vs })
    refs = []
    inspector()
    refreshRefs().catch((e) => toast(e.message))
  }
  if (+branch && data.history.some((h) => h.id === +branch)) await open(+branch)
  else render()
}
