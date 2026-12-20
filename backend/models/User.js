const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  emailVerified: { type: Boolean, default: false },
  oauthProviders: [{
    provider: { type: String, enum: ['google', 'github'] },
    providerId: { type: String },
    linkedAt: { type: Date, default: Date.now },
  }],
  lastLoginAt: { type: Date, default: null },
  passwordChangedAt: { type: Date, default: null },
  notificationPrefs: {
    revisionReminders: { type: Boolean, default: true },
    applicationReminders: { type: Boolean, default: true },
    weeklyDigest: { type: Boolean, default: false },
  },
}, { timestamps: true });

// Hash password before saving
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
