// Watch: the saved home address.
function run() {
  const home = readJSON(STORAGE + '/home.json')
  return JSON.stringify(home ? { address: home.address } : {})
}
