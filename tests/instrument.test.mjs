import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

let browser, server, url

before(async () => {
  server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
  url = server.resolvedUrls.local[0]
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
})

after(async () => {
  await browser?.close()
  await server?.close()
})

async function instrument(t, init) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, hasTouch: true })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  t.after(async () => {
    await page.close()
    assert.deepEqual(errors, [])
  })
  page.setDefaultTimeout(6000)
  if (init) await page.addInitScript(init)
  await page.goto(url)
  await page.locator('.piano').waitFor()
  return page
}

const held = page => page.locator('.key[aria-pressed=true]').evaluateAll(keys =>
  keys.map(key => Number(key.dataset.note)))

test('El perfil de GitHub se puede abrir desde la cabecera en escritorio y celular', async t => {
  const page = await instrument(t)
  const profile = page.locator('header').getByRole('link', { name: /@GermanLaste en GitHub/ })
  assert.equal(await profile.getAttribute('href'), 'https://github.com/GermanLaste')
  assert.equal(await profile.getAttribute('target'), '_blank')
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 800 })
    await profile.click({ trial: true })
    assert.ok(await page.locator('header').evaluate(el => el.scrollWidth <= el.clientWidth))
  }
})

test('El rango de 49 teclas a +3 termina en una tecla válida y mantiene los atajos', async t => {
  const page = await instrument(t)
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Subir octava' }).click()
  const keys = page.locator('.key')
  assert.equal(await keys.count(), 49)
  const box = await keys.last().boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * .85)
  await page.mouse.down()
  assert.deepEqual(await held(page), [127])
  await page.mouse.up()
  await page.keyboard.down('z')
  await page.keyboard.down('u')
  assert.deepEqual(await held(page), [96, 119])
  await page.keyboard.up('z')
  await page.keyboard.up('u')
  await page.setViewportSize({ width: 320, height: 650 })
  await page.locator('.key:nth-child(26)').waitFor({ state: 'detached' })
  assert.equal(await keys.count(), 25)
})

test('El arrastre permite salir y volver al piano pero Esc lo cancela', async t => {
  const page = await instrument(t)
  const box = await page.locator('[data-note="60"]').boundingBox()
  const x = box.x + box.width / 2
  const y = box.y + box.height * .8
  await page.mouse.move(x, y)
  await page.mouse.down()
  assert.deepEqual(await held(page), [60])
  await page.mouse.move(x, box.y - 10)
  assert.deepEqual(await held(page), [])
  await page.mouse.move(x + box.width, y)
  assert.deepEqual(await held(page), [62])
  await page.keyboard.press('Escape')
  await page.mouse.move(x, y)
  assert.deepEqual(await held(page), [])
  await page.mouse.up()
  await page.mouse.down()
  assert.deepEqual(await held(page), [60])
  await page.mouse.up()
})

test('Esc corta el pedal con el selector enfocado y escribir en el formulario no toca notas', async t => {
  const page = await instrument(t)
  await page.locator('.sustain').click()
  await page.locator('.preset select').focus()
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('.sustain').getAttribute('aria-pressed'), 'false')
  await page.locator('.accent').click()
  await page.locator('#lib-name').fill('')
  await page.keyboard.type('z c b')
  assert.equal(await page.locator('#lib-name').inputValue(), 'z c b')
  assert.deepEqual(await held(page), [])
})

test('El analizador muestra la señal de audio y vuelve a reposo al decaer', async t => {
  const page = await instrument(t)
  await page.getByRole('button', { name: 'Analizador' }).click()
  const idle = await page.locator('.scopes canvas').evaluateAll(nodes => nodes.map(node => node.toDataURL()))
  await page.keyboard.down('z')
  await page.waitForFunction(baseline => [...document.querySelectorAll('.scopes canvas')]
    .every((canvas, i) => canvas.toDataURL() !== baseline[i]), idle, { polling: 75 })
  await page.keyboard.up('z')
  await page.waitForFunction(baseline => [...document.querySelectorAll('.scopes canvas')]
    .every((canvas, i) => canvas.toDataURL() === baseline[i]), idle, { polling: 100 })
})

test('Perder el foco cancela la preescucha y conserva la edición', async t => {
  const page = await instrument(t)
  const dial = page.getByRole('slider', { name: 'Brillo' })
  await dial.press('End')
  await page.locator('.books').click()
  const play = page.locator('.lib-play').first()
  await play.click()
  assert.equal(await play.getAttribute('aria-pressed'), 'true')
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await page.locator('.lib-play[aria-pressed=true]').waitFor({ state: 'detached', timeout: 1000 })
  await page.keyboard.press('Escape')
  assert.equal(await dial.getAttribute('aria-valuenow'), '1')
})

test('MIDI comparte notas con el teclado y desconectar libera solo su entrada', async t => {
  const page = await instrument(t, () => {
    const input = { id: 'port', name: 'Prueba', state: 'connected', close: async () => {} }
    const access = { inputs: new Map([[input.id, input]]) }
    Object.defineProperty(navigator, 'requestMIDIAccess', { value: async options => {
      window.midiOptions = options
      return access
    } })
    window.sendMidi = (...data) => input.onmidimessage({ data: new Uint8Array(data) })
    window.unplug = () => { access.inputs.clear(); access.onstatechange() }
  })
  assert.equal(await page.evaluate(() => window.midiOptions), undefined)
  await page.locator('.midi').click()
  await page.locator('.key:nth-child(88)').waitFor()
  assert.deepEqual(await page.evaluate(() => window.midiOptions), { sysex: false })
  await page.keyboard.down('z')
  await page.evaluate(() => window.sendMidi(0x90, 60, 80))
  await page.keyboard.up('z')
  assert.deepEqual(await held(page), [60])
  await page.evaluate(() => {
    window.sendMidi(0xb0, 64, 127)
    window.sendMidi(0x90, 60, 0)
    window.sendMidi(0x91, 67, 110)
  })
  await page.locator('.sustain[aria-pressed=true]').waitFor()
  assert.deepEqual(await held(page), [67])
  await page.keyboard.down('c')
  await page.evaluate(() => window.unplug())
  await page.locator('.key:nth-child(50)').waitFor({ state: 'detached' })
  assert.equal(await page.locator('.sustain').getAttribute('aria-pressed'), 'false')
  assert.deepEqual(await held(page), [64])
  await page.keyboard.up('c')
})

test('Biblioteca recupera presets y filtra publicaciones inválidas sin escribir en GitHub', async t => {
  const page = await instrument(t)
  await page.locator('.accent').click()
  await page.locator('#lib-name').fill('Mi sonido')
  await page.locator('.lib-form [type=submit]').click()
  await page.reload()
  await page.locator('.books').click()
  await page.getByRole('button', { name: 'Mis presets' }).click()
  await page.getByRole('button', { name: 'Compartir Mi sonido' }).click()
  const link = new URL(await page.locator('.lib-form a').getAttribute('href'))
  assert.equal(link.origin + link.pathname, 'https://github.com/GermanLaste/web-synth/issues/new')
  assert.equal(link.searchParams.get('title'), '[WebSynth] Mi sonido')
  const issue = {
    number: 1, state: 'open', user: { login: 'autor' },
    title: link.searchParams.get('title'), body: link.searchParams.get('body'),
  }
  await page.route('https://api.github.com/**', route => route.fulfill({ json: [
    issue, { ...issue, number: 2, state: 'closed' }, { ...issue, number: 3, pull_request: {} },
    { ...issue, number: 4, body: 'texto' }, { ...issue, number: 5, title: '[WebSynth] Otro' },
  ] }))
  await page.keyboard.press('Escape')
  await page.locator('.books').click()
  await page.getByRole('button', { name: 'Comunidad' }).click()
  await page.locator('.lib-row').first().waitFor()
  assert.equal(await page.locator('.lib-row').count(), 1)
  await page.getByRole('button', { name: 'Cargar Mi sonido' }).click()
  assert.equal(await page.locator('.preset select option:checked').textContent(), 'Mi sonido')
})
