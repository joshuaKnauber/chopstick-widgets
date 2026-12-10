// Watch: on each copy, decide whether the clipboard is a short place name or
// address; if so, look up the drive from home. Prints {} otherwise.
ObjC.import('AppKit')

function looksLikePlace(t) {
  if (t.length < 3 || t.length > 80) return false
  if (/[\n\r\t]/.test(t)) return false
  if (/:\/\/|www\.|@|[{}\[\]<>=;$`\\|]/.test(t)) return false
  if (!/[A-Za-zÀ-ž]/.test(t)) return false
  if (t.split(/\s+/).length > 9) return false
  if (!/^[A-ZÀ-Þ0-9]/.test(t)) return false       // names and addresses start capitalised or with a number
  if (/[.!?]$/.test(t) && t.split(/\s+/).length > 4) return false  // a sentence
  return true
}

function run() {
  const pb = $.NSPasteboard.generalPasteboard
  const raw = pb.stringForType($.NSPasteboardTypeString)
  if (!raw || raw.isNil()) return '{}'
  const text = ObjC.unwrap(raw).trim().replace(/\s+/g, ' ')
  if (!looksLikePlace(text)) return '{}'

  // Only fresh copies: remember when this clipboard change was first seen.
  const count = Number(pb.changeCount)
  const seenPath = STORAGE + '/seen.json'
  const seen = readJSON(seenPath) || {}
  const now = Date.now() / 1000
  if (seen.count !== count) { writeJSON(seenPath, { count: count, at: now }); seen.at = now }
  if (now - seen.at > 15) return '{}'

  const out = {
    place: text,
    maps_url: 'https://www.google.com/maps/search/?api=1&query=' + enc(text),
    dir_url: 'https://www.google.com/maps/dir/?api=1&destination=' + enc(text),
    travel: 'Set your home for travel time',
    detail: 'Open Map It and enter your address'
  }

  const home = readJSON(STORAGE + '/home.json')
  if (!home) return JSON.stringify(out)
  out.dir_url += '&origin=' + enc(home.address)

  const cachePath = STORAGE + '/cache.json'
  const cache = readJSON(cachePath) || {}
  const key = home.address + '|' + text
  if (cache[key]) return JSON.stringify(Object.assign(out, cache[key]))

  const hit = geocode(text, home)
  let trip
  if (!hit) {
    trip = { travel: 'Couldn’t place it', detail: 'Google Maps may still find it' }
  } else {
    const r = fetchJSON('https://router.project-osrm.org/route/v1/driving/' +
      home.lon + ',' + home.lat + ';' + hit.lon + ',' + hit.lat + '?overview=false')
    if (!r || !r.routes || !r.routes.length) {
      trip = { travel: 'No route found', detail: hit.display_name.split(',').slice(0, 3).join(',') }
    } else {
      const km = r.routes[0].distance / 1000
      trip = {
        travel: fmtDuration(r.routes[0].duration) + ' drive',
        detail: (km < 10 ? km.toFixed(1) : Math.round(km)) + ' km from home · ' +
          hit.display_name.split(',').slice(0, 2).join(',').trim()
      }
    }
    const keys = Object.keys(cache)
    if (keys.length > 200) delete cache[keys[0]]
    cache[key] = trip
    writeJSON(cachePath, cache)
  }
  return JSON.stringify(Object.assign(out, trip))
}
