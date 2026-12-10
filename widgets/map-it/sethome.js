// Geocode the address in CHOPSTICK_HOME_INPUT and save it as home.
function run() {
  const address = env('CHOPSTICK_HOME_INPUT').trim()
  if (!address) { console.log('No address given'); $.exit(1) }
  const hit = geocode(address, null)
  if (!hit) { console.log('Couldn’t find “' + address + '”'); $.exit(1) }
  writeJSON(STORAGE + '/home.json', { address: address, lat: Number(hit.lat), lon: Number(hit.lon) })
  writeJSON(STORAGE + '/cache.json', {})
  return JSON.stringify({ address: address, found: hit.display_name.split(',').slice(0, 3).join(',') })
}
