const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('./auth');
const { getFallbackStore, saveFallbackStore, isDBConnected } = require('../db');

const VALID_STAGES = ['Saved', 'Applied', 'Assessment', 'Shortlisted', 'Interview', 'Offer', 'Rejected', 'Withdrawn'];

// ── Curated Official Internships (Admin-managed, NO fabricated listings) ─────
router.get('/internships', (req, res) => {
  const store = getFallbackStore();
  res.json({
    internships: store.internships || [],
    note: 'Curated official listings only. Administrators add verified opportunities via POST /api/career/internships.',
  });
});

router.post('/internships', protect, adminOnly, (req, res) => {
  const { company, role, location, eligibility, stipend, duration, deadline, applyUrl, source } = req.body || {};
  if (!company || !role || !applyUrl || !/^https:\/\//i.test(String(applyUrl))) {
    return res.status(400).json({ error: 'company, role, and an https:// official applyUrl are required' });
  }
  const store = getFallbackStore();
  if (!Array.isArray(store.internships)) store.internships = [];
  const item = {
    _id: 'int_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    company: String(company).trim().slice(0, 120),
    role: String(role).trim().slice(0, 120),
    location: String(location || '').trim().slice(0, 120),
    eligibility: String(eligibility || '').trim().slice(0, 200),
    stipend: String(stipend || 'Not specified').trim().slice(0, 80),
    duration: String(duration || '').trim().slice(0, 80),
    deadline: String(deadline || '').trim().slice(0, 40),
    applyUrl: String(applyUrl).trim(),
    source: String(source || 'Official Career Portal').trim().slice(0, 120),
    lastVerifiedAt: new Date().toISOString(),
  };
  store.internships.unshift(item);
  if (!isDBConnected()) saveFallbackStore();
  res.status(201).json({ internship: item });
});

// ── Personal Kanban Application Tracker ──────────────────────────────────────
router.get('/applications', protect, (req, res) => {
  const store = getFallbackStore();
  const list = (store.applications || []).filter((a) => String(a.userId) === String(req.user.id));
  res.json({ stages: VALID_STAGES, applications: list });
});

router.post('/applications', protect, (req, res) => {
  const { company, role, stage = 'Saved', deadline = '', notes = '', applyUrl = '' } = req.body || {};
  if (!company || !role) return res.status(400).json({ error: 'company and role are required' });
  if (!VALID_STAGES.includes(stage)) return res.status(400).json({ error: `Invalid stage. Allowed: ${VALID_STAGES.join(', ')}` });
  const now = new Date().toISOString();
  const appItem = {
    _id: 'app_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    userId: String(req.user.id),
    company: String(company).trim().slice(0, 120),
    role: String(role).trim().slice(0, 120),
    stage,
    deadline: String(deadline).slice(0, 40),
    notes: String(notes).slice(0, 2000),
    applyUrl: /^https?:\/\//i.test(String(applyUrl)) ? String(applyUrl).trim() : '',
    history: [{ stage, at: now }],
    createdAt: now,
    updatedAt: now,
  };
  const store = getFallbackStore();
  if (!Array.isArray(store.applications)) store.applications = [];
  store.applications.unshift(appItem);
  if (!isDBConnected()) saveFallbackStore();
  res.status(201).json({ application: appItem });
});

router.patch('/applications/:id', protect, (req, res) => {
  const store = getFallbackStore();
  const item = (store.applications || []).find(
    (a) => String(a._id) === String(req.params.id) && String(a.userId) === String(req.user.id)
  );
  if (!item) return res.status(404).json({ error: 'Application not found' });
  if (req.body?.stage !== undefined) {
    if (!VALID_STAGES.includes(req.body.stage)) return res.status(400).json({ error: 'Invalid stage' });
    if (item.stage !== req.body.stage) {
      item.stage = req.body.stage;
      item.history = Array.isArray(item.history) ? item.history : [];
      item.history.push({ stage: req.body.stage, at: new Date().toISOString() });
    }
  }
  if (typeof req.body?.notes === 'string') item.notes = req.body.notes.slice(0, 2000);
  if (typeof req.body?.deadline === 'string') item.deadline = req.body.deadline.slice(0, 40);
  item.updatedAt = new Date().toISOString();
  if (!isDBConnected()) saveFallbackStore();
  res.json({ application: item });
});

router.delete('/applications/:id', protect, (req, res) => {
  const store = getFallbackStore();
  const before = (store.applications || []).length;
  store.applications = (store.applications || []).filter(
    (a) => !(String(a._id) === String(req.params.id) && String(a.userId) === String(req.user.id))
  );
  if (store.applications.length === before) return res.status(404).json({ error: 'Application not found' });
  if (!isDBConnected()) saveFallbackStore();
  res.json({ success: true });
});

module.exports = router;
