import { execSync } from 'node:child_process'
import process from 'node:process'

if (process.platform === 'win32') {
  try {
    execSync('chcp 65001', { stdio: 'ignore' })
  }
  catch {}
}
