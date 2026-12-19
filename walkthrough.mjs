import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

await mkdir('media', {recursive:true})
const browser = await chromium.launch()
async function capture(width,height) {
  const desktop = width > 1000
  const viewport = {width,height}
  const ctx = await browser.newContext({
    viewport, timezoneId:'Asia/Kolkata',
    recordVideo: desktop ? {dir:'media',size:viewport} : undefined
  })
  const p = await ctx.newPage()
  const errors = []
  p.on('pageerror',e=>errors.push(e.message))
  const test = id=>p.getByTestId(id)
  const button = name=>p.getByRole('button',{name})
  // Pauses give the viewer time to read each state.
  const pause = ()=>p.waitForTimeout(desktop ? 3850 : 850)
  async function shot(name) {
    await pause()
    // Full-page captures otherwise pin sticky bars across the middle of the document.
    // The video and layout checks retain the interactive positioning.
    await p.screenshot({
      path:'media/'+width+'-'+name+'.png', fullPage:true,
      style:'.sticky, .fixed.inset-x-0.bottom-0 {position: static !important;}'
    })
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' overflows')
  }
  async function total(amount) {
    await test('bag-amount-payable').waitFor()
    assert.equal((await test('bag-amount-payable').innerText()).trim(),amount)
  }
  try {
    await p.goto(process.env.APP_URL || 'http://localhost:3000')
    const pen = test('product-card-machined-pen')
    await pen.waitFor()
    await shot('1-catalogue')
    const search = p.getByPlaceholder(/Search objects/)
    await search.scrollIntoViewIfNeeded()
    await pause()
    await search.pressSequentially('Hex-01',{delay:150})
    await pause()
    await pen.getByText('Add to Bag',{exact:true}).click()
    await pause()
    await button(/Open shopping bag/).click()
    await total('₹798')
    await pause()
    await button(/Increase quantity/).click()
    await total('₹1,498')
    await shot('2-bag')
    await p.reload()
    await total('₹1,498')
    await p.getByText('Apply Coupon or View All Offers').click()
    await shot('3-offers')
    const code = p.locator('#manual-coupon-input')
    await code.fill('INVALID')
    await button(/^Apply Code$/i).click()
    await pause()
    await code.fill('FIRST200')
    await pause()
    await button(/^Apply Code$/i).click()
    await total('₹1,298')
    await pause()
    await test('bag-checkout-button').click()
    const upi = p.locator('#upi-id-input')
    await upi.waitFor()
    await pause()
    const pay = test(desktop?'desktop-pay-button':'mobile-pay-button')
    await upi.fill('invalid')
    assert.ok(await pay.isDisabled())
    await pause()
    await upi.fill('')
    await upi.pressSequentially('demo@upi',{delay:200})
    assert.match(await pay.innerText(),/1,298/)
    await shot('4-checkout')
    await pay.click()
    await p.getByText('Order Confirmed',{exact:true}).waitFor()
    await shot('5-success')
    await p.getByText('Continue Shopping',{exact:true}).click()
    await button(/Open shopping bag, 0 items/).waitFor()
    await pause()
    assert.deepEqual(errors,[])
  } finally {
    await ctx.close()
  }
}
try {
  await capture(1440,960)
  await capture(360,800)
} finally {
  await browser.close()
}
