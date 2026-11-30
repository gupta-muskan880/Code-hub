const express = require("express");
const router = express.Router();
const { z } = require("zod");
const Message = require("../models/Message");
const { protect } = require("../middleware/auth");

const messageSchema = z.object({
  problemId: z.string().min(1),
  text:      z.string().min(1).max(2000),
});

// GET /api/message/:problemId — public read
router.get("/:problemId", async (req, res) => {
  try {
    const messages = await Message.find({ problemId: req.params.problemId })
      .sort({ createdAt: 1 });
    res.json(messages);
  } catch {
    res.status(500).json({ message: "Failed to fetch messages" });
  }
});

// POST /api/message — requires auth (was unauthenticated — SECURITY FIX)
router.post("/", protect, async (req, res) => {
  const parsed = messageSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Invalid input", details: parsed.error.flatten() });
  }
  try {
    const { problemId, text } = parsed.data;
    // Username comes from verified JWT, not request body (prevents spoofing)
    const message = await Message.create({
      userId:    req.user.id,
      username:  req.user.username,
      problemId,
      text,
    });
    res.status(201).json(message);
  } catch {
    res.status(500).json({ message: "Failed to send message" });
  }
});

// DELETE /api/message/:messageId — requires auth + ownership (SECURITY FIX)
router.delete("/:messageId", protect, async (req, res) => {
  try {
    const message = await Message.findById(req.params.messageId);
    if (!message) return res.status(404).json({ message: "Message not found" });
    // Only owner or admin can delete
    if (message.userId !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to delete this message" });
    }
    await Message.findByIdAndDelete(req.params.messageId);
    res.json({ success: true });
  } catch {
    res.status(500).json({ message: "Failed to delete message" });
  }
});

module.exports = router;
