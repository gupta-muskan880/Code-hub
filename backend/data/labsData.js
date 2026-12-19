/**
 * Original, reviewed CS Fundamentals and mathematically verified Aptitude questions.
 * Answer keys and explanations are NEVER returned before server-side quiz submission.
 */

const CS_MODULES = [
  { id: 'dbms', title: 'DBMS', summary: 'Normalization, ACID transactions, indexing, SQL internals.' },
  { id: 'os', title: 'Operating Systems', summary: 'Processes, threads, CPU scheduling, deadlocks, virtual memory.' },
  { id: 'cn', title: 'Computer Networks', summary: 'OSI/TCP-IP layers, HTTP/HTTPS, DNS, congestion control.' },
  { id: 'oops', title: 'OOPs', summary: 'Encapsulation, abstraction, inheritance, polymorphism, SOLID.' },
  { id: 'system-design', title: 'System Design', summary: 'Caching, load balancing, sharding, queues, CAP theorem.' },
  { id: 'git', title: 'Git & GitHub', summary: 'Branching, rebasing, merge conflicts, PR workflows.' },
];

const CS_QUESTIONS = [
  { id: 'cs-1', module: 'dbms', prompt: 'Which normal form eliminates transitive dependencies on non-prime attributes?', options: ['1NF', '2NF', '3NF', 'BCNF'], correctIndex: 2, explanation: '3NF removes transitive dependencies where a non-key attribute depends on another non-key attribute.' },
  { id: 'cs-2', module: 'dbms', prompt: 'What does the "I" in ACID stand for?', options: ['Integrity', 'Isolation', 'Immutability', 'Indexing'], correctIndex: 1, explanation: 'Isolation ensures concurrent transactions execute without interfering with each other.' },
  { id: 'cs-3', module: 'os', prompt: 'Which scheduling algorithm is optimal for minimizing average waiting time (when burst times are known)?', options: ['FCFS', 'Round Robin', 'Shortest Job First (SJF)', 'LIFO'], correctIndex: 2, explanation: 'SJF minimizes average waiting time by running shorter jobs first.' },
  { id: 'cs-4', module: 'os', prompt: 'Which of the following is NOT one of Coffman’s four necessary conditions for deadlock?', options: ['Mutual Exclusion', 'Hold and Wait', 'Preemption', 'Circular Wait'], correctIndex: 2, explanation: 'Deadlock requires NO preemption (resources cannot be forcibly taken away).' },
  { id: 'cs-5', module: 'cn', prompt: 'Which transport protocol is connection-oriented and guarantees ordered, reliable delivery?', options: ['UDP', 'TCP', 'IP', 'ICMP'], correctIndex: 1, explanation: 'TCP uses a three-way handshake, sequence numbers, and acknowledgments.' },
  { id: 'cs-6', module: 'cn', prompt: 'What HTTP status code indicates an unauthenticated request missing valid credentials?', options: ['400', '401', '403', '404'], correctIndex: 1, explanation: '401 Unauthorized means authentication is required and failed or was not provided.' },
  { id: 'cs-7', module: 'oops', prompt: 'Which SOLID principle states that classes should be open for extension but closed for modification?', options: ['SRP', 'OCP', 'LSP', 'ISP'], correctIndex: 1, explanation: 'OCP is the Open/Closed Principle.' },
  { id: 'cs-8', module: 'system-design', prompt: 'Under the CAP theorem, during a network partition a distributed system must choose between:', options: ['Consistency and Availability', 'Speed and Cost', 'Durability and Latency', 'SQL and NoSQL'], correctIndex: 0, explanation: 'Partition tolerance is mandatory when partitions occur, forcing a trade-off between C and A.' },
  { id: 'cs-9', module: 'git', prompt: 'Which Git command creates a new commit that safely undoes a previous published commit without rewriting history?', options: ['git reset --hard', 'git rebase -i', 'git revert', 'git push --force'], correctIndex: 2, explanation: 'git revert appends a new inverse commit, preserving shared commit history.' },
];

const APTITUDE_QUESTIONS = [
  { id: 'apt-1', topic: 'Percentages', prompt: 'If a price increases by 20% and then decreases by 20%, what is the net change?', options: ['0%', '4% increase', '4% decrease', '2% decrease'], correctIndex: 2, explanation: '100 × 1.20 × 0.80 = 96, which is a 4% decrease.' },
  { id: 'apt-2', topic: 'Time & Work', prompt: 'A finishes a job in 10 days and B in 15 days. Working together, how many days do they take?', options: ['5 days', '6 days', '8 days', '12.5 days'], correctIndex: 1, explanation: '1/10 + 1/15 = 5/30 = 1/6, so 6 days.' },
  { id: 'apt-3', topic: 'Speed & Distance', prompt: 'A train 120 m long crosses a pole in 6 seconds. What is its speed in km/h?', options: ['60 km/h', '72 km/h', '54 km/h', '80 km/h'], correctIndex: 1, explanation: '120 / 6 = 20 m/s. 20 × 18/5 = 72 km/h.' },
  { id: 'apt-4', topic: 'Probability', prompt: 'What is the probability of getting at least one head when tossing 2 fair coins?', options: ['1/4', '1/2', '3/4', '1'], correctIndex: 2, explanation: 'Outcomes: HH, HT, TH, TT → 3/4 have at least one head.' },
  { id: 'apt-5', topic: 'Number Series', prompt: 'Find the next number: 2, 6, 12, 20, 30, ?', options: ['40', '42', '44', '36'], correctIndex: 1, explanation: 'n(n+1): 1×2=2, 2×3=6, 3×4=12, 4×5=20, 5×6=30, 6×7=42.' },
  { id: 'apt-6', topic: 'Ratio & Proportion', prompt: 'If A:B = 2:3 and B:C = 4:5, what is A:C?', options: ['8:15', '2:5', '6:10', '8:12'], correctIndex: 0, explanation: 'A:B:C = 8:12:15, so A:C = 8:15.' },
  { id: 'apt-7', topic: 'Permutations & Combinations', prompt: 'In how many ways can 3 people be seated in a row of 3 chairs?', options: ['3', '6', '9', '12'], correctIndex: 1, explanation: '3! = 3 × 2 × 1 = 6.' },
  { id: 'apt-8', topic: 'Interest', prompt: 'What is the simple interest on ₹1000 at 10% per annum for 2 years?', options: ['₹100', '₹200', '₹210', '₹150'], correctIndex: 1, explanation: 'SI = (1000 × 10 × 2) / 100 = ₹200.' },
];

function stripAnswerKey(q) {
  const { correctIndex, explanation, ...safe } = q;
  return safe;
}

module.exports = { CS_MODULES, CS_QUESTIONS, APTITUDE_QUESTIONS, stripAnswerKey };
