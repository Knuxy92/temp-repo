import { readFile } from 'node:fs/promises'
import path from 'node:path'
import type { DatasetMeta } from '../../src/lib/schema.js'
import { dataDir } from './db.js'

export async function readMeta(): Promise<DatasetMeta | null> {
  try {
    return JSON.parse(await readFile(path.join(dataDir(), 'meta.json'), 'utf8')) as DatasetMeta
  } catch {
    return null
  }
}
