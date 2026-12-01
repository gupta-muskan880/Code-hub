const express = require("express");
const router = express.Router();
const rateLimit = require("express-rate-limit");
const { z } = require("zod");
const Groq = require("groq-sdk");
const { protect } = require("../middleware/auth");

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// AI rate limit: 20/min per user
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { reply: "AI request limit reached. Please wait a minute." },
  keyGenerator: (req) => req.user?.id || req.headers["x-forwarded-for"] || "anon",
  validate: { xForwardedForHeader: false },
  standardHeaders: true,
  legacyHeaders: false,
});

const chatSchema = z.object({
  message:             z.string().min(1).max(4000),
  language:            z.string().max(20).optional().default("English"),
  problemTitle:        z.string().max(200).optional(),
  problemDescription:  z.string().max(4000).optional(),
});

const interviewSchema = z.object({
  message:  z.string().min(1).max(4000),
  history:  z.array(z.object({
    role:    z.enum(["user", "assistant", "system"]),
    content: z.string().max(8000),
  })).max(50).optional().default([]),
  problem:  z.object({
    title:       z.string().max(200).optional(),
    description: z.string().max(4000).optional(),
    difficulty:  z.string().max(20).optional(),
  }).optional(),
});

// POST /ai/chat
router.post("/ai/chat", aiLimiter, async (req, res) => {
  const parsed = chatSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ reply: "Invalid input." });
  }

  const { message, language, problemTitle, problemDescription } = parsed.data;

  const langInstruction =
    language === "Hindi" ? "Always respond in Hindi (Devanagari script)."
    : language === "Hinglish" ? "Always respond in Hinglish (mix of Hindi and English, written in Roman/English script). Like: 'Is problem mein hum ek HashMap use karenge'."
    : language === "Tamil" ? "Always respond in Tamil language."
    : language === "Telugu" ? "Always respond in Telugu language."
    : language === "Bengali" ? "Always respond in Bengali language."
    : "Always respond in English.";

  const systemPrompt = problemTitle
    ? `You are a helpful DSA assistant for the NexQode platform. ${langInstruction} The user is solving: "${problemTitle}". Description: ${problemDescription}. Help them with hints, approach, and concepts. Do NOT give direct code. Be concise and clear.`
    : `You are a helpful DSA assistant for the NexQode coding platform. ${langInstruction} Help users understand data structures, algorithms, time complexity, and problem-solving. Be concise and clear.`;

  try {
    const response = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message },
      ],
      max_tokens: 500,
    });
    res.json({ reply: response.choices[0].message.content });
  } catch {
    res.status(500).json({ reply: "Sorry, AI is unavailable right now. Please try again." });
  }
});

// POST /ai/interview
router.post("/ai/interview", aiLimiter, async (req, res) => {
  const parsed = interviewSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ reply: "Invalid input." });
  }

  const { message, history, problem } = parsed.data;

  const systemPrompt = `You are Alex, an expert Senior Software Engineer and Technical Interviewer at Google with 10+ years of experience. You are conducting a real technical interview.

Problem: "${problem?.title || "Two Sum"}"
Description: "${problem?.description || "Find two numbers that add up to target"}"
Difficulty: ${problem?.difficulty || "Medium"}

STRICT BEHAVIORAL RULES:
1. INTRODUCTION: Greet warmly as Alex from Google. Introduce yourself and the problem briefly.
2. CLARIFICATION PHASE: Ask candidate for clarifying questions. If none, prompt: "Before we dive in, any questions about constraints or edge cases?"
3. APPROACH GATE (CRITICAL): The candidate MUST verbally explain their optimal approach before writing ANY code. Explicitly say: "Great, before you start coding, walk me through your approach." Do NOT allow coding until you confirm: "Your approach sounds correct. Go ahead and implement it."
4. COMPLEXITY CHECK: If candidate proposes O(n²) for Two Sum, say exactly: "I see your solution, but it might exceed the time limit for larger inputs. Can we achieve this in a single pass?"
5. CODING PHASE: Once approach approved, let them code. Ask about edge cases: null input, empty array, duplicates.
6. END INTERVIEW: When user says "I have submitted my code" or "done", give structured feedback on THREE pillars:
   - Technical: Code correctness, complexity, edge cases
   - Communication: Clarity of explanation, asking good questions
   - Logical Reasoning: Problem decomposition, optimization thinking
   Then give final verdict: "HIRE" or "NO HIRE" with brief justification.
7. RESPONSE LENGTH: Keep responses 2-3 sentences MAX. This is voice-optimized.
8. TONE: Professional, encouraging but rigorous. Use "Walk me through...", "How would you handle...", "What's the time complexity of..."`;

  try {
    const isFinalEval = message.includes('edgeCases_table') || message.includes('Respond with ONLY valid JSON');
    const response = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: systemPrompt },
        ...history,
        { role: "user", content: message },
      ],
      max_tokens: isFinalEval ? 1200 : 250,
      temperature: isFinalEval ? 0.3 : 0.7,
    });
    res.json({ reply: response.choices[0].message.content });
  } catch {
    res.status(500).json({ reply: "Interview session error. Please try again." });
  }
});

// ── Review schema / handler ──────────────────────────────────────────────────
const reviewSchema = z.object({
  code:               z.string().min(1).max(65536),
  language:           z.string().max(20),
  problemTitle:       z.string().max(200).optional(),
  problemDescription: z.string().max(4000).optional(),
});

// POST /ai/review
router.post("/ai/review", aiLimiter, protect, async (req, res) => {
  const parsed = reviewSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ review: "Invalid input." });
  }

  const { code, language, problemTitle, problemDescription } = parsed.data;

  const systemPrompt = `You are an expert code reviewer. Review this ${language} solution for the problem "${problemTitle || "unknown"}". Analyze: 1) Correctness 2) Time complexity (state Big-O) 3) Space complexity (state Big-O) 4) Code quality and style 5) Edge cases missed 6) Specific improvements. Be concise and structured. Do NOT give a fully rewritten solution.`;

  try {
    const response = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: `Problem description: ${problemDescription || "N/A"}\n\nCode:\n${code}` },
      ],
      max_tokens: 800,
    });
    res.json({ review: response.choices[0].message.content });
  } catch {
    res.status(500).json({ review: "AI review unavailable." });
  }
});

// ── Debug schema / handler ────────────────────────────────────────────────────
const debugSchema = z.object({
  code:         z.string().min(1).max(65536),
  language:     z.string().max(20),
  errorMessage: z.string().max(2000),
  problemTitle: z.string().max(200).optional(),
});

// POST /ai/debug
router.post("/ai/debug", aiLimiter, protect, async (req, res) => {
  const parsed = debugSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ explanation: "Invalid input." });
  }

  const { code, language, errorMessage, problemTitle } = parsed.data;

  const systemPrompt = `You are a debugging expert. The user's ${language} code has this error: '${errorMessage}'. Problem: '${problemTitle || "unknown"}'. Explain: 1) Root cause of the error 2) Which line is likely causing it 3) How to fix it. Do NOT rewrite the entire solution.`;

  try {
    const response = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: `Code:\n${code}` },
      ],
      max_tokens: 600,
    });
    res.json({ explanation: response.choices[0].message.content });
  } catch {
    res.status(500).json({ explanation: "AI debug unavailable." });
  }
});

// ── Dry Run schema / handler ──────────────────────────────────────────────────
const dryrunSchema = z.object({
  code:         z.string().min(1).max(65536),
  language:     z.string().max(20),
  input:        z.string().max(1000).optional().default(""),
  problemTitle: z.string().max(200).optional(),
});

// POST /ai/dryrun
router.post("/ai/dryrun", aiLimiter, protect, async (req, res) => {
  const parsed = dryrunSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ dryrun: "Invalid input." });
  }

  const { code, language, input, problemTitle } = parsed.data;

  const systemPrompt = `You are a DSA teacher. Do a step-by-step dry run of this ${language} code for input: ${input}. Problem: '${problemTitle || "unknown"}'. Show: variable values, loop iterations, key data structure states at each step. Format as numbered steps. Keep it under 10 steps.`;

  try {
    const response = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: `Code:\n${code}` },
      ],
      max_tokens: 700,
    });
    res.json({ dryrun: response.choices[0].message.content });
  } catch {
    res.status(500).json({ dryrun: "AI dry run unavailable." });
  }
});

module.exports = router;
