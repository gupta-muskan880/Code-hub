require("dotenv").config();
const mongoose = require("mongoose");
const Contest = require("./models/Contest");
const Problem = require("./models/Problem");

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);

  // Compute next Sunday at 10:00 AM IST (04:30 UTC)
  const today = new Date();
  const dayOfWeek = today.getDay(); // 0=Sun, 6=Sat
  const daysUntilSunday = dayOfWeek === 0 ? 7 : 7 - dayOfWeek;
  const nextSunday = new Date(today);
  nextSunday.setDate(today.getDate() + daysUntilSunday);
  nextSunday.setUTCHours(4, 30, 0, 0); // 04:30 UTC = 10:00 IST

  const startTime = nextSunday;
  const endTime = new Date(startTime.getTime() + 90 * 60 * 1000); // +90 minutes

  // Fetch problems
  const [easy, medium1, medium2, hard] = await Promise.all([
    Problem.find({ difficulty: "Easy" }).limit(1),
    Problem.find({ difficulty: "Medium" }).limit(1),
    Problem.find({ difficulty: "Medium" }).skip(1).limit(1),
    Problem.find({ difficulty: "Hard" }).limit(1),
  ]);

  const problemDocs = [easy[0], medium1[0], medium2[0], hard[0]];
  if (problemDocs.some((p) => !p)) {
    console.warn("Warning: could not find enough problems (need 1 Easy, 2 Medium, 1 Hard). Seed aborted.");
    await mongoose.disconnect();
    process.exit(1);
  }

  const points = [100, 200, 200, 300];
  const problems = problemDocs.map((p, i) => ({
    problemId: p._id,
    points: points[i],
    order: i + 1,
  }));

  const contest = new Contest({
    title: "NexQode Weekly Contest #1",
    description: "Weekly coding contest. Solve as many problems as you can in 90 minutes.",
    startTime,
    endTime,
    duration: 90,
    problems,
    status: "upcoming",
  });

  await contest.save();
  console.log(`Seeded contest: "${contest.title}" (Contest #${contest.contestNumber})`);
  console.log(`  Start: ${startTime.toISOString()} | End: ${endTime.toISOString()}`);

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
