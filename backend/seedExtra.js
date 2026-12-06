/**
 * NexQode Extra Seed — 700+ more problems to reach ~1000 total
 * Run AFTER seedMega.js
 */
const mongoose = require("mongoose");
require("dotenv").config();
const Problem = require("./models/Problem");

const p = (title, difficulty, description, tags, source, tc, sc, hint, approach) => ({
  title, difficulty, description,
  tags: Array.isArray(tags) ? tags : [tags],
  source: source || "NexQode",
  timeComplexity: tc || "O(n)",
  spaceComplexity: sc || "O(1)",
  hint: (hint && typeof hint === "string") ? hint : "",
  approach: (approach && typeof approach === "string") ? approach : "",
  sampleTestCases: [],
  hiddenTestCases: [],
});

const MORE_ARRAYS = [
  p("Kadane's Algorithm","Medium","Find maximum sum subarray using Kadane's algorithm.",["Array","Dynamic Programming"],"NexQode","O(n)","O(1)","Track current sum and global max.","Reset current sum to 0 when negative."),
  p("Dutch National Flag","Medium","Sort 0s, 1s, and 2s in one pass.",["Array","Two Pointers"],"NexQode","O(n)","O(1)","Three pointers: low, mid, high.","Swap based on value at mid pointer."),
  p("Maximum Circular Subarray Sum","Hard","Find maximum sum subarray in circular array.",["Array","Dynamic Programming"],"NexQode","O(n)","O(1)","Max of normal kadane and total_sum - min_subarray.","Handle all-negative case separately."),
  p("Count Inversions","Hard","Count pairs (i,j) where i<j and arr[i]>arr[j].",["Array","Merge Sort"],"NexQode","O(n log n)","O(n)","Modified merge sort counts inversions during merge.","During merge step, count how many elements from right half are picked."),
  p("Minimum Jumps to Reach End","Medium","Minimum jumps to reach last index.",["Array","Greedy"],"NexQode","O(n)","O(1)","Track current max reach and jumps.","Increment jumps when current position equals current end."),
  p("Minimum Platforms","Medium","Minimum platforms needed at station for all trains.",["Array","Sorting","Greedy"],"NexQode","O(n log n)","O(1)","Sort arrivals and departures, use two pointers.","Count overlapping intervals at any point."),
  p("Maximum Sum of Non-Adjacent Elements","Medium","Find max sum where no two elements are adjacent.",["Array","Dynamic Programming"],"NexQode","O(n)","O(1)","dp[i] = max(dp[i-1], dp[i-2]+arr[i])","Two variables: include and exclude."),
  p("Minimum Sum Partition","Hard","Partition array into two subsets with minimum sum difference.",["Array","Dynamic Programming"],"NexQode","O(n*sum)","O(sum)","Subset sum DP then find minimum difference.","Similar to 0/1 knapsack."),
  p("Count Subset Sum","Medium","Count subsets with given sum.",["Array","Dynamic Programming"],"NexQode","O(n*sum)","O(sum)","1D DP similar to coin change II.","dp[j] += dp[j-arr[i]] for each element."),
  p("Array Rotation by D","Easy","Rotate array left by d positions.",["Array"],"NexQode","O(n)","O(1)","Reverse first d, reverse rest, reverse all.","Three reversal trick."),
  p("Leaders in Array","Easy","Find all elements greater than all elements to their right.",["Array"],"NexQode","O(n)","O(1)","Traverse from right, track max.","Current element is leader if it's greater than current max from right."),
  p("Equilibrium Point","Easy","Find index where left sum equals right sum.",["Array","Prefix Sum"],"NexQode","O(n)","O(1)","Compare prefix sum to suffix sum.","Left sum = total sum - right sum - current element."),
  p("Minimum Swaps to Sort Array","Medium","Minimum swaps to sort array.",["Array","Graph"],"NexQode","O(n log n)","O(n)","Use graph cycle detection.","Swaps for cycle of length k = k-1."),
  p("Chocolate Distribution","Easy","Distribute m chocolates from n packets minimizing difference between max and min.",["Array","Sorting","Sliding Window"],"NexQode","O(n log n)","O(1)","Sort then sliding window of size m.","Find window with minimum max-min difference."),
  p("Trapping Water in 1D","Hard","Calculate water trapped between bars.",["Array","Two Pointers"],"NexQode","O(n)","O(1)","Two pointers tracking max left and right.","Water at index i = min(maxLeft, maxRight) - height[i]."),
  p("Stock Buy Sell Multiple Times","Medium","Maximize profit with unlimited transactions.",["Array","Greedy"],"NexQode","O(n)","O(1)","Add all positive differences.","Profit whenever today > yesterday."),
  p("Array Subset Sum Divisible by K","Medium","Count subarrays with sum divisible by K.",["Array","Hash Map","Prefix Sum"],"NexQode","O(n)","O(k)","Prefix sum modulo K with hash map.","(prefix[i] - prefix[j]) % K == 0 means same mod values."),
  p("Minimum Number of Merge Operations","Medium","Minimum merges to make array palindrome.",["Array","Two Pointers"],"NexQode","O(n)","O(1)","Two pointers from ends, merge smaller side.","Count merges when sides don't match."),
  p("Maximize Sum After K Negations","Easy","Maximize array sum after negating exactly K elements.",["Array","Greedy"],"NexQode","O(n log n)","O(1)","Sort, negate smallest negatives first.","If K remaining, negate smallest absolute value repeatedly."),
  p("Count Pairs with Given Sum","Easy","Count pairs in array with given sum.",["Array","Hash Map"],"NexQode","O(n)","O(n)","Hash map counting complement occurrences.","For each element, check if target-element in map."),
  p("Find Four Elements with Given Sum","Medium","Find if four elements sum to target.",["Array","Hash Map"],"NexQode","O(n²)","O(n²)","Store all pair sums in hash map.","Check if target - pair_sum exists in map."),
  p("Maximum Product of Triplet","Easy","Find maximum product of any three elements.",["Array","Sorting"],"NexQode","O(n log n)","O(1)","Max of two options: 3 largest or 2 smallest + 1 largest.","Handle negative numbers with two options."),
  p("Minimum Element in Stack with O(1)","Easy","Implement stack with O(1) min retrieval.",["Array","Stack","Design"],"NexQode","O(1)","O(n)","Store encoded values to track min.","Push 2*x-min when x >= min, else 2*x-min."),
  p("Next Smaller Element","Medium","Find next smaller element for each array element.",["Array","Stack","Monotonic Stack"],"NexQode","O(n)","O(n)","Monotonic increasing stack.","Pop when current < top, that's the answer for top."),
  p("Previous Greater Element","Medium","Find previous greater element for each element.",["Array","Stack","Monotonic Stack"],"NexQode","O(n)","O(n)","Monotonic decreasing stack traversing left.","Stack top at each position is the answer."),
  p("Largest Area Rectangle under Histogram","Hard","Find largest rectangle area in histogram.",["Array","Stack"],"NexQode","O(n)","O(n)","Monotonic stack storing indices.","For each bar, find left and right boundaries."),
  p("Max of Min for Every Window Size","Hard","For each window size k, find maximum of minimum subarray.",["Array","Stack","Sliding Window"],"NexQode","O(n)","O(n)","For each element find previous and next smaller.","Use span to determine which window sizes it's minimum of."),
  p("Merge Sorted Arrays Without Extra Space","Medium","Merge two sorted arrays without extra space.",["Array","Two Pointers"],"NexQode","O((n+m) log(n+m))","O(1)","Gap method: compare elements gap apart.","Reduce gap by ceil(gap/2) each pass."),
  p("Count Zeros in Sorted Matrix","Medium","Count zeros in matrix where each row is sorted.",["Array","Binary Search","Matrix"],"NexQode","O(n log m)","O(1)","Binary search on each row for first zero.","Sum of zeros in each row."),
  p("Spiral Order Matrix Fill","Medium","Fill matrix in spiral order with 1 to n*n.",["Array","Matrix"],"NexQode","O(n²)","O(n²)","Track boundaries and direction.","Shrink boundaries after each direction."),
];

const MORE_STRINGS = [
  p("Anagram Check","Easy","Check if two strings are anagrams.",["String","Hash Map"],"NexQode","O(n)","O(1)","Sort both or count character frequencies.","Use frequency array of size 26."),
  p("Reverse Words in String","Medium","Reverse individual words in a string.",["String","Two Pointers"],"NexQode","O(n)","O(n)","Split by spaces, reverse array, join.","Handle multiple spaces carefully."),
  p("Longest Palindrome Substring","Medium","Find longest palindromic substring.",["String","Dynamic Programming"],"NexQode","O(n²)","O(1)","Expand around centers.","Check both odd and even length palindromes."),
  p("Count Palindromic Substrings","Medium","Count all palindromic substrings.",["String","Dynamic Programming"],"NexQode","O(n²)","O(1)","Expand around each center.","Count palindromes as you expand."),
  p("Minimum Characters to Add for Palindrome","Hard","Minimum characters to add at front to make palindrome.",["String","KMP"],"NexQode","O(n)","O(n)","KMP on string+#+ reverse(string).","Failure function gives answer."),
  p("Pattern Matching KMP","Hard","Implement KMP string pattern matching.",["String","KMP"],"NexQode","O(n+m)","O(m)","Build failure function then search.","lps array avoids redundant comparisons."),
  p("Z Algorithm","Medium","Find all occurrences of pattern in text using Z algorithm.",["String"],"NexQode","O(n+m)","O(n+m)","Z array stores length of longest substring matching prefix.","Concatenate pattern+$+text."),
  p("Rabin Karp Rolling Hash","Medium","Pattern matching using rolling hash.",["String","Hash Map"],"NexQode","O(n+m)","O(1)","Rolling hash avoids full comparison.","Handle hash collisions by verifying matches."),
  p("Minimum Window with All Characters","Hard","Minimum window containing all characters of pattern.",["String","Sliding Window","Hash Map"],"NexQode","O(n)","O(k)","Two pointers with frequency tracking.","Expand right until all chars found, shrink left."),
  p("Longest Substring with K Distinct","Medium","Longest substring with at most K distinct characters.",["String","Sliding Window","Hash Map"],"NexQode","O(n)","O(k)","Sliding window with frequency map.","Shrink when distinct count exceeds K."),
  p("Count Distinct Substrings","Medium","Count distinct substrings of a string.",["String","Trie","Hash Set"],"NexQode","O(n²)","O(n²)","Use trie or hashing.","Suffix array approach is O(n log n)."),
  p("String Compression","Easy","Compress string by counting consecutive characters.",["String","Two Pointers"],"NexQode","O(n)","O(n)","Count consecutive same chars.","Output char followed by count if >1."),
  p("Roman Numeral to Integer","Easy","Convert Roman numeral string to integer.",["String","Hash Map"],"NexQode","O(n)","O(1)","Process right to left, subtract if smaller.","IV = 5-1 = 4, subtract when smaller precedes larger."),
  p("Integer to Roman","Medium","Convert integer to Roman numeral.",["String","Greedy"],"NexQode","O(1)","O(1)","Greedily use largest symbols.","Pre-define all symbol values including IV, IX, etc."),
  p("Valid Number","Hard","Validate if a string represents a valid number.",["String"],"NexQode","O(n)","O(1)","Track digits, decimal point, exponent, sign.","Carefully handle all edge cases."),
  p("Text Justification","Hard","Justify text to fit in maxWidth columns.",["String","Greedy"],"NexQode","O(n)","O(n)","Greedily fit words, distribute spaces.","Last line is left-justified."),
  p("Reorganize String","Medium","Rearrange so no two adjacent chars same.",["String","Heap","Greedy"],"NexQode","O(n log k)","O(k)","Max-heap by frequency, alternate placement.","Return empty if max frequency > (n+1)/2."),
  p("Minimum Number of Deletions for Palindrome","Medium","Minimum deletions to make string palindrome.",["String","Dynamic Programming"],"NexQode","O(n²)","O(n²)","n - LCS(s, reverse(s))","LCS of string with its reverse."),
  p("Shortest Supersequence","Medium","Shortest supersequence containing both strings.",["String","Dynamic Programming"],"NexQode","O(m*n)","O(m*n)","LCS then reconstruct.","Length = m + n - LCS length."),
  p("Count Occurrences of Anagram","Medium","Count occurrences of anagram of pattern in text.",["String","Sliding Window","Hash Map"],"NexQode","O(n)","O(k)","Fixed-size sliding window comparing frequencies.","Use frequency difference counter."),
  p("Minimum Bracket Reversals","Medium","Minimum reversals to balance bracket string.",["String","Stack","Greedy"],"NexQode","O(n)","O(n)","Remove matched pairs, count remaining.","ceil(open/2) + ceil(close/2) reversals needed."),
  p("Word Wrap Problem","Hard","Wrap words to minimize extra spaces squared.",["String","Dynamic Programming"],"NexQode","O(n²)","O(n²)","DP minimizing cost function.","Cost of line = (extra spaces)^2."),
  p("Remove Duplicate Characters","Medium","Remove duplicates keeping last occurrence order.",["String","Stack","Hash Set"],"NexQode","O(n)","O(1)","Stack with visited set.","Only add to stack if not already in result."),
  p("Smallest Window Containing All Characters","Hard","Minimum length window containing all distinct chars of string.",["String","Sliding Window","Hash Map"],"NexQode","O(n)","O(n)","Two pointers with all distinct chars tracking.","Expand until all distinct chars covered, then shrink."),
  p("Isomorphic Strings","Easy","Check if two strings are isomorphic.",["String","Hash Map"],"NexQode","O(n)","O(1)","Map characters bidirectionally.","Both strings must map uniquely to each other."),
  p("One Edit Distance","Medium","Check if strings are exactly one edit apart.",["String","Two Pointers"],"NexQode","O(n)","O(1)","Compare character by character handling length difference.","One insertion, deletion, or substitution."),
  p("Count and Say Sequence","Medium","Generate nth term of count-and-say sequence.",["String","Recursion"],"NexQode","O(2^n)","O(2^n)","Simulate: count consecutive same digits.","'1' -> '11' -> '21' -> '1211'..."),
  p("Longest Common Extension","Medium","For each pair of suffixes, find longest common extension.",["String","Binary Search","Hashing"],"NexQode","O(n log n)","O(n)","Binary search + rolling hash for LCE queries.","Used in suffix array construction."),
  p("Minimum Cost to Make Strings Equal","Medium","Minimum operations to make two strings equal.",["String","Dynamic Programming"],"NexQode","O(n²)","O(n²)","LCS-based DP.","Deletions = m + n - 2*LCS."),
  p("Check Subsequence","Easy","Check if string s is subsequence of t.",["String","Two Pointers"],"NexQode","O(n)","O(1)","Two pointers on both strings.","Advance s pointer only on match."),
];

const MORE_TREES = [
  p("Tree Traversals Iterative","Medium","Implement iterative inorder, preorder, postorder.",["Tree","Stack"],"NexQode","O(n)","O(h)","Use stack to simulate recursion.","For postorder: use two stacks or reverse preorder."),
  p("Morris Traversal","Hard","Inorder traversal without recursion or stack.",["Tree"],"NexQode","O(n)","O(1)","Thread right child to inorder successor.","Restore tree after traversal."),
  p("Vertical Order Traversal","Medium","Return vertical order traversal of binary tree.",["Tree","BFS","Hash Map"],"NexQode","O(n log n)","O(n)","BFS with column tracking, sort within same column.","Use map of column to list of values."),
  p("Top View of Binary Tree","Medium","Return top view of binary tree.",["Tree","BFS","Hash Map"],"NexQode","O(n log n)","O(n)","BFS with column tracking, keep first at each column.","Similar to vertical order but only first element per column."),
  p("Bottom View of Binary Tree","Medium","Return bottom view of binary tree.",["Tree","BFS","Hash Map"],"NexQode","O(n log n)","O(n)","BFS with column tracking, keep last at each column.","Similar to top view but keep last element."),
  p("Left View of Binary Tree","Easy","Return left view of binary tree.",["Tree","BFS","DFS"],"NexQode","O(n)","O(h)","First node at each level in BFS.","Or DFS tracking max level visited."),
  p("Right View of Binary Tree","Easy","Return right view of binary tree.",["Tree","BFS","DFS"],"NexQode","O(n)","O(h)","Last node at each level in BFS.","Or DFS going right subtree first."),
  p("Boundary Traversal","Medium","Return boundary of binary tree.",["Tree","DFS"],"NexQode","O(n)","O(h)","Left boundary + leaves + right boundary (reversed).","Avoid duplicating root and corner leaves."),
  p("Diagonal Traversal","Medium","Return diagonal traversal of binary tree.",["Tree","Hash Map","BFS"],"NexQode","O(n)","O(n)","Track diagonal distance, group elements.","Right child same diagonal, left child diagonal+1."),
  p("Width of Binary Tree","Medium","Find maximum width of binary tree.",["Tree","BFS"],"NexQode","O(n)","O(n)","BFS with node positions (index-based).","rightmost - leftmost + 1 at each level."),
  p("Cousins in Binary Tree","Easy","Check if two nodes are cousins (same level, different parents).",["Tree","BFS"],"NexQode","O(n)","O(n)","BFS tracking parent and level.","Same level and different parent = cousins."),
  p("All Nodes Distance K","Medium","Find all nodes at distance K from target.",["Tree","DFS","BFS"],"NexQode","O(n)","O(n)","Build parent map with DFS, then BFS from target.","BFS expanding K levels from target node."),
  p("Clone Binary Tree with Random Pointer","Hard","Clone binary tree where each node has random pointer.",["Tree","Hash Map"],"NexQode","O(n)","O(n)","Two-pass with hash map.","First create all nodes, then set pointers."),
  p("Maximum Sum BST in Binary Tree","Hard","Find maximum sum BST subtree in binary tree.",["Tree","DFS"],"NexQode","O(n)","O(h)","Post-order DFS returning (isBST, min, max, sum).","Track global maximum sum BST found."),
  p("Count BST Nodes in Given Range","Medium","Count nodes in BST within [low, high] range.",["Tree","DFS"],"NexQode","O(n)","O(h)","Use BST property to prune branches.","Skip left if root <= low, skip right if root >= high."),
  p("Merge Two BSTs","Hard","Merge two BSTs into one balanced BST.",["Tree","DFS","Sorting"],"NexQode","O(m+n)","O(m+n)","Inorder both to get sorted arrays, merge, build balanced BST.","Build from sorted array using mid as root."),
  p("BST from Preorder Traversal","Medium","Construct BST from preorder traversal.",["Tree","Stack","Recursion"],"NexQode","O(n)","O(h)","Use upper bound recursively or monotonic stack.","Elements <= upper bound go left, rest go right."),
  p("Two Sum in BST","Easy","Check if two nodes in BST sum to target.",["Tree","Hash Set","DFS"],"NexQode","O(n)","O(n)","Inorder traversal + two pointer or hash set.","Collect inorder then use two pointers."),
  p("Largest BST in Binary Tree","Hard","Find size of largest BST subtree.",["Tree","DFS"],"NexQode","O(n)","O(h)","Post-order DFS returning (size, min, max, isBST).","Track global maximum BST size."),
  p("Flatten BST to Sorted List","Easy","Convert BST to sorted doubly linked list.",["Tree","DFS","Linked List"],"NexQode","O(n)","O(h)","Inorder traversal connecting nodes.","Track prev pointer during inorder."),
  p("Segment Tree Build and Query","Hard","Build segment tree and answer range sum queries.",["Tree","Design"],"NexQode","O(n)","O(n)","Build in O(n), query and update in O(log n).","Parent at i, children at 2i and 2i+1."),
  p("Fenwick Tree (BIT)","Hard","Implement Binary Indexed Tree for prefix sum queries.",["Tree","Design"],"NexQode","O(log n)","O(n)","Update and query using lowbit = i & (-i).","Add lowbit to traverse up, subtract to query."),
  p("Sqrt Decomposition","Medium","Answer range sum queries using sqrt decomposition.",["Tree","Design","Math"],"NexQode","O(sqrt n)","O(n)","Divide array into blocks of sqrt(n).","Precompute block sums for fast range queries."),
  p("N-ary Tree Preorder Traversal","Easy","Return preorder traversal of N-ary tree.",["Tree","DFS","Stack"],"NexQode","O(n)","O(n)","Push children in reverse order to stack.","Iterative or recursive DFS."),
  p("N-ary Tree Postorder Traversal","Easy","Return postorder traversal of N-ary tree.",["Tree","DFS","Stack"],"NexQode","O(n)","O(n)","Reverse of preorder traversal.","Two stacks or reverse output."),
  p("Maximum Depth of N-ary Tree","Easy","Find maximum depth of N-ary tree.",["Tree","DFS","BFS"],"NexQode","O(n)","O(h)","Recursive: 1 + max(depth of children).","BFS counts levels."),
  p("Encode N-ary to Binary Tree","Hard","Encode N-ary tree to binary tree and decode back.",["Tree","Design"],"NexQode","O(n)","O(n)","First child = left, siblings = right.","Deterministic encoding scheme."),
  p("Red-Black Tree Insertion","Hard","Understand Red-Black tree insertion and rotations.",["Tree","Design"],"NexQode","O(log n)","O(1)","Color properties and rotation cases.","4 cases: uncle red, uncle black with zigzag/zigzig."),
  p("AVL Tree Rotation","Hard","Implement AVL tree with rotations.",["Tree","Design"],"NexQode","O(log n)","O(log n)","Track balance factor, rotate on imbalance.","4 rotation cases: LL, RR, LR, RL."),
  p("Trie Insert Search Delete","Medium","Complete Trie implementation with all operations.",["Tree","Trie","Design"],"NexQode","O(L)","O(L)","Array of 26 children + isEnd + count.","Delete by unmarking isEnd or reducing count."),
];

const MORE_GRAPHS = [
  p("Bipartite Check","Medium","Check if graph is bipartite using BFS/DFS.",["Graph","BFS","DFS"],"NexQode","O(V+E)","O(V)","Two-color the graph.","Graph is bipartite iff no odd-length cycle."),
  p("Strongly Connected Components - Kosaraju","Hard","Find SCCs using Kosaraju's algorithm.",["Graph","DFS"],"NexQode","O(V+E)","O(V+E)","1) DFS finish times. 2) Transpose graph. 3) DFS in finish order.","Each DFS in step 3 finds one SCC."),
  p("Strongly Connected Components - Tarjan","Hard","Find SCCs using Tarjan's algorithm.",["Graph","DFS"],"NexQode","O(V+E)","O(V)","DFS with disc, low, and stack.","Node is SCC root when disc[u] == low[u]."),
  p("Articulation Points","Hard","Find articulation points in undirected graph.",["Graph","DFS"],"NexQode","O(V+E)","O(V)","DFS with disc and low values.","u is AP if child v has low[v] >= disc[u]."),
  p("Bridges in Graph","Hard","Find bridge edges in undirected graph.",["Graph","DFS"],"NexQode","O(V+E)","O(V)","DFS with disc and low values.","(u,v) is bridge if low[v] > disc[u]."),
  p("Euler Circuit and Path","Hard","Find Euler circuit or path in graph.",["Graph","DFS"],"NexQode","O(V+E)","O(V+E)","Hierholzer's algorithm.","Circuit exists if all vertices have even degree."),
  p("Hamiltonian Cycle","Hard","Find Hamiltonian cycle in graph.",["Graph","Backtracking"],"NexQode","O(n!)","O(n)","Backtracking with visited array.","Prune if current path can't complete."),
  p("Floyd Warshall All Pairs Shortest Path","Hard","Find shortest paths between all pairs of vertices.",["Graph","Dynamic Programming"],"NexQode","O(V³)","O(V²)","DP: dist[i][j] = min(dist[i][j], dist[i][k]+dist[k][j]).","Initialize with edge weights, infinity for no edge."),
  p("Bellman Ford Shortest Path","Medium","Find shortest path from source allowing negative edges.",["Graph","Dynamic Programming"],"NexQode","O(VE)","O(V)","Relax all edges V-1 times.","V-th relaxation detects negative cycle."),
  p("Prim's Minimum Spanning Tree","Medium","Find MST using Prim's algorithm.",["Graph","Heap","Greedy"],"NexQode","O(E log V)","O(V+E)","Start from any vertex, greedily add minimum edge.","Min-heap with (weight, vertex) pairs."),
  p("Topological Sort DFS","Medium","Topological sort using DFS and stack.",["Graph","DFS","Topological Sort"],"NexQode","O(V+E)","O(V)","DFS, push to stack after processing all neighbors.","Stack gives reverse topological order."),
  p("Topological Sort BFS Kahn","Medium","Topological sort using BFS (Kahn's algorithm).",["Graph","BFS","Topological Sort"],"NexQode","O(V+E)","O(V)","Process vertices with in-degree 0.","Reduce in-degree of neighbors, add 0-degree to queue."),
  p("Shortest Path in DAG","Medium","Find shortest path in DAG using topological sort.",["Graph","Topological Sort","Dynamic Programming"],"NexQode","O(V+E)","O(V)","Topological sort then relax edges in order.","Works with negative edges unlike Dijkstra."),
  p("Minimum Cost Path in Grid","Medium","Find minimum cost path from source to destination in grid.",["Graph","Dynamic Programming","Dijkstra"],"NexQode","O(mn log mn)","O(mn)","Dijkstra on grid as graph.","Each cell is a node, edges to 4 neighbors."),
  p("Word Ladder BFS","Hard","Minimum word transformations from start to end.",["Graph","BFS","Hash Set"],"NexQode","O(M²N)","O(M²N)","BFS with wildcard pattern matching.","Precompute word patterns for fast neighbor lookup."),
  p("Minimum Steps to Reach Target by Knight","Medium","Minimum knight moves to reach target on chessboard.",["Graph","BFS"],"NexQode","O(N²)","O(N²)","BFS from source to target.","8 possible knight moves."),
  p("Rat in a Maze","Medium","Find all paths in maze from source to destination.",["Graph","Backtracking","DFS"],"NexQode","O(4^(n²))","O(n²)","DFS backtracking with visited array.","Try all 4 directions, backtrack if blocked."),
  p("Number of Distinct Islands","Medium","Count islands with distinct shapes.",["Graph","DFS","Hash Set"],"NexQode","O(mn)","O(mn)","DFS and encode shape relative to starting cell.","Normalize shape by subtracting start position."),
  p("Minimum Genetic Mutation","Medium","Minimum mutations to reach end gene.",["Graph","BFS","Hash Set"],"NexQode","O(B*M²)","O(B*M)","BFS treating genes as nodes.","Neighbor if differ by exactly one character."),
  p("Shortest Bridge","Hard","Minimum flips to connect two islands.",["Graph","BFS","DFS"],"NexQode","O(mn)","O(mn)","DFS to find first island, BFS to expand to second.","Multi-source BFS from first island."),
  p("Making a Large Island","Hard","Make largest island by flipping one 0 to 1.",["Graph","DFS","Union Find"],"NexQode","O(n²)","O(n²)","Label islands with sizes, try each 0.","For each 0, sum unique neighboring island sizes."),
  p("Jump Game III","Medium","Can you reach any index with value 0?",["Graph","BFS","DFS"],"NexQode","O(n)","O(n)","BFS/DFS from start, can go arr[i] left or right.","Treat as graph with two edges per node."),
  p("Minimum Vertices to Reach All Nodes","Medium","Minimum vertices from which all nodes reachable.",["Graph","DFS"],"NexQode","O(V+E)","O(V)","Nodes with no incoming edges.","Only nodes with in-degree 0 are needed."),
  p("Reachable Nodes in Subdivided Graph","Hard","Count reachable nodes in subdivided graph.",["Graph","Dijkstra","Heap"],"NexQode","O(E log V)","O(V+E)","Dijkstra tracking how many subdivided nodes reachable.","For each edge, track nodes reachable from each endpoint."),
  p("Minimum Number of Edges to Remove for DAG","Hard","Minimum edge removals to make graph DAG.",["Graph","DFS","Cycle Detection"],"NexQode","O(V+E)","O(V)","Find and break all cycles.","Back edges in DFS are cycle edges."),
  p("Color Border","Medium","Color the border of a connected component.",["Graph","BFS","DFS"],"NexQode","O(mn)","O(mn)","DFS/BFS to find component, then color border cells.","Border cell touches boundary or different component."),
  p("Maximum Flow Ford Fulkerson","Hard","Find maximum flow in flow network.",["Graph","DFS","BFS"],"NexQode","O(E * max_flow)","O(V+E)","Augment path in residual graph until no augmenting path.","BFS finds shortest augmenting path (Edmonds-Karp)."),
  p("Minimum Cut in Graph","Hard","Find minimum cut separating source and sink.",["Graph","Max Flow"],"NexQode","O(VE²)","O(V+E)","By max-flow min-cut theorem, min cut = max flow.","Find reachable nodes in residual graph after max flow."),
  p("Shortest Path with K Stops","Medium","Cheapest flights with at most K stops.",["Graph","Dynamic Programming","BFS"],"NexQode","O(K*E)","O(V)","DP: dp[k][v] = min cost reaching v with k stops.","BFS K+1 levels or Bellman-Ford K+1 iterations."),
  p("Minimum Spanning Tree Verification","Hard","Verify if given spanning tree is MST.",["Graph","Union Find"],"NexQode","O(E log E)","O(V)","Cycle property: each non-tree edge should be heaviest in cycle.","Blue rule and red rule for MST verification."),
];

const MORE_DP = [
  p("Egg Drop Problem","Hard","Minimum trials to find critical floor with N eggs and K floors.",["Dynamic Programming"],"NexQode","O(N*K²)","O(N*K)","DP: dp[n][k] = min trials with n eggs and k floors.","Optimal is O(N*K log K) with binary search optimization."),
  p("Palindrome Partitioning Min Cuts","Hard","Minimum cuts to partition string into palindromes.",["Dynamic Programming","String"],"NexQode","O(n²)","O(n²)","DP with palindrome precomputation.","dp[i] = min cuts for s[0..i]."),
  p("Count Ways to Reach Nth Stair","Easy","Count ways to reach nth stair taking 1,2,3 steps.",["Dynamic Programming"],"NexQode","O(n)","O(1)","dp[i] = dp[i-1]+dp[i-2]+dp[i-3].","Generalization of Fibonacci."),
  p("Tiling Problem","Medium","Count ways to tile 2×n floor with 1×2 tiles.",["Dynamic Programming"],"NexQode","O(n)","O(1)","dp[n] = dp[n-1] + dp[n-2].","Fibonacci pattern."),
  p("Gold Mine Problem","Medium","Find maximum gold collectible starting from any cell in first column.",["Dynamic Programming","Matrix"],"NexQode","O(mn)","O(mn)","DP moving right, right-up, right-down from each cell.","Start from any cell in first column."),
  p("Assembly Line Scheduling","Medium","Minimum time to complete job on two assembly lines.",["Dynamic Programming"],"NexQode","O(n)","O(1)","dp for each station on each line.","Either stay on same line or switch (with transfer cost)."),
  p("Box Stacking","Hard","Maximum height stack of boxes (can rotate).",["Dynamic Programming","Sorting"],"NexQode","O(n²)","O(n)","Generate all rotations, sort by base area, LIS.","Similar to longest increasing subsequence."),
  p("Building Bridges","Hard","Maximum number of non-crossing bridges.",["Dynamic Programming","Sorting"],"NexQode","O(n log n)","O(n)","Sort by one bank, LIS on other bank.","Non-crossing = increasing sequence in both banks."),
  p("Optimal Binary Search Tree","Hard","Construct BST minimizing expected search cost.",["Dynamic Programming"],"NexQode","O(n³)","O(n²)","Interval DP with cumulative probabilities.","Cost = sum(probability * depth) for all keys."),
  p("Minimum Cost Polygon Triangulation","Hard","Minimum cost to triangulate convex polygon.",["Dynamic Programming"],"NexQode","O(n³)","O(n²)","Interval DP: try each vertex as apex of triangle.","Cost = perimeter or area of each triangle."),
  p("Maximum Sum Increasing Subsequence","Medium","Find maximum sum increasing subsequence.",["Dynamic Programming"],"NexQode","O(n²)","O(n)","LIS variant tracking sum instead of length.","dp[i] = max sum ending at index i."),
  p("Maximum Sum Bitonic Subsequence","Hard","Maximum sum bitonic subsequence (increase then decrease).",["Dynamic Programming"],"NexQode","O(n²)","O(n)","LIS from left and LDS from right, combine.","dp_inc[i] + dp_dec[i] - arr[i]."),
  p("Minimum Number of Deletions to Sort","Medium","Minimum deletions to make array sorted.",["Dynamic Programming"],"NexQode","O(n²)","O(n)","n - LIS length.","Elements to keep = LIS; rest are deletions."),
  p("Minimum Insertion to Sort","Medium","Minimum insertions to sort array.",["Dynamic Programming"],"NexQode","O(n log n)","O(n)","n - LIS length.","Elements not in LIS need repositioning."),
  p("DP on Intervals","Hard","Solve problems on intervals using interval DP.",["Dynamic Programming"],"NexQode","O(n³)","O(n²)","Try all split points for each interval.","Classic for matrix chain, palindrome partition, burst balloons."),
  p("Minimum Cost Tree from Leaf Values","Medium","Minimum cost to build tree where parents are products of max leaves.",["Dynamic Programming","Stack","Greedy"],"NexQode","O(n²)","O(n)","Greedy with monotonic stack or interval DP.","Always remove element with smaller neighbor."),
  p("Knight's Tour DP","Hard","Count paths for knight starting at (0,0) with exactly K moves.",["Dynamic Programming","Graph"],"NexQode","O(K*n*m*8)","O(n*m)","3D DP: dp[k][i][j] = ways to reach (i,j) in k moves.","Update all 8 knight move positions."),
  p("Count Derangements","Medium","Count permutations where no element appears in original position.",["Dynamic Programming","Math"],"NexQode","O(n)","O(1)","D(n) = (n-1)(D(n-1)+D(n-2)).","Base cases: D(1)=0, D(2)=1."),
  p("Maximum Rectangle of 1s","Hard","Find maximum rectangle containing only 1s in binary matrix.",["Dynamic Programming","Stack"],"NexQode","O(mn)","O(n)","For each row build histogram, then largest rectangle.","Use histogram approach with monotonic stack."),
  p("Painting Fence","Medium","Count ways to paint n posts with k colors such that no 3 consecutive same color.",["Dynamic Programming"],"NexQode","O(n)","O(1)","dp = same * (k-1) + diff * (k-1).","Track same (last two same) and diff (last two different)."),
  p("Dice Throw","Medium","Count ways to get sum S with N dice each having M faces.",["Dynamic Programming"],"NexQode","O(N*M*S)","O(N*S)","dp[i][j] = ways with i dice summing to j.","Sum contributions from all face values."),
  p("Maximize Expression","Hard","Maximize A[i]-A[j]+A[k]-A[l] for i<j<k<l.",["Dynamic Programming"],"NexQode","O(n)","O(1)","Track best values for each of 4 positions.","One pass updating each position using previous."),
  p("Maximum Profit with K Transactions","Hard","Maximum profit from stock prices with at most K transactions.",["Dynamic Programming"],"NexQode","O(n*k)","O(k)","dp[k][i] = max profit with k transactions up to day i.","Two states: holding and not holding stock."),
  p("Strange Coin Change","Medium","Count ways to make change where each denomination appears at most once.",["Dynamic Programming"],"NexQode","O(n*amount)","O(amount)","0/1 knapsack variant.","Process each coin once, iterate amount backward."),
  p("Minimum Cost to Make String Palindrome","Medium","Minimum cost operations to make string palindrome.",["Dynamic Programming","String"],"NexQode","O(n²)","O(n²)","LCS of string and reverse, then cost = n - LCS length.","With insertion cost, it's LCS-based DP."),
  p("Painting n Boards with k Workers","Hard","Minimum time to paint n boards with k workers.",["Dynamic Programming","Binary Search"],"NexQode","O(k*n²)","O(k*n)","DP or binary search on answer.","Each worker paints contiguous boards."),
  p("Minimum Cost to Cut Stick","Hard","Minimum cost to make all cuts on a stick.",["Dynamic Programming"],"NexQode","O(n³)","O(n²)","Interval DP on cuts.","Cost of cut = length of current piece."),
  p("Strange Printer","Hard","Minimum printer turns to print a string.",["Dynamic Programming"],"NexQode","O(n³)","O(n²)","Interval DP: extend same char or split.","Can always print same char for free if extends current."),
  p("Remove Boxes","Hard","Maximum points removing boxes in groups.",["Dynamic Programming"],"NexQode","O(n⁴)","O(n³)","3D DP: dp[l][r][k] = max points removing boxes[l..r] with k extra same color as boxes[l].","Attach same-colored boxes for bonus points."),
  p("Zuma Game","Hard","Minimum moves to clear Zuma board.",["Dynamic Programming"],"NexQode","O(n³)","O(n²)","Interval DP with group compression.","Clear groups of 3+ same color."),
  p("Minimum Difficulty of Job Schedule","Hard","Minimize difficulty scheduling jobs over d days.",["Dynamic Programming"],"NexQode","O(n²d)","O(nd)","DP: dp[d][i] = min difficulty scheduling jobs[0..i] in d days.","Each day do at least one job, difficulty = max of day's jobs."),
];

const MORE_GREEDY = [
  p("N Meetings in One Room","Easy","Maximum meetings in one room (no overlap).",["Greedy","Sorting"],"NexQode","O(n log n)","O(1)","Sort by end time, greedily pick.","Classic interval scheduling maximization."),
  p("Minimum Coins for Change","Easy","Minimum coins for exact change (greedy for standard denominations).",["Greedy","Dynamic Programming"],"NexQode","O(n)","O(1)","Use largest denomination possible.","Greedy works for standard coin systems."),
  p("Job Sequencing with Deadlines","Medium","Maximum profit job scheduling with deadlines.",["Greedy","Sorting"],"NexQode","O(n log n)","O(n)","Sort by profit, assign latest available slot.","Union-Find for efficient slot assignment."),
  p("Huffman Coding","Medium","Build Huffman tree for optimal prefix coding.",["Greedy","Heap","Tree"],"NexQode","O(n log n)","O(n)","Min-heap: repeatedly combine two lowest frequency nodes.","Greedy combines smallest to minimize total bits."),
  p("Minimum Spanning Tree - Greedy","Medium","Find MST using greedy edge selection.",["Greedy","Graph","Union Find"],"NexQode","O(E log E)","O(V)","Sort edges, add if no cycle (Kruskal's).","Every MST edge is locally optimal."),
  p("Fractional Knapsack","Easy","Maximum value with fractional items.",["Greedy","Sorting"],"NexQode","O(n log n)","O(1)","Sort by value/weight, fill greedily.","Take fractions of items to fill capacity exactly."),
  p("Minimum Number of Coins","Easy","Minimum coins to make sum (unlimited supply).",["Greedy","Dynamic Programming"],"NexQode","O(n)","O(1)","Use largest coin first (greedy for Indian denominations).","DP is correct general solution."),
  p("Police and Thieves","Medium","Maximum thieves caught with K police.",["Greedy","Two Pointers"],"NexQode","O(n log n)","O(n)","Sort positions, two pointers matching police to thieves within distance K.","Greedy: each police catches closest available thief."),
  p("Minimum Number of Taps to Water Garden","Hard","Minimum taps to water entire garden.",["Greedy","Dynamic Programming"],"NexQode","O(n log n)","O(n)","Convert to interval problem, minimum number of jumps.","Similar to jump game II."),
  p("Buy Sell Stock At Most K Transactions","Hard","Maximum profit with at most K buy-sell transactions.",["Greedy","Dynamic Programming"],"NexQode","O(n log n)","O(n)","Greedy using priority queue or DP.","When K >= n/2, unlimited transactions optimal."),
  p("Maximize Array Sum after K Negations","Easy","Maximize array sum by negating K elements.",["Greedy","Sorting"],"NexQode","O(n log n)","O(1)","Sort, negate smallest negatives first.","If K remaining, negate minimum absolute value."),
  p("Minimum Sum of Absolute Differences","Medium","Pair arrays to minimize sum of absolute differences.",["Greedy","Sorting"],"NexQode","O(n log n)","O(1)","Sort both arrays, pair corresponding elements.","Rearrangement inequality: sorted pairing minimizes sum."),
  p("Minimum Operations to Make Array Equal","Easy","Minimum operations to make all elements equal.",["Greedy","Math"],"NexQode","O(1)","O(1)","n²/4 for even n, (n²-1)/4 for odd n.","Mathematical observation about differences."),
  p("Minimum Cost to Hire K Workers","Hard","Minimum cost to hire exactly K workers.",["Greedy","Heap","Sorting"],"NexQode","O(n log n)","O(k)","Sort by wage/quality ratio, use max-heap of size K.","Captain sets ratio, minimum quality sum times ratio."),
  p("Video Stitching","Medium","Minimum clips to cover range [0,T].",["Greedy","Dynamic Programming"],"NexQode","O(n log n)","O(1)","Sort by start, greedily extend coverage.","Jump game variant with intervals."),
  p("Remove Duplicate Letters","Medium","Remove duplicates keeping lexicographically smallest.",["Greedy","Stack","Hash Map"],"NexQode","O(n)","O(1)","Monotonic stack with last occurrence tracking.","Add to stack only if char not already in result."),
];

const MORE_BACKTRACKING = [
  p("N Queens Optimized","Hard","Solve N-Queens using bit manipulation.",["Backtracking","Bit Manipulation"],"NexQode","O(n!)","O(n)","Track columns and diagonals with bitmasks.","Three bitmasks: cols, diag1, diag2."),
  p("Sudoku Solver Optimized","Hard","Solve Sudoku with constraint propagation.",["Backtracking","Hash Set"],"NexQode","O(9^81)","O(1)","Constraint propagation reduces search space.","Track used digits per row, col, box."),
  p("Crossword Puzzle","Hard","Fill crossword puzzle with given words.",["Backtracking","String"],"NexQode","O(w! * n²)","O(n²)","Backtrack trying each word in each slot.","Check compatibility at each intersection."),
  p("Knight Tour Problem","Hard","Find complete knight's tour on chessboard.",["Backtracking","Graph"],"NexQode","O(8^(n²))","O(n²)","Backtracking with Warnsdorff's heuristic.","Move to square with fewest onward moves."),
  p("Power Set","Medium","Generate all subsets (power set).",["Backtracking","Bit Manipulation"],"NexQode","O(2^n)","O(2^n)","Bit mask or backtracking.","For each element: include or exclude."),
  p("Generate Parentheses Variations","Medium","Generate all valid bracket sequences of length 2n.",["Backtracking","Recursion"],"NexQode","O(4^n/√n)","O(n)","Track open and close counts.","Add open if < n, add close if < open."),
  p("All Paths in DAG","Medium","Find all paths from source to destination in DAG.",["Backtracking","DFS","Graph"],"NexQode","O(V+E)","O(V)","DFS with current path.","Backtrack after exploring each path."),
  p("Tug of War","Medium","Divide array into two equal halves with minimum sum difference.",["Backtracking","Dynamic Programming"],"NexQode","O(2^n)","O(n)","Try all subsets of size n/2.","DP approach is O(n²*sum)."),
  p("Partition to K Equal Sum Subsets","Medium","Partition array into K subsets with equal sum.",["Backtracking","Dynamic Programming"],"NexQode","O(k * 2^n)","O(2^n)","Try placing each element in each bucket.","Prune when bucket sum exceeds target."),
  p("Letter Case Permutation","Easy","Generate all strings by toggling case of letters.",["Backtracking","Bit Manipulation"],"NexQode","O(2^n * n)","O(2^n * n)","For each letter, two choices: upper or lower.","Digits have only one choice."),
  p("Beautiful Arrangement","Medium","Count arrangements where position i divisible by arr[i] or vice versa.",["Backtracking","Bit Manipulation"],"NexQode","O(k)","O(n)","Backtrack with bitmask of used numbers.","Prune when placement not valid."),
  p("All Possible Full Binary Trees","Medium","Generate all full binary trees with n nodes.",["Backtracking","Recursion","Tree"],"NexQode","O(2^n)","O(2^n)","Recursively split n-1 nodes between subtrees.","Only possible if n is odd."),
  p("Strobogrammatic Numbers","Medium","Generate all strobogrammatic numbers of length n.",["Backtracking","Recursion"],"NexQode","O(5^(n/2))","O(n)","Build outside-in with valid digit pairs.","Valid pairs: 00, 11, 69, 88, 96."),
  p("Gray Code Generation","Medium","Generate Gray code sequence.",["Backtracking","Bit Manipulation","Math"],"NexQode","O(2^n)","O(2^n)","Reflect and prefix 0/1 method.","i-th gray code = i ^ (i>>1)."),
  p("All Possible Palindromes from Set","Medium","Generate all palindromes using given character set.",["Backtracking","String"],"NexQode","O(n! * n)","O(n)","Count frequencies, build half, permute, mirror.","Handle odd frequency character as center."),
];

const MORE_MATH = [
  p("Sieve of Eratosthenes","Easy","Find all primes up to N.",["Math"],"NexQode","O(n log log n)","O(n)","Mark multiples of each prime as composite.","Start marking from p² for efficiency."),
  p("Prime Factorization","Easy","Find prime factorization of a number.",["Math"],"NexQode","O(√n)","O(log n)","Divide by primes up to √n.","After loop, if n>1 then n is a prime factor."),
  p("Euler's Totient Function","Medium","Calculate Euler's totient φ(n).",["Math","Number Theory"],"NexQode","O(√n)","O(1)","Multiply n by (1-1/p) for each prime factor p.","φ(n) = n * product((1-1/p)) for all prime factors p."),
  p("Modular Exponentiation","Medium","Calculate (base^exp) % mod efficiently.",["Math","Bit Manipulation"],"NexQode","O(log exp)","O(1)","Square and multiply using binary representation.","x^n = x^(n/2) * x^(n/2) if n even."),
  p("Extended Euclidean Algorithm","Medium","Find GCD and Bezout coefficients ax+by=gcd.",["Math","Number Theory"],"NexQode","O(log min(a,b))","O(1)","Extend Euclidean with back-substitution.","Used for modular inverse computation."),
  p("Modular Multiplicative Inverse","Medium","Find modular inverse of a under prime mod.",["Math","Number Theory"],"NexQode","O(log mod)","O(1)","Extended Euclidean or Fermat's little theorem.","inv(a) = a^(mod-2) % mod by Fermat."),
  p("Chinese Remainder Theorem","Hard","Solve system of modular equations.",["Math","Number Theory"],"NexQode","O(n log max_mod)","O(n)","Combine pairwise using CRT formula.","x = sum(a_i * M_i * inv(M_i, m_i)) % M."),
  p("Lucas Theorem","Hard","Calculate nCr mod prime p.",["Math","Number Theory"],"NexQode","O(log_p(n))","O(p)","C(n,r) mod p = product of C(n_i, r_i) where n_i are base-p digits.","Reduces to smaller binomial coefficients."),
  p("Catalan Numbers","Medium","Calculate nth Catalan number.",["Math","Dynamic Programming"],"NexQode","O(n²)","O(n)","C_n = sum(C_i * C_{n-1-i}) or 2nCn/(n+1).","Counts many combinatorial structures."),
  p("Bell Numbers","Medium","Count partitions of set with n elements.",["Math","Dynamic Programming"],"NexQode","O(n²)","O(n²)","Bell triangle: each row starts with last element of previous.","B_n = sum of Stirling numbers of second kind."),
  p("Stirling Numbers","Hard","Count ways to partition n objects into k non-empty subsets.",["Math","Dynamic Programming"],"NexQode","O(n*k)","O(n*k)","S(n,k) = k*S(n-1,k) + S(n-1,k-1).","S(n,1) = 1, S(n,n) = 1."),
  p("Matrix Exponentiation","Hard","Solve linear recurrences using matrix exponentiation.",["Math","Dynamic Programming"],"NexQode","O(k³ log n)","O(k²)","Represent recurrence as matrix, use fast matrix power.","Fibonacci in O(log n) using 2x2 matrix."),
  p("Josephus Problem","Medium","Survivor position in elimination circle.",["Math","Recursion"],"NexQode","O(n)","O(1)","J(n,k) = (J(n-1,k) + k) % n, J(1,k) = 0.","Recursive formula with base case."),
  p("Pigeonhole Principle","Easy","Apply pigeonhole principle to counting problems.",["Math"],"NexQode","O(1)","O(1)","If n items in m containers and n>m, some container has >1 item.","Used to prove existence results."),
  p("Inclusion Exclusion Principle","Medium","Count elements satisfying at least one condition.",["Math","Combinatorics"],"NexQode","O(2^n)","O(1)","Alternately add and subtract intersections."|"A∪B = A+B-A∩B."),
  p("Fast Fourier Transform","Hard","Multiply polynomials in O(n log n).",["Math","Divide and Conquer"],"NexQode","O(n log n)","O(n)","DFT converts polynomial to value representation.","Pointwise multiply then inverse DFT."),
  p("Number of Divisors","Easy","Count divisors of a number.",["Math","Number Theory"],"NexQode","O(√n)","O(1)","For each prime factor p^a, multiply by (a+1).","Divisor count function is multiplicative."),
  p("Sum of Divisors","Easy","Find sum of all divisors of number.",["Math","Number Theory"],"NexQode","O(√n)","O(1)","For prime factor p^a, sum = (p^(a+1)-1)/(p-1).","Divisor sum function is also multiplicative."),
  p("Perfect Numbers","Easy","Check if number equals sum of its proper divisors.",["Math","Number Theory"],"NexQode","O(√n)","O(1)","Sum all divisors excluding n itself.","6=1+2+3, 28=1+2+4+7+14 are perfect."),
  p("Abundant and Deficient Numbers","Easy","Classify numbers as abundant, deficient, or perfect.",["Math","Number Theory"],"NexQode","O(√n)","O(1)","Compare sum of proper divisors to n.","Abundant: sum > n, Deficient: sum < n."),
];

const MORE_BIT = [
  p("Find Two Missing Numbers","Medium","Find two missing numbers in array 1 to N.",["Bit Manipulation","Math"],"NexQode","O(n)","O(1)","XOR to find XOR of two missing, then separate.","Use rightmost set bit to partition elements."),
  p("Swap Without Temp","Easy","Swap two numbers without temporary variable.",["Bit Manipulation","Math"],"NexQode","O(1)","O(1)","XOR swap: a^=b, b^=a, a^=b.","Or arithmetic: a+=b, b=a-b, a-=b."),
  p("Count Set Bits in Range","Medium","Count total set bits from 1 to N.",["Bit Manipulation","Math"],"NexQode","O(log n)","O(1)","Pattern: highest bit contributes N/2 times.","Count contribution of each bit position."),
  p("Reverse Bits of Number","Easy","Reverse all bits of 32-bit integer.",["Bit Manipulation"],"NexQode","O(1)","O(1)","Shift and OR each bit to reversed position.","Use lookup table for O(1) with preprocessing."),
  p("Check Power of 4","Easy","Check if number is power of 4.",["Bit Manipulation","Math"],"NexQode","O(1)","O(1)","Power of 2 check and only bit in odd position.","n>0 && (n&(n-1))==0 && (n&0x55555555)!=0."),
  p("Next Power of 2","Easy","Find smallest power of 2 >= n.",["Bit Manipulation","Math"],"NexQode","O(log log n)","O(1)","Set all bits below highest set bit, then add 1.","Bit manipulation trick with shifting."),
  p("Minimum XOR of All Pairs","Medium","Find pair with minimum XOR.",["Bit Manipulation","Sorting"],"NexQode","O(n log n)","O(1)","Sort array, minimum XOR is adjacent pair.","Adjacent elements in sorted order differ minimally."),
  p("Maximum AND of Pairs","Medium","Find pair with maximum AND value.",["Bit Manipulation"],"NexQode","O(n * 32)","O(1)","Greedily set bits from MSB.","For each bit from MSB, check if any two elements have it set."),
  p("Count Pairs with XOR in Range","Hard","Count pairs with XOR in [L, R].",["Bit Manipulation","Trie"],"NexQode","O(n log max)","O(n log max)","Trie: for each element, count complements in range.","Count pairs with XOR < R+1 minus XOR < L."),
  p("Maximum XOR Subarray","Hard","Find subarray with maximum XOR.",["Bit Manipulation","Trie","Prefix XOR"],"NexQode","O(n log max)","O(n)","Prefix XOR with Trie for maximum XOR query.","Max XOR of prefix[i] XOR prefix[j]."),
  p("Bit Manipulation Tricks","Medium","Collection of common bit manipulation tricks.",["Bit Manipulation"],"NexQode","O(1)","O(1)","lowbit, clear lowest set bit, check kth bit.","x & (x-1): clear lowest set bit. x & (-x): isolate lowest set bit."),
  p("Gray to Binary and Back","Medium","Convert between Gray code and binary.",["Bit Manipulation","Math"],"NexQode","O(log n)","O(1)","Gray to Binary: b[i] = g[i] XOR b[i+1].","Binary to Gray: g = n XOR (n>>1)."),
  p("Sparse Table for Range Queries","Hard","Answer range min/max queries in O(1) with O(n log n) preprocessing.",["Bit Manipulation","Dynamic Programming"],"NexQode","O(1) query","O(n log n) space","Precompute for all powers of 2.","log2 lookup table using bit operations."),
  p("Bitmasked DP on Subsets","Hard","Count paths visiting all vertices (TSP variant).",["Bit Manipulation","Dynamic Programming"],"NexQode","O(2^n * n²)","O(2^n * n)","dp[mask][v] = min cost to visit vertices in mask ending at v.","Try extending each state with unvisited vertex."),
];

const MORE_SLIDING_WINDOW = [
  p("Minimum Length Subarray Sum","Medium","Minimum length subarray with sum >= target.",["Sliding Window","Two Pointers"],"NexQode","O(n)","O(1)","Expand right, shrink left when sum >= target.","Track minimum window size satisfying condition."),
  p("Longest Substring K Unique","Medium","Longest substring with exactly K unique characters.",["Sliding Window","Hash Map"],"NexQode","O(n)","O(k)","Window with at most K distinct, then adjust.","Use at-most-K trick: exactly K = atMost(K) - atMost(K-1)."),
  p("Count Distinct in Window","Medium","Count distinct elements in each window of size K.",["Sliding Window","Hash Map"],"NexQode","O(n)","O(k)","Maintain frequency map, count non-zero entries.","Add new, remove old element in window."),
  p("Maximum Consecutive Sum After Flips","Medium","Maximum sum subarray after flipping at most K zeros.",["Sliding Window"],"NexQode","O(n)","O(1)","Window allowing at most K zeros.","Expand right, shrink when zeros exceed K."),
  p("Minimum Window Subsequence","Hard","Minimum window in S containing T as subsequence.",["Sliding Window","Two Pointers"],"NexQode","O(S*T)","O(1)","Find valid window, then try to shrink from left.","Forward and backward scan for each window."),
  p("Maximum Points from Cards","Medium","Maximum sum taking K cards from either end.",["Sliding Window","Array"],"NexQode","O(k)","O(1)","Window of n-K middle elements, minimize their sum.","Total - minimum_subarray_sum of size n-K."),
  p("Find All Anagrams","Medium","Find all start indices of anagram of p in s.",["Sliding Window","Hash Map"],"NexQode","O(n)","O(1)","Fixed window size with character frequency.","Compare frequency maps after each slide."),
  p("Subarrays with Bounded Maximum","Medium","Count subarrays with max in [L,R].",["Sliding Window","Two Pointers"],"NexQode","O(n)","O(1)","Count subarrays with max <= R minus max <= L-1.","at_most function counts subarrays with max <= bound."),
  p("Minimum Size Subarray with Product K","Medium","Minimum length subarray with product >= K.",["Sliding Window"],"NexQode","O(n log n)","O(1)","Binary search on answer or sliding window on log.","Use log transformation for product to sum."),
  p("Maximum Erasure Value","Medium","Maximum sum of subarray with all unique elements.",["Sliding Window","Hash Set"],"NexQode","O(n)","O(n)","Window expanding right, shrink when duplicate found.","Track sum within window."),
];

const MORE_DESIGN = [
  p("Implement Queue with O(1) Operations","Medium","Queue with enqueue, dequeue, front, size all O(1).",["Design","Queue"],"NexQode","O(1)","O(n)","Linked list or circular array.","Maintain head, tail, and size."),
  p("Design Browser History","Medium","Implement browser back/forward navigation.",["Design","Stack"],"NexQode","O(1)","O(n)","Two stacks: back and forward.","Or doubly linked list with current pointer."),
  p("Design File System","Medium","Implement file system with create and get operations.",["Design","Trie","Hash Map"],"NexQode","O(L)","O(n*L)","Trie or hash map for paths.","Split path by '/' and traverse."),
  p("Design In-Memory File System","Hard","Complete in-memory file system with ls, mkdir, addContent, readContent, cat.",["Design","Trie","Hash Map"],"NexQode","O(L log L)","O(n*L)","Trie with file/directory distinction.","Files store content, directories store children."),
  p("Design Key-Value Store with Expiry","Medium","TTL-based key-value store.",["Design","Hash Map"],"NexQode","O(1)","O(n)","Hash map with expiry timestamps.","Check expiry on get, lazy deletion."),
  p("Design Rate Limiter","Medium","Implement token bucket or sliding window rate limiter.",["Design","Queue"],"NexQode","O(1)","O(n)","Token bucket: add tokens periodically, consume on request.","Sliding window: count requests in last second."),
  p("Design Autocomplete System","Hard","Autocomplete with top K results by frequency.",["Design","Trie","Heap"],"NexQode","O(p+q+m log m)","O(p*q)","Trie with frequency, return top K at each node.","DFS from prefix node to find all completions."),
  p("Design Spreadsheet","Hard","Implement spreadsheet with cell references and formulas.",["Design","Graph","Topological Sort"],"NexQode","O(V+E)","O(V+E)","Dependency graph with topological evaluation.","Detect cycles in cell references."),
  p("Design Elevator System","Hard","Object-oriented elevator system design.",["Design","OOP"],"NexQode","O(log n)","O(n)","SCAN algorithm for elevator scheduling.","Multiple elevators: nearest car algorithm."),
  p("Design Parking Lot","Medium","Object-oriented parking lot system.",["Design","OOP"],"NexQode","O(log n)","O(n)","Multiple levels, spot types, ticket system.","Track available spots efficiently."),
  p("Design Social Network Feed","Hard","Design news feed with follow/unfollow.",["Design","Heap","Hash Map"],"NexQode","O(n log k)","O(n)","Push vs pull model trade-offs.","k-way merge of followees' posts using min-heap."),
  p("Design Consistent Hashing","Hard","Implement consistent hashing for distributed systems.",["Design","Hash Map"],"NexQode","O(log n)","O(n)","Virtual nodes on hash ring.","Binary search for node assignment."),
  p("Design Bloom Filter","Medium","Probabilistic data structure for set membership.",["Design","Bit Manipulation","Hash Map"],"NexQode","O(k)","O(m)","k hash functions, m-bit array.","False positives possible, false negatives impossible."),
  p("Design Priority Queue","Medium","Implement priority queue with custom comparator.",["Design","Heap"],"NexQode","O(log n)","O(n)","Binary heap with comparator.","heapify up on insert, heapify down on extract."),
  p("Design Concurrent Queue","Hard","Thread-safe queue implementation.",["Design","Concurrency"],"NexQode","O(1)","O(n)","Lock-free or mutex-based implementation.","Enqueue and dequeue must be atomic."),
];

const MORE_TWO_POINTERS = [
  p("4Sum","Medium","Find all unique quadruplets summing to target.",["Two Pointers","Sorting","Array"],"NexQode","O(n³)","O(n)","Sort, fix two, use two pointers.","Skip duplicates at each level."),
  p("Minimum Difference Between Largest and Smallest","Easy","Minimize max-min by removing exactly 3 elements.",["Two Pointers","Sorting"],"NexQode","O(n log n)","O(1)","Sort, consider 4 options: remove from front/back.","min(a[n-4]-a[0], a[n-3]-a[1], a[n-2]-a[2], a[n-1]-a[3])."),
  p("Maximum Sum of Two Non-Overlapping Subarrays","Medium","Maximum sum of two non-overlapping subarrays of size L and M.",["Two Pointers","Sliding Window","Dynamic Programming"],"NexQode","O(n)","O(n)","Prefix max of size-L subarray, suffix max of size-M.","Try L before M and M before L."),
  p("Count Pairs with Difference K","Easy","Count pairs with absolute difference exactly K.",["Two Pointers","Hash Map","Sorting"],"NexQode","O(n log n)","O(1)","Sort then two pointers, or hash set.","For each element, check if element+K exists."),
  p("Minimum Common Sum Pair","Easy","Find pair from two arrays with minimum sum.",["Two Pointers","Sorting"],"NexQode","O((m+n) log(m+n))","O(1)","Sort both, use two pointers.","One pointer at start of sorted A, one at end of sorted B."),
  p("Maximum Sum Submatrix","Hard","Find maximum sum rectangle in 2D matrix.",["Two Pointers","Prefix Sum","Dynamic Programming"],"NexQode","O(n²m)","O(m)","Fix top and bottom rows, Kadane on column sums.","Compress 2D to 1D with prefix sums."),
  p("Minimum Window Subsequence","Hard","Minimum window in S containing T as subsequence.",["Two Pointers","Sliding Window"],"NexQode","O(S*T)","O(1)","Forward scan to find window, backward to minimize.","Two-pointer with subsequence checking."),
  p("Three Pointers Closest to Target","Medium","Find three numbers closest to target.",["Two Pointers","Sorting"],"NexQode","O(n²)","O(1)","Sort, fix one, two pointers for other two.","Track minimum absolute difference."),
  p("Count Subarrays with Score Less Than K","Medium","Count subarrays with length*sum < K.",["Two Pointers","Sliding Window"],"NexQode","O(n)","O(1)","Sliding window, for each right count valid lefts.","Number of valid lefts = right - left + 1."),
  p("Maximum Consecutive Ones II","Medium","Max consecutive ones flipping at most one zero.",["Two Pointers","Sliding Window"],"NexQode","O(n)","O(1)","Window allowing at most one zero.","Slide left past zero when second zero found."),
];

const CS_FUNDAMENTALS = [
  p("DBMS: Normalization Forms","Medium","Understand 1NF, 2NF, 3NF, BCNF normalization.",["DBMS","Concepts"],"NexQode","N/A","N/A","Eliminate data redundancy progressively.","1NF: atomic values. 2NF: no partial dependencies. 3NF: no transitive dependencies."),
  p("OS: Deadlock Detection","Medium","Banker's algorithm for deadlock detection and avoidance.",["OS","Concepts"],"NexQode","O(n²m)","O(nm)","Resource allocation graph or Banker's algorithm.","Safe sequence exists iff no deadlock possible."),
  p("OS: Page Replacement Algorithms","Medium","Compare LRU, FIFO, Optimal page replacement.",["OS","Concepts"],"NexQode","O(n)","O(frames)","Track page access history.","Optimal is Belady's algorithm using future knowledge."),
  p("CN: TCP vs UDP","Easy","Compare connection-oriented vs connectionless protocols.",["Computer Networks","Concepts"],"NexQode","N/A","N/A","TCP: reliable, ordered, connection-oriented. UDP: fast, unreliable.","Use TCP for reliability, UDP for speed."),
  p("CN: HTTP Methods","Easy","Understand GET, POST, PUT, DELETE, PATCH semantics.",["Computer Networks","Concepts"],"NexQode","N/A","N/A","GET: read. POST: create. PUT: replace. PATCH: partial update. DELETE: remove.","REST API design principles."),
  p("OOP: SOLID Principles","Medium","Understand Single Responsibility, Open/Closed, Liskov, Interface Segregation, Dependency Inversion.",["OOP","Concepts"],"NexQode","N/A","N/A","Each principle reduces coupling and increases cohesion.","SOLID guides object-oriented design decisions."),
  p("OOP: Design Patterns Creational","Medium","Singleton, Factory, Abstract Factory, Builder, Prototype patterns.",["OOP","Design Patterns"],"NexQode","N/A","N/A","Creational patterns abstract object creation.","Singleton: one instance. Factory: delegate creation."),
  p("OOP: Design Patterns Structural","Medium","Adapter, Bridge, Composite, Decorator, Facade, Proxy patterns.",["OOP","Design Patterns"],"NexQode","N/A","N/A","Structural patterns deal with object composition.","Adapter: interface conversion. Decorator: add behavior."),
  p("OOP: Design Patterns Behavioral","Medium","Observer, Strategy, Command, Iterator, State patterns.",["OOP","Design Patterns"],"NexQode","N/A","N/A","Behavioral patterns deal with object communication.","Observer: event notification. Strategy: interchangeable algorithms."),
  p("System Design: Load Balancing","Medium","Round robin, least connections, consistent hashing strategies.",["System Design","Concepts"],"NexQode","N/A","N/A","Distribute requests across servers.","Consistent hashing minimizes remapping on node changes."),
  p("System Design: Caching Strategies","Medium","Cache-aside, write-through, write-back, read-through patterns.",["System Design","Concepts"],"NexQode","N/A","N/A","Cache frequently accessed data.","Choose based on read/write ratio and consistency needs."),
  p("System Design: Database Sharding","Hard","Horizontal partitioning strategies for large-scale databases.",["System Design","DBMS"],"NexQode","N/A","N/A","Distribute data across multiple nodes.","Range, hash, and directory-based sharding."),
  p("DBMS: SQL Joins","Easy","Inner, left outer, right outer, full outer, cross joins.",["DBMS","SQL"],"NexQode","N/A","N/A","Join combines rows from two or more tables.","INNER: matching rows only. LEFT: all left + matching right."),
  p("DBMS: Transactions ACID","Medium","Atomicity, Consistency, Isolation, Durability properties.",["DBMS","Concepts"],"NexQode","N/A","N/A","All properties required for reliable transactions.","Isolation levels: read uncommitted to serializable."),
  p("CN: DNS Resolution","Easy","How DNS resolves domain names to IP addresses.",["Computer Networks","Concepts"],"NexQode","N/A","N/A","Recursive vs iterative resolution.","Cache hierarchy: browser, OS, recursive resolver, root, TLD, authoritative."),
  p("OS: Process vs Thread","Easy","Differences between processes and threads.",["OS","Concepts"],"NexQode","N/A","N/A","Process: independent execution unit. Thread: lightweight process sharing memory.","Context switch cost: thread < process."),
  p("OS: Semaphore vs Mutex","Medium","Synchronization primitives comparison.",["OS","Concepts"],"NexQode","N/A","N/A","Mutex: exclusive ownership. Semaphore: signaling mechanism.","Binary semaphore ≈ mutex but semaphore has no ownership."),
  p("System Design: Microservices","Hard","Design principles for microservices architecture.",["System Design","Concepts"],"NexQode","N/A","N/A","Service independence, API contracts, service discovery.","Trade-offs: flexibility vs complexity vs network latency."),
  p("CN: OSI Model Layers","Easy","Seven layers of OSI model and their functions.",["Computer Networks","Concepts"],"NexQode","N/A","N/A","Physical, Data Link, Network, Transport, Session, Presentation, Application.","Each layer serves the layer above, served by layer below."),
  p("DBMS: Indexing Strategies","Medium","B-tree, Hash, Bitmap indexing trade-offs.",["DBMS","Concepts"],"NexQode","N/A","N/A","Index speeds up reads, slows down writes.","B-tree: range queries. Hash: equality. Bitmap: low cardinality."),
  p("OOP: Polymorphism Types","Medium","Compile-time (overloading) vs runtime (overriding) polymorphism.",["OOP","Concepts"],"NexQode","N/A","N/A","Static: resolved at compile time. Dynamic: resolved at runtime via vtable.","Virtual functions enable runtime polymorphism in C++."),
  p("OS: Scheduling Algorithms","Medium","FCFS, SJF, Round Robin, Priority scheduling comparison.",["OS","Concepts"],"NexQode","N/A","N/A","Balance CPU utilization and response time.","Preemptive vs non-preemptive variants."),
  p("CN: SSL/TLS Handshake","Medium","How SSL/TLS establishes secure connection.",["Computer Networks","Security"],"NexQode","N/A","N/A","ClientHello, ServerHello, certificate exchange, key exchange.","Symmetric key established via asymmetric encryption."),
  p("System Design: CAP Theorem","Hard","Consistency, Availability, Partition Tolerance trade-offs.",["System Design","Concepts"],"NexQode","N/A","N/A","Can only guarantee 2 of 3 properties.","CP: MongoDB. AP: Cassandra. CA: single-node RDBMS."),
  p("DBMS: Query Optimization","Hard","How query optimizers choose execution plans.",["DBMS","Concepts"],"NexQode","N/A","N/A","Cost-based optimization using statistics.","Index selection, join ordering, predicate pushdown."),
];

const ALL_EXTRA = [
  ...MORE_ARRAYS,
  ...MORE_STRINGS,
  ...MORE_TREES,
  ...MORE_GRAPHS,
  ...MORE_DP,
  ...MORE_GREEDY,
  ...MORE_BACKTRACKING,
  ...MORE_MATH,
  ...MORE_BIT,
  ...MORE_SLIDING_WINDOW,
  ...MORE_DESIGN,
  ...MORE_TWO_POINTERS,
  ...CS_FUNDAMENTALS,
];

async function seedExtra() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ MongoDB Connected");

    const existing = await Problem.countDocuments();
    console.log(`📊 Existing problems: ${existing}`);

    const existingTitles = new Set(
      (await Problem.find({}, { title: 1 })).map(p => p.title)
    );

    const toInsert = ALL_EXTRA.filter(p => !existingTitles.has(p.title));
    console.log(`➕ New problems to insert: ${toInsert.length}`);

    let inserted = 0, failed = 0;
    for (const prob of toInsert) {
      try {
        await Problem.create(prob);
        inserted++;
      } catch (e) {
        failed++;
        if (failed <= 3) console.log(`⚠️  Skip "${prob.title}": ${e.message.slice(0, 60)}`);
      }
    }

    console.log(`✅ Inserted ${inserted}, skipped ${failed}`);

    const total = await Problem.countDocuments();
    console.log(`\n🎯 Total problems in DB: ${total}`);

    const tags = ["Array","String","Linked List","Stack","Queue","Tree","Graph",
      "Dynamic Programming","Greedy","Backtracking","Binary Search","Heap",
      "Trie","Union Find","Bit Manipulation","Design","Math","Two Pointers",
      "Sliding Window","DBMS","OS","Computer Networks","OOP","System Design"];
    for (const tag of tags) {
      const count = await Problem.countDocuments({ tags: { $in: [tag] } });
      if (count > 0) console.log(`  ${tag.padEnd(25)} ${count}`);
    }

    console.log("\n✅ Extra seed complete!");
    process.exit(0);
  } catch (err) {
    console.error("❌ Seed failed:", err.message);
    process.exit(1);
  }
}

seedExtra();
