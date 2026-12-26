import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { chromium } from 'playwright-core'
import { agreement } from '../agreement.mjs'

test(
  'research workflow from capture selection through saved review and comparison',
  { timeout: 60000 },
  async (t) => {
    const root = mkdtempSync(tmpdir() + '/atlas-ui-')
    process.env.ATLAS_DATA = root
    const { db, run, get, json } = await import('../db.mjs')
    const browser = await chromium.launch({
      executablePath: process.env.CHROME_PATH || undefined,
    })
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.setDefaultTimeout(5000)
    const image = 'a'.repeat(64)
    await page.screenshot({ path: root + '/screens/' + image + '.jpg' })
    run(
      "insert into repos values('atlas/fixture',1,'maps','MIT','sha','labeled',2)",
    )
    const form = {
      id: 'form',
      p: [
        [80, 18],
        [488, 18],
        [488, 275],
        [80, 275],
      ],
      attrs: { labels: ['Placeholder as label'] },
    }
    const sets = [[form], [], [form]]
    for (const id of [1, 2]) {
      run(
        "insert into screens(id,repo,route,title,image,version,report) values(?,'atlas/fixture','/',?,?,?,?)",
        id,
        'Directions ' + id,
        image,
        get('version'),
        json(agreement(sets)),
      )
      sets.forEach((labels, i) =>
        run(
          'insert into ratings(screen,rater,labels,usage) values(?,?,?,?)',
          id,
          i + 1,
          json(labels),
          json([
            {
              model: 'claude-opus-5-5',
              effort: 'high',
              provider: 'firstParty',
            },
          ]),
        ),
      )
    }
    for (const id of [1, 2]) {
      run(
        'insert into proposals(id,screen,rater,region,name,reason) values(?,?,1,?,?,?)',
        id,
        id,
        json(form.p),
        'Route selector',
        'Choose directions',
      )
      run('insert into proposal_links(report,root) values(?,1)', id)
    }
    run(
      "insert into jobs(batch,kind,target,stage,tries,error,payload,created) values(1,'rate','1','failed',1,'Test retry',?,?)",
      json({ rater: 1 }),
      Date.now(),
    )
    const server = spawn(process.execPath, ['server.mjs'], {
      env: { ...process.env, PORT: '0', UI_ONLY: '1' },
      stdio: ['ignore', 'pipe', 'inherit'],
    })
    t.after(async () => {
      await browser.close()
      if (server.exitCode === null) {
        const done = once(server, 'exit')
        server.kill()
        await done
      }
      db.close()
      rmSync(root, { recursive: true, force: true })
    })
    const url = String((await once(server.stdout, 'data'))[0]).trim()
    const passcode = readFileSync(root + '/.atlas-passcode', 'utf8').trim()
    async function unlock(tab) {
      await tab.goto(url)
      await tab.getByLabel('Passcode').fill(passcode)
      await tab.getByRole('button', { name: 'Unlock' }).click()
    }
    await t.test('compact evidence follows assisted and human revisions', async (t) => {
      const tab = await browser.newPage()
      t.after(async () => {
        await tab.close()
        db.exec(`delete from assisted where screen=2;
          delete from edits where screen=2;
          delete from quality where screen=2;
          delete from screen_sources where screen=2`)
      })
      tab.setDefaultTimeout(5000)
      await tab.clock.install()
      const source = 'https://example.org/directions'
      run('insert into screen_sources values(2,?)', json({ url: source }))
      run(
        "insert into quality(screen,job,state,details) values(2,1,'passed',?)",
        json({ reason: 'Readable', extra: 'unused' }),
      )
      await unlock(tab)
      await tab.locator('.evidenceTitle h2 a[href="' + source + '"]').waitFor()
      const path = url + '/screen?id=2'
      const compact = path + '&compact=1'
      const initial = await tab.request.get(compact)
      const data = await initial.json()
      assert.deepEqual(data.quality, { details: { reason: 'Readable' } })
      const { id, p } = form
      assert.deepEqual(data.labels, [{ id, p }])
      assert.deepEqual(data.report.consensus, data.labels)
      assert.deepEqual(data.report.units, [
        { votes: ['form', '∅', 'form'], indices: [0, null, 0] },
      ])
      assert.deepEqual(data.ratings, [
        { rater: 1, labels: [{ p }] },
        { rater: 2, labels: [] },
        { rater: 3, labels: [{ p }] },
      ])
      const headers = { 'If-None-Match': initial.headers().etag }
      assert.equal((await tab.request.get(compact, { headers })).status(), 304)
      const full = await tab.request.get(path, { headers })
      assert.deepEqual((await full.json()).labels, [form])

      await tab.locator('a[href="#agreement"]').click()
      await tab.locator('.inspect a[href="#screen/2/0"]').waitFor()
      const refreshed = tab.waitForResponse(compact)
      run("insert into assisted(id,screen,labels,created) values(7,2,'[]',100)")
      await tab.clock.fastForward(5100)
      await refreshed
      await tab.locator('.inspect a[href="#screen/2/vote-0"]').waitFor()
      const changed = await tab.request.get(compact, { headers })
      assert.equal(changed.status(), 200)
      assert.deepEqual((await changed.json()).labels, [])

      run(
        `insert into edits(id,screen,labels,note,created)
         values(8,2,'[]','',200),(9,2,?,'Checked',300)`,
        json([form]),
      )
      await tab.clock.fastForward(5100)
      await tab.locator('.inspect a[href="#screen/2/0"]').waitFor()
      await tab.locator('.navigation a[href="#screens"]').first().click()
      await tab.getByRole('button', { name: 'History', exact: true }).click()
      const panel = tab.locator('.votesPanel')
      await panel.getByText('Checked').waitFor()
      await panel.getByText('0 regions').waitFor()
      await panel.getByText(/Assisted review 7/).waitFor()
      const current = await (await tab.request.get(compact)).json()
      assert.deepEqual(current.history, [
        { id: 9, created: 300, note: 'Checked', labelCount: 1 },
        { id: 8, created: 200, note: '', labelCount: 0 },
      ])
      assert.deepEqual(current.assisted, [{ id: 7, created: 100 }])
    })
    await t.test('inspector recovery on a throttled connection', async (t) => {
      const tab = await browser.newPage()
      const slow = Promise.withResolvers()
      t.after(() => {
        slow.resolve()
        return tab.close()
      })
      tab.setDefaultTimeout(5000)
      const first = url + '/screen?id=1'
      const second = url + '/screen?id=2&compact=1'
      await tab.route(second, async (route) => {
        await slow.promise
        await route.continue()
      })
      let attempts = 0
      await tab.route(first + '&compact=1', async (route) => {
        if (++attempts === 1) return route.abort('internetdisconnected')
        // An older server ignores the compact flag and returns full reviews.
        const full = await (await route.fetch({ url: first })).json()
        full.history = [{ id: 10, labels: [form], created: 400 }]
        await route.fulfill({ json: full })
      })
      await unlock(tab)
      await tab.getByLabel('Loading screen 2 regions').waitFor()
      const network = await tab.context().newCDPSession(tab)
      await network.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: 100,
        downloadThroughput: 128 * 1024,
        uploadThroughput: 64 * 1024,
      })
      const choose = (id) =>
        tab.locator('.rowList button').filter({ hasText: 'Directions ' + id }).click()
      await choose(1)
      await tab.locator('.evidencePane [role=alert]').waitFor()
      const late = tab.waitForResponse(second)
      slow.resolve()
      await (await late).finished()
      await tab.locator('.evidencePane [role=alert]').waitFor()
      await choose(2)
      await tab.locator('.evidencePane a[href="#screen/2/0"]').first().waitFor()
      await choose(1)
      await tab.getByRole('button', { name: 'History', exact: true }).click()
      await tab.locator('.votesPanel').getByText('1 region').waitFor()
      const editor = tab.waitForResponse(first)
      await tab.getByRole('link', { name: 'Open editor' }).click()
      assert.deepEqual((await (await editor).json()).labels, [form])
      await tab.locator('.classification').waitFor()
    })
    await t.test(
      'documentation link includes unrated imports missing from the server catalog',
      async (t) => {
        const tab = await browser.newPage()
        t.after(() => tab.close())
        tab.setDefaultTimeout(5000)
        await tab.route('**/state', async (route) => {
          const state = await (await route.fetch()).json()
          Object.assign(state.screens[0], {
            title: 'Demo calendar · Month view',
            sourceId: 'demo-calendar-docs',
            topic: 'documentation',
            repo: 'web/demo-calendar-docs/1',
            done: false,
            raters: 0,
            quality: 'approved',
          })
          await route.fulfill({ json: state })
        })
        await tab.route(/\/screen\?id=2(?:&compact=1)?$/, async (route) => {
          const screen = await (await route.fetch()).json()
          await route.fulfill({
            json: {
              ...screen,
              quality: { state: 'approved' },
              ratings: [],
              labels: [],
              report: null,
            },
          })
        })
        await unlock(tab)
        await tab.locator('.navigation').waitFor()
        await tab.goto(url + '/#screens/documentation')
        await tab.reload()
        const row = tab.locator('.rowList button')
        await row.filter({ hasText: 'Demo calendar' }).waitFor()
        assert.equal(await row.count(), 1)
        assert.match(await row.innerText(), /Month view/)
        assert.equal(
          await tab.getByLabel('Source', { exact: true }).inputValue(),
          'documentation',
        )
        assert.equal(
          await tab.getByLabel('Status', { exact: true }).inputValue(),
          'All statuses',
        )
        await tab.getByRole('link', { name: 'Open editor' }).click()
        const choices = tab.getByLabel('Annotation source').locator('option')
        await choices.first().waitFor({ state: 'attached' })
        assert.deepEqual(await choices.allTextContents(), ['Current · Unlabeled'])
        assert.ok(await tab.getByRole('button', { name: 'Box', exact: true }).isEnabled())
      },
    )
    await t.test('Codebook revalidates after passive state changes', async (t) => {
      const tab = await browser.newPage()
      const held = Promise.withResolvers()
      const slow = Promise.withResolvers()
      t.after(async () => {
        slow.resolve()
        await tab.close()
        run("delete from settings where key='paused'")
        run('delete from edits where id=17')
      })
      tab.setDefaultTimeout(10000)
      await tab.clock.install()
      await tab.addInitScript(() => {
        Object.defineProperty(navigator, 'connection', {
          value: { effectiveType: '3g', downlink: 1 },
        })
      })
      const labels = url + '/labels?evidence=1&compact=1'
      const examples = tab.locator('.example input')
      const loading = tab.getByLabel('Loading codebook')
      const visit = (hash) => tab.evaluate((h) => (location.hash = h), hash)
      async function poll(paused) {
        run("insert or replace into settings values('paused',?)", String(paused))
        await tab.clock.fastForward(5100)
        await tab.getByLabel('Paused', { exact: true }).waitFor({
          state: paused ? 'visible' : 'hidden',
        })
      }
      await unlock(tab)
      await tab.locator('.rowList button').first().waitFor()
      const initial = tab.waitForResponse(labels)
      await visit('codebook')
      const tag = (await initial).headers().etag
      assert.ok(tag)
      await examples.nth(1).waitFor()
      await visit('screens')
      await tab.locator('.rowList button').first().waitFor()
      await poll(1)

      const unchanged = tab.waitForResponse(labels)
      await visit('codebook')
      const response = await unchanged
      assert.equal(response.request().headers()['if-none-match'], tag)
      assert.equal(response.status(), 304)
      await examples.nth(1).waitFor()
      assert.equal((await response.request().sizes()).responseBodySize, 0)

      // Keep the old conditional read pending while an edit changes the data.
      await visit('screens')
      await tab.locator('.rowList button').first().waitFor()
      await poll(0)
      await tab.route(
        labels,
        async (route) => {
          const old = await route.fetch()
          held.resolve(old.status())
          await slow.promise
          await route.fulfill({ response: old })
        },
        { times: 1 },
      )
      await visit('codebook')
      await loading.waitFor()
      assert.equal(await held.promise, 304)
      assert.equal(await examples.count(), 0)
      const changed = tab.waitForResponse(labels)
      run(
        "insert into edits(id,screen,labels,note,created) values(17,2,'[]','',123)",
      )
      await poll(1)
      const updated = await changed
      assert.equal(updated.status(), 200)
      assert.notEqual(updated.headers().etag, tag)
      await examples.first().waitFor()
      const late = tab.waitForResponse(labels)
      slow.resolve()
      await (await late).finished()
      assert.equal(await examples.count(), 1)

      // A failed forced read must not reveal the retained copy or poison retry.
      await tab.route(labels, (route) => route.abort('internetdisconnected'), {
        times: 1,
      })
      run('delete from edits where id=17')
      await poll(0)
      await tab.locator('.blank[role=alert]').waitFor()
      assert.equal(await examples.count(), 0)
      await visit('screens')
      await tab.locator('.rowList button').first().waitFor()
      await visit('codebook')
      await examples.nth(1).waitFor()
    })
    await t.test('Proposals revalidates without remounting a review', async (t) => {
      const tab = await browser.newPage()
      const path = url + '/proposals'
      const draft = tab.locator('.decisionPane textarea')
      const visit = (hash) => tab.evaluate((h) => (location.hash = h), hash)
      const screens = async () => {
        await visit('screens')
        await tab.locator('.rowList button').first().waitFor()
      }
      const release = Promise.withResolvers()
      const late = Promise.withResolvers()
      function removeGroup() {
        run('delete from proposal_links where report=3')
        run('delete from proposals where id=3')
      }
      t.after(async () => {
        release.resolve()
        late.resolve()
        await tab.close()
        removeGroup()
        run("delete from settings where key='paused'")
      })
      tab.setDefaultTimeout(10000)
      await tab.clock.install()
      await tab.addInitScript(() => {
        window.requestIdleCallback = undefined
      })
      await unlock(tab)
      await screens()
      const initial = tab.waitForResponse(path)
      await visit('proposals')
      const tag = (await initial).headers().etag
      assert.ok(tag)
      await draft.waitFor()
      await screens()
      run("insert or replace into settings values('paused','1')")
      await tab.clock.fastForward(5100)
      await tab.getByLabel('Paused', { exact: true }).waitFor()

      // Never show the retained group on a new visit before confirmation.
      await tab.route(
        path,
        async (route) => {
          await release.promise
          await route.continue()
        },
        { times: 1 },
      )
      const unchanged = tab.waitForResponse(path)
      await visit('proposals')
      await tab.getByLabel('Loading proposals').waitFor()
      assert.equal(await draft.count(), 0)
      release.resolve()
      const response = await unchanged
      assert.equal(response.request().headers()['if-none-match'], tag)
      assert.equal(response.status(), 304)
      await draft.fill('Unsaved definition')
      assert.equal((await response.request().sizes()).responseBodySize, 0)
      async function checkDraft() {
        assert.equal(await draft.inputValue(), 'Unsaved definition')
        assert.ok(await draft.evaluate((el) => el === document.activeElement))
      }

      // A newer group arrives while a previous revision is in flight.
      const held = Promise.withResolvers()
      await tab.route(
        path,
        async (route) => {
          const old = await route.fetch()
          held.resolve(old.status())
          await late.promise
          await route.fulfill({ response: old })
        },
        { times: 1 },
      )
      run(
        "insert into proposals(id,screen,rater,region,name,reason) values(3,1,1,?,'New group','Reason')",
        json(form.p),
      )
      await tab.clock.fastForward(5100)
      assert.equal(await held.promise, 304) // Still awaiting grouping.
      await checkDraft()
      run('insert into proposal_links(report,root) values(3,3)')
      const changed = tab.waitForResponse(path)
      await tab.clock.fastForward(5100)
      const updated = await changed
      assert.equal(updated.status(), 200)
      assert.notEqual(updated.headers().etag, tag)
      const group = tab.locator('.records button', { hasText: 'New group' })
      await group.waitFor()
      await checkDraft()
      const old = tab.waitForResponse(path)
      late.resolve()
      await (await old).finished()
      assert.ok(await group.isVisible())
      await checkDraft()

      // Keep the mounted draft on failure, but never offer it on a new visit.
      await tab.route(path, (route) => route.abort('internetdisconnected'))
      removeGroup()
      await tab.clock.fastForward(5100)
      const error = tab.locator('.notice[role=alert]')
      await error.waitFor()
      await checkDraft()
      await screens()
      await visit('proposals')
      await tab.getByText('Proposals unavailable').waitFor()
      assert.equal(await draft.count(), 0)
      await screens()
      await tab.unroute(path)
      const retry = tab.waitForResponse(path)
      await visit('proposals')
      assert.equal((await retry).status(), 200)
      await draft.waitFor()
      assert.equal(await draft.inputValue(), 'Choose directions')
      assert.equal(await group.count(), 0)
    })
    await t.test(
      'Codebook refreshes distinct screens, facet counts and filtered examples',
      async (t) => {
        const tab = await browser.newPage()
        t.after(() => tab.close())
        tab.setDefaultTimeout(5000)
        tab.on('pageerror', (e) => errors.push(e.message))
        await tab.clock.install()
        let revised = false
        const values = ['A', 'B']
        const region = (...labels) => ({ ...form, attrs: { labels } })
        await tab.route('**/state', async (route) => {
          const state = await (await route.fetch()).json()
          if (revised) state.screens.find((s) => s.id === 2).excluded = true
          state.version = values.join('-')
          await route.fulfill({ json: state })
        })
        await tab.route('**/book', (route) => {
          const dims = [{ key: 'labels', name: 'Labels', values }]
          return route.fulfill({ json: [{ id: 'form', name: 'Form', dims }] })
        })
        await tab.route('**/labels?*', (route) =>
          route.fulfill({
            json: [
              {
                screen: 1,
                labels: revised
                  ? [region('B', 'B'), region('A')]
                  : [region('A', 'A'), region('B')],
              },
              { screen: 2, labels: [region('A')] },
            ],
          }),
        )
        await unlock(tab)
        await tab.locator('a[href="#codebook"]').click()
        const counts = tab.locator('button.dataRow .mono')
        const facet = tab.getByLabel('Filter dimension value')
        const options = facet.locator('option')
        await facet.waitFor()
        assert.deepEqual(await counts.allTextContents(), ['3', '2'])
        assert.deepEqual(await options.allTextContents(), [
          'All values', 'A (2)', 'B (1)', 'Unset (0)',
        ])
        await facet.selectOption('A')
        assert.equal(await tab.locator('.example').count(), 2)

        revised = true
        await tab.clock.fastForward(5100)
        await tab.locator('.example a[href="#screen/1/1/codebook"]').waitFor()
        assert.deepEqual(await counts.allTextContents(), ['2', '1'])
        assert.deepEqual(await options.allTextContents(), [
          'All values', 'A (1)', 'B (1)', 'Unset (0)',
        ])
        assert.equal(await tab.locator('.example').count(), 1)

        values.push('C')
        await tab.clock.fastForward(5100)
        await facet.locator('option[value="C"]').waitFor({ state: 'attached' })
        assert.equal(await facet.inputValue(), 'A')
      },
    )
    await t.test(
      'capability-gated screen and repeated pattern graphs',
      async (t) => {
        const tab = await browser.newPage()
        t.after(() => tab.close())
        tab.setDefaultTimeout(4000)
        tab.on('pageerror', (e) => errors.push(e.message))
        await tab.clock.install()
        let enabled = false,
          updated = false
        await tab.route('**/state', async (route) => {
          const response = await route.fetch()
          const state = await response.json()
          if (enabled) {
            state.screens.find((s) => s.id === 2).labels = currentGraph.nodes.length
            state.screens[1].labels = updated ? 1 : null
            state.screens.push(
              ...Array.from({ length: 32 }, (_, i) => ({
                ...state.screens[1],
                id: i + 10,
                title: 'Extra ' + i,
                done: false,
              })),
            )
          }
          await route.fulfill({ json: { ...state, graphs: enabled } })
        })
        const nodes = Array.from({ length: 42 }, (_, index) => ({
          id: 'n' + index,
          index,
          entry: index === 0 ? 'form' : '?',
          name: index === 0 ? 'Form' : 'Unclassified input',
          level: index === 0 ? 'pattern' : 'unknown',
          p: [
            [index, 0],
            [80, 0],
            [80, 20],
            [index, 20],
          ],
        }))
        const graph = {
          screen: 2,
          nodes,
          edges: [
            ...nodes.slice(1).map((n) => ({
              from: 'n0',
              to: n.id,
              type: 'contains',
              evidence: 'Inside the form',
            })),
            ...[
              'adjacent to',
              'aligned with',
              'repeats',
              'precedes',
              'overlaps',
              'shares bounds with',
            ].map((type) => ({
              from: 'n1',
              to: 'n2',
              type,
              evidence: 'Evidence for ' + type,
            })),
          ],
        }
        let currentGraph = graph,
          requests = 0,
          emptyAttempts = 0
        await tab.route('**/graph?*', (route) => {
          requests++
          if (route.request().url().endsWith('id=2'))
            return route.fulfill({ json: currentGraph })
          if (!route.request().url().endsWith('id=1'))
            return route.fulfill({ json: { screen: 41, nodes: [], edges: [] } })
          if (updated)
            return route.fulfill({
              json: { screen: 1, nodes: [nodes[0]], edges: [] },
            })
          if (++emptyAttempts === 1)
            return route.fulfill({
              status: 500,
              json: { error: 'Fixture unavailable' },
            })
          return route.fulfill({ json: { screen: 1, nodes: [], edges: [] } })
        })
        await tab.route('**/patterns', (route) =>
          route.fulfill({
            json: ['a', 'b'].map((id, i) => ({
              id,
              name: 'Input',
              count: updated ? 3 : 2,
              screens: 1,
              examples: [
                { screen: 2, node: 'n1' },
                { screen: 2, node: 'n2' },
              ],
              graph: {
                screen: 2,
                nodes: i ? [nodes[0], nodes[2]] : [nodes[1]],
                edges: i ? [graph.edges[1]] : [],
              },
            })),
          }),
        )
        await unlock(tab)
        const find = (selector) => tab.locator(selector)
        await find('.navigation').waitFor()
        assert.equal(await find('[href^="#graphs"]').count(), 0)
        await tab.evaluate(() => (location.hash = 'graphs/2'))
        await tab.reload()
        await find('.rowList').waitFor()
        assert.equal(requests, 0)
        enabled = true
        await tab.setViewportSize({ width: 320, height: 680 })
        await tab.goto(url)
        await tab.reload()
        await find('.rowList button').first().click()
        assert.equal(
          await tab.evaluate(() => document.documentElement.scrollWidth),
          320,
        )
        await find('.screenGraph').click()
        await tab.setViewportSize({ width: 1280, height: 800 })
        await tab.waitForURL('**/#graphs/2')
        const inspector = find('.graphInfo')
        await inspector.evaluate((el) => (el.scrollTop = el.scrollHeight))
        assert.ok(await inspector.evaluate((el) => el.scrollTop > 0))
        await find('.graphNode').nth(1).click()
        assert.equal(await inspector.evaluate((el) => el.scrollTop), 0)
        assert.equal(await find('.graphNode').count(), 42)
        assert.equal(await find('.graphSheet text').count(), 41)
        const repeats = find('[marker-end="url(#repeatArrow)"]')
        assert.equal(await repeats.count(), 1)
        assert.equal(await find('.graphNode i').count(), 2)
        await tab.getByLabel('Repeats', { exact: true }).uncheck()
        assert.equal(await repeats.count(), 0)
        assert.equal(await find('.graphNode i').count(), 0)
        assert.equal(await find('.graphLink').count(), 7)
        await tab
          .getByLabel('Filter relationships')
          .selectOption('aligned with')
        assert.match(
          await find('.graphLink').innerText(),
          /Evidence for aligned with/,
        )
        await find('.graphLink').click()
        assert.equal(
          await tab.getByLabel('Filter relationships').inputValue(),
          '',
        )
        assert.equal(await find('.graphLink').count(), 7)
        assert.equal(
          await find('.graphSource').getAttribute('href'),
          '#screen/2/2',
        )
        assert.equal(
          await find('.graphSource polygon').getAttribute('points'),
          '2,0 80,0 80,20 2,20',
        )
        const canvas = find('.graphViewport')
        const offset = () =>
          canvas.evaluate((el) => [el.scrollLeft, el.scrollTop])
        const other = await find('.graphNode').nth(3).boundingBox()
        const before = await offset()
        await tab.mouse.move(other.x + 45, other.y + 20)
        await tab.mouse.down()
        await tab.mouse.move(other.x - 20, other.y - 40, { steps: 5 })
        await tab.mouse.up()
        const after = await offset()
        assert.ok(after[0] > before[0] + 50 && after[1] > before[1] + 50)
        const picker = tab.getByLabel('Selected region')
        assert.equal(await picker.inputValue(), 'n2')
        await tab.mouse.wheel(0, -40)
        await tab.waitForFunction(
          (y) => document.querySelector('.graphViewport').scrollTop < y,
          after[1],
        )
        await canvas.focus()
        await tab.keyboard.press('ArrowDown')
        // Keyboard navigation should keep focus and the existing option list.
        const option = await picker.locator('option').first().elementHandle()
        await picker.focus()
        await tab.keyboard.press('ArrowDown')
        await tab.keyboard.press('ArrowDown')
        assert.equal(await picker.inputValue(), 'n4')
        assert.ok(
          await option.evaluate((el) => el.parentNode === document.activeElement),
        )
        assert.equal(
          await find('.graphNode[aria-pressed=true] small').innerText(),
          '#5',
        )
        await tab.setViewportSize({ width: 320, height: 680 })
        await picker.selectOption('n41')
        await tab.getByLabel('Zoom in').click()
        assert.ok(
          await find('.graphViewport').evaluate((el) => el.scrollLeft > 0),
        )
        await tab.getByRole('button', { name: 'Fit', exact: true }).click()
        await tab.waitForFunction(() => {
          const el = document.querySelector('.graphViewport')
          return (
            el.querySelector('.graphSheet').offsetWidth <= el.clientWidth + 1
          )
        })
        assert.equal(
          await tab.evaluate(() => document.documentElement.scrollWidth),
          320,
        )
        await tab.getByText('Repeated patterns', { exact: true }).click()
        const search = tab.getByRole('searchbox')
        await search.fill('missing')
        await tab.getByText('Clear search').click()
        await search.fill('input')
        const cards = find('.graphCards a')
        assert.equal(await cards.count(), 2)
        assert.equal(await find('.graphMini').count(), 2)
        const trigger = tab.getByRole('button', {
          name: /Filter by node count/,
        })
        const sizes = tab.getByRole('group', { name: 'Filter by node count' })
        const two = sizes.getByRole('checkbox', { name: '2 nodes' })
        await trigger.focus()
        await tab.keyboard.press('Enter')
        await tab.keyboard.press('Tab')
        await tab.keyboard.press('Tab')
        await tab.keyboard.press('Space')
        assert.ok(await two.isChecked())
        await tab.keyboard.press('Escape')
        assert.ok(await sizes.isHidden())
        assert.equal(await trigger.innerText(), '2 nodes')
        assert.equal(await cards.count(), 1)
        assert.equal(
          await cards.first().getAttribute('href'),
          '#graphs/patterns/b',
        )
        await cards.first().click()
        await find('.graphExamples').waitFor()
        assert.ok(await tab.getByLabel('Previous graph').isDisabled())
        await tab.getByText('Gallery', { exact: true }).click()
        await trigger.click()
        assert.ok(await two.isChecked())
        await sizes.getByRole('checkbox', { name: '1 node' }).check()
        assert.equal(await trigger.innerText(), '1–2 nodes')
        assert.equal(await cards.count(), 2)
        await two.uncheck()
        await sizes.getByText('Done').click()
        await search.fill('form')
        assert.equal(await cards.count(), 0)
        await trigger.click()
        assert.equal(await two.getAttribute('aria-description'), '1 pattern')
        await sizes.getByText('Clear').click()
        assert.equal(await trigger.innerText(), 'Node count')
        assert.equal(await cards.count(), 1)
        await search.click()
        assert.ok(await sizes.isHidden())
        assert.equal(await search.inputValue(), 'form')
        await search.fill('input')
        assert.notEqual(
          await cards.first().innerText(),
          await cards.last().innerText(),
        )
        assert.equal(
          await tab.evaluate(() => document.documentElement.scrollWidth),
          320,
        )
        await cards.first().click()
        await find('.graphExamples').waitFor()
        assert.equal(await find('.graphNode').count(), 1)
        await tab.getByLabel('Next graph').click()
        await tab.waitForURL('**/#graphs/patterns/b')
        await tab.setViewportSize({ width: 1440, height: 900 })
        await tab.getByRole('button', { name: 'Fit', exact: true }).click()
        assert.equal(await tab.getByLabel('Reset zoom').innerText(), '200%')
        await tab.getByText('Screen 2 · #3', { exact: false }).click()
        await tab.waitForURL('**/#graphs/2/n2')
        await find('.graphNode').nth(2).waitFor()
        assert.equal(await picker.inputValue(), 'n2')
        // A refresh can remove the selection and rename a retained region.
        currentGraph = {
          screen: 2,
          nodes: [{ ...nodes[0], name: 'Updated form' }],
          edges: [],
        }
        await tab.clock.fastForward(5100)
        await find('.graphNode').getByText('Updated form').waitFor()
        assert.equal(await picker.inputValue(), 'n0')
        assert.equal(
          await picker.locator('option').innerText(),
          '#1 · Updated form',
        )
        assert.equal(await find('.graphSheet text').count(), 0)
        const gallery = tab.getByText('Gallery', { exact: true })
        await gallery.click()
        await search.fill('#1')
        assert.equal(await cards.count(), 1)
        assert.match(await cards.first().innerText(), /0 regions/)
        await search.fill('#15')
        assert.equal(await cards.count(), 1)
        assert.equal(await cards.first().getAttribute('href'), '#graphs/15')
        await search.fill('Extra')
        assert.equal(await cards.count(), 24)
        for (const width of [1440, 320]) {
          await tab.setViewportSize({ width, height: 760 })
          assert.ok(
            await cards.evaluateAll((links) =>
              links.every(
                (a) =>
                  a.querySelector('.graphCaption').getBoundingClientRect()
                    .bottom <=
                  a.getBoundingClientRect().bottom + 1,
              ),
            ),
          )
          await cards.last().scrollIntoViewIfNeeded()
          assert.ok(
            await find('.graphCards').evaluate((el) => el.scrollTop > 0),
          )
          await cards.first().scrollIntoViewIfNeeded()
          assert.equal(
            await tab.evaluate(() => document.documentElement.scrollWidth),
            width,
          )
        }
        await tab.getByRole('button', { name: 'Next', exact: true }).click()
        assert.equal(await cards.count(), 8)
        await cards.last().scrollIntoViewIfNeeded()
        const top = await find('.graphCards').evaluate((el) => el.scrollTop)
        await cards.last().click()
        await gallery.click()
        await find('.graphCards [aria-current]').waitFor()
        assert.equal(await cards.count(), 8)
        assert.equal(
          await find('.graphCards').evaluate((el) => el.scrollTop),
          top,
        )
        await search.fill('Directions')
        await find('[href="#graphs/1"]').click()
        await tab.getByText(/Fixture unavailable/).waitFor()
        await tab.getByText('Retry', { exact: true }).click()
        await tab.getByText(/No regions to graph/).waitFor()
        updated = true
        await tab.clock.fastForward(5100)
        await find('.graphNode').first().waitFor()
        await find('.navigation a[href="#graphs"]').click()
        assert.equal(await search.inputValue(), 'Directions')
        assert.equal(
          await find('.graphCards [aria-current]').getAttribute('href'),
          '#graphs/1',
        )
        await tab.getByText('Repeated patterns', { exact: true }).click()
        await find('.graphMini').first().waitFor()
        assert.equal(await search.inputValue(), 'input')
        await cards
          .first()
          .getByText(/3 occurrences/)
          .waitFor()
        updated = false
        await tab.clock.fastForward(5100)
        await cards
          .first()
          .getByText(/2 occurrences/)
          .waitFor()

        // A dropped capture should retry on the next region, even at the same URL.
        currentGraph = graph
        const capture = url + '/screens/' + image + '.jpg'
        await tab.route(capture, (route) => route.abort(), { times: 1 })
        await tab.goto(url + '/?retry#graphs/2')
        await inspector.getByText('Capture unavailable').waitFor()
        const [retry] = await Promise.all([
          tab.waitForResponse(capture),
          picker.press('ArrowDown'),
        ])
        assert.ok(retry.ok())
        await find('.graphSource image').waitFor()
        assert.equal(await picker.inputValue(), 'n1')
        assert.ok(await picker.evaluate((el) => el === document.activeElement))
      },
    )
    await t.test(
      'screen and agreement lists follow filters, sort and refreshed data',
      async (t) => {
        const tab = await browser.newPage()
        t.after(() => tab.close())
        tab.setDefaultTimeout(5000)
        await tab.clock.install()
        let revised = false
        await tab.route('**/state', async (route) => {
          const state = await (await route.fetch()).json()
          if (revised) state.screens.find((s) => s.id === 1).title = 'Updated'
          await route.fulfill({ json: state })
        })
        await tab.route('**/agreement', async (route) => {
          const stats = await (await route.fetch()).json()
          stats.regionCounts = revised ? { 1: 3, 2: 0 } : { 1: 1, 2: 2 }
          await route.fulfill({ json: stats })
        })
        await unlock(tab)
        const screens = tab.locator('.rowList button')
        await tab.locator('.criteria input').fill('Directions')
        await tab.locator('.sortRow button[title="ID"]').click()
        await screens.nth(1).click()
        assert.match(await screens.nth(1).innerText(), /Directions 2/)
        await tab.getByLabel('Grid view').click()
        await tab
          .locator('.tile[aria-pressed=true]:has-text("Directions 2")')
          .waitFor()

        await tab.getByRole('link', { name: 'Agreement', exact: true }).click()
        const list = tab.locator('.agreementList')
        const rows = list.locator('button.dataRow')
        const source = tab.getByLabel('Source type')
        await source.selectOption('documentation')
        await tab.getByText('No rated screens for this source').waitFor()
        await source.selectOption('all')
        const regions = list.getByRole('button', { name: /Regions/ })
        await regions.click()
        assert.match(await rows.first().innerText(), /Directions 1/)
        await regions.click()
        assert.match(await rows.first().innerText(), /Directions 2/)
        await rows.nth(1).click()
        revised = true
        await tab.clock.fastForward(5100)
        await rows.first().getByText('Updated').waitFor()
        assert.equal(await rows.first().getAttribute('aria-pressed'), 'true')
        await rows.nth(1).getByText('0', { exact: true }).waitFor()

        await tab.getByRole('link', { name: 'Screens', exact: true }).click()
        await tab.locator('.tile:has-text("Directions 2")').waitFor()
        assert.equal(await tab.locator('.tile').count(), 1)
      },
    )
    await t.test('α cutoffs filter screens independently', async (t) => {
      const tab = await browser.newPage()
      t.after(() => tab.close())
      tab.setDefaultTimeout(4000)
      tab.on('pageerror', (e) => errors.push(e.message))
      const scores = [
        { alpha: 0.8, observed: 0.9 },
        { alpha: 0.799, observed: 0.9 },
        { alpha: 0.667, observed: 0.8 },
        { alpha: 0.666, observed: 0.95 },
        { alpha: null, observed: 1 },
        { alpha: null, observed: 0.9 },
        { alpha: null, observed: null },
      ]
      await tab.route('**/state', async (route) => {
        const state = await (await route.fetch()).json()
        state.screens = scores.map((score, i) => ({
          ...state.screens[0],
          ...score,
          id: i + 1,
        }))
        await route.fulfill({ json: state })
      })
      await unlock(tab)
      await tab.locator('.rowList button').first().waitFor()
      const shown = async () =>
        (
          await tab
            .locator('.rowList button > .mono:first-child')
            .allInnerTexts()
        )
          .map(Number)
          .sort()
      assert.deepEqual(await shown(), [1, 2, 3, 4, 5, 6, 7])
      const filters = tab.locator('[aria-label="Filters"]')
      await filters.click()
      const low = tab.getByLabel('α 0.667 or higher')
      const high = tab.getByLabel('α 0.8 or higher')
      await low.check()
      assert.deepEqual(await shown(), [1, 2, 3, 5])
      await high.check()
      assert.deepEqual(await shown(), [1, 5])
      assert.match(await filters.innerText(), /\(2\)/)
      await low.uncheck()
      assert.deepEqual(await shown(), [1, 5])
      await tab.getByText('Reset', { exact: true }).click()
      assert.deepEqual(await shown(), [1, 2, 3, 4, 5, 6, 7])
    })
    await t.test('screen search respects sort, filters and refreshed rows', async (t) => {
      const tab = await browser.newPage()
      t.after(() => tab.close())
      tab.setDefaultTimeout(5000)
      await tab.clock.install()
      let title = 'CAFÉ'
      await tab.route('**/state', async (route) => {
        const state = await (await route.fetch()).json()
        state.screens.find((s) => s.id === 1).title = title
        await route.fulfill({ json: state })
      })
      await unlock(tab)
      const search = tab.locator('.criteria input')
      const rows = tab.locator('.rowList button')
      const ids = () => rows.locator('.mono:first-child').allInnerTexts()
      await search.fill('#1')
      assert.match(await rows.innerText(), /CAFÉ/)
      await search.fill('ture')
      assert.deepEqual(await ids(), ['2', '1'])
      await tab.locator('.sortRow button[title="ID"]').click()
      assert.deepEqual(await ids(), ['1', '2'])
      // Narrow across the source/title boundary, then backspace.
      await search.fill('  TURE café  ')
      assert.match(await rows.innerText(), /CAFÉ/)
      await search.fill('ture')
      assert.deepEqual(await ids(), ['1', '2'])
      const status = tab.getByLabel('Status', { exact: true })
      await status.selectOption('Pending')
      await tab.getByText('No matching screens').waitFor()
      await status.selectOption('Rated')
      await search.fill('ture café')
      assert.match(await rows.innerText(), /CAFÉ/)
      title = 'Renamed'
      await tab.clock.fastForward(5100)
      await tab.getByText('No matching screens').waitFor()
      await search.fill('rename')
      assert.match(await rows.innerText(), /Renamed/)
    })
    await t.test('touch filters and editor gestures at 320px', async (t) => {
      const phone = await browser.newPage({
        viewport: { width: 320, height: 640 },
        isMobile: true,
        hasTouch: true,
      })
      t.after(() => phone.close())
      phone.setDefaultTimeout(4000)
      await phone.route('**/ai/status', (r) =>
        r.fulfill({ json: { signedIn: true } }),
      )
      await unlock(phone)
      await phone.locator('.modelTrigger').tap()
      const picker = phone.getByRole('dialog', { name: 'Project AI model' })
      await picker.getByText('Codex', { exact: true }).tap()
      const rect = await picker.boundingBox()
      assert.ok(rect.x >= 0 && rect.x + rect.width <= 320)
      assert.ok(rect.y + rect.height <= 640)
      assert.ok(
        await picker.evaluate((el) => el.scrollWidth === el.clientWidth),
      )
      await picker.getByText('Cancel').tap()
      const filters = phone.getByRole('button', { name: 'Filters' })
      await filters.tap()
      const source = phone.getByLabel('Source', { exact: true })
      await source.waitFor()
      assert.equal(
        await source.evaluate((el) => getComputedStyle(el).fontSize),
        '16px',
      )
      await filters.tap()
      await phone.locator('.rowList button').first().tap()
      await phone.getByRole('link', { name: 'Open editor' }).tap()
      // Opening the editor replaces the loading canvas after the full read.
      await phone.getByRole('group', { name: 'Drawing tools' }).waitFor()
      const canvas = phone.locator('.stage svg')
      const action = () =>
        canvas.evaluate((el) => getComputedStyle(el).touchAction)
      assert.equal(await action(), 'auto')
      await phone.getByRole('button', { name: 'Box', exact: true }).tap()
      assert.equal(await action(), 'none')
      assert.equal(
        await phone.evaluate(() => document.documentElement.scrollWidth),
        320,
      )
    })
    await page.route('**/ai/status', (r) =>
      r.fulfill({ json: { signedIn: true } }),
    )
    await unlock(page)
    const find = (q) => page.locator(q)
    const click = async (q) => find(q).first().click()
    await find('.voteRow:has-text("Missed")').waitFor()
    await t.test(
      'keyboard hints preserve dialog dismissal and trigger focus',
      async () => {
        await page.keyboard.press('Tab')
        await find('[aria-label="Grid view"]').focus()
        await find('.toolHint:popover-open:text-is("Grid view")').waitFor()
        await page.keyboard.press('Escape')
        assert.equal(await find('.toolHint:popover-open').count(), 0)
        const trigger = find('.navigation button.primary')
        await trigger.press('Space')
        await find('dialog[open]').waitFor()
        await page.keyboard.press('Escape')
        await find('dialog[open]').waitFor({ state: 'detached' })
        assert.equal(
          await trigger.evaluate((el) => el === document.activeElement),
          true,
        )
        await trigger.blur()
      },
    )
    await t.test(
      'project model selection, keyboard controls and persistence',
      async () => {
        const trigger = find('.modelTrigger')
        await trigger.press('Enter')
        const picker = page.getByRole('dialog', { name: 'Project AI model' })
        await picker.getByRole('button', { name: 'Codex' }).click()
        await picker.getByText('Signed in').waitFor()
        await picker.getByRole('radio').first().press('ArrowDown')
        assert.equal(
          await picker.getByRole('radio', { name: 'GPT-6.2 Sol' }).isChecked(),
          true,
        )
        await page.keyboard.press('Escape')
        assert.equal(
          await trigger.evaluate((el) => el === document.activeElement),
          true,
        )
        assert.match(await trigger.innerText(), /Opus/)
        await trigger.click()
        await picker.getByRole('button', { name: 'Codex' }).click()
        await picker.getByText('GPT-6.2 Sol').click()
        await picker.getByText('Apply model').click()
        await find('.modelTrigger:has-text("GPT-6.2 Sol")').waitFor()
        await page.reload()
        await find('.modelTrigger:has-text("GPT-6.2 Sol")').waitFor()
        assert.equal(get('aiModel'), 'gpt-6.2-sol')
        await find('.voteRow:has-text("Missed")').waitFor()
      },
    )
    await page.keyboard.press('ArrowDown')
    await find('a[href="#screen/1/0"].primary').waitFor()
    await page.keyboard.press('Enter')
    await find('.classification').waitFor()
    await click('button[aria-label="Screen details and history"]')
    await click('summary:has-text("Labeling models")')
    await find(
      'dialog p:has-text("Rater 1 · Claude Opus 5.5 · high reasoning")',
    ).waitFor()
    await page.keyboard.press('Escape')
    assert.equal(await find('.classification select').inputValue(), 'form')
    await click('[aria-label="All regions"]')
    const formRow = find('button.regionRow:has-text("Form")')
    assert.match(await formRow.innerText(), /2 of 3/)
    await formRow.hover()
    await find('.regionCaption:has-text("Form")').waitFor()
    assert.equal(await find('[data-handle]').count(), 0)
    await page.keyboard.press('/')
    const search = find('[aria-label="Find a region"]')
    await page.keyboard.type('absent')
    await find('text=No matching regions').waitFor()
    await search.fill('01')
    await search.press('Enter')
    await find('[data-handle]').first().waitFor()
    await click('button:has-text("Compare votes")')
    await find('.voteList button[aria-pressed=true]').waitFor()
    await click('button:has-text("Edit label")')
    assert.equal(await find('.unsaved').count(), 0)
    await page.setViewportSize({ width: 390, height: 844 })
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      390,
    )
    await page.setViewportSize({ width: 1440, height: 900 })
    await click('[aria-label="Box"]')
    const { x, y } = await find('.stage svg').boundingBox()
    await page.mouse.move(x + 40, y + 300)
    await page.mouse.down()
    await page.mouse.move(x + 350, y + 400, { steps: 3 })
    await page.mouse.up()
    await find('.regionNav option[value="1"]').waitFor({ state: 'attached' })
    await click('[aria-label="All regions"]')
    await search.fill('02')
    const drawnRow = find('button.regionRow:has-text("Unknown")')
    await drawnRow.hover()
    await find('.regionCaption:has-text("Unknown")').waitFor()
    assert.equal(await search.inputValue(), '02')
    assert.ok(await search.evaluate((el) => el === document.activeElement))
    await search.hover()
    await find('.regionCaption').waitFor({ state: 'detached' })
    await find('button:has-text("Original votes")').press('Tab')
    await find('button.regionRow:focus-visible').waitFor()
    assert.equal(
      await find('polygon[data-index]').getAttribute('data-index'),
      '1',
    )
    assert.equal(await find('[data-handle]').count(), 0)
    await drawnRow.click()
    assert.equal(await find('[aria-label="Region"]').inputValue(), '1')
    await click('[aria-label="All regions"]')
    assert.equal(await find('button.regionRow').count(), 2)
    await click('[aria-label="Undo"]')
    assert.equal(await find('button.regionRow').count(), 1)
    assert.match(await formRow.innerText(), /2 of 3/)
    await find('[aria-label="Region"]').selectOption('0')
    await find('.field select').first().selectOption('Top-aligned')
    await click('.deskHead .primary')
    await find('dialog[open] textarea').fill('Fixture note')
    // A failed save must leave both the draft and retry target in place.
    const save = find('dialog[open] .primary')
    const initialSave = await save.boundingBox()
    await page.route(
      '**/edit',
      (route) =>
        route.fulfill({ status: 409, json: { error: 'Please try again' } }),
      { times: 1 },
    )
    await save.click()
    await find('dialog [role="alert"]:has-text("Please try again")').waitFor()
    assert.deepEqual(await save.boundingBox(), initialSave)
    await click('dialog[open] .primary')
    await find('dialog[open]').waitFor({ state: 'detached' })
    const s = await (await page.request.get(url + '/screen?id=1')).json()
    assert.equal(s.history[0].note, 'Fixture note')
    assert.deepEqual(s.labels[0].attrs.labels, ['Top-aligned'])
    assert.deepEqual(s.report.consensus[0].attrs.labels, [
      'Placeholder as label',
    ])
    await click('.properties a')
    await find('.example input').first().check()
    await find('.example input').nth(1).check()
    await click('.exampleTools button')
    assert.match(await find('.compareLine').first().innerText(), /Top-aligned/)
    await page.keyboard.press('Escape')
    await click('.dimensionChart button')
    assert.equal(await find('.example').count(), 1)
    assert.match(await find('.entryBody .pager').innerText(), /of 1 region\b/)
    // Exercise the research panels against the same database and saved review.
    const navigate = async (route) => {
      await click('a[href="#' + route + '"]')
      await find(
        'main.' + (route === 'codebook' ? 'catalog' : route) + ' h1',
      ).waitFor()
    }
    await navigate('agreement')
    await find('.inspect .dataRow:has-text("Missed")').waitFor()
    assert.equal(await find('.agreementList button.dataRow').count(), 2)
    await click('.workTabs button:has-text("By dimension")')
    await find('.browse .dataTable').waitFor()
    await click('button:has-text("How it works")')
    await find('dialog[open]').waitFor()
    await page.keyboard.press('Escape')
    await navigate('feedback')
    await find('.historyFooter button').click()
    await find('dialog[open] .pair').waitFor()
    await page.keyboard.press('Escape')
    await click('button:has-text("Before")')
    assert.equal(await find('.inspect .capture polygon').count(), 1)
    await click('button:has-text("Evaluation")')
    await find('button:has-text("automatic evaluation")').waitFor()
    await navigate('design')
    await find('.designDimension').first().waitFor()
    await click('button:has-text("Matrix")')
    await find('button:has-text("Single design")').waitFor()
    await click('button[aria-label="Zoom in"]')
    assert.match(await find('.stageTools').innerText(), /125%/)
    await navigate('proposals')
    await find('.decisionPane input').fill('Route options')
    await click('button[aria-label="Next screen"]')
    assert.equal(
      await find('.decisionPane input').inputValue(),
      'Route options',
    )
    await find('a[href="#screen/2"]:has-text("Open screen")').waitFor()
    await click('button:has-text("Dismiss group")')
    await find('.records .blank:has-text("No matching groups")').waitFor()
    await find('select[aria-label="Proposal status"]').selectOption('dismissed')
    await find('.decisionPane p:has-text("Dismissed")').waitFor()
    await navigate('pipeline')
    await click('button:has-text("Retry job")')
    await find('.records .blank:has-text("No matching jobs")').waitFor()
    await find('select[aria-label="Job status"]').selectOption('queued')
    await find('.jobTarget').waitFor()
    assert.equal(
      await find('.jobsList').getAttribute('aria-label'),
      '1 queued job',
    )
    await click('button:has-text("New batch")')
    await find('dialog select[aria-label="Collection source"]').selectOption(
      'application',
    )
    await find('dialog .batchSources input').first().check()
    assert.equal(await find('dialog button.primary').isEnabled(), true)
    await page.keyboard.press('Escape')
    await click('a[href="#screens"]')
    await page.setViewportSize({ width: 390, height: 844 })
    await click('.rowList button')
    await find('.evidencePane:visible').waitFor()
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      390,
    )
    await click('.mobileBack')
    for (const route of [
      'pipeline',
      'agreement',
      'feedback',
      'proposals',
      'design',
    ]) {
      await navigate(route)
      if (route === 'proposals')
        await find('select[aria-label="Proposal status"]').selectOption(
          'dismissed',
        )
      if (route === 'design') await find('.designDimension').first().waitFor()
      else {
        await click('.browse button.dataRow')
        await find('.inspect:visible').waitFor()
        await click('.mobileBack')
      }
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        390,
        route,
      )
    }
    await t.test(
      'continuous scrolling keeps a bounded set of rows',
      async () => {
        // Extend the fixture after the editing workflow so each pane spans many viewports.
        db.exec(`
        with recursive ids(n) as (values(3) union all select n+1 from ids where n<501)
        insert into screens(id,repo,route,title,image,version,report)
          select n,repo,route,'Directions '||n,image,version,report from ids,screens where id=2;
        insert into jobs(batch,kind,target,stage,created)
          select 1,'rate',id,'queued',123456 from screens where id>1;
        insert into proposals(id,screen,rater,region,name,reason)
          select id,id,1,(select region from proposals where id=1),'Proposal '||id,'Reason'
          from screens where id>2;
        insert into proposal_links(report,root) select id,id from proposals where id>2;
        insert into edits(id,screen,labels,note,created,version)
          select s.id,s.id,e.labels,e.note,e.created,e.version from screens s,edits e
          where e.id=1 and s.id between 3 and 102;
        insert into corrections(edit,changes,origins)
          select id,changes,origins from edits,corrections where edit=1 and id>2;
      `)
        await page.setViewportSize({ width: 1440, height: 900 })
        await page.goto(url + '/?scroll-test#screens')
        await find('.evidencePane a[href^="#screen/501/"].primary').waitFor()
        const scroller = find('.library .listing')
        const bottom = (list) =>
          list.evaluate((el) => {
            el.scrollTop = el.scrollHeight
          })
        const last = find('.listing button > .mono:first-child:text-is("1")')
        let requests = 0
        const track = (req) => {
          if (req.url().includes('/screen?id=')) requests++
        }
        page.on('request', track)
        await bottom(scroller)
        await last.waitFor()
        assert.ok((await find('.rowList button').count()) < 40)
        assert.equal(requests, 0)
        page.off('request', track)
        await page.setViewportSize({ width: 390, height: 844 })
        await page.waitForFunction(
          () => document.querySelector('.rowList button').offsetHeight === 68,
        )
        await last.click()
        await find('.evidencePane:visible').waitFor()
        await click('.mobileBack')
        await page.setViewportSize({ width: 1440, height: 900 })
        await page.keyboard.press('ArrowUp')
        await find('.evidencePane a[href^="#screen/2/"].primary').waitFor()
        await click('[aria-label="Grid view"]')
        await find('.tile[aria-pressed=true]').waitFor()
        await bottom(scroller)
        await last.waitFor()
        assert.ok((await find('.tile').count()) < 40)
        await find('.criteria input').fill('#501')
        assert.equal(await find('.tile').count(), 1)
        assert.equal(await scroller.evaluate((el) => el.scrollTop), 0)

        for (const route of [
          'codebook',
          'proposals',
          'agreement',
          'feedback',
          'pipeline',
        ]) {
          await navigate(route)
          if (route === 'feedback')
            await find('[aria-label="Group corrections"]').selectOption('edit')
          const list = find('.browse .records')
          const rows = list.locator('button.dataRow')
          await rows.first().waitFor()
          assert.equal(await find('.browse .pager').count(), 0)
          const initial = await rows.first().innerText()
          await bottom(list)
          await page.waitForFunction(
            (text) =>
              document.querySelector('.browse button.dataRow')?.innerText !==
              text,
            initial,
          )
          assert.ok((await rows.count()) < 40, route)
          await rows.last().click()
          assert.equal(
            await rows.last().getAttribute('aria-pressed'),
            'true',
            route,
          )
        }
        await find('.jobHeading .mono:text-is("#1")').waitFor()
        const jobs = find('.jobsList')
        await jobs.evaluate((el) => {
          el.scrollTop = 0
        })
        await jobs
          .locator('button.dataRow')
          .first()
          .filter({ hasText: '#501' })
          .waitFor()
        run(
          "insert into jobs(batch,kind,target,created) values(1,'rate','1',123456)",
        )
        await click('.workTabs button:has-text("Refresh")')
        await jobs
          .locator('button.dataRow')
          .first()
          .filter({ hasText: '#502' })
          .waitFor()
        assert.equal(await jobs.evaluate((el) => el.scrollTop), 0)
        await bottom(jobs)
        await jobs.locator('[aria-pressed=true]').waitFor()
        await click('.jobsList .columnHead button')
        assert.equal(await find('.jobsList').evaluate((el) => el.scrollTop), 0)
      },
    )
    await t.test(
      'Design shows queued jobs during a pipeline pause',
      async () => {
        await click('button:has-text("Pause pipeline")')
        await find('.jobHeading:has-text("Paused")').waitFor()
        await navigate('design')
        await find('.choices input:not(:checked)').first().check()
        await click('button:has-text("Generate alternative")')
        // UI_ONLY keeps jobs queued so both views can show their status.
        await find('.design .inspect h3:text-is("Queued")').waitFor()
        await find('.branchList small:has-text("Queued")').waitFor()
        await navigate('pipeline')
        await click('.jobsList button.dataRow:has-text("Design")')
        await find('.jobHeading:has-text("Queued")').waitFor()
        assert.equal(get('paused'), '1')
      },
    )
    await t.test('curated batches reuse saved screens or discover new ones', async () => {
      const { job, all, one } = await import('../db.mjs')
      const repo = 'web/linear-docs/5'
      const ids = [9001, 9002, 9003, 9004]
      run("insert into repos values(?,5,'documentation',null,null,'ready',4)", repo)
      for (const id of ids) {
        run("insert into screens(id,repo,title,image,nodes) values(?,?,?,?,'[]')",
          id, repo, 'Saved view ' + id, image)
        run('insert into screen_sources values(?,?)', id,
          json({ id: 'linear-docs', kind: 'documentation' }))
        const q = job(5, 'quality', id, { review: 'visual-selection', automaticRatings: false })
        run("update jobs set stage='done' where id=?", q)
        run("insert into quality(screen,job,state) values(?,?,'approved')", id, q)
      }
      await page.reload()
      const open = async () => {
        await click('button:has-text("New batch")')
        await find('dialog select[aria-label="Collection source"]').selectOption('curated')
      }
      const queue = async () => {
        const result = page.waitForResponse(url + '/batch')
        await click('dialog button:has-text("Queue batch")')
        const response = await result
        assert.ok(response.ok())
        return (await response.json()).batch
      }
      await open()
      const limit = find('dialog select[name=limit]')
      const mode = find('dialog select[aria-label="Curated screens"]')
      assert.equal(await limit.inputValue(), 'all')
      await find('dialog:has-text("4 screens available across 1 source")').waitFor()
      await find('dialog input[type=search]').fill('linear')
      await click('dialog button:has-text("Select matches")')
      await find('dialog:has-text("1 selected · 4 screens")').waitFor()
      await limit.selectOption('3')
      await find('dialog:has-text("1 selected · 3 screens")').waitFor()
      await mode.selectOption('discover')
      assert.equal(await limit.inputValue(), '3')
      await mode.selectOption('saved')
      assert.equal(await limit.inputValue(), 'all')
      await find('dialog:has-text("1 selected · 4 screens")').waitFor()
      assert.equal(await find('dialog a[download]').getAttribute('href'),
        '/batch-export?limit=all&source=linear-docs')
      const batch = await queue()
      const queued = all('select * from jobs where batch=? order by id', batch)
      assert.deepEqual(queued.map((j) => j.target), ids.flatMap((id) => Array(3).fill(String(id))))
      assert.ok(queued.every((j) => j.kind === 'rate' && j.stage === 'queued'))
      assert.equal(one('select repo from screens where id=9001').repo, repo)
      assert.equal(get('paused'), '1')
      await page.reload()
      await open()
      assert.equal(await mode.inputValue(), 'discover')
      assert.ok(await find('dialog .batchSources input').count() >= 113)
      await mode.selectOption('saved')
      await find('dialog:has-text("No saved screens")').waitFor()
      await mode.selectOption('discover')
      assert.equal(await limit.inputValue(), '3')
      await find('dialog input[type=search]').fill('linear')
      await find('dialog .batchSources input').check()
      const next = await queue()
      const j = one('select * from jobs where batch=?', next)
      assert.equal(j.kind, 'web')
      assert.deepEqual(JSON.parse(j.payload), {
        id: 'linear-docs', kind: 'documentation', collection: 'curated',
      })
      await page.reload()
      await click('a[href="#screens"]')
      await find('select[aria-label="Status"]').selectOption({ label: 'All statuses' })
      await find('select[aria-label="Batch"]').selectOption(String(batch))
      await find('.indexTitle output:text-is("4")').waitFor()
    })
    await t.test('download an assignment and import collaborator results from the dashboard', async () => {
      const { job, hash, one } = await import('../db.mjs')
      const { default: sharp } = await import('sharp')
      const jpeg = await sharp({
        create: { width: 1280, height: 800, channels: 3, background: 'navy' },
      }).jpeg().toBuffer()
      const digest = hash(jpeg)
      const { writeFileSync } = await import('node:fs')
      writeFileSync(root + '/screens/' + digest + '.jpg', jpeg)
      run("insert into screens(id,repo,title,image,nodes) values(9010,'web/linear-docs/5','Shared',?,'[]')", digest)
      const asset = 'https://webassets.linear.app/view.png'
      run('insert into screen_sources values(9010,?)', json({
        id: 'linear-docs', kind: 'documentation', url: 'https://linear.app/docs/view',
        asset, originalUrl: asset, originalHash: digest, capturedAt: 123,
        type: 'image/png', width: 1280, height: 800, bounds: [0, 0, 1280, 800],
      }))
      const q = job(5, 'quality', 9010, { review: 'visual-selection', automaticRatings: false })
      run("update jobs set stage='done' where id=?", q)
      run("insert into quality(screen,job,state) values(9010,?,'approved')", q)
      await page.reload()
      await click('button:has-text("New batch")')
      await find('dialog select[aria-label="Collection source"]').selectOption('curated')
      await click('dialog button:has-text("Select all")')
      const downloading = page.waitForEvent('download')
      await click('dialog a:has-text("Export for labeling")')
      const download = await downloading
      const file = await download.path()
      const rows = readFileSync(file, 'utf8').trim().split('\n').map(JSON.parse)
      assert.equal(rows[0].kind, 'assignment')
      assert.equal(rows[0].count, 1)
      assert.equal(rows[2].image, digest)
      await click('dialog button:has-text("Import batch")')
      const input = find('dialog input[type=file]')
      await input.setInputFiles(file)
      await find('dialog button:text-is("Import and queue ratings")').waitFor()
      assert.equal(one("select count(*) n from jobs where target='9010' and kind='rate'").n, 0)
      const labels = [{ id: 'form', attrs: {}, p: [[1,1],[25,1],[25,20],[1,20]] }]
      rows[0].kind = 'results'
      rows[2].ratings = [1,2,3].map(rater => ({ rater, labels, raw: labels, models: [] }))
      await input.setInputFiles({
        name: 'results.jsonl', mimeType: 'application/x-ndjson',
        buffer: Buffer.from(rows.map(json).join('\n')+'\n'),
      })
      await click('dialog button:text-is("Merge results")')
      await find('dialog [role=status]:has-text("1 matched")').waitFor()
      await click('dialog button:text-is("View merged screens")')
      await find('.indexTitle output:text-is("1")').waitFor()
      await find('.rowList button:has-text("Shared")').first().waitFor()
      await navigate('pipeline')
      await click('button:text-is("Batches")')
      const results = find('tr:has-text("Imported results") a[download]').first()
      const exporting = page.waitForEvent('download')
      await results.click()
      const merged = readFileSync(await (await exporting).path(), 'utf8').trim().split('\n').map(JSON.parse)
      assert.equal(merged[0].kind, 'results')
      assert.equal(merged[2].ratings.length, 3)
    })
    await t.test('sign out and clearing cookies both return to the lock screen', async () => {
      await page.getByRole('button', { name: 'Sign out' }).click()
      await page.getByLabel('Passcode').waitFor()
      await page.getByLabel('Passcode').fill('incorrect')
      await page.getByRole('button', { name: 'Unlock' }).click()
      await page.getByText('Incorrect passcode. Try again.').waitFor()
      await unlock(page)
      await find('.navigation').waitFor()
      await page.context().clearCookies()
      await page.reload()
      await page.getByLabel('Passcode').waitFor()
      assert.equal(await find('.navigation').count(), 0)
    })
    assert.deepEqual(errors, [])
  },
)
