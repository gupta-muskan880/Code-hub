const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('./auth');
const { isDBConnected, getFallbackStore, saveFallbackStore } = require('../db');
const { Internship, JobApplication, VALID_APPLICATION_STAGES } = require('../models/PlatformModels');
const { assertDbOrDevFallback, ensureArray, makeFallbackId } = require('../repositories/store');
const { isValidObjectId } = require('../utils/sanitize');

const KNOWN_SKILLS = [
  { skill: 'JavaScript', topic: 'Arrays', link: '/problems?tag=Array' },
  { skill: 'TypeScript', topic: 'Web Fundamentals', link: '/labs' },
  { skill: 'Python', topic: 'Strings', link: '/problems?tag=String' },
  { skill: 'Java', topic: 'OOP', link: '/labs' },
  { skill: 'C++', topic: 'Dynamic Programming', link: '/problems?tag=Dynamic+Programming' },
  { skill: 'SQL', topic: 'SQL Queries', link: '/sql' },
  { skill: 'MongoDB', topic: 'DBMS', link: '/labs' },
  { skill: 'PostgreSQL', topic: 'SQL Joins', link: '/sql' },
  { skill: 'React', topic: 'Web Fundamentals', link: '/labs' },
  { skill: 'Node.js', topic: 'REST APIs', link: '/labs' },
  { skill: 'Express', topic: 'REST APIs', link: '/labs' },
  { skill: 'Docker', topic: 'Cloud and DevOps', link: '/labs' },
  { skill: 'Kubernetes', topic: 'Cloud and DevOps', link: '/labs' },
  { skill: 'AWS', topic: 'Cloud and DevOps', link: '/labs' },
  { skill: 'Git', topic: 'Git and GitHub', link: '/labs' },
  { skill: 'System Design', topic: 'System Design', link: '/system-design' },
  { skill: 'Data Structures', topic: 'DSA Practice', link: '/problems' },
  { skill: 'Algorithms', topic: 'Algorithm Visualizer', link: '/visualize' },
  { skill: 'REST API', topic: 'REST APIs', link: '/labs' },
  { skill: 'GraphQL', topic: 'Web Fundamentals', link: '/labs' },
  { skill: 'Redis', topic: 'Caching', link: '/system-design' },
  { skill: 'Linux', topic: 'Operating Systems', link: '/labs' },
];

const ROLE_SKILL_TARGETS = {
  'Software Engineer': ['Data Structures', 'Algorithms', 'SQL', 'Git', 'System Design', 'JavaScript', 'Python', 'REST API'],
  'Full-Stack Developer': ['JavaScript', 'TypeScript', 'React', 'Node.js', 'Express', 'SQL', 'MongoDB', 'REST API', 'Git', 'Docker'],
  'Backend Developer': ['Node.js', 'Java', 'Python', 'SQL', 'PostgreSQL', 'Redis', 'REST API', 'System Design', 'Docker', 'Git'],
  'Data Analyst': ['SQL', 'Python', 'PostgreSQL', 'Data Structures', 'Git'],
  'DevOps Engineer': ['Docker', 'Kubernetes', 'AWS', 'Linux', 'Git', 'REST API'],
};

function isExpiredDeadline(deadline) {
  if (!deadline) return false;
  const ts = Date.parse(deadline);
  if (Number.isNaN(ts)) return false;
  return ts < Date.now() - 86400000;
}

// ── Curated Official Internships (Admin-managed, NO fabricated listings) ─────
router.get('/internships', async (req, res) => {
  if (!assertDbOrDevFallback(res)) return;
  try {
    const includeExpired = req.query.includeExpired === 'true';
    const search = String(req.query.search || '').trim().toLowerCase();
    const location = String(req.query.location || '').trim().toLowerCase();

    let list = isDBConnected()
      ? await Internship.find({ active: true }).sort({ createdAt: -1 }).limit(200).lean()
      : [...ensureArray(getFallbackStore(), 'internships')];

    if (!includeExpired) {
      list = list.filter((i) => !isExpiredDeadline(i.deadline));
    }
    if (search) {
      list = list.filter(
        (i) =>
          (i.company || '').toLowerCase().includes(search) ||
          (i.role || '').toLowerCase().includes(search)
      );
    }
    if (location) {
      list = list.filter((i) => (i.location || '').toLowerCase().includes(location));
    }

    res.json({
      internships: list,
      note: 'Curated official listings only. Administrators add verified opportunities via POST /api/career/internships.',
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load internships' });
  }
});

router.post('/internships', protect, adminOnly, async (req, res) => {
  if (!assertDbOrDevFallback(res)) return;
  try {
    const { company, role, location, eligibility, stipend, duration, deadline, applyUrl, source } = req.body || {};
    if (!company || !role || !applyUrl || !/^https:\/\//i.test(String(applyUrl))) {
      return res.status(400).json({ error: 'company, role, and an https:// official applyUrl are required' });
    }
    const doc = {
      company: String(company).trim().slice(0, 120),
      role: String(role).trim().slice(0, 120),
      location: String(location || '').trim().slice(0, 120),
      eligibility: String(eligibility || '').trim().slice(0, 200),
      stipend: String(stipend || 'Not specified').trim().slice(0, 80),
      duration: String(duration || '').trim().slice(0, 80),
      deadline: String(deadline || '').trim().slice(0, 40),
      applyUrl: String(applyUrl).trim(),
      source: String(source || 'Official Career Portal').trim().slice(0, 120),
      createdBy: String(req.user.id),
      active: true,
      lastVerifiedAt: new Date(),
    };
    if (isDBConnected()) {
      const created = await Internship.create(doc);
      return res.status(201).json({ internship: created });
    }
    const store = getFallbackStore();
    const list = ensureArray(store, 'internships');
    const item = { _id: makeFallbackId('int'), ...doc, lastVerifiedAt: doc.lastVerifiedAt.toISOString() };
    list.unshift(item);
    saveFallbackStore();
    res.status(201).json({ internship: item });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add internship' });
  }
});

router.delete('/internships/:id', protect, adminOnly, async (req, res) => {
  if (!assertDbOrDevFallback(res)) return;
  try {
    if (isDBConnected()) {
      if (!isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Internship not found' });
      const deleted = await Internship.findByIdAndDelete(req.params.id);
      if (!deleted) return res.status(404).json({ error: 'Internship not found' });
      return res.json({ success: true });
    }
    const store = getFallbackStore();
    const list = ensureArray(store, 'internships');
    const before = list.length;
    store.internships = list.filter((i) => String(i._id) !== String(req.params.id));
    if (store.internships.length === before) return res.status(404).json({ error: 'Internship not found' });
    saveFallbackStore();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to remove internship' });
  }
});

// ── Personal Kanban Application Tracker ──────────────────────────────────────
router.get('/applications', protect, async (req, res) => {
  if (!assertDbOrDevFallback(res)) return;
  try {
    const userId = String(req.user.id);
    const list = isDBConnected()
      ? await JobApplication.find({ userId }).sort({ updatedAt: -1 }).limit(200).lean()
      : ensureArray(getFallbackStore(), 'applications').filter((a) => String(a.userId) === userId);
    res.json({ stages: VALID_APPLICATION_STAGES, applications: list });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load applications' });
  }
});

router.post('/applications', protect, async (req, res) => {
  if (!assertDbOrDevFallback(res)) return;
  try {
    const {
      company,
      role,
      stage = 'Saved',
      deadline = '',
      interviewDate = '',
      reminderNote = '',
      notes = '',
      applyUrl = '',
      internshipId = '',
    } = req.body || {};
    if (!company || !role) return res.status(400).json({ error: 'company and role are required' });
    if (!VALID_APPLICATION_STAGES.includes(stage)) {
      return res.status(400).json({ error: `Invalid stage. Allowed: ${VALID_APPLICATION_STAGES.join(', ')}` });
    }
    const now = new Date();
    const doc = {
      userId: String(req.user.id),
      internshipId: String(internshipId || ''),
      company: String(company).trim().slice(0, 120),
      role: String(role).trim().slice(0, 120),
      stage,
      deadline: String(deadline).slice(0, 40),
      interviewDate: String(interviewDate).slice(0, 40),
      reminderNote: String(reminderNote).slice(0, 300),
      notes: String(notes).slice(0, 2000),
      applyUrl: /^https?:\/\//i.test(String(applyUrl)) ? String(applyUrl).trim() : '',
      history: [{ stage, at: now }],
    };

    if (isDBConnected()) {
      const created = await JobApplication.create(doc);
      return res.status(201).json({ application: created });
    }
    const store = getFallbackStore();
    const list = ensureArray(store, 'applications');
    const appItem = {
      _id: makeFallbackId('app'),
      ...doc,
      history: [{ stage, at: now.toISOString() }],
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    list.unshift(appItem);
    saveFallbackStore();
    res.status(201).json({ application: appItem });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create application' });
  }
});

router.patch('/applications/:id', protect, async (req, res) => {
  if (!assertDbOrDevFallback(res)) return;
  try {
    const userId = String(req.user.id);
    if (req.body?.stage !== undefined && !VALID_APPLICATION_STAGES.includes(req.body.stage)) {
      return res.status(400).json({ error: 'Invalid stage' });
    }
    if (isDBConnected()) {
      if (!isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Application not found' });
      const item = await JobApplication.findOne({ _id: req.params.id, userId });
      if (!item) return res.status(404).json({ error: 'Application not found' });
      if (req.body?.stage !== undefined && item.stage !== req.body.stage) {
        item.stage = req.body.stage;
        item.history.push({ stage: req.body.stage, at: new Date() });
      }
      if (typeof req.body?.notes === 'string') item.notes = req.body.notes.slice(0, 2000);
      if (typeof req.body?.deadline === 'string') item.deadline = req.body.deadline.slice(0, 40);
      if (typeof req.body?.interviewDate === 'string') item.interviewDate = req.body.interviewDate.slice(0, 40);
      if (typeof req.body?.reminderNote === 'string') item.reminderNote = req.body.reminderNote.slice(0, 300);
      await item.save();
      return res.json({ application: item });
    }

    const store = getFallbackStore();
    const item = ensureArray(store, 'applications').find(
      (a) => String(a._id) === String(req.params.id) && String(a.userId) === userId
    );
    if (!item) return res.status(404).json({ error: 'Application not found' });
    if (req.body?.stage !== undefined && item.stage !== req.body.stage) {
      item.stage = req.body.stage;
      item.history = Array.isArray(item.history) ? item.history : [];
      item.history.push({ stage: req.body.stage, at: new Date().toISOString() });
    }
    if (typeof req.body?.notes === 'string') item.notes = req.body.notes.slice(0, 2000);
    if (typeof req.body?.deadline === 'string') item.deadline = req.body.deadline.slice(0, 40);
    if (typeof req.body?.interviewDate === 'string') item.interviewDate = req.body.interviewDate.slice(0, 40);
    if (typeof req.body?.reminderNote === 'string') item.reminderNote = req.body.reminderNote.slice(0, 300);
    item.updatedAt = new Date().toISOString();
    saveFallbackStore();
    res.json({ application: item });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update application' });
  }
});

router.delete('/applications/:id', protect, async (req, res) => {
  if (!assertDbOrDevFallback(res)) return;
  try {
    const userId = String(req.user.id);
    if (isDBConnected()) {
      if (!isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Application not found' });
      const deleted = await JobApplication.findOneAndDelete({ _id: req.params.id, userId });
      if (!deleted) return res.status(404).json({ error: 'Application not found' });
      return res.json({ success: true });
    }
    const store = getFallbackStore();
    const list = ensureArray(store, 'applications');
    const before = list.length;
    store.applications = list.filter(
      (a) => !(String(a._id) === String(req.params.id) && String(a.userId) === userId)
    );
    if (store.applications.length === before) return res.status(404).json({ error: 'Application not found' });
    saveFallbackStore();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete application' });
  }
});

// ── Consent-Gated Deterministic Resume Skill-Gap Analyzer ────────────────────
// Never persists raw resume text; never claims guaranteed ATS scores or hiring probabilities.
router.post('/resume-analyze', protect, (req, res) => {
  const { resumeText, targetRole = 'Software Engineer', consent } = req.body || {};
  if (consent !== true) {
    return res.status(400).json({ error: 'Explicit consent is required before analyzing resume text.' });
  }
  if (typeof resumeText !== 'string' || resumeText.trim().length < 20) {
    return res.status(400).json({ error: 'Please paste at least 20 characters of resume text.' });
  }
  if (resumeText.length > 20000) {
    return res.status(413).json({ error: 'Resume text exceeds 20,000 character limit.' });
  }

  const role = ROLE_SKILL_TARGETS[targetRole] ? targetRole : 'Software Engineer';
  const targetSkills = ROLE_SKILL_TARGETS[role];
  const lower = resumeText.toLowerCase();

  const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const foundSkills = [];
  for (const item of KNOWN_SKILLS) {
    const pattern = new RegExp(`(^|[^a-z0-9+#])${escape(item.skill.toLowerCase())}([^a-z0-9+#]|$)`, 'i');
    if (pattern.test(lower)) foundSkills.push(item.skill);
  }

  const foundSet = new Set(foundSkills);
  const missingTargetSkills = targetSkills
    .filter((s) => !foundSet.has(s))
    .map((skill) => {
      const meta = KNOWN_SKILLS.find((k) => k.skill === skill);
      return { skill, topic: meta?.topic || skill, recommendedLink: meta?.link || '/learning' };
    });

  const matchedTargetCount = targetSkills.length - missingTargetSkills.length;
  const keywordCoveragePercent = Math.round((matchedTargetCount / targetSkills.length) * 100);

  const suggestions = [];
  if (!/\b(built|designed|implemented|optimized|reduced|increased|led|deployed)\b/i.test(lower)) {
    suggestions.push('Use action verbs (built, implemented, optimized, deployed) to highlight concrete engineering outcomes.');
  }
  if (!/\d+\s*(%|ms|s|x|users|requests|mb|gb|k)/i.test(lower)) {
    suggestions.push('Add measurable impact metrics where truthful (latency, throughput, users, or scale).');
  }
  if (!/github\.com|linkedin\.com|portfolio/i.test(lower)) {
    suggestions.push('Include links to your GitHub profile, projects, or NexQode coding profile.');
  }
  if (missingTargetSkills.length > 0) {
    suggestions.push(`Prioritize closing ${missingTargetSkills.length} skill gap(s) for ${role}: ${missingTargetSkills.slice(0, 4).map((m) => m.skill).join(', ')}.`);
  }

  res.json({
    targetRole: role,
    availableRoles: Object.keys(ROLE_SKILL_TARGETS),
    extractedSkills: foundSkills,
    missingSkills: missingTargetSkills,
    keywordCoveragePercent,
    stored: false,
    disclaimer: 'Deterministic keyword-overlap guide only — NOT an ATS score or hiring probability. Resume text is NOT stored on our servers.',
    suggestions,
  });
});

module.exports = router;
