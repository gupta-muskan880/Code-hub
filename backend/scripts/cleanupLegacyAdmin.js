/**
 * Safe cleanup utility for legacy `user_admin_1` account in backend/local_db.json.
 * Default mode is DRY-RUN (makes NO changes).
 * Requires explicit `--confirm` flag to create a timestamped backup and remove `user_admin_1`.
 *
 * Usage:
 *   node backend/scripts/cleanupLegacyAdmin.js            # dry-run inspect
 *   node backend/scripts/cleanupLegacyAdmin.js --confirm  # backup + remove
 */
const fs = require('node:fs');
const path = require('node:path');

const dbPath = process.env.LOCAL_DB_PATH
  ? path.resolve(process.env.LOCAL_DB_PATH)
  : path.join(__dirname, '..', 'local_db.json');

if (!fs.existsSync(dbPath)) {
  console.log('No local_db.json found. Nothing to do.');
  process.exit(0);
}

const data = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
const target = (data.users || []).find((u) => u._id === 'user_admin_1');
if (!target) {
  console.log('Legacy account user_admin_1 is not present.');
  process.exit(0);
}

console.log(`Found legacy account: id=${target._id}, role=${target.role}, username=${target.username}`);
if (!process.argv.includes('--confirm')) {
  console.log('Dry run only. Re-run with --confirm to back up and remove this legacy account.');
  process.exit(0);
}

const backupPath = `${dbPath}.bak.${Date.now()}`;
fs.copyFileSync(dbPath, backupPath);
data.users = (data.users || []).filter((u) => u._id !== 'user_admin_1');
fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
console.log(`Backed up to ${path.basename(backupPath)} and removed user_admin_1.`);
