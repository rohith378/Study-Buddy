// First-run helper. Existing settings are always preserved.
const fs = require('node:fs')
const path = require('node:path')
const { randomBytes } = require('node:crypto')
const { execSync } = require('node:child_process')
for (const name of ['backend', 'frontend']) {
  const cwd = path.join(__dirname, name)
  const env = path.join(cwd, '.env')
  if (!fs.existsSync(env)) {
    let contents = fs.readFileSync(env + '.example', 'utf8')
    if (name === 'backend')
      contents = contents.replace('JWT_SECRET=', 'JWT_SECRET=' + randomBytes(48).toString('hex'))
    fs.writeFileSync(env, contents, { flag: 'wx', mode: 0o600 })
    console.log('Created ' + name + '/.env')
  }
  execSync('npm ci', { cwd, stdio: 'inherit' })
}
console.log('Dependencies installed. Review backend/.env, then follow README.md to start both services.')
