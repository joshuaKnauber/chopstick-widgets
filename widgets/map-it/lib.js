// Shared helpers for Map It (JavaScript for Automation).
ObjC.import('Foundation')
ObjC.import('stdlib')
const app = Application.currentApplication()
app.includeStandardAdditions = true

function env(name) {
  const v = $.NSProcessInfo.processInfo.environment.objectForKey(name)
  return v && !v.isNil() ? ObjC.unwrap(v) : ''
}
const STORAGE = env('CHOPSTICK_STORAGE')
if (!STORAGE) { console.log('CHOPSTICK_STORAGE is not set'); $.exit(1) }

function readJSON(path) {
  const s = $.NSString.stringWithContentsOfFileEncodingError(path, $.NSUTF8StringEncoding, null)
  if (!s || s.isNil()) return null
  try { return JSON.parse(ObjC.unwrap(s)) } catch (e) { return null }
}
function writeJSON(path, obj) {
  $(JSON.stringify(obj)).writeToFileAtomicallyEncodingError(path, true, $.NSUTF8StringEncoding, null)
}
function q(s) { return "'" + String(s).replace(/'/g, "'\\''") + "'" }
function fetchJSON(url) {
  try {
    return JSON.parse(app.doShellScript('curl -fsS -m 4 -A ' + q('MapIt-widget/1.0') + ' ' + q(url)))
  } catch (e) { return null }
}
function enc(s) { return encodeURIComponent(s) }

function geocode(text, home) {
  const base = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=' + enc(text)
  if (home) {
    const d = 0.4
    const box = [home.lon - d, home.lat + d, home.lon + d, home.lat - d].join(',')
    const near = fetchJSON(base + '&bounded=1&viewbox=' + box)
    if (near && near.length) return near[0]
    delay(1.1)  // Nominatim allows one request per second
  }
  const any = fetchJSON(base)
  return any && any.length ? any[0] : null
}

function fmtDuration(sec) {
  const m = Math.max(1, Math.round(sec / 60))
  if (m < 60) return m + ' min'
  return Math.floor(m / 60) + ' h ' + (m % 60 ? (m % 60) + ' min' : '').trim()
}
