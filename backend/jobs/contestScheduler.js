const Contest = require("../models/Contest");
const Notification = require("../models/Notification");

async function tick() {
  try {
    const now = new Date();

    // 1. Activate upcoming contests whose startTime has passed
    const toStart = await Contest.find({ status: "upcoming", startTime: { $lte: now } });
    for (const contest of toStart) {
      contest.status = "live";
      await contest.save();

      const notifications = contest.registrations.map((reg) => ({
        userId: reg.userId,
        type: "contest_started",
        title: `Contest started: ${contest.title}`,
        message: `The contest "${contest.title}" has started! Good luck!`,
        link: `/contests/${contest._id}`,
        read: false,
        createdAt: new Date(),
      }));
      if (notifications.length > 0) {
        await Notification.insertMany(notifications);
      }
    }

    // 2. End live contests whose endTime has passed
    const toEnd = await Contest.find({ status: "live", endTime: { $lte: now } });
    for (const contest of toEnd) {
      // Sort leaderboard and assign ranks
      contest.leaderboard.sort((a, b) =>
        b.totalScore !== a.totalScore ? b.totalScore - a.totalScore : a.totalTime - b.totalTime
      );
      contest.leaderboard.forEach((entry, idx) => {
        entry.rank = idx + 1;
      });
      contest.status = "ended";
      await contest.save();

      const notifications = contest.leaderboard.map((entry) => ({
        userId: entry.userId,
        type: "rank_update",
        title: `Contest ended: ${contest.title}`,
        message: `The contest "${contest.title}" has ended. Your final rank: #${entry.rank} with ${entry.totalScore} points.`,
        link: `/contests/${contest._id}/leaderboard`,
        read: false,
        createdAt: new Date(),
      }));
      if (notifications.length > 0) {
        await Notification.insertMany(notifications);
      }
    }
  } catch (err) {
    console.error("Contest scheduler tick error:", err.message);
  }
}

function start() {
  setInterval(tick, 60000);
}

module.exports = { start };
