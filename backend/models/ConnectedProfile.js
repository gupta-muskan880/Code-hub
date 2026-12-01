'use strict';

const mongoose = require('mongoose');

const PLATFORM_ENUM = ['github', 'codeforces', 'leetcode', 'gfg', 'hackerrank', 'codechef'];

const connectedProfileSchema = new mongoose.Schema({
  userId:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  platform:     { type: String, enum: PLATFORM_ENUM, required: true },
  username:     { type: String, required: true, trim: true, maxlength: 100 },
  profileUrl:   { type: String },
  isPublic:     { type: Boolean, default: true },
  syncEnabled:  { type: Boolean, default: true },
  lastSyncedAt: { type: Date },
}, { timestamps: true });

connectedProfileSchema.index({ userId: 1, platform: 1 }, { unique: true });

module.exports = mongoose.model('ConnectedProfile', connectedProfileSchema);
