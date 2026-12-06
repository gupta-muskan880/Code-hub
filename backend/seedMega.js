/**
 * NexQode Mega Seed — 500+ DSA Problems
 * Topics: Arrays, Strings, Linked List, Stack, Queue, Trees, Graphs,
 *         Dynamic Programming, Greedy, Backtracking, Binary Search,
 *         Heaps, Math, Bit Manipulation, Sliding Window, Two Pointers
 *
 * Run: node seedMega.js
 */

const mongoose = require("mongoose");
require("dotenv").config();
const Problem = require("./models/Problem");

// ─── helpers ──────────────────────────────────────────────────────────────────
const p = (title, difficulty, description, tags, source, tc, sc, hint, approach, samples, hidden) => ({
  title, difficulty, description,
  tags: Array.isArray(tags) ? tags : [tags],
  source: source || "NexQode",
  timeComplexity: tc || "O(n)",
  spaceComplexity: sc || "O(1)",
  hint: (hint && typeof hint === 'string') ? hint : "",
  approach: (approach && typeof approach === 'string') ? approach : "",
  sampleTestCases: (Array.isArray(samples) && samples.length > 0) ? samples : [],
  hiddenTestCases: (Array.isArray(hidden) && hidden.length > 0) ? hidden : [],
});

const s = (input, expectedOutput, explanation = "") => ({ input, expectedOutput, explanation });

// ─── ARRAYS ───────────────────────────────────────────────────────────────────
const ARRAYS = [
  p("Two Sum","Easy","Given an array nums and integer target, return indices of two numbers that add up to target.",["Array","Hash Map"],"LeetCode","O(n)","O(n)","Use a hash map to store seen numbers.","Iterate once, for each num check if target-num is in map.",[s("[2,7,11,15], target=9","[0,1]","nums[0]+nums[1]=9")],[s("[3,2,4], target=6","[1,2]")]),
  p("Best Time to Buy and Sell Stock","Easy","Find the maximum profit by choosing one day to buy and one later day to sell.",["Array","Sliding Window"],"LeetCode","O(n)","O(1)","Track minimum price seen so far.","Single pass, keep min price, compute max profit.",[s("[7,1,5,3,6,4]","5","Buy at 1, sell at 6")],[s("[7,6,4,3,1]","0","No profit possible")]),
  p("Maximum Subarray","Medium","Find the contiguous subarray with the largest sum (Kadane's Algorithm).",["Array","Dynamic Programming"],"LeetCode","O(n)","O(1)","Kadane's: keep running sum, reset when negative.",[],[s("[-2,1,-3,4,-1,2,1,-5,4]","6","[4,-1,2,1]")],[s("[1]","1")]),
  p("Merge Intervals","Medium","Merge all overlapping intervals and return an array of non-overlapping intervals.",["Array","Sorting"],"LeetCode","O(n log n)","O(n)","Sort by start time, then merge overlapping.",[],[s("[[1,3],[2,6],[8,10],[15,18]]","[[1,6],[8,10],[15,18]]")],[s("[[1,4],[4,5]]","[[1,5]]")]),
  p("Product of Array Except Self","Medium","Return array where each element is the product of all elements except itself, without division.",["Array","Prefix Sum"],"LeetCode","O(n)","O(1)","Use prefix and suffix products.",[],[s("[1,2,3,4]","[24,12,8,6]")],[s("[-1,1,0,-3,3]","[0,0,9,0,0]")]),
  p("Maximum Product Subarray","Medium","Find the contiguous subarray with the largest product.",["Array","Dynamic Programming"],"LeetCode","O(n)","O(1)","Track both max and min products (negatives flip).",[],[s("[2,3,-2,4]","6")],[s("[-2,0,-1]","0")]),
  p("Find Minimum in Rotated Sorted Array","Medium","Find the minimum element in a rotated sorted array.",["Array","Binary Search"],"LeetCode","O(log n)","O(1)","Binary search: compare mid with right pointer.",[],[s("[3,4,5,1,2]","1")],[s("[4,5,6,7,0,1,2]","0")]),
  p("Search in Rotated Sorted Array","Medium","Search target in a rotated sorted array, return index or -1.",["Array","Binary Search"],"LeetCode","O(log n)","O(1)","Binary search with rotation pivot detection.",[],[s("[4,5,6,7,0,1,2], target=0","4")],[s("[1], target=0","-1")]),
  p("3Sum","Medium","Find all unique triplets that sum to zero.",["Array","Two Pointers"],"LeetCode","O(n²)","O(n)","Sort array, fix one element, use two pointers.",[],[s("[-1,0,1,2,-1,-4]","[[-1,-1,2],[-1,0,1]]")],[s("[0,1,1]","[]")]),
  p("Container With Most Water","Medium","Find two lines that form a container holding the most water.",["Array","Two Pointers"],"LeetCode","O(n)","O(1)","Two pointers from both ends, move smaller side.",[],[s("[1,8,6,2,5,4,8,3,7]","49")],[s("[1,1]","1")]),
  p("Trapping Rain Water","Hard","Calculate how much rain water can be trapped after raining.",["Array","Two Pointers","Dynamic Programming"],"LeetCode","O(n)","O(1)","Two pointers tracking max left and max right.",[],[s("[0,1,0,2,1,0,1,3,2,1,2,1]","6")],[s("[4,2,0,3,2,5]","9")]),
  p("Rotate Array","Medium","Rotate array to the right by k steps.",["Array"],"LeetCode","O(n)","O(1)","Reverse entire, reverse first k, reverse rest.",[],[s("[1,2,3,4,5,6,7], k=3","[5,6,7,1,2,3,4]")],[s("[-1,-100,3,99], k=2","[3,99,-1,-100]")]),
  p("Find Duplicate Number","Medium","Find the duplicate number in array of n+1 integers from 1 to n.",["Array","Two Pointers"],"LeetCode","O(n)","O(1)","Floyd's cycle detection algorithm.",[],[s("[1,3,4,2,2]","2")],[s("[3,1,3,4,2]","3")]),
  p("Longest Consecutive Sequence","Medium","Find the length of longest consecutive elements sequence.",["Array","Hash Set"],"LeetCode","O(n)","O(n)","Use hash set, only start sequences from their beginning.",[],[s("[100,4,200,1,3,2]","4","1,2,3,4")],[s("[0,3,7,2,5,8,4,6,0,1]","9")]),
  p("Move Zeroes","Easy","Move all zeroes to end while maintaining relative order of non-zero elements.",["Array","Two Pointers"],"LeetCode","O(n)","O(1)","Two pointers: one for position to place non-zero.",[],[s("[0,1,0,3,12]","[1,3,12,0,0]")],[s("[0]","[0]")]),
  p("Missing Number","Easy","Find missing number in array containing n distinct numbers from 0 to n.",["Array","Math"],"LeetCode","O(n)","O(1)","XOR all indices and values, or Gauss formula.",[],[s("[3,0,1]","2")],[s("[9,6,4,2,3,5,7,0,1]","8")]),
  p("Single Number","Easy","Find the element that appears only once in array where every other element appears twice.",["Array","Bit Manipulation"],"LeetCode","O(n)","O(1)","XOR all elements — duplicates cancel out.",[],[s("[4,1,2,1,2]","4")],[s("[2,2,1]","1")]),
  p("Two Sum II - Input Array Is Sorted","Medium","Find indices of two numbers in sorted array that add to target.",["Array","Two Pointers"],"LeetCode","O(n)","O(1)","Two pointers: left and right, move based on sum.",[],[s("[2,7,11,15], target=9","[1,2]")],[s("[2,3,4], target=6","[1,3]")]),
  p("Sort Colors","Medium","Sort array of 0s, 1s, and 2s in-place (Dutch National Flag).",["Array","Two Pointers"],"LeetCode","O(n)","O(1)","Three pointers: low, mid, high.",[],[s("[2,0,2,1,1,0]","[0,0,1,1,2,2]")],[s("[2,0,1]","[0,1,2]")]),
  p("Subarray Sum Equals K","Medium","Count subarrays whose sum equals k.",["Array","Hash Map","Prefix Sum"],"LeetCode","O(n)","O(n)","Prefix sum with hash map counting occurrences.",[],[s("[1,1,1], k=2","2")],[s("[1,2,3], k=3","2")]),
  p("Next Permutation","Medium","Find the next lexicographically greater permutation.",["Array"],"LeetCode","O(n)","O(1)","Find rightmost ascent, swap with next larger, reverse suffix.",[],[s("[1,2,3]","[1,3,2]")],[s("[3,2,1]","[1,2,3]")]),
  p("Spiral Matrix","Medium","Return all elements of matrix in spiral order.",["Array","Matrix"],"LeetCode","O(m*n)","O(1)","Peel layers: top row, right col, bottom row, left col.",[],[s("[[1,2,3],[4,5,6],[7,8,9]]","[1,2,3,6,9,8,7,4,5]")],[]),
  p("Set Matrix Zeroes","Medium","If element is 0, set entire row and column to 0 in-place.",["Array","Matrix"],"LeetCode","O(m*n)","O(1)","Use first row/col as markers.",[],[s("[[1,1,1],[1,0,1],[1,1,1]]","[[1,0,1],[0,0,0],[1,0,1]]")],[]),
  p("Rotate Image","Medium","Rotate n×n matrix 90 degrees clockwise in-place.",["Array","Matrix"],"LeetCode","O(n²)","O(1)","Transpose then reverse each row.",[],[s("[[1,2,3],[4,5,6],[7,8,9]]","[[7,4,1],[8,5,2],[9,6,3]]")],[]),
  p("Majority Element","Easy","Find element that appears more than n/2 times.",["Array"],"LeetCode","O(n)","O(1)","Boyer-Moore voting algorithm.",[],[s("[3,2,3]","3")],[s("[2,2,1,1,1,2,2]","2")]),
  p("Find All Duplicates in Array","Medium","Find all elements that appear twice in an array of n integers from 1 to n.",["Array"],"LeetCode","O(n)","O(1)","Negate visited indices as markers.",[],[s("[4,3,2,7,8,2,3,1]","[2,3]")],[]),
  p("Maximum Points You Can Obtain from Cards","Medium","Choose k cards from either end to maximize sum.",["Array","Sliding Window"],"LeetCode","O(k)","O(1)","Window of size n-k in middle, minimize middle sum.",[],[s("[1,2,3,4,5,6,1], k=3","12")],[]),
  p("Jump Game","Medium","Determine if you can reach the last index from the first.",["Array","Greedy"],"LeetCode","O(n)","O(1)","Track maximum reachable index.",[],[s("[2,3,1,1,4]","true")],[s("[3,2,1,0,4]","false")]),
  p("Jump Game II","Medium","Find minimum number of jumps to reach last index.",["Array","Greedy"],"LeetCode","O(n)","O(1)","BFS-level greedy: track current and next reach.",[],[s("[2,3,1,1,4]","2")],[s("[2,3,0,1,4]","2")]),
  p("Sliding Window Maximum","Hard","Return max of each sliding window of size k.",["Array","Sliding Window","Deque"],"LeetCode","O(n)","O(k)","Use monotonic deque to maintain candidates.",[],[s("[1,3,-1,-3,5,3,6,7], k=3","[3,3,5,5,6,7]")],[]),
];

// ─── STRINGS ──────────────────────────────────────────────────────────────────
const STRINGS = [
  p("Valid Anagram","Easy","Given two strings s and t, return true if t is an anagram of s.",["String","Hash Map"],"LeetCode","O(n)","O(1)","Count character frequencies.",[s("s=anagram, t=nagaram","true")],[s("s=rat, t=car","false")]),
  p("Valid Parentheses","Easy","Determine if input string of brackets is valid.",["String","Stack"],"LeetCode","O(n)","O(n)","Use stack for opening brackets.",[s("()[]{}","true")],[s("([)]","false")]),
  p("Longest Substring Without Repeating Characters","Medium","Find length of longest substring without repeating characters.",["String","Sliding Window","Hash Map"],"LeetCode","O(n)","O(min(m,n))","Sliding window with set tracking chars.",[s("abcabcbb","3")],[s("bbbbb","1")]),
  p("Longest Palindromic Substring","Medium","Find the longest palindromic substring.",["String","Dynamic Programming"],"LeetCode","O(n²)","O(1)","Expand around each center.",[s("babad","bab")],[s("cbbd","bb")]),
  p("Group Anagrams","Medium","Group anagrams together from array of strings.",["String","Hash Map"],"LeetCode","O(n*k log k)","O(n*k)","Sort each word as key.",[s("[eat,tea,tan,ate,nat,bat]","[[eat,tea,ate],[tan,nat],[bat]]")],[]),
  p("Palindrome Check","Easy","Determine if a string is a palindrome considering only alphanumeric characters.",["String","Two Pointers"],"LeetCode","O(n)","O(1)","Two pointers from both ends.",[s("A man, a plan, a canal: Panama","true")],[s("race a car","false")]),
  p("Reverse Words in a String","Medium","Reverse words in a string.",["String"],"LeetCode","O(n)","O(n)","Split by space, reverse list, join.",[s("the sky is blue","blue is sky the")],[s("  hello world  ","world hello")]),
  p("String to Integer (atoi)","Medium","Implement atoi function.",["String"],"LeetCode","O(n)","O(1)","Handle whitespace, sign, digits, overflow.",[s("42","42")],[s("   -42","−42")]),
  p("Count and Say","Medium","Generate nth term of count-and-say sequence.",["String","Recursion"],"LeetCode","O(2^n)","O(2^n)","Simulate: count consecutive same digits.",[s("4","1211")],[s("1","1")]),
  p("Zigzag Conversion","Medium","Convert string to zigzag pattern on given rows, then read line by line.",["String"],"LeetCode","O(n)","O(n)","Track row and direction.",[s("PAYPALISHIRING, numRows=3","PAHNAPLSIIGYIR")],[]),
  p("Minimum Window Substring","Hard","Find minimum window substring containing all characters of t.",["String","Sliding Window","Hash Map"],"LeetCode","O(n+m)","O(m)","Sliding window with two frequency maps.",[s("S=ADOBECODEBANC, T=ABC","BANC")],[s("a, t=a","a")]),
  p("Longest Common Prefix","Easy","Find longest common prefix among array of strings.",["String"],"LeetCode","O(n*m)","O(1)","Compare character by character.",[s("[flower,flow,flight]","fl")],[s("[dog,racecar,car]","")]),
  p("Roman to Integer","Easy","Convert Roman numeral string to integer.",["String","Hash Map"],"LeetCode","O(n)","O(1)","Process right-to-left, subtract if smaller.",[s("III","3")],[s("MCMXCIV","1994")]),
  p("Integer to Roman","Medium","Convert integer to Roman numeral.",["String","Greedy"],"LeetCode","O(1)","O(1)","Greedily subtract largest symbols.",[s("3749","MMMDCCXLIX")],[s("58","LVIII")]),
  p("Word Break","Medium","Determine if string can be segmented into dictionary words.",["String","Dynamic Programming"],"LeetCode","O(n²)","O(n)","DP: dp[i] = can we form s[0..i].",[s("leetcode, [leet,code]","true")],[s("applepenapple, [apple,pen]","true")]),
  p("Word Search","Medium","Find if word exists in 2D grid following adjacent cells.",["String","Backtracking"],"LeetCode","O(m*n*4^L)","O(L)","DFS backtracking.",[s("board=[[A,B,C,E],[S,F,C,S],[A,D,E,E]], word=ABCCED","true")],[]),
  p("Decode Ways","Medium","Count number of ways to decode a digit string.",["String","Dynamic Programming"],"LeetCode","O(n)","O(n)","DP similar to climbing stairs.",[s("12","2")],[s("226","3")]),
  p("Implement strStr()","Easy","Return index of first occurrence of needle in haystack, or -1.",["String","Two Pointers"],"LeetCode","O(n*m)","O(1)","Sliding window or KMP.",[s("haystack=sadbutsad, needle=sad","0")],[s("haystack=leetcode, needle=leeto","-1")]),
  p("Multiply Strings","Medium","Multiply two non-negative integers represented as strings.",["String","Math"],"LeetCode","O(m*n)","O(m+n)","Simulate grade-school multiplication.",[s("num1=2, num2=3","6")],[s("num1=123, num2=456","56088")]),
  p("Largest Number","Medium","Arrange numbers to form the largest number.",["String","Sorting","Greedy"],"LeetCode","O(n log n)","O(n)","Custom comparator: compare ab vs ba.",[s("[10,2]","210")],[s("[3,30,34,5,9]","9534330")]),
];

// ─── LINKED LIST ──────────────────────────────────────────────────────────────
const LINKED_LIST = [
  p("Reverse Linked List","Easy","Reverse a singly linked list.",["Linked List"],"LeetCode","O(n)","O(1)","Iterative: prev, curr, next pointers.",[s("1->2->3->4->5","5->4->3->2->1")],[s("1->2","2->1")]),
  p("Merge Two Sorted Lists","Easy","Merge two sorted linked lists into one sorted list.",["Linked List"],"LeetCode","O(n+m)","O(1)","Use dummy head, compare and link.",[s("1->2->4, 1->3->4","1->1->2->3->4->4")],[s("[], []","[]")]),
  p("Linked List Cycle","Easy","Detect if linked list has a cycle.",["Linked List","Two Pointers"],"LeetCode","O(n)","O(1)","Floyd's cycle detection (slow/fast).",[s("3->2->0->-4 (tail to pos 1)","true")],[s("1->2 (no cycle)","false")]),
  p("Find the Duplicate Number","Medium","Find duplicate using Floyd's cycle detection on array as linked list.",["Linked List","Two Pointers"],"LeetCode","O(n)","O(1)","Treat array as implicit linked list.",[s("[1,3,4,2,2]","2")],[s("[3,1,3,4,2]","3")]),
  p("Remove Nth Node From End","Medium","Remove nth node from end of list in one pass.",["Linked List","Two Pointers"],"LeetCode","O(n)","O(1)","Two pointers n apart.",[s("1->2->3->4->5, n=2","1->2->3->5")],[s("[1], n=1","[]")]),
  p("Reorder List","Medium","Reorder list: L0→Ln→L1→Ln-1→L2→Ln-2…",["Linked List"],"LeetCode","O(n)","O(1)","Find middle, reverse second half, merge.",[s("1->2->3->4","1->4->2->3")],[s("1->2->3->4->5","1->5->2->4->3")]),
  p("LRU Cache","Medium","Implement Least Recently Used cache with O(1) get and put.",["Linked List","Hash Map","Design"],"LeetCode","O(1)","O(capacity)","Doubly linked list + hash map.",[],[]),
  p("Copy List with Random Pointer","Medium","Deep copy a linked list where each node has a random pointer.",["Linked List","Hash Map"],"LeetCode","O(n)","O(n)","Two-pass with hash map, or three-pass in-place.",[],[]),
  p("Merge K Sorted Lists","Hard","Merge k sorted linked lists into one sorted list.",["Linked List","Heap","Divide and Conquer"],"LeetCode","O(n log k)","O(k)","Use min-heap of size k.",[],[]),
  p("Reverse Nodes in k-Group","Hard","Reverse nodes of linked list k at a time.",["Linked List","Recursion"],"LeetCode","O(n)","O(n/k) recursion","Count k nodes, reverse, recurse on rest.",[s("1->2->3->4->5, k=2","2->1->4->3->5")],[s("1->2->3->4->5, k=3","3->2->1->4->5")]),
  p("Sort List","Medium","Sort linked list in O(n log n) time and O(1) space.",["Linked List","Merge Sort"],"LeetCode","O(n log n)","O(1)","Bottom-up merge sort.",[s("4->2->1->3","1->2->3->4")],[]),
  p("Palindrome Linked List","Easy","Check if linked list is a palindrome.",["Linked List","Two Pointers"],"LeetCode","O(n)","O(1)","Find middle, reverse second half, compare.",[s("1->2->2->1","true")],[s("1->2","false")]),
  p("Add Two Numbers","Medium","Add two numbers represented as reversed linked lists.",["Linked List","Math"],"LeetCode","O(max(m,n))","O(max(m,n))","Simulate addition with carry.",[s("2->4->3 + 5->6->4","7->0->8")],[]),
  p("Swap Nodes in Pairs","Medium","Swap every two adjacent nodes in linked list.",["Linked List","Recursion"],"LeetCode","O(n)","O(1)","Iterative or recursive pair swapping.",[s("1->2->3->4","2->1->4->3")],[]),
  p("Rotate List","Medium","Rotate linked list to the right by k places.",["Linked List","Two Pointers"],"LeetCode","O(n)","O(1)","Find new tail at position n-k%n.",[s("1->2->3->4->5, k=2","4->5->1->2->3")],[]),
];

// ─── STACK & QUEUE ────────────────────────────────────────────────────────────
const STACK_QUEUE = [
  p("Min Stack","Easy","Design stack that supports push, pop, top, and retrieve minimum in O(1).",["Stack","Design"],"LeetCode","O(1)","O(n)","Maintain auxiliary min stack.",[],[]),
  p("Evaluate Reverse Polish Notation","Medium","Evaluate the value of an arithmetic expression in RPN.",["Stack"],"LeetCode","O(n)","O(n)","Use stack, apply operators to top two.",[s("[2,1,+,3,*]","9")],[s("[4,13,5,/,+]","6")]),
  p("Daily Temperatures","Medium","Return array where each day shows days until warmer temperature.",["Stack","Monotonic Stack"],"LeetCode","O(n)","O(n)","Monotonic decreasing stack.",[s("[73,74,75,71,69,72,76,73]","[1,1,4,2,1,1,0,0]")],[]),
  p("Largest Rectangle in Histogram","Hard","Find largest rectangle in histogram.",["Stack","Monotonic Stack"],"LeetCode","O(n)","O(n)","Monotonic stack tracking indices.",[s("[2,1,5,6,2,3]","10")],[s("[2,4]","4")]),
  p("Implement Queue using Stacks","Easy","Implement queue using two stacks.",["Stack","Queue","Design"],"LeetCode","O(1) amortized","O(n)","Lazy transfer between stacks.",[],[]),
  p("Implement Stack using Queues","Easy","Implement stack using two queues.",["Stack","Queue","Design"],"LeetCode","O(n)","O(n)","Re-enqueue all but last element.",[],[]),
  p("Next Greater Element I","Easy","For each element in nums1, find next greater in nums2.",["Stack","Hash Map","Monotonic Stack"],"LeetCode","O(n+m)","O(n)","Monotonic stack on nums2, hash map results.",[s("nums1=[4,1,2], nums2=[1,3,4,2]","[-1,3,-1]")],[]),
  p("Next Greater Element II","Medium","Find next greater element for circular array.",["Stack","Monotonic Stack"],"LeetCode","O(n)","O(n)","Traverse array twice with monotonic stack.",[s("[1,2,1]","[2,-1,2]")],[]),
  p("Asteroid Collision","Medium","Simulate asteroid collisions, return surviving asteroids.",["Stack"],"LeetCode","O(n)","O(n)","Stack: positive goes right, negative goes left.",[s("[5,10,-5]","[5,10]")],[s("[8,-8]","[]")]),
  p("Decode String","Medium","Decode encoded string k[encoded_string].",["Stack","Recursion"],"LeetCode","O(n)","O(n)","Stack stores multipliers and partial strings.",[s("3[a]2[bc]","aaabcbc")],[s("3[a2[c]]","accaccacc")]),
  p("Score of Parentheses","Medium","Compute score of balanced parentheses string.",["Stack"],"LeetCode","O(n)","O(n)","Stack accumulates values, () = 1, inner * 2.",[s("(()(()))","6")],[s("()()","2")]),
  p("Remove All Adjacent Duplicates In String","Easy","Remove all adjacent duplicates repeatedly.",["Stack"],"LeetCode","O(n)","O(n)","Stack: pop if top equals current char.",[s("abbaca","ca")],[s("azxxzy","ay")]),
  p("Maximum Frequency Stack","Hard","Design stack-like data structure with popMax of most frequent element.",["Stack","Hash Map","Design"],"LeetCode","O(1)","O(n)","Hash map of freq → stack of elements.",[],[]),
  p("Sliding Window Maximum","Hard","Return max of each window of size k.",["Queue","Deque","Sliding Window"],"LeetCode","O(n)","O(k)","Monotonic deque.",[s("[1,3,-1,-3,5,3,6,7], k=3","[3,3,5,5,6,7]")],[]),
  p("Design Circular Queue","Medium","Design circular queue with enqueue, dequeue, front, rear, isEmpty, isFull.",["Queue","Design"],"LeetCode","O(1)","O(k)","Array with head and tail pointers.",[],[]),
];

// ─── TREES ────────────────────────────────────────────────────────────────────
const TREES = [
  p("Maximum Depth of Binary Tree","Easy","Find maximum depth of binary tree.",["Tree","DFS","BFS"],"LeetCode","O(n)","O(h)","Recursive DFS: 1 + max(left, right).",[s("[3,9,20,null,null,15,7]","3")],[s("[1,null,2]","2")]),
  p("Invert Binary Tree","Easy","Invert a binary tree.",["Tree","DFS","BFS"],"LeetCode","O(n)","O(h)","Swap left and right recursively.",[s("[4,2,7,1,3,6,9]","[4,7,2,9,6,3,1]")],[]),
  p("Same Tree","Easy","Check if two binary trees are the same.",["Tree","DFS"],"LeetCode","O(n)","O(h)","Recursive: compare values and subtrees.",[s("[1,2,3] and [1,2,3]","true")],[s("[1,2] and [1,null,2]","false")]),
  p("Symmetric Tree","Easy","Check if binary tree is a mirror of itself.",["Tree","DFS","BFS"],"LeetCode","O(n)","O(h)","Recursive: compare mirror positions.",[s("[1,2,2,3,4,4,3]","true")],[s("[1,2,2,null,3,null,3]","false")]),
  p("Binary Tree Level Order Traversal","Medium","Return level order traversal as list of lists.",["Tree","BFS"],"LeetCode","O(n)","O(n)","BFS with queue, track level sizes.",[s("[3,9,20,null,null,15,7]","[[3],[9,20],[15,7]]")],[]),
  p("Validate Binary Search Tree","Medium","Validate if tree is valid BST.",["Tree","DFS"],"LeetCode","O(n)","O(h)","Pass min/max bounds recursively.",[s("[2,1,3]","true")],[s("[5,1,4,null,null,3,6]","false")]),
  p("Binary Tree Right Side View","Medium","Return values visible from the right side of tree.",["Tree","BFS","DFS"],"LeetCode","O(n)","O(h)","BFS: last element of each level.",[s("[1,2,3,null,5,null,4]","[1,3,4]")],[]),
  p("Count Good Nodes in Binary Tree","Medium","Count nodes where path from root has no larger value.",["Tree","DFS"],"LeetCode","O(n)","O(h)","DFS passing current max.",[s("[3,1,4,3,null,1,5]","4")],[]),
  p("Lowest Common Ancestor of BST","Medium","Find LCA of two nodes in BST.",["Tree","DFS"],"LeetCode","O(h)","O(1)","Use BST property: compare values.",[s("root=[6,2,8,0,4,7,9], p=2, q=8","6")],[]),
  p("Binary Tree Maximum Path Sum","Hard","Find maximum path sum in binary tree.",["Tree","DFS","Dynamic Programming"],"LeetCode","O(n)","O(h)","DFS returning max single-path, track global max.",[s("[-10,9,20,null,null,15,7]","42")],[s("[1,2,3]","6")]),
  p("Serialize and Deserialize Binary Tree","Hard","Encode binary tree to string and decode back.",["Tree","BFS","DFS","Design"],"LeetCode","O(n)","O(n)","BFS with null markers.",[],[]),
  p("Construct Binary Tree from Preorder and Inorder","Medium","Construct tree from preorder and inorder traversal.",["Tree","Recursion","Hash Map"],"LeetCode","O(n)","O(n)","Root from preorder, split inorder.",[s("preorder=[3,9,20,15,7], inorder=[9,3,15,20,7]","[3,9,20,null,null,15,7]")],[]),
  p("Flatten Binary Tree to Linked List","Medium","Flatten tree to linked list in-place using preorder.",["Tree","DFS","Linked List"],"LeetCode","O(n)","O(1)","Morris traversal or recursion.",[s("[1,2,5,3,4,null,6]","1->2->3->4->5->6")],[]),
  p("Path Sum","Easy","Check if tree has root-to-leaf path summing to targetSum.",["Tree","DFS"],"LeetCode","O(n)","O(h)","DFS subtracting node values.",[s("[5,4,8,11,null,13,4,7,2,null,null,null,1], targetSum=22","true")],[]),
  p("Path Sum II","Medium","Find all root-to-leaf paths summing to targetSum.",["Tree","DFS","Backtracking"],"LeetCode","O(n²)","O(n)","DFS backtracking collecting paths.",[s("[5,4,8,11,null,13,4,7,2,null,null,null,1], targetSum=22","[[5,4,11,2],[5,8,4,5]]")],[]),
  p("Diameter of Binary Tree","Easy","Find length of longest path between any two nodes.",["Tree","DFS"],"LeetCode","O(n)","O(h)","DFS returning height, track max diameter.",[s("[1,2,3,4,5]","3")],[]),
  p("Balanced Binary Tree","Easy","Determine if binary tree is height-balanced.",["Tree","DFS"],"LeetCode","O(n)","O(h)","DFS returning height or -1 if unbalanced.",[s("[3,9,20,null,null,15,7]","true")],[s("[1,2,2,3,3,null,null,4,4]","false")]),
  p("Kth Smallest Element in BST","Medium","Find kth smallest element in BST.",["Tree","DFS","Inorder"],"LeetCode","O(h+k)","O(h)","Inorder traversal (sorted order).",[s("[3,1,4,null,2], k=1","1")],[]),
  p("Binary Search Tree Iterator","Medium","Implement iterator over BST with next() and hasNext().",["Tree","Stack","Design"],"LeetCode","O(1) avg","O(h)","Stack storing leftmost path.",[],[]),
  p("N-ary Tree Level Order Traversal","Medium","Return level order traversal of N-ary tree.",["Tree","BFS"],"LeetCode","O(n)","O(n)","BFS with queue.",[],[]),
  p("Populating Next Right Pointers","Medium","Populate each next pointer to point to its next right node.",["Tree","BFS"],"LeetCode","O(n)","O(1)","Level order using existing next pointers.",[],[]),
  p("House Robber III","Medium","Maximum money from BST-like house arrangement, no two adjacent.",["Tree","Dynamic Programming"],"LeetCode","O(n)","O(h)","DP on tree: rob/skip each node.",[s("[3,2,3,null,3,null,1]","7")],[]),
  p("All Nodes Distance K in Binary Tree","Medium","Find all nodes at distance k from target node.",["Tree","BFS","DFS"],"LeetCode","O(n)","O(n)","DFS to build parent map, BFS from target.",[],[]),
  p("Recover Binary Search Tree","Medium","Recover BST where two nodes are swapped.",["Tree","DFS","Inorder"],"LeetCode","O(n)","O(h)","Inorder traversal finds out-of-order nodes.",[],[]),
  p("Count Complete Tree Nodes","Medium","Count nodes in complete binary tree efficiently.",["Tree","Binary Search"],"LeetCode","O(log² n)","O(log n)","Binary search on last level.",[s("[1,2,3,4,5,6]","6")],[]),
];

// ─── GRAPHS ───────────────────────────────────────────────────────────────────
const GRAPHS = [
  p("Number of Islands","Medium","Count number of islands in 2D binary grid.",["Graph","DFS","BFS","Union Find"],"LeetCode","O(m*n)","O(m*n)","DFS/BFS to sink connected land.",[s("[[1,1,1,1,0],[1,1,0,1,0],[1,1,0,0,0],[0,0,0,0,0]]","1")],[s("[[1,1,0,0,0],[1,1,0,0,0],[0,0,1,0,0],[0,0,0,1,1]]","3")]),
  p("Clone Graph","Medium","Clone a connected undirected graph.",["Graph","DFS","BFS","Hash Map"],"LeetCode","O(V+E)","O(V)","DFS/BFS with hash map of visited nodes.",[],[]),
  p("Course Schedule","Medium","Determine if you can finish all courses (cycle detection).",["Graph","Topological Sort","DFS"],"LeetCode","O(V+E)","O(V+E)","Detect cycle in directed graph.",[s("2, [[1,0]]","true")],[s("2, [[1,0],[0,1]]","false")]),
  p("Course Schedule II","Medium","Find order to take courses (topological sort).",["Graph","Topological Sort","BFS"],"LeetCode","O(V+E)","O(V+E)","Kahn's BFS topological sort.",[s("4, [[1,0],[2,0],[3,1],[3,2]]","[0,1,2,3]")],[]),
  p("Pacific Atlantic Water Flow","Medium","Find cells that can flow to both Pacific and Atlantic oceans.",["Graph","DFS","BFS"],"LeetCode","O(m*n)","O(m*n)","Reverse BFS from both oceans.",[],[]),
  p("Surrounded Regions","Medium","Capture all 'O' regions not connected to border.",["Graph","DFS","BFS","Union Find"],"LeetCode","O(m*n)","O(m*n)","Mark border-connected O's, flip the rest.",[],[]),
  p("Rotting Oranges","Medium","Minimum minutes until all oranges rot via BFS.",["Graph","BFS"],"LeetCode","O(m*n)","O(m*n)","Multi-source BFS from all rotten oranges.",[s("[[2,1,1],[1,1,0],[0,1,1]]","4")],[s("[[0,2]]","0")]),
  p("Word Ladder","Hard","Find minimum transformations from beginWord to endWord.",["Graph","BFS","Hash Set"],"LeetCode","O(m²*n)","O(m²*n)","BFS with wildcard pattern matching.",[s("beginWord=hit, endWord=cog, wordList=[hot,dot,dog,lot,log,cog]","5")],[]),
  p("Alien Dictionary","Hard","Find character order in alien language from sorted words.",["Graph","Topological Sort","DFS"],"LeetCode","O(C)","O(1)","Build graph from adjacent word pairs.",[],[]),
  p("Graph Valid Tree","Medium","Check if graph is a valid tree.",["Graph","Union Find","DFS"],"LeetCode","O(V+E)","O(V)","Tree iff no cycle and connected.",[s("n=5, edges=[[0,1],[0,2],[0,3],[1,4]]","true")],[]),
  p("Accounts Merge","Medium","Merge accounts with common emails.",["Graph","Union Find","DFS"],"LeetCode","O(n*k*log(n*k))","O(n*k)","DFS/Union Find to group connected emails.",[],[]),
  p("Redundant Connection","Medium","Find redundant edge that creates a cycle.",["Graph","Union Find"],"LeetCode","O(n*α(n))","O(n)","Union Find: edge that connects already-connected nodes.",[s("[[1,2],[1,3],[2,3]]","[2,3]")],[]),
  p("Number of Connected Components in Undirected Graph","Medium","Count connected components.",["Graph","Union Find","DFS"],"LeetCode","O(V+E)","O(V)","DFS or Union Find.",[s("n=5, edges=[[0,1],[1,2],[3,4]]","2")],[]),
  p("Minimum Spanning Tree - Kruskal","Medium","Find MST weight using Kruskal's algorithm.",["Graph","Union Find","Greedy"],"NexQode","O(E log E)","O(V)","Sort edges, add if no cycle (Union Find).",[],[]),
  p("Dijkstra's Shortest Path","Medium","Find shortest paths from source using Dijkstra.",["Graph","Heap","Greedy"],"NexQode","O((V+E) log V)","O(V)","Min-heap with distance tracking.",[],[]),
  p("Network Delay Time","Medium","Minimum time for all nodes to receive signal from source.",["Graph","Dijkstra","BFS"],"LeetCode","O((V+E) log V)","O(V+E)","Dijkstra from source, return max distance.",[s("[[2,1,1],[2,3,1],[3,4,1]], n=4, k=2","2")],[]),
  p("Swim in Rising Water","Hard","Minimum time to swim from top-left to bottom-right.",["Graph","Binary Search","Heap"],"LeetCode","O(n² log n)","O(n²)","Binary search on answer + BFS/DFS validation.",[],[]),
  p("Find Eventual Safe States","Medium","Find all safe nodes in directed graph.",["Graph","DFS","Topological Sort"],"LeetCode","O(V+E)","O(V)","Reverse graph topological sort.",[s("[1,2],[0,3],[5],[0],[5],[],[]]","[2,4,5,6]")],[]),
  p("All Paths From Source to Target","Medium","Find all paths from node 0 to node n-1 in DAG.",["Graph","DFS","Backtracking"],"LeetCode","O(2^n * n)","O(2^n * n)","DFS backtracking.",[s("[[1,2],[3],[3],[]]","[[0,1,3],[0,2,3]]")],[]),
  p("Reconstruct Itinerary","Hard","Find valid itinerary from given airline tickets.",["Graph","DFS","Euler Path"],"LeetCode","O(E log E)","O(E)","Hierholzer's algorithm for Euler path.",[s("[JFK,MUC],[MUC,LHR],[SFO,SJC],[LHR,SFO]","[JFK,MUC,LHR,SFO,SJC]")],[]),
];

// ─── DYNAMIC PROGRAMMING ──────────────────────────────────────────────────────
const DP = [
  p("Climbing Stairs","Easy","Count ways to climb n stairs taking 1 or 2 steps at a time.",["Dynamic Programming","Math"],"LeetCode","O(n)","O(1)","dp[i] = dp[i-1] + dp[i-2] (Fibonacci).",[s("2","2")],[s("3","3")]),
  p("House Robber","Medium","Maximum money robbing houses without robbing adjacent ones.",["Dynamic Programming"],"LeetCode","O(n)","O(1)","dp[i] = max(dp[i-1], dp[i-2] + nums[i]).",[s("[1,2,3,1]","4")],[s("[2,7,9,3,1]","12")]),
  p("House Robber II","Medium","Houses in a circle, cannot rob adjacent or first+last.",["Dynamic Programming"],"LeetCode","O(n)","O(1)","Run house robber I twice: skip first or last.",[s("[2,3,2]","3")],[s("[1,2,3,1]","4")]),
  p("Coin Change","Medium","Minimum number of coins to make amount.",["Dynamic Programming"],"LeetCode","O(amount * n)","O(amount)","DP: dp[i] = min coins for amount i.",[s("[1,5,11], amount=15","3")],[s("[2], amount=3","-1")]),
  p("Coin Change II","Medium","Count number of combinations to make amount.",["Dynamic Programming"],"LeetCode","O(amount * n)","O(amount)","DP: dp[i] = ways to make amount i.",[s("[1,2,5], amount=5","4")],[s("[2], amount=3","0")]),
  p("Longest Increasing Subsequence","Medium","Find length of longest strictly increasing subsequence.",["Dynamic Programming","Binary Search"],"LeetCode","O(n log n)","O(n)","Patience sorting / binary search.",[s("[10,9,2,5,3,7,101,18]","4")],[s("[0,1,0,3,2,3]","4")]),
  p("Longest Common Subsequence","Medium","Find length of longest common subsequence of two strings.",["Dynamic Programming","String"],"LeetCode","O(m*n)","O(m*n)","2D DP table.",[s("text1=abcde, text2=ace","3")],[s("text1=abc, text2=abc","3")]),
  p("0/1 Knapsack","Medium","Maximum value with weight capacity (each item used once).",["Dynamic Programming"],"NexQode","O(n*W)","O(n*W)","2D DP: dp[i][w] = max value with i items and capacity w.",[s("weights=[1,2,3], values=[6,10,12], W=5","22")],[]),
  p("Unbounded Knapsack","Medium","Maximum value with weight capacity (items can repeat).",["Dynamic Programming"],"NexQode","O(n*W)","O(W)","1D DP: iterate items for each capacity.",[s("weights=[1,3,4,5], values=[1,4,5,7], W=7","9")],[]),
  p("Edit Distance","Hard","Minimum operations to convert word1 to word2 (insert, delete, replace).",["Dynamic Programming","String"],"LeetCode","O(m*n)","O(m*n)","2D DP with 3 choices per cell.",[s("word1=horse, word2=ros","3")],[s("word1=intention, word2=execution","5")]),
  p("Minimum Path Sum","Medium","Find minimum sum path from top-left to bottom-right in grid.",["Dynamic Programming","Matrix"],"LeetCode","O(m*n)","O(m*n)","DP updating grid in-place.",[s("[[1,3,1],[1,5,1],[4,2,1]]","7")],[]),
  p("Unique Paths","Medium","Count distinct paths from top-left to bottom-right.",["Dynamic Programming","Math"],"LeetCode","O(m*n)","O(m*n)","DP or combinatorics C(m+n-2, m-1).",[s("m=3, n=7","28")],[s("m=3, n=2","3")]),
  p("Unique Paths II","Medium","Count paths with obstacles.",["Dynamic Programming","Matrix"],"LeetCode","O(m*n)","O(m*n)","DP setting obstacle cells to 0.",[s("[[0,0,0],[0,1,0],[0,0,0]]","2")],[]),
  p("Word Break II","Hard","Return all possible sentences from string using dictionary.",["Dynamic Programming","Backtracking","String"],"LeetCode","O(n³)","O(n²)","DP to find valid splits + backtracking.",[s("s=catsanddog, wordDict=[cat,cats,and,sand,dog]","[cats and dog, cat sand dog]")],[]),
  p("Palindrome Partitioning","Medium","Partition string so every substring is a palindrome.",["Dynamic Programming","Backtracking"],"LeetCode","O(n²)","O(n²)","DP palindrome check + backtracking.",[s("aab","[[a,a,b],[aa,b]]")],[]),
  p("Palindrome Partitioning II","Hard","Minimum cuts to partition string into palindromes.",["Dynamic Programming"],"LeetCode","O(n²)","O(n)","DP: minCuts[i] = min cuts for s[0..i].",[s("aab","1")],[]),
  p("Target Sum","Medium","Count ways to assign +/- to reach target.",["Dynamic Programming","DFS"],"LeetCode","O(n * sum)","O(sum)","Subset sum DP or DFS with memo.",[s("[1,1,1,1,1], target=3","5")],[]),
  p("Partition Equal Subset Sum","Medium","Determine if array can be partitioned into two equal-sum subsets.",["Dynamic Programming"],"LeetCode","O(n * sum)","O(sum)","Subset sum DP for sum/2.",[s("[1,5,11,5]","true")],[s("[1,2,3,5]","false")]),
  p("Last Stone Weight II","Hard","Minimize magnitude of last stone after collisions.",["Dynamic Programming"],"LeetCode","O(n * sum)","O(sum)","Subset sum: minimize |subset1 - subset2|.",[s("[2,7,4,1,8,1]","1")],[]),
  p("Count Subsets with Sum K","Medium","Count number of subsets with given sum.",["Dynamic Programming"],"NexQode","O(n * sum)","O(sum)","1D DP similar to coin change II.",[s("[1,1,2,3], K=4","3")],[]),
  p("Matrix Chain Multiplication","Hard","Minimum scalar multiplications to chain matrices.",["Dynamic Programming"],"NexQode","O(n³)","O(n²)","Interval DP.",[s("[40,20,30,10,30]","26000")],[]),
  p("Burst Balloons","Hard","Maximize coins by bursting balloons in optimal order.",["Dynamic Programming"],"LeetCode","O(n³)","O(n²)","Interval DP: last balloon to burst.",[s("[3,1,5,8]","167")],[]),
  p("Strange Printer","Hard","Minimum turns of printer to print a string.",["Dynamic Programming"],"LeetCode","O(n³)","O(n²)","Interval DP.",[s("aaabbb","2")],[s("aba","2")]),
  p("Maximal Square","Medium","Find largest square of 1s in binary matrix.",["Dynamic Programming","Matrix"],"LeetCode","O(m*n)","O(m*n)","dp[i][j] = side of largest square ending here.",[s("[[1,0,1,0,0],[1,0,1,1,1],[1,1,1,1,1],[1,0,0,1,0]]","4")],[]),
  p("Maximal Rectangle","Hard","Find largest rectangle containing only 1s in binary matrix.",["Dynamic Programming","Stack"],"LeetCode","O(m*n)","O(n)","Histogram + largest rectangle in histogram.",[s("[[1,0,1,0,0],[1,0,1,1,1],[1,1,1,1,1],[1,0,0,1,0]]","6")],[]),
  p("Wildcard Matching","Hard","Match string with wildcard pattern (* and ?).",["Dynamic Programming","String"],"LeetCode","O(m*n)","O(m*n)","2D DP.",[s("s=aa, p=*","true")],[s("s=cb, p=?a","false")]),
  p("Regular Expression Matching","Hard","Implement regex matching with . and *.",["Dynamic Programming","String","Recursion"],"LeetCode","O(m*n)","O(m*n)","DP with * handling 0 or more chars.",[s("s=aa, p=a*","true")],[s("s=mississippi, p=mis*is*p*.","false")]),
  p("Interleaving String","Medium","Check if s3 is formed by interleaving s1 and s2.",["Dynamic Programming","String"],"LeetCode","O(m*n)","O(m*n)","2D DP.",[s("s1=aabcc, s2=dbbca, s3=aadbbcbcac","true")],[]),
  p("Distinct Subsequences","Hard","Count distinct subsequences of s equal to t.",["Dynamic Programming","String"],"LeetCode","O(m*n)","O(m*n)","DP: dp[i][j] = ways to form t[0..j] from s[0..i].",[s("s=rabbbit, t=rabbit","3")],[]),
  p("Largest Divisible Subset","Medium","Find largest subset where every pair is divisible.",["Dynamic Programming","Math"],"LeetCode","O(n²)","O(n)","Sort + LIS-style DP.",[s("[1,2,3]","[1,3]")],[s("[1,2,4,8]","[1,2,4,8]")]),
  p("Arithmetic Slices","Medium","Count arithmetic slices (subarrays) in array.",["Dynamic Programming"],"LeetCode","O(n)","O(1)","DP counting consecutive arithmetic differences.",[s("[1,2,3,4]","3")],[s("[1,2,3,8,9,10]","2")]),
  p("Minimum Cost for Tickets","Medium","Minimum cost to cover all travel days.",["Dynamic Programming"],"LeetCode","O(365)","O(365)","DP over days with 1/7/30 day passes.",[s("days=[1,4,6,7,8,20], costs=[2,7,15]","11")],[]),
  p("Perfect Squares","Medium","Minimum number of perfect squares summing to n.",["Dynamic Programming","Math"],"LeetCode","O(n*√n)","O(n)","DP similar to coin change.",[s("12","3","4+4+4")],[s("13","2","4+9")]),
  p("Ugly Number II","Medium","Find nth ugly number (factors only 2,3,5).",["Dynamic Programming","Heap"],"LeetCode","O(n)","O(n)","Three-pointer DP.",[s("10","12")],[]),
  p("Super Ugly Number","Medium","Find nth super ugly number with given prime factors.",["Dynamic Programming","Heap"],"LeetCode","O(n*k)","O(n+k)","Multi-pointer DP.",[s("n=12, primes=[2,7,13,19]","32")],[]),
  p("Integer Break","Medium","Break integer into at least two parts to maximize product.",["Dynamic Programming","Math"],"LeetCode","O(n²)","O(n)","DP or greedy (use 3s).",[s("2","1")],[s("10","36")]),
  p("Count Bits","Easy","Count 1 bits for each number from 0 to n.",["Dynamic Programming","Bit Manipulation"],"LeetCode","O(n)","O(n)","dp[i] = dp[i>>1] + (i&1).",[s("5","[0,1,1,2,1,2]")],[]),
  p("Frog Jump","Hard","Can frog cross river making k±1 jumps?",["Dynamic Programming","Hash Map"],"LeetCode","O(n²)","O(n²)","DP: set of jump sizes per stone.",[],[]),
  p("Freedom Trail","Hard","Minimum steps to spell a key on a circular dial.",["Dynamic Programming","DFS"],"LeetCode","O(m*n²)","O(m*n)","DP with memoization.",[],[]),
  p("Strange Printer II","Hard","Check if target grid can be printed with colored rectangles.",["Dynamic Programming","Graph","Topological Sort"],"LeetCode","O(m*n*c)","O(c²)","Topological sort on color dependencies.",[],[]),
  p("Minimum Insertion Steps to Make String Palindrome","Hard","Minimum insertions to make string a palindrome.",["Dynamic Programming","String"],"LeetCode","O(n²)","O(n²)","LCS of string and its reverse.",[s("zzazz","0")],[s("mbadm","2")]),
  p("Minimum ASCII Delete Sum for Two Strings","Medium","Minimum ASCII sum of deleted characters to make strings equal.",["Dynamic Programming","String"],"LeetCode","O(m*n)","O(m*n)","LCS variant with ASCII weights.",[s("sea, eat","231")],[]),
  p("Buy and Sell Stock with Cooldown","Medium","Maximize profit with cooldown after selling.",["Dynamic Programming"],"LeetCode","O(n)","O(1)","States: held, sold, rest.",[s("[1,2,3,0,2]","3")],[]),
  p("Buy and Sell Stock with Transaction Fee","Medium","Maximize profit with transaction fee.",["Dynamic Programming"],"LeetCode","O(n)","O(1)","States: held and cash.",[s("[1,3,2,8,4,9], fee=2","8")],[]),
  p("Best Time to Buy and Sell Stock III","Hard","At most two transactions, maximize profit.",["Dynamic Programming"],"LeetCode","O(n)","O(1)","Track 4 states: buy1, sell1, buy2, sell2.",[s("[3,3,5,0,0,3,1,4]","6")],[]),
  p("Best Time to Buy and Sell Stock IV","Hard","At most k transactions, maximize profit.",["Dynamic Programming"],"LeetCode","O(n*k)","O(k)","DP with k transactions states.",[s("[2,4,1], k=2","2")],[s("[3,2,6,5,0,3], k=2","7")]),
  p("Minimum Number of Refueling Stops","Hard","Minimum fuel stops to reach target.",["Dynamic Programming","Greedy","Heap"],"LeetCode","O(n log n)","O(n)","Greedy with max-heap or DP.",[s("target=1, startFuel=1, stations=[]","0")],[]),
  p("Stone Game","Medium","First player wins if optimal play in stone piles?",["Dynamic Programming","Math"],"LeetCode","O(n²)","O(n²)","DP or math insight.",[s("[5,3,4,5]","true")],[]),
  p("Stone Game II","Medium","Maximize stones taken with varying M.",["Dynamic Programming"],"LeetCode","O(n²)","O(n²)","DP with suffix sums.",[s("[2,7,9,4,4]","10")],[]),
  p("Stone Game III","Medium","Maximize stones taking 1,2,3 at a time.",["Dynamic Programming"],"LeetCode","O(n)","O(1)","DP from right.",[s("[1,2,3,7]","Bob")],[s("[1,2,3,-9]","Alice")]),
];

// ─── GREEDY ───────────────────────────────────────────────────────────────────
const GREEDY = [
  p("Activity Selection","Easy","Maximum non-overlapping activities.",["Greedy","Sorting"],"NexQode","O(n log n)","O(1)","Sort by end time, greedily pick.",[s("start=[1,3,0,5,8,5], end=[2,4,6,7,9,9]","4")],[]),
  p("Fractional Knapsack","Easy","Maximum value with fractional items allowed.",["Greedy","Sorting"],"NexQode","O(n log n)","O(1)","Sort by value/weight ratio, take greedily.",[s("weights=[10,20,30], values=[60,100,120], W=50","240")],[]),
  p("Gas Station","Medium","Can you complete circuit starting from some station?",["Greedy"],"LeetCode","O(n)","O(1)","Track total and running gas surplus.",[s("gas=[1,2,3,4,5], cost=[3,4,5,1,2]","3")],[s("gas=[2,3,4], cost=[3,4,3]","-1")]),
  p("Jump Game","Medium","Can you reach last index?",["Greedy","Array"],"LeetCode","O(n)","O(1)","Track max reachable index.",[s("[2,3,1,1,4]","true")],[s("[3,2,1,0,4]","false")]),
  p("Task Scheduler","Medium","Minimum CPU intervals to finish tasks with cooldown n.",["Greedy","Heap"],"LeetCode","O(n)","O(1)","Formula or simulation.",[s("tasks=[A,A,A,B,B,B], n=2","8")],[]),
  p("Minimum Number of Arrows to Burst Balloons","Medium","Minimum arrows to burst all balloons.",["Greedy","Sorting"],"LeetCode","O(n log n)","O(1)","Sort by end, greedy arrow placement.",[s("[[10,16],[2,8],[1,6],[7,12]]","2")],[]),
  p("Non-overlapping Intervals","Medium","Minimum intervals to remove to make rest non-overlapping.",["Greedy","Sorting"],"LeetCode","O(n log n)","O(1)","Sort by end, count overlaps.",[s("[[1,2],[2,3],[3,4],[1,3]]","1")],[]),
  p("Merge Intervals","Medium","Merge overlapping intervals.",["Greedy","Sorting","Array"],"LeetCode","O(n log n)","O(n)","Sort by start, merge overlapping.",[s("[[1,3],[2,6],[8,10],[15,18]]","[[1,6],[8,10],[15,18]]")],[]),
  p("Partition Labels","Medium","Partition string so each letter appears in at most one part.",["Greedy","Hash Map"],"LeetCode","O(n)","O(1)","Track last occurrence of each char.",[s("ababcbacadefegdehijhklij","[9,7,8]")],[]),
  p("Hand of Straights","Medium","Can cards be divided into groups of consecutive numbers of size W?",["Greedy","Hash Map","Sorting"],"LeetCode","O(n log n)","O(n)","Sort and greedily form groups.",[s("hand=[1,2,3,6,2,3,4,7,8], groupSize=3","true")],[]),
  p("Minimum Domino Rotations","Medium","Minimum rotations to make all values same in a row.",["Greedy"],"LeetCode","O(n)","O(1)","Check top[0] and bottom[0] as candidates.",[s("tops=[2,1,2,4,2,2], bottoms=[5,2,6,2,3,2]","2")],[]),
  p("Two City Scheduling","Medium","Minimum cost sending n people to city A and n to city B.",["Greedy","Sorting"],"LeetCode","O(n log n)","O(1)","Sort by cost difference, send first n to A.",[s("[[10,20],[30,200],[400,50],[30,20]]","110")],[]),
  p("Largest Perimeter Triangle","Easy","Largest perimeter triangle from given lengths.",["Greedy","Sorting"],"LeetCode","O(n log n)","O(1)","Sort, check consecutive triplets.",[s("[2,1,2]","5")],[s("[1,2,1,10]","0")]),
  p("Lemonade Change","Easy","Can you give correct change to customers?",["Greedy"],"LeetCode","O(n)","O(1)","Track $5 and $10 bills.",[s("[5,5,5,10,20]","true")],[s("[5,5,10,10,20]","false")]),
  p("Queue Reconstruction by Height","Medium","Reconstruct queue based on heights.",["Greedy","Sorting"],"LeetCode","O(n²)","O(n)","Sort by height desc, insert by k position.",[s("[[7,0],[4,4],[7,1],[5,0],[6,1],[5,2]]","[[5,0],[7,0],[5,2],[6,1],[4,4],[7,1]]")],[]),
];

// ─── BACKTRACKING ─────────────────────────────────────────────────────────────
const BACKTRACKING = [
  p("Subsets","Medium","Return all possible subsets of distinct integers.",["Backtracking","Bit Manipulation"],"LeetCode","O(n*2^n)","O(n*2^n)","Backtrack adding/not adding each element.",[s("[1,2,3]","[[],[1],[2],[1,2],[3],[1,3],[2,3],[1,2,3]]")],[]),
  p("Subsets II","Medium","Return all subsets of array that may contain duplicates.",["Backtracking"],"LeetCode","O(n*2^n)","O(n*2^n)","Sort, skip duplicates at same level.",[s("[1,2,2]","[[],[1],[1,2],[1,2,2],[2],[2,2]]")],[]),
  p("Permutations","Medium","Return all permutations of distinct integers.",["Backtracking"],"LeetCode","O(n*n!)","O(n*n!)","Backtrack swapping or using visited set.",[s("[1,2,3]","[[1,2,3],[1,3,2],[2,1,3],[2,3,1],[3,1,2],[3,2,1]]")],[]),
  p("Permutations II","Medium","Return all unique permutations with duplicates.",["Backtracking"],"LeetCode","O(n*n!)","O(n*n!)","Sort, skip same element at same position.",[s("[1,1,2]","[[1,1,2],[1,2,1],[2,1,1]]")],[]),
  p("Combinations","Medium","Return all combinations of k numbers from 1 to n.",["Backtracking"],"LeetCode","O(C(n,k)*k)","O(C(n,k)*k)","Backtrack with start index.",[s("n=4, k=2","[[2,4],[3,4],[2,3],[1,2],[1,3],[1,4]]")],[]),
  p("Combination Sum","Medium","Find all combinations summing to target (unlimited use).",["Backtracking"],"LeetCode","O(n^(t/min))","O(t/min)","Backtrack with current sum and start index.",[s("[2,3,6,7], target=7","[[2,2,3],[7]]")],[]),
  p("Combination Sum II","Medium","Find all unique combinations summing to target (each used once).",["Backtracking"],"LeetCode","O(2^n)","O(n)","Sort, skip duplicates.",[s("[10,1,2,7,6,1,5], target=8","[[1,1,6],[1,2,5],[1,7],[2,6]]")],[]),
  p("Letter Combinations of a Phone Number","Medium","Return all letter combinations from phone digits.",["Backtracking","Hash Map"],"LeetCode","O(4^n)","O(4^n)","Backtrack with digit-to-letters mapping.",[s("23","[ad,ae,af,bd,be,bf,cd,ce,cf]")],[]),
  p("N-Queens","Hard","Place N queens on N×N board with no attacks.",["Backtracking"],"LeetCode","O(n!)","O(n)","Backtrack with column/diagonal sets.",[s("4","[[.Q.., ...Q, Q..., ..Q.],[..Q., Q..., ...Q, .Q..]]")],[]),
  p("N-Queens II","Hard","Count distinct solutions to N-Queens problem.",["Backtracking"],"LeetCode","O(n!)","O(n)","Same as N-Queens, count solutions.",[s("4","2")],[s("1","1")]),
  p("Sudoku Solver","Hard","Solve a Sudoku puzzle.",["Backtracking","Hash Set"],"LeetCode","O(9^m)","O(1)","Backtrack filling empty cells.",[],[]),
  p("Generate Parentheses","Medium","Generate all valid combinations of n pairs of parentheses.",["Backtracking","Recursion"],"LeetCode","O(4^n/n)","O(4^n/n)","Track open and close counts.",[s("3","[((())) ,(()()),(())(),()(()),()()()")],[]),
  p("Word Search","Medium","Find word in 2D grid following adjacent cells.",["Backtracking","DFS"],"LeetCode","O(m*n*4^L)","O(L)","DFS backtracking marking visited.",[s("board=[[A,B,C,E],[S,F,C,S],[A,D,E,E]], word=ABCCED","true")],[]),
  p("Palindrome Partitioning","Medium","Return all palindrome partitionings of string.",["Backtracking","Dynamic Programming"],"LeetCode","O(n*2^n)","O(n²)","Backtrack + palindrome check.",[s("aab","[[a,a,b],[aa,b]]")],[]),
  p("Restore IP Addresses","Medium","Return all valid IP addresses from digit string.",["Backtracking"],"LeetCode","O(1)","O(1)","4 segments, each 0-255.",[s("25525511135","[255.255.11.135, 255.255.111.35]")],[]),
];

// ─── BINARY SEARCH ────────────────────────────────────────────────────────────
const BINARY_SEARCH = [
  p("Binary Search","Easy","Classic binary search on sorted array.",["Binary Search"],"LeetCode","O(log n)","O(1)","Compare mid with target.",[s("[-1,0,3,5,9,12], target=9","4")],[s("[-1,0,3,5,9,12], target=2","-1")]),
  p("Search Insert Position","Easy","Find index to insert target in sorted array.",["Binary Search"],"LeetCode","O(log n)","O(1)","Standard binary search, return left.",[s("[1,3,5,6], target=5","2")],[s("[1,3,5,6], target=2","1")]),
  p("First Bad Version","Easy","Find first bad version with minimal API calls.",["Binary Search"],"LeetCode","O(log n)","O(1)","Binary search on answer.",[s("5, bad=4","4")],[]),
  p("Sqrt(x)","Easy","Compute integer square root of x.",["Binary Search","Math"],"LeetCode","O(log x)","O(1)","Binary search on answer.",[s("4","2")],[s("8","2")]),
  p("Search a 2D Matrix","Medium","Search target in m×n matrix with sorted rows/cols.",["Binary Search","Matrix"],"LeetCode","O(log(m*n))","O(1)","Treat matrix as flat sorted array.",[s("[[1,3,5,7],[10,11,16,20],[23,30,34,60]], target=3","true")],[]),
  p("Search a 2D Matrix II","Medium","Search in matrix where rows and columns are sorted.",["Binary Search","Divide and Conquer"],"LeetCode","O(m+n)","O(1)","Start from top-right corner.",[s("[[1,4,7,11],[2,5,8,12],[3,6,9,16],[10,13,14,17]], target=5","true")],[]),
  p("Find Peak Element","Medium","Find peak element (greater than neighbors).",["Binary Search"],"LeetCode","O(log n)","O(1)","Binary search: go toward larger neighbor.",[s("[1,2,3,1]","2")],[s("[1,2,1,3,5,6,4]","5")]),
  p("Kth Smallest Element in Sorted Matrix","Medium","Find kth smallest element in n×n matrix.",["Binary Search","Heap"],"LeetCode","O(n log(max-min))","O(1)","Binary search on value range + count.",[s("[[1,5,9],[10,11,13],[12,13,15]], k=8","13")],[]),
  p("Median of Two Sorted Arrays","Hard","Find median of two sorted arrays in O(log(m+n)).",["Binary Search","Array"],"LeetCode","O(log(m+n))","O(1)","Binary search on partition.",[s("[1,3], [2]","2.0")],[s("[1,2], [3,4]","2.5")]),
  p("Minimum in Rotated Sorted Array II","Hard","Find minimum in rotated sorted array with duplicates.",["Binary Search"],"LeetCode","O(log n) avg","O(1)","Handle duplicates by shrinking range.",[s("[2,2,2,0,1]","0")],[]),
  p("Count of Smaller Numbers After Self","Hard","For each element, count smaller elements to its right.",["Binary Search","Merge Sort","BIT"],"LeetCode","O(n log n)","O(n)","Merge sort tracking inversions.",[s("[5,2,6,1]","[2,1,1,0]")],[]),
  p("H-Index","Medium","Find H-index from citations array.",["Binary Search","Sorting"],"LeetCode","O(n log n)","O(1)","Sort, binary search or linear scan.",[s("[3,0,6,1,5]","3")],[]),
  p("Koko Eating Bananas","Medium","Minimum eating speed to finish bananas in h hours.",["Binary Search"],"LeetCode","O(n log max)","O(1)","Binary search on speed.",[s("[3,6,7,11], h=8","4")],[]),
  p("Minimum Number of Days to Make m Bouquets","Medium","Minimum days to make m bouquets of k adjacent flowers.",["Binary Search"],"LeetCode","O(n log max)","O(1)","Binary search on days.",[s("[1,10,3,10,2], m=3, k=1","3")],[]),
  p("Find Minimum Time to Finish All Jobs","Hard","Minimum max working time distributing jobs among k workers.",["Binary Search","Backtracking"],"LeetCode","O(k*n*2^n)","O(k+n)","Binary search on time + backtracking verification.",[s("[3,2,3], k=3","3")],[]),
];

// ─── HEAPS & PRIORITY QUEUE ───────────────────────────────────────────────────
const HEAPS = [
  p("Kth Largest Element in Array","Medium","Find kth largest element.",["Heap","Sorting"],"LeetCode","O(n log k)","O(k)","Min-heap of size k.",[s("[3,2,1,5,6,4], k=2","5")],[s("[3,2,3,1,2,4,5,5,6], k=4","4")]),
  p("Top K Frequent Elements","Medium","Return k most frequent elements.",["Heap","Hash Map"],"LeetCode","O(n log k)","O(n)","Hash map + min-heap of size k.",[s("[1,1,1,2,2,3], k=2","[1,2]")],[]),
  p("K Closest Points to Origin","Medium","Find k closest points to origin.",["Heap"],"LeetCode","O(n log k)","O(k)","Max-heap of size k by distance.",[s("[[1,3],[-2,2]], k=1","[[-2,2]]")],[]),
  p("Task Scheduler","Medium","Minimum CPU intervals with cooldown.",["Heap","Greedy"],"LeetCode","O(n log n)","O(n)","Max-heap or formula.",[s("[A,A,A,B,B,B], n=2","8")],[]),
  p("Find Median from Data Stream","Hard","Continuously find median as numbers are added.",["Heap","Design"],"LeetCode","O(log n)","O(n)","Max-heap for lower half, min-heap for upper.",[],[]),
  p("Sliding Window Median","Hard","Find median of each sliding window.",["Heap","Sliding Window"],"LeetCode","O(n log k)","O(k)","Two heaps with lazy deletion.",[s("[1,3,-1,-3,5,3,6,7], k=3","[1,-1,-1,3,5,6]")],[]),
  p("IPO","Hard","Maximize capital with at most k projects.",["Heap","Greedy","Sorting"],"LeetCode","O(n log n)","O(n)","Sort by capital, use max-heap for profits.",[s("k=2, w=0, profits=[1,2,3], capital=[0,1,1]","4")],[]),
  p("Merge K Sorted Lists","Hard","Merge k sorted linked lists.",["Heap","Linked List"],"LeetCode","O(n log k)","O(k)","Min-heap with one element from each list.",[],[]),
  p("Reorganize String","Medium","Rearrange string so no two adjacent chars are same.",["Heap","Greedy"],"LeetCode","O(n log n)","O(1)","Max-heap, alternate most frequent.",[s("aab","aba")],[s("aaab","")]),
  p("Kth Largest Element in Stream","Easy","Find kth largest in stream of numbers.",["Heap","Design"],"LeetCode","O(log k)","O(k)","Min-heap of size k.",[],[]),
  p("Sort Characters By Frequency","Medium","Sort string by character frequency.",["Heap","Hash Map"],"LeetCode","O(n log n)","O(n)","Hash map + max-heap.",[s("tree","eert")],[s("cccaaa","cccaaa")]),
  p("Minimum Cost to Connect Sticks","Medium","Minimum cost to connect sticks.",["Heap","Greedy"],"LeetCode","O(n log n)","O(n)","Min-heap: always combine two smallest.",[s("[2,4,3]","14")],[s("[1,8,3,5]","30")]),
];

// ─── TWO POINTERS / SLIDING WINDOW ────────────────────────────────────────────
const TWO_POINTERS = [
  p("Valid Palindrome II","Easy","Check if string becomes palindrome after removing one char.",["Two Pointers","String"],"LeetCode","O(n)","O(1)","Two pointers, skip one char on mismatch.",[s("aba","true")],[s("abca","true")]),
  p("Minimum Size Subarray Sum","Medium","Minimum length subarray with sum ≥ target.",["Two Pointers","Sliding Window"],"LeetCode","O(n)","O(1)","Sliding window expanding and shrinking.",[s("target=7, [2,3,1,2,4,3]","2")],[]),
  p("Longest Repeating Character Replacement","Medium","Longest substring with at most k replacements to make all same.",["Two Pointers","Sliding Window","Hash Map"],"LeetCode","O(n)","O(1)","Window size - max freq ≤ k.",[s("ABAB, k=2","4")],[s("AABABBA, k=1","4")]),
  p("Permutation in String","Medium","Check if s2 contains permutation of s1.",["Two Pointers","Sliding Window","Hash Map"],"LeetCode","O(n)","O(1)","Fixed-size sliding window with char counts.",[s("s1=ab, s2=eidbaooo","true")],[s("s1=ab, s2=eidboaoo","false")]),
  p("Fruit Into Baskets","Medium","Longest subarray with at most 2 distinct values.",["Two Pointers","Sliding Window","Hash Map"],"LeetCode","O(n)","O(1)","Sliding window with frequency map.",[s("[1,2,1]","3")],[s("[0,1,2,2]","3")]),
  p("Longest Subarray of 1s After Deleting One Element","Medium","Longest subarray of 1s after deleting exactly one element.",["Two Pointers","Sliding Window"],"LeetCode","O(n)","O(1)","Window allowing at most one 0.",[s("[1,1,0,1]","3")],[s("[0,1,1,1,0,1,1,0,1]","5")]),
  p("Max Consecutive Ones III","Medium","Maximum 1s you can get by flipping at most k 0s.",["Two Pointers","Sliding Window"],"LeetCode","O(n)","O(1)","Window counting flipped zeros.",[s("[1,1,1,0,0,0,1,1,1,1,0], k=2","6")],[]),
  p("Count Number of Nice Subarrays","Medium","Subarrays with exactly k odd numbers.",["Two Pointers","Sliding Window","Math"],"LeetCode","O(n)","O(n)","Prefix sum of odd counts.",[s("[1,1,2,1,1], k=3","2")],[]),
  p("Binary Subarrays With Sum","Medium","Count subarrays with given binary sum.",["Two Pointers","Sliding Window","Hash Map"],"LeetCode","O(n)","O(n)","Prefix sum with hash map.",[s("[1,0,1,0,1], goal=2","4")],[]),
  p("K-diff Pairs in Array","Medium","Count unique k-diff pairs.",["Two Pointers","Hash Map","Sorting"],"LeetCode","O(n log n)","O(n)","Sort + two pointers or hash set.",[s("[3,1,4,1,5], k=2","2")],[]),
];

// ─── MATH ─────────────────────────────────────────────────────────────────────
const MATH_PROBLEMS = [
  p("Reverse Integer","Medium","Reverse a 32-bit integer, return 0 on overflow.",["Math"],"LeetCode","O(log x)","O(1)","Pop and push digits, check overflow.",[s("123","321")],[s("-123","-321")]),
  p("Palindrome Number","Easy","Check if integer is palindrome without converting to string.",["Math"],"LeetCode","O(log x)","O(1)","Reverse half of number.",[s("121","true")],[s("-121","false")]),
  p("Power of Two","Easy","Check if n is a power of two.",["Math","Bit Manipulation"],"LeetCode","O(1)","O(1)","n > 0 && (n & n-1) == 0.",[s("16","true")],[s("5","false")]),
  p("Power of Three","Easy","Check if n is a power of three without loops.",["Math","Recursion"],"LeetCode","O(1)","O(1)","3^19 = 1162261467 is max power of 3 in int range.",[s("27","true")],[s("0","false")]),
  p("Excel Sheet Column Number","Easy","Convert column title to its number.",["Math","String"],"LeetCode","O(n)","O(1)","Base 26 conversion.",[s("A","1")],[s("ZY","701")]),
  p("Count Primes","Medium","Count primes less than n.",["Math"],"LeetCode","O(n log log n)","O(n)","Sieve of Eratosthenes.",[s("10","4")],[s("0","0")]),
  p("Happy Number","Easy","Determine if number leads to 1 by replacing with sum of squares of digits.",["Math","Hash Set","Two Pointers"],"LeetCode","O(log n)","O(log n)","Floyd cycle detection.",[s("19","true")],[s("2","false")]),
  p("GCD of Array","Easy","Find GCD of all elements in array.",["Math"],"NexQode","O(n log max)","O(1)","Apply GCD iteratively.",[s("[2,4,6,8]","2")],[s("[3,9,27]","3")]),
  p("LCM of Array","Easy","Find LCM of all elements in array.",["Math"],"NexQode","O(n log max)","O(1)","Use LCM(a,b) = a*b/GCD(a,b).",[s("[4,6]","12")],[]),
  p("Pow(x, n)","Medium","Implement pow(x, n) fast exponentiation.",["Math","Recursion"],"LeetCode","O(log n)","O(log n)","Fast power: square and halve exponent.",[s("2.0, n=10","1024.0")],[s("2.1, n=3","9.261")]),
  p("Factorial Trailing Zeroes","Medium","Count trailing zeroes in n!.",["Math"],"LeetCode","O(log n)","O(1)","Count factors of 5.",[s("3","0")],[s("5","1")]),
  p("Add Digits","Easy","Repeatedly add digits until single digit (digital root).",["Math"],"LeetCode","O(1)","O(1)","Digital root formula: 1 + (n-1)%9.",[s("38","2")],[]),
  p("Largest Number","Medium","Arrange numbers to form largest number.",["Math","Sorting","Greedy"],"LeetCode","O(n log n)","O(n)","Custom compare: a+b vs b+a.",[s("[10,2]","210")],[]),
  p("Nth Tribonacci Number","Easy","Find nth Tribonacci number T(n) = T(n-1)+T(n-2)+T(n-3).",["Math","Dynamic Programming"],"LeetCode","O(n)","O(1)","Iterative with three variables.",[s("4","4")],[s("25","1389537")]),
];

// ─── BIT MANIPULATION ─────────────────────────────────────────────────────────
const BIT_MANIP = [
  p("Number of 1 Bits","Easy","Count number of 1 bits (Hamming weight).",["Bit Manipulation"],"LeetCode","O(1)","O(1)","n & (n-1) clears lowest set bit.",[s("11 (00000000000000000000000000001011)","3")],[]),
  p("Reverse Bits","Easy","Reverse bits of 32-bit unsigned integer.",["Bit Manipulation"],"LeetCode","O(1)","O(1)","Shift and OR each bit.",[s("00000010100101000001111010011100","964176192")],[]),
  p("Missing Number","Easy","Find missing number using XOR or math.",["Bit Manipulation","Array","Math"],"LeetCode","O(n)","O(1)","XOR all indices and values.",[s("[3,0,1]","2")],[]),
  p("Single Number","Easy","Find element appearing once; others appear twice.",["Bit Manipulation","Array"],"LeetCode","O(n)","O(1)","XOR all elements.",[s("[4,1,2,1,2]","4")],[]),
  p("Single Number II","Medium","Find element appearing once; others appear three times.",["Bit Manipulation"],"LeetCode","O(n)","O(1)","Count bits mod 3.",[s("[2,2,3,2]","3")],[s("[0,1,0,1,0,1,99]","99")]),
  p("Single Number III","Medium","Find two elements appearing once; others appear twice.",["Bit Manipulation"],"LeetCode","O(n)","O(1)","XOR to find differing bit, partition.",[s("[1,2,1,3,2,5]","[3,5]")],[]),
  p("Bitwise AND of Numbers Range","Medium","Find bitwise AND of all numbers in range [left,right].",["Bit Manipulation"],"LeetCode","O(log n)","O(1)","Find common prefix by right-shifting.",[s("[5,7]","4")],[s("[0,0]","0")]),
  p("Counting Bits","Easy","Count bits for 0 to n.",["Bit Manipulation","Dynamic Programming"],"LeetCode","O(n)","O(n)","dp[i] = dp[i>>1] + (i&1).",[s("5","[0,1,1,2,1,2]")],[]),
  p("Sum of Two Integers","Medium","Calculate sum without + or -.",["Bit Manipulation"],"LeetCode","O(1)","O(1)","XOR for sum, AND+shift for carry.",[s("1,2","3")],[s("-2,3","1")]),
  p("Maximum XOR of Two Numbers","Medium","Find maximum XOR of any two numbers in array.",["Bit Manipulation","Trie"],"LeetCode","O(n)","O(n)","Build trie, greedily choose opposite bits.",[s("[3,10,5,25,2,8]","28")],[]),
];

// ─── TRIES ────────────────────────────────────────────────────────────────────
const TRIES = [
  p("Implement Trie (Prefix Tree)","Medium","Implement insert, search, and startsWith.",["Trie","Design"],"LeetCode","O(m)","O(m*n)","Array of 26 children + isEnd flag.",[],[]),
  p("Add and Search Word","Medium","Design data structure for add and search with '.' wildcard.",["Trie","DFS","Design"],"LeetCode","O(m)","O(m*n)","Trie with DFS for '.'.",[],[]),
  p("Word Search II","Hard","Find all words from dictionary in board.",["Trie","Backtracking"],"LeetCode","O(m*n*4*3^(L-1))","O(W*L)","Build trie from words, DFS on board.",[],[]),
  p("Design Search Autocomplete System","Hard","Design autocomplete with top 3 historical sentences.",["Trie","Design","Hash Map"],"LeetCode","O(p+q+m log m)","O(p*q)","Trie nodes store sentence references.",[],[]),
  p("Palindrome Pairs","Hard","Find all palindrome pairs from list of words.",["Trie","Hash Map","String"],"LeetCode","O(n*k²)","O(n*k)","Hash map or Trie with palindrome checks.",[s("[abcd,dcba,lls,s,sssll]","[[0,1],[1,0],[3,2],[2,4]]")],[]),
];

// ─── UNION FIND ───────────────────────────────────────────────────────────────
const UNION_FIND = [
  p("Number of Provinces","Medium","Count connected components via Union Find.",["Union Find","DFS","BFS"],"LeetCode","O(n²)","O(n)","Union Find with path compression.",[s("[[1,1,0],[1,1,0],[0,0,1]]","2")],[]),
  p("Redundant Connection","Medium","Find redundant edge forming cycle.",["Union Find","Graph"],"LeetCode","O(n)","O(n)","Union Find: edge connecting already-unioned nodes.",[s("[[1,2],[1,3],[2,3]]","[2,3]")],[]),
  p("Most Stones Removed with Same Row or Column","Medium","Maximum stones removable from grid.",["Union Find","DFS"],"LeetCode","O(n*α(n))","O(n)","Union Find rows and columns.",[s("[[0,0],[0,1],[1,0],[1,2],[2,1],[2,2]]","5")],[]),
  p("Satisfiability of Equality Equations","Medium","Check if equations are satisfiable.",["Union Find","Graph"],"LeetCode","O(n*α(n))","O(1)","Union equal vars, check not-equal.",[s("[a==b,b!=c,b==c]","false")],[]),
  p("Swim in Rising Water","Hard","Minimum time to swim from corner to corner.",["Union Find","Binary Search","Heap"],"LeetCode","O(n² log n)","O(n²)","Binary search + Union Find check.",[],[]),
];

// ─── INTERVALS ────────────────────────────────────────────────────────────────
const INTERVALS = [
  p("Insert Interval","Medium","Insert new interval into sorted non-overlapping intervals.",["Intervals","Array"],"LeetCode","O(n)","O(n)","Three phases: before, overlap, after.",[s("[[1,3],[6,9]], [2,5]","[[1,5],[6,9]]")],[]),
  p("Meeting Rooms","Easy","Can a person attend all meetings?",["Intervals","Sorting"],"LeetCode","O(n log n)","O(1)","Sort, check consecutive overlaps.",[s("[[0,30],[5,10],[15,20]]","false")],[]),
  p("Meeting Rooms II","Medium","Minimum meeting rooms required.",["Intervals","Sorting","Heap"],"LeetCode","O(n log n)","O(n)","Sort starts and ends separately.",[s("[[0,30],[5,10],[15,20]]","2")],[]),
  p("Employee Free Time","Hard","Find common free time intervals for all employees.",["Intervals","Heap","Sorting"],"LeetCode","O(n log k)","O(k)","Merge all intervals, find gaps.",[],[]),
];

// ─── DESIGN ───────────────────────────────────────────────────────────────────
const DESIGN = [
  p("Design HashMap","Easy","Implement HashMap without built-in hash table.",["Design","Hash Map"],"LeetCode","O(1)","O(n)","Array of buckets with chaining.",[],[]),
  p("Design Linked List","Medium","Implement singly or doubly linked list.",["Design","Linked List"],"LeetCode","O(n)","O(n)","Maintain head, tail, size.",[],[]),
  p("Design Twitter","Medium","Design simplified Twitter with follow and tweet functions.",["Design","Hash Map","Heap"],"LeetCode","O(n log n)","O(n)","Hash maps + min-heap for news feed.",[],[]),
  p("LRU Cache","Medium","Implement LRU cache with O(1) operations.",["Design","Hash Map","Linked List"],"LeetCode","O(1)","O(n)","Doubly linked list + hash map.",[],[]),
  p("LFU Cache","Hard","Implement Least Frequently Used cache.",["Design","Hash Map","Linked List"],"LeetCode","O(1)","O(n)","Two hash maps + doubly linked list per frequency.",[],[]),
  p("Design Underground System","Medium","Track travel times between stations.",["Design","Hash Map"],"LeetCode","O(1)","O(n)","Two hash maps: in-progress and completed trips.",[],[]),
  p("Maximum Frequency Stack","Hard","Stack returning most frequent element.",["Design","Hash Map","Stack"],"LeetCode","O(1)","O(n)","freq map + group map (freq → stack).",[],[]),
  p("All O'one Data Structure","Hard","O(1) inc, dec, getMaxKey, getMinKey.",["Design","Hash Map","Doubly Linked List"],"LeetCode","O(1)","O(n)","Doubly linked list of frequency buckets.",[],[]),
];

// ─── ADDITIONAL DSA MIX ───────────────────────────────────────────────────────
const EXTRA = [
  p("Spiral Matrix II","Medium","Fill n×n matrix in spiral order with 1 to n².",["Array","Matrix"],"LeetCode","O(n²)","O(n²)","Simulate spiral filling.",[s("3","[[1,2,3],[8,9,4],[7,6,5]]")],[]),
  p("Game of Life","Medium","Apply Conway's Game of Life rules in-place.",["Array","Matrix"],"LeetCode","O(m*n)","O(1)","Encode two states in one cell.",[s("[[0,1,0],[0,0,1],[1,1,1],[0,0,0]]","[[0,0,0],[1,0,1],[0,1,1],[0,1,0]]")],[]),
  p("Increasing Triplet Subsequence","Medium","Check if increasing triplet exists.",["Array","Greedy"],"LeetCode","O(n)","O(1)","Track two minimums.",[s("[1,2,3,4,5]","true")],[s("[5,4,3,2,1]","false")]),
  p("Maximum Swap","Medium","Swap two digits in number to maximize it.",["Array","Greedy"],"LeetCode","O(n)","O(n)","Track last occurrence of each digit.",[s("2736","7236")],[s("9973","9973")]),
  p("Minimum Number of Swaps to Make String Balanced","Medium","Minimum swaps to balance brackets string.",["Stack","Greedy","Two Pointers"],"LeetCode","O(n)","O(1)","Count unmatched brackets, ceil(count/2).",[s("][][","1")],[s("]]][[[","3")]),
  p("Zigzag Iterator","Medium","Interleave two iterators in zigzag fashion.",["Array","Design","Two Pointers"],"LeetCode","O(1)","O(1)","Track index and which vector.",[],[]),
  p("Encode and Decode Strings","Medium","Encode list of strings to single string and decode back.",["String","Design"],"LeetCode","O(n)","O(n)","Length-prefixed encoding.",[],[]),
  p("Read N Characters Given Read4 II","Hard","Read n characters using read4 called multiple times.",["String","Design"],"LeetCode","O(n)","O(1)","Buffer management.",[],[]),
  p("Find K-th Smallest Pair Distance","Hard","Kth smallest distance among all pairs.",["Binary Search","Sorting","Two Pointers"],"LeetCode","O(n log n + n log W)","O(1)","Binary search on distance + sliding window count.",[s("[1,3,1], k=1","0")],[]),
  p("Random Pick with Blacklist","Hard","Random pick from [0,n) excluding blacklist.",["Hash Map","Math"],"LeetCode","O(B)","O(B)","Map blacklisted indices in [0,M) to safe ones in [M,n).",[],[]),
  p("Longest Duplicate Substring","Hard","Find longest duplicate substring.",["Binary Search","Rolling Hash","Suffix Array"],"LeetCode","O(n log n)","O(n)","Binary search length + Rabin-Karp.",[s("banana","ana")],[]),
  p("Count of Range Sum","Hard","Count range sums within [lower, upper].",["Binary Search","Merge Sort","BIT"],"LeetCode","O(n log n)","O(n)","Merge sort with counting.",[s("[-2,5,-1], lower=-2, upper=2","3")],[]),
  p("Reverse Pairs","Hard","Count important reverse pairs i<j and nums[i]>2*nums[j].",["Binary Search","Merge Sort","BIT"],"LeetCode","O(n log n)","O(n)","Modified merge sort.",[s("[1,3,2,3,1]","2")],[]),
  p("Maximum Gap","Hard","Maximum gap between successive elements in sorted form.",["Sorting","Math"],"LeetCode","O(n)","O(n)","Bucket sort / Radix sort.",[s("[3,6,9,1]","3")],[]),
  p("First Missing Positive","Hard","Find smallest missing positive integer.",["Array","Hash Map"],"LeetCode","O(n)","O(1)","Place each number at index num-1.",[s("[1,2,0]","3")],[s("[3,4,-1,1]","2")]),
  p("Trapping Rain Water II","Hard","Trap rainwater in 3D elevation map.",["Graph","Heap","BFS"],"LeetCode","O(m*n log(m*n))","O(m*n)","BFS from borders using min-heap.",[]),
  p("Russian Doll Envelopes","Hard","Maximum envelopes you can Russian doll.",["Binary Search","Dynamic Programming","Sorting"],"LeetCode","O(n log n)","O(n)","Sort by width asc, height desc; LIS on heights.",[s("[[5,4],[6,4],[6,7],[2,3]]","3")],[]),
  p("Largest Rectangle in Histogram","Hard","Largest rectangle in histogram.",["Stack","Monotonic Stack"],"LeetCode","O(n)","O(n)","Monotonic stack.",[s("[2,1,5,6,2,3]","10")],[]),
  p("Minimum Window Substring","Hard","Minimum window containing all chars of t.",["Sliding Window","Hash Map","Two Pointers"],"LeetCode","O(n+m)","O(m)","Sliding window with two maps.",[s("ADOBECODEBANC, ABC","BANC")],[]),
  p("Shortest Path in Binary Matrix","Medium","Shortest path from top-left to bottom-right in binary matrix.",["Graph","BFS"],"LeetCode","O(n²)","O(n²)","BFS in 8 directions.",[s("[[0,0,0],[1,1,0],[1,1,0]]","4")],[]),
  p("Word Ladder II","Hard","Find all shortest transformation sequences.",["Graph","BFS","Backtracking"],"LeetCode","O(n*m²)","O(n*m)","BFS to build parent map, DFS to reconstruct.",[],[]),
  p("Maximum Points on a Line","Hard","Maximum points on same line.",["Hash Map","Math"],"LeetCode","O(n²)","O(n)","For each point, count slopes.",[s("[[1,1],[2,2],[3,3]]","3")],[]),
  p("Frog Jump","Hard","Can frog cross river making k±1 jumps?",["Dynamic Programming","Hash Map"],"LeetCode","O(n²)","O(n²)","DP with set of valid jumps per stone.",[s("[0,1,3,5,6,8,12,17]","true")],[]),
];

// ─── Combine all problems ─────────────────────────────────────────────────────
const ALL_PROBLEMS = [
  ...ARRAYS,
  ...STRINGS,
  ...LINKED_LIST,
  ...STACK_QUEUE,
  ...TREES,
  ...GRAPHS,
  ...DP,
  ...GREEDY,
  ...BACKTRACKING,
  ...BINARY_SEARCH,
  ...HEAPS,
  ...TWO_POINTERS,
  ...MATH_PROBLEMS,
  ...BIT_MANIP,
  ...TRIES,
  ...UNION_FIND,
  ...INTERVALS,
  ...DESIGN,
  ...EXTRA,
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ MongoDB Connected");

    const existing = await Problem.countDocuments();
    console.log(`📊 Existing problems: ${existing}`);

    // Insert only problems that don't already exist (by title)
    const existingTitles = new Set(
      (await Problem.find({}, { title: 1 })).map(p => p.title)
    );

    const toInsert = ALL_PROBLEMS.filter(p => !existingTitles.has(p.title));
    console.log(`➕ New problems to insert: ${toInsert.length}`);

    if (toInsert.length > 0) {
      let inserted = 0;
      let failed = 0;
      for (const prob of toInsert) {
        try {
          await Problem.create(prob);
          inserted++;
        } catch (e) {
          failed++;
          if (failed <= 5) console.log(`⚠️  Skip "${prob.title}": ${e.message.slice(0, 80)}`);
        }
      }
      console.log(`✅ Inserted ${inserted} problems, skipped ${failed}`);
    } else {
      console.log("ℹ️  All problems already exist");
    }

    const total = await Problem.countDocuments();
    console.log(`\n🎯 Total problems in DB: ${total}`);

    // Count by topic
    const tags = ["Array","String","Linked List","Stack","Queue","Tree","Graph",
      "Dynamic Programming","Greedy","Backtracking","Binary Search","Heap",
      "Trie","Union Find","Bit Manipulation","Design","Math"];
    for (const tag of tags) {
      const count = await Problem.countDocuments({ tags: { $in: [tag] } });
      if (count > 0) console.log(`  ${tag.padEnd(22)} ${count}`);
    }

    console.log("\n✅ Seed complete!");
    process.exit(0);
  } catch (err) {
    console.error("❌ Seed failed:", err.message);
    process.exit(1);
  }
}

seed();
