/**
 * Safe administrator bootstrap script.
 * Requires explicit env vars — NEVER uses hardcoded/default passwords.
 *
 * Usage:
 *   BOOTSTRAP_ADMIN_EMAIL=admin@example.com \
 *   BOOTSTRAP_ADMIN_USERNAME=SiteAdmin \
 *   BOOTSTRAP_ADMIN_PASSWORD='StrongPassword123!' \
 *   node backend/scripts/bootstrapAdmin.js
 */
require('dotenv').config({ path: require('node:path').join(__dirname, '..', '.env') });
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../models/User');

async function main() {
  const email = (process.env.BOOTSTRAP_ADMIN_EMAIL || '').trim().toLowerCase();
  const username = (process.env.BOOTSTRAP_ADMIN_USERNAME || 'NexQodeAdmin').trim();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD || '';

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('BOOTSTRAP_ADMIN_EMAIL must be set to a valid email address.');
  }
  if (password.length < 12 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    throw new Error('BOOTSTRAP_ADMIN_PASSWORD must be at least 12 characters with letters and numbers.');
  }
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required to bootstrap an administrator account in MongoDB.');
  }

  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000 });
  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role === 'admin') {
      console.log(`Admin account already exists for ${email}. No changes made.`);
    } else {
      existing.role = 'admin';
      await existing.save();
      console.log(`Promoted existing account ${email} to admin.`);
    }
  } else {
    const user = new User({ username, email, password, role: 'admin' });
    await user.save();
    console.log(`Created admin account for ${email}.`);
  }
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('Bootstrap admin failed:', err.message);
  process.exit(1);
});
