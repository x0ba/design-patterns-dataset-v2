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
  { timeout: 30000 },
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
    await click('[aria-label="Undo"]')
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
