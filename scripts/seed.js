// Loads /data into MongoDB. Safe to run any number of times. Every document is
// replaced whole on a stable key (sourceFile + recordId for datapoints, key for
// sources), so a second run never duplicates and a field removed from /data is
// removed from the database too. Datapoints and sources that are no longer in
// /data are deleted, so the database matches the files exactly. Only these two
// collections are touched; submissions are never read or changed.
//
// Run with: corepack pnpm seed   (reads MONGODB_URI from .env)
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { getDb, closeClient } from '../lib/mongodb.js';
import { ensureSchema } from '../lib/schema.js';
import { buildDatapoints, buildSources, pagesBySource, readDataDir } from '../lib/seed-data.js';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));

export async function seed(db, { log = console.log } = {}) {
  await ensureSchema(db);

  const files = readDataDir(root);
  const get = (name) => files.find(([f]) => f === name)?.[1];
  const now = new Date();

  const datapoints = buildDatapoints(files);
  const dp = await replaceAll(db.collection('datapoints'), datapoints, (d) => ({ sourceFile: d.sourceFile, recordId: d.recordId }), now);
  const keep = new Set(datapoints.map((d) => `${d.sourceFile}|${d.recordId}`));
  const staleDp = (await db.collection('datapoints').find({}, { projection: { sourceFile: 1, recordId: 1 } }).toArray())
    .filter((d) => !keep.has(`${d.sourceFile}|${d.recordId}`)).map((d) => d._id);
  const dpRemoved = staleDp.length ? (await db.collection('datapoints').deleteMany({ _id: { $in: staleDp } })).deletedCount : 0;

  const sources = buildSources(get('bibliography.json'), pagesBySource(root, files), get('readings.json'));
  const src = await replaceAll(db.collection('sources'), sources, (d) => ({ key: d.key }), now);
  const srcRemoved = (await db.collection('sources').deleteMany({ key: { $nin: sources.map((d) => d.key) } })).deletedCount;

  const summary = {
    datapoints: { inFiles: datapoints.length, inserted: dp.upsertedCount, updated: dp.modifiedCount, removed: dpRemoved },
    sources: { inFiles: sources.length, inserted: src.upsertedCount, updated: src.modifiedCount, removed: srcRemoved },
  };
  log(JSON.stringify(summary, null, 2));
  return summary;
}

// Replace each document whole, keeping the createdAt of one that already exists.
async function replaceAll(collection, docs, filterOf, now) {
  const existing = new Map((await collection.find({}, { projection: { createdAt: 1, sourceFile: 1, recordId: 1, key: 1 } }).toArray())
    .map((d) => [JSON.stringify(filterOf(d)), d.createdAt]));
  return collection.bulkWrite(
    docs.map((doc) => ({
      replaceOne: {
        filter: filterOf(doc),
        replacement: { ...doc, seededAt: now, createdAt: existing.get(JSON.stringify(filterOf(doc))) ?? now },
        upsert: true,
      },
    })),
    { ordered: false }
  );
}

// Run directly (not when imported by tests).
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    await seed(await getDb());
  } catch (err) {
    console.error(`Seed failed: ${err.message}`);
    process.exitCode = 1;
  } finally {
    await closeClient();
  }
}
