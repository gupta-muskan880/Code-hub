/**
 * Seed script: adds/updates a few problems with real test cases
 * for Phase 1 Online Judge verification.
 *
 * Usage: node seedTestCases.js
 * Note: Requires MongoDB to be reachable. If Atlas is unreachable, run a local mongod first.
 */
require("dotenv").config();
const mongoose = require("mongoose");
const Problem = require("./models/Problem");

const problems = [
  {
    title: "Two Sum",
    difficulty: "Easy",
    description: `Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.

You may assume that each input would have exactly one solution, and you may not use the same element twice.

Example 1:
Input: nums = [2,7,11,15], target = 9
Output: [0,1]
Explanation: nums[0] + nums[1] = 2 + 7 = 9

Constraints:
• 2 <= nums.length <= 10^4
• -10^9 <= nums[i] <= 10^9
• Only one valid answer exists.`,
    tags: ["Array", "Hash Table"],
    source: "NexQode",
    timeComplexity: "O(n)",
    spaceComplexity: "O(n)",
    hint: "Use a hash map to store previously seen numbers and their indices. For each number, check if (target - number) exists in the map.",
    approach: "One-pass Hash Map: As we iterate over nums, for each nums[i], compute complement = target - nums[i]. If complement exists in our map, we found the answer. Otherwise, add nums[i] → i to the map.",
    sampleTestCases: [
      { input: "2 7 11 15\n9", expectedOutput: "0 1", explanation: "nums[0] + nums[1] = 2 + 7 = 9" },
      { input: "3 2 4\n6", expectedOutput: "1 2", explanation: "nums[1] + nums[2] = 2 + 4 = 6" },
      { input: "3 3\n6", expectedOutput: "0 1", explanation: "nums[0] + nums[1] = 3 + 3 = 6" },
    ],
    hiddenTestCases: [
      { input: "1 5 3 7 9\n10", expectedOutput: "1 3" },
      { input: "-3 4 3 90\n0", expectedOutput: "0 2" },
      { input: "2 5 6 11\n16", expectedOutput: "1 3" },
    ],
  },
  {
    title: "FizzBuzz",
    difficulty: "Easy",
    description: `Given an integer n, write a program that prints numbers from 1 to n. For multiples of 3 print "Fizz", for multiples of 5 print "Buzz", and for multiples of both 3 and 5 print "FizzBuzz".

Print one result per line.

Example for n=5:
1
2
Fizz
4
Buzz`,
    tags: ["Math", "String", "Simulation"],
    source: "NexQode",
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    hint: "Use the modulo operator (%) to check divisibility. Check 15 (or both 3 and 5) first to handle FizzBuzz cases.",
    approach: "Loop from 1 to n. For each i: if i % 15 == 0 → FizzBuzz, else if i % 3 == 0 → Fizz, else if i % 5 == 0 → Buzz, else → i.",
    sampleTestCases: [
      { input: "5", expectedOutput: "1\n2\nFizz\n4\nBuzz", explanation: "FizzBuzz output for n=5" },
      { input: "3", expectedOutput: "1\n2\nFizz", explanation: "Only 3 is divisible by 3" },
    ],
    hiddenTestCases: [
      { input: "15", expectedOutput: "1\n2\nFizz\n4\nBuzz\nFizz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz" },
      { input: "1", expectedOutput: "1" },
    ],
  },
  {
    title: "Palindrome Check",
    difficulty: "Easy",
    description: `Given a string, determine if it is a palindrome considering only alphanumeric characters and ignoring cases.

A palindrome reads the same backward as forward.

Input: a single string
Output: "true" if palindrome, "false" otherwise

Example 1:
Input: A man a plan a canal Panama
Output: true

Example 2:
Input: race a car
Output: false`,
    tags: ["String", "Two Pointers"],
    source: "NexQode",
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    hint: "Filter non-alphanumeric characters, convert to lowercase, then compare the string with its reverse.",
    approach: "Two pointers from both ends. Skip non-alphanumeric characters. Compare lowercased characters.",
    sampleTestCases: [
      { input: "A man a plan a canal Panama", expectedOutput: "true" },
      { input: "race a car", expectedOutput: "false" },
      { input: "Was it a car or a cat I saw", expectedOutput: "true" },
    ],
    hiddenTestCases: [
      { input: "No lemon no melon", expectedOutput: "true" },
      { input: "hello", expectedOutput: "false" },
      { input: "a", expectedOutput: "true" },
    ],
  },
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB Connected");

    for (const p of problems) {
      const existing = await Problem.findOne({ title: p.title });
      if (existing) {
        await Problem.updateOne({ _id: existing._id }, { $set: p });
        console.log(`Updated: ${p.title}`);
      } else {
        await Problem.create(p);
        console.log(`Created: ${p.title}`);
      }
    }

    console.log("✅ Test cases seeded successfully");
    process.exit(0);
  } catch (err) {
    console.error("Seed failed:", err.message);
    process.exit(1);
  }
}

seed();
