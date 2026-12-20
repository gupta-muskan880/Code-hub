/**
 * Original System Design Learning Bank (Phase 15).
 * Covers all 11 core topics with trade-offs, reference architectures,
 * practice scenarios, and interview-style questions.
 */
const SYSTEM_DESIGN_TOPICS = [
  {
    id: 'hld',
    title: 'High-Level Design (HLD)',
    category: 'Foundations',
    summary: 'Structuring requirements, capacity estimation, API contracts, data models, and core service boxes before diving into details.',
    tradeOffs: ['Start simple (modular monolith) before premature microservices', 'Estimate QPS & storage orders of magnitude rather than chasing exact decimals'],
    scenario: 'Design a URL Shortener serving 100M redirects/day with 10:1 read-to-write ratio.',
    referenceFlow: ['Client', 'API Gateway', 'Shortener Service', 'Redis Cache', 'Primary DB'],
    interviewQuestions: [
      'How do you guarantee collision-free short codes under concurrent writes?',
      'Which HTTP status (301 vs 302) would you pick if analytics tracking matters?',
    ],
  },
  {
    id: 'lld',
    title: 'Low-Level Design (LLD)',
    category: 'Foundations',
    summary: 'Translating requirements into cohesive classes, interfaces, SOLID principles, and maintainable design patterns.',
    tradeOffs: ['Extensibility via Strategy/Factory vs avoiding over-abstraction for simple logic', 'Clear ownership boundaries prevent circular dependencies'],
    scenario: 'Design a Parking Lot system supporting compact, large, and EV spots with pluggable pricing strategies.',
    referenceFlow: ['EntryGate', 'SpotAllocator', 'ParkingTicket', 'PricingStrategy', 'PaymentProcessor'],
    interviewQuestions: [
      'Which design pattern isolates hourly vs weekend fee calculations?',
      'How do you prevent two cars from being assigned the exact same spot concurrently?',
    ],
  },
  {
    id: 'load-balancing',
    title: 'Load Balancing',
    category: 'Traffic & Scale',
    summary: 'Distributing incoming traffic across healthy backend instances using Round Robin, Least Connections, or Consistent Hashing.',
    tradeOffs: ['L4 (fast packet routing) vs L7 (HTTP path/header-aware routing)', 'Stateless backends avoid sticky-session single points of failure'],
    scenario: 'Handle a 10x flash-sale spike across 12 stateless checkout API instances.',
    referenceFlow: ['Client', 'DNS / Anycast', 'L7 Load Balancer', 'App Pool (A/B/C)', 'Health Check'],
    interviewQuestions: [
      'Why does Least Connections outperform Round Robin when request durations vary sharply?',
      'How does health-check draining enable zero-downtime deploys?',
    ],
  },
  {
    id: 'caching',
    title: 'Caching Strategies',
    category: 'Performance',
    summary: 'Reducing latency and database load using Cache-Aside, Write-Through, Write-Behind, TTLs, and LRU/LFU eviction.',
    tradeOffs: ['Lower read latency vs risk of stale data and cache invalidation bugs', 'TTL prevents eternal staleness; request coalescing prevents thundering herds'],
    scenario: 'Accelerate a leaderboard and user profile API hitting 50k read QPS.',
    referenceFlow: ['Client', 'CDN Edge', 'API Server', 'Redis Cache', 'Database Fallback'],
    interviewQuestions: [
      'What is a cache stampede (thundering herd) and how do you mitigate it?',
      'When is Write-Through preferable to Cache-Aside?',
    ],
  },
  {
    id: 'replication',
    title: 'Database Replication',
    category: 'Data Systems',
    summary: 'Copying data across leader/follower replicas to improve read scalability, fault tolerance, and disaster recovery.',
    tradeOffs: ['Synchronous replication guarantees durability at higher write latency', 'Asynchronous replication scales writes but risks replication lag and stale reads'],
    scenario: 'Ensure a user always sees their own newly posted comment even with read replicas.',
    referenceFlow: ['App Write', 'Primary DB', 'WAL Stream', 'Read Replica 1', 'Read Replica 2'],
    interviewQuestions: [
      'How do you achieve read-your-own-writes consistency with async replicas?',
      'What is split-brain during leader failover and how is it prevented?',
    ],
  },
  {
    id: 'sharding',
    title: 'Database Sharding',
    category: 'Data Systems',
    summary: 'Horizontally partitioning large datasets across independent DB shards using range, hash, or directory-based keys.',
    tradeOffs: ['Linear write/storage scaling vs cross-shard joins, transactions, and rebalancing complexity', 'Poor shard keys cause hot partitions'],
    scenario: 'Partition a 10TB chat messages table for predictable per-channel queries.',
    referenceFlow: ['Client', 'Router / Shard Map', 'Shard 0 (A-H)', 'Shard 1 (I-P)', 'Shard 2 (Q-Z)'],
    interviewQuestions: [
      'Why does consistent hashing minimize key movement when adding a new shard?',
      'How do you handle a celebrity user who creates a hot shard?',
    ],
  },
  {
    id: 'microservices',
    title: 'Microservices Architecture',
    category: 'Architecture',
    summary: 'Decomposing complex domains into independently deployable services communicating via REST/gRPC or async events.',
    tradeOffs: ['Independent scaling & team autonomy vs distributed tracing, network latency, and operational overhead', 'Each service owns its database'],
    scenario: 'Separate Order, Payment, and Notification workflows so email slowdowns never block checkout.',
    referenceFlow: ['API Gateway', 'Order Service', 'Payment Service', 'Event Bus', 'Notification Worker'],
    interviewQuestions: [
      'How does the Saga pattern handle rollback across Order and Payment services?',
      'When is a modular monolith a better choice than microservices?',
    ],
  },
  {
    id: 'message-queues',
    title: 'Message Queues & Async Jobs',
    category: 'Architecture',
    summary: 'Decoupling producers and consumers using durable queues/streams (RabbitMQ, Kafka, SQS) with retries and dead-letter queues.',
    tradeOffs: ['Absorbs traffic spikes & improves resilience vs eventual consistency and duplicate-delivery handling', 'Consumers must be idempotent'],
    scenario: 'Design an online code-execution submission pipeline that survives burst contest traffic.',
    referenceFlow: ['API Server', 'Submission Queue', 'Judge Workers', 'Dead-Letter Queue', 'Result Store'],
    interviewQuestions: [
      'What is the difference between a work queue and a log-based event stream?',
      'Why should poison messages move to a Dead-Letter Queue after max retries?',
    ],
  },
  {
    id: 'api-gateway',
    title: 'API Gateway',
    category: 'Traffic & Scale',
    summary: 'Single entry point centralizing authentication, TLS termination, request routing, rate limiting, and response aggregation.',
    tradeOffs: ['Simplifies clients & unifies cross-cutting concerns vs becomes a critical-path hop requiring high availability', 'Avoid embedding heavy business logic'],
    scenario: 'Unify mobile and web requests across User, Problem, Execution, and AI services.',
    referenceFlow: ['Web / Mobile', 'API Gateway', 'Auth & Rate Limit', 'Backend Services', 'Observability'],
    interviewQuestions: [
      'How do you prevent the API Gateway itself from becoming a single point of failure?',
      'What belongs in an API Gateway vs inside individual services?',
    ],
  },
  {
    id: 'rate-limiting',
    title: 'Rate Limiting',
    category: 'Reliability & Security',
    summary: 'Protecting APIs from abuse and overload using Token Bucket, Leaky Bucket, Fixed Window, or Sliding Window Log algorithms.',
    tradeOffs: ['Token bucket allows short bursts while bounding average rate', 'Distributed Redis counters avoid per-node inconsistency at slight latency cost'],
    scenario: 'Enforce 20 code executions/min per user across 5 horizontally scaled API nodes.',
    referenceFlow: ['Client', 'Rate Limiter Middleware', 'Redis Atomic Script', '429 + Retry-After', 'Service Handler'],
    interviewQuestions: [
      'Why can Fixed Window rate limiters allow 2x traffic around window boundaries?',
      'Which HTTP status and header should a rate-limited response return?',
    ],
  },
  {
    id: 'cap-theorem',
    title: 'CAP Theorem',
    category: 'Distributed Systems',
    summary: 'During a network partition (P), a distributed data store must choose between linearizable Consistency (C) and full Availability (A).',
    tradeOffs: ['CP systems (e.g. Raft/etcd, banking ledgers) reject writes during split to preserve correctness', 'AP systems (e.g. DNS, shopping carts) keep accepting operations and reconcile later'],
    scenario: 'Decide between CP and AP for a seat-booking engine vs a social media like counter.',
    referenceFlow: ['Region A', 'Network Partition', 'CP: Reject Stale Write', 'AP: Serve & Reconcile', 'Region B'],
    interviewQuestions: [
      'Why is CAP not "pick any 2 out of 3" during normal partition-free operation?',
      'How does PACELC extend CAP to describe latency vs consistency trade-offs?',
    ],
  },
];

module.exports = { SYSTEM_DESIGN_TOPICS };
