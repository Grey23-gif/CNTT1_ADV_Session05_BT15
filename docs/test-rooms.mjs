import {createServer} from 'vite'
import {mkdtempSync, copyFileSync, writeFileSync, readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'

const {chromium} = createRequire(join(process.env.PLAYWRIGHT_ROOT || process.cwd(), 'package.json'))('playwright-core')
const dir = mkdtempSync(join(tmpdir(), 'booking-'))
writeFileSync(join(dir,'package.json'), '{"type":"module"}')
copyFileSync('server/db.js', join(dir,'db.js'))
const source = readFileSync('server/index.js','utf8')
const api = source.replace(/\.listen\(5191,[^\n]+/, ".listen(0,'127.0.0.1',function(){ globalThis.testApi = this })")
assert.notEqual(api,source)
writeFileSync(join(dir,'index.js'),api)
await import(pathToFileURL(join(dir,'index.js')))
await new Promise(resolve=>setImmediate(resolve))
const server = globalThis.testApi
let vite, browser
try {
  const target = 'http://127.0.0.1:'+server.address().port
  vite = await createServer({server:{host:'127.0.0.1',port:5290,proxy:{'/api':target}}})
  await vite.listen()
  browser = await chromium.launch({channel:'chrome',headless:true})
  const page = await browser.newPage({viewport:{width:1366,height:820}})
  const log = []
  async function request(method,path,status,data) {
    const res = await fetch(target+'/api/'+path,{method,body:JSON.stringify(data),headers:{'Content-Type':'application/json'}})
    const result = await res.json()
    log.push({method,path,status:res.status,data,result})
    console.log(method,path,res.status,result.error || '')
    assert.equal(res.status,status)
    return result
  }
  const booking = {roomId:1,owner:'Nam',title:'Kiểm tra ngừng phòng',date:'2099-12-14',startTime:'09:00',endTime:'10:00'}
  const history = ()=>request('GET','rooms/1/history',200)
  await request('POST','bookings',201,booking)
  const pending = await history()
  await request('PATCH','rooms/1/deactivate',409)
  assert.deepEqual(await history(),pending)
  assert.equal((await request('GET','rooms',200)).find(r=>r.id===1).status,'active')
  const id = pending.find(row=>row.title===booking.title).id
  await request('PATCH','bookings/'+id+'/cancel',200)
  const before = await history()
  await page.goto(vite.resolvedUrls.local[0])
  const stop = page.getByRole('button',{name:'Ngừng sử dụng',exact:true})
  await stop.first().waitFor()
  const shot = name=>page.screenshot({path:'docs/'+name+'.png',fullPage:true})
  await shot('truoc')
  await stop.first().click()
  const dialog = page.getByRole('dialog')
  await dialog.getByText(/Ngừng sử dụng Phòng Sen/).waitFor()
  await shot('xac-nhan')
  const response = page.waitForResponse(r=>r.url().endsWith('/rooms/1/deactivate'))
  await dialog.getByRole('button',{name:'Ngừng sử dụng'}).click()
  const res = await response
  assert.equal(res.status(),200)
  const room = await res.json()
  assert.ok(room.deactivated_at && room.status==='inactive')
  log.push({method:'PATCH',path:'rooms/1/deactivate',status:200,result:room})
  await page.reload()
  await page.getByText('Đã ngừng sử dụng',{exact:true}).waitFor()
  await shot('sau')
  await request('POST','bookings',409,{...booking,startTime:'11:00',endTime:'12:00'})
  await request('PATCH','bookings/1/reschedule',409,{startTime:'15:00',endTime:'16:00'})
  assert.deepEqual(await history(),before)
  await page.getByRole('button',{name:'Lịch sử'}).first().click()
  await dialog.getByText(booking.title).waitFor()
  await shot('lich-su')
  writeFileSync('docs/ket-qua.json',JSON.stringify(log,null,2)+'\n')
} finally {
  await browser?.close()
  await vite?.close()
  server.close()
}
