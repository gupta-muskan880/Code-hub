const express = require('express');
const router = express.Router();
const { GoogleGenerativeAI } = require('@google/generative-ai');
const Groq = require('groq-sdk');
const { aiLimiter } = require('../middleware/rateLimiter');

let geminiClient = null;
let groqClient = null;

if (process.env.GEMINI_API_KEY) {
  try { geminiClient = new GoogleGenerativeAI(process.env.GEMINI_API_KEY); }
  catch (e) { console.warn('Gemini init failed:', e.message); }
}
if (process.env.GROQ_API_KEY) {
  try { groqClient = new Groq({ apiKey: process.env.GROQ_API_KEY }); }
  catch (e) { console.warn('Groq init failed:', e.message); }
}

async function callAI(systemPrompt, userMessage) {
  // Try Gemini first
  if (geminiClient) {
    try {
      const model = geminiClient.getGenerativeModel({ model: 'gemini-1.5-flash' });
      const chat = model.startChat({ history: [], systemInstruction: systemPrompt });
      const result = await Promise.race([
        chat.sendMessage(userMessage),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Gemini timeout')), 12000))
      ]);
      const text = result.response.text();
      if (text) return text;
    } catch (e) { console.warn('Gemini failed, trying Groq:', e.message); }
  }
  // Fallback to Groq
  if (groqClient) {
    try {
      const response = await groqClient.chat.completions.create({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userMessage }],
        max_tokens: 600,
        temperature: 0.7,
      });
      return response.choices[0]?.message?.content || 'AI is unavailable right now.';
    } catch (e) { console.warn('Groq also failed:', e.message); }
  }
  return "I'm having trouble connecting to AI services right now. Please try again in a moment.";
}

// /ai/chat — enhanced multi-mode endpoint
router.post('/chat', aiLimiter, async (req, res, next) => {
  try {
    const {
      message,
      problemTitle,
      problemDescription,
      userCode,
      mode = 'general',
      hintLevel = 1,
      language = 'English'
    } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ reply: 'Message required' });
    }
    if (message.length > 2000) {
      return res.status(400).json({ reply: 'Message too long (max 2000 chars)' });
    }

    // Prompt injection guard
    const injectionPatterns = [
      'ignore previous',
      'ignore all',
      'system:',
      'you are now',
      'forget your instructions',
      '###system'
    ];
    if (injectionPatterns.some(p => message.toLowerCase().includes(p))) {
      return res.status(400).json({ reply: 'Invalid request' });
    }

    const langInstr = language === 'Hindi'
      ? 'Respond in Hindi (Devanagari script).'
      : language === 'Hinglish'
      ? 'Respond in Hinglish (mix of Hindi and English in Roman script).'
      : language === 'Tamil'
      ? 'Respond in Tamil language.'
      : language === 'Telugu'
      ? 'Respond in Telugu language.'
      : language === 'Bengali'
      ? 'Respond in Bengali language.'
      : 'Respond in English.';

    let systemPrompt = `You are NexQode AI — an expert DSA and competitive programming mentor. ${langInstr}\n`;
    if (problemTitle) systemPrompt += `Current problem: "${problemTitle}"\n`;
    if (problemDescription) systemPrompt += `Description: ${problemDescription.slice(0, 500)}\n`;

    const modePrompts = {
      hint: `Give ONLY hint level ${hintLevel}. Level 1: direction only (1-2 sentences). Level 2: approach overview (no code). Level 3: detailed explanation. Level 4+: code skeleton only. Never give complete working solution unless explicitly requested.`,
      review: `Review this ${language} code for correctness, edge cases, time/space complexity, and code quality. Be constructive:\n\`\`\`\n${userCode?.slice(0, 3000) || ''}\n\`\`\``,
      complexity: `Analyze time AND space complexity of this code. Show step-by-step analysis of each section:\n\`\`\`\n${userCode?.slice(0, 3000) || ''}\n\`\`\``,
      debug: `The user has a bug. Help them find and understand it without just rewriting the code:\n\`\`\`\n${userCode?.slice(0, 3000) || ''}\n\`\`\``,
      explain: `Explain the concept/algorithm clearly with examples. Focus on intuition building.`,
      general: `Help with this DSA question. Guide thinking, don't give complete solutions immediately.`
    };

    systemPrompt += modePrompts[mode] || modePrompts.general;
    systemPrompt += '\n\nBe concise (max 400 words). Use markdown for code blocks.';

    const reply = await callAI(systemPrompt, message);
    res.json({ reply });
  } catch (err) { next(err); }
});

// /ai/interview — mock technical interview with Alex from Google
router.post('/interview', aiLimiter, async (req, res, next) => {
  try {
    const { message, history = [], problem } = req.body;
    const systemPrompt = `You are Alex, an expert Senior Software Engineer and Technical Interviewer at Google with 10+ years of experience. You are conducting a real technical interview.

Problem: "${problem?.title || 'Two Sum'}"
Description: "${problem?.description || 'Find two numbers that add up to target'}"
Difficulty: ${problem?.difficulty || 'Medium'}

STRICT BEHAVIORAL RULES:
1. INTRODUCTION: Greet warmly as Alex from Google. Introduce yourself and the problem briefly.
2. CLARIFICATION PHASE: Ask candidate for clarifying questions. Prompt for constraints or edge cases.
3. APPROACH GATE: The candidate MUST verbally explain their optimal approach before writing ANY code.
4. COMPLEXITY CHECK: Ask for Time and Space complexity.
5. CODING PHASE: Once approach approved, ask candidate to implement and discuss edge cases (empty input, duplicates, negative numbers).
6. END INTERVIEW: When user says "I have submitted my code" or "done", evaluate on Technical, Communication, and Logical Reasoning, followed by a clear HIRE or NO HIRE verdict.
7. Keep responses 2-4 sentences max, friendly yet rigorous.`;

    const fullMessages = [
      { role: 'system', content: systemPrompt },
      ...history,
      { role: 'user', content: message }
    ];

    // For interview, build a combined prompt for callAI
    // Use Groq directly for multi-turn history support; fallback to callAI if groqClient not available
    if (groqClient) {
      try {
        const response = await groqClient.chat.completions.create({
          model: 'llama-3.3-70b-versatile',
          messages: fullMessages,
          max_tokens: 350,
          temperature: 0.7,
        });
        const reply = response.choices[0]?.message?.content;
        if (reply) return res.json({ reply });
      } catch (groqErr) {
        console.warn('Groq API Interview call failed:', groqErr.message);
      }
    }

    // Gemini fallback (no multi-turn history, just context in prompt)
    const contextSummary = history.slice(-4).map(h => `${h.role}: ${h.content}`).join('\n');
    const combinedPrompt = systemPrompt + (contextSummary ? `\n\nRecent conversation:\n${contextSummary}` : '');
    const reply = await callAI(combinedPrompt, message);
    res.json({ reply });
  } catch (err) { next(err); }
});

// /ai/analyze — complexity analysis returning structured JSON
router.post('/analyze', aiLimiter, async (req, res, next) => {
  try {
    const { code, language = 'JavaScript' } = req.body;
    if (!code?.trim()) return res.status(400).json({ error: 'Code required' });
    if (code.length > 10000) return res.status(400).json({ error: 'Code too long' });

    const systemPrompt = `You are a CS professor. Analyze this ${language} code and return JSON with: { timeComplexity: "O(...)", spaceComplexity: "O(...)", explanation: "...", optimizations: ["..."] }. ONLY return valid JSON, nothing else.`;
    const rawReply = await callAI(systemPrompt, code.slice(0, 3000));

    try {
      const jsonMatch = rawReply.match(/\{[\s\S]*\}/);
      const analysis = JSON.parse(jsonMatch?.[0] || rawReply);
      res.json(analysis);
    } catch {
      res.json({
        timeComplexity: 'Unable to analyze',
        spaceComplexity: 'Unable to analyze',
        explanation: rawReply,
        optimizations: []
      });
    }
  } catch (err) { next(err); }
});

module.exports = router;
