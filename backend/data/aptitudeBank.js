/**
 * 150 Mathematically Verified Original Aptitude & Reasoning Questions
 * covering 15 topics (10 questions per topic = 150 total).
 * All numerical answers & distractors are computed deterministically from exact formulas
 * to guarantee 0 arithmetic errors.
 */

function shuffleOptions(correct, distractors, seed) {
  const uniq = [String(correct)];
  for (const d of distractors) {
    const s = String(d);
    if (!uniq.includes(s)) uniq.push(s);
    if (uniq.length === 4) break;
  }
  while (uniq.length < 4) uniq.push(String(Number(correct) + uniq.length + 1));
  const idx = seed % 4;
  const out = uniq.slice(1);
  out.splice(idx, 0, uniq[0]);
  return { options: out, correctIndex: idx };
}

function buildAptitude150() {
  const qs = [];
  const add = (topic, difficulty, prompt, correct, distractors, explanation, formula) => {
    const id = `apt-${qs.length + 1}`;
    const { options, correctIndex } = shuffleOptions(correct, distractors, qs.length + 1);
    qs.push({ id, topic, difficulty, prompt, options, correctIndex, explanation, formula });
  };

  // 1. Percentages (10)
  for (const [p, d] of [[10, 10], [20, 20], [25, 25], [30, 30], [15, 15], [50, 50], [40, 40], [10, 20], [20, 10], [25, 20]]) {
    const net = Number((((1 + p / 100) * (1 - d / 100) - 1) * 100).toFixed(2));
    const label = net === 0 ? '0% change' : net < 0 ? `${Math.abs(net)}% decrease` : `${net}% increase`;
    add('Percentages', 'Easy',
      `A value increases by ${p}% and then decreases by ${d}%. What is the net percentage change?`,
      label, [`${Math.abs(net) + 2}% decrease`, `${Math.abs(net)}% increase`, '0% change', `${p - d}% change`],
      `100 × ${(1 + p / 100).toFixed(2)} × ${(1 - d / 100).toFixed(2)} = ${(100 + net).toFixed(2)}, so ${label}.`,
      'Net % = a + b + (ab / 100)'
    );
  }

  // 2. Ratio & Proportion (10)
  for (const [a, b, c, d] of [[2,3,4,5],[1,2,3,4],[3,4,2,5],[2,5,3,4],[4,5,5,6],[1,3,2,5],[3,5,4,7],[5,6,3,4],[2,7,3,5],[4,3,6,5]]) {
    const g = (x, y) => (y === 0 ? x : g(y, x % y));
    const num = a * c, den = b * d, div = g(num, den);
    const ans = `${num / div}:${den / div}`;
    add('Ratio & Proportion', 'Easy',
      `If A:B = ${a}:${b} and B:C = ${c}:${d}, what is A:C in simplest form?`,
      ans, [`${a}:${d}`, `${num / div + 1}:${den / div}`, `${den / div}:${num / div}`, `${a + c}:${b + d}`],
      `(A/B) × (B/C) = (${a}/${b}) × (${c}/${d}) = ${num}/${den} = ${ans}.`,
      'A:C = (a×c) : (b×d) reduced by GCD'
    );
  }

  // 3. Average (10)
  for (let i = 0; i < 10; i++) {
    const base = 10 + i * 5;
    const vals = [base, base + 4, base + 8, base + 12, base + 16];
    const sum = vals.reduce((s, x) => s + x, 0);
    const avg = sum / vals.length;
    add('Average', 'Easy',
      `Find the average of ${vals.join(', ')}.`,
      avg, [avg + 2, avg - 2, avg + 4, avg - 1],
      `Sum = ${sum}, count = ${vals.length}, Average = ${sum} / ${vals.length} = ${avg}.`,
      'Average = Sum / Count'
    );
  }

  // 4. Profit & Loss (10)
  for (const [cp, pct] of [[200,10],[500,20],[800,15],[1000,12],[400,25],[600,30],[250,40],[1200,5],[900,10],[1500,20]]) {
    const sp = cp + (cp * pct) / 100;
    add('Profit & Loss', 'Easy',
      `An item bought for ₹${cp} is sold at a ${pct}% profit. What is the selling price?`,
      `₹${sp}`, [`₹${sp + 20}`, `₹${sp - 10}`, `₹${cp + pct}`, `₹${sp + 50}`],
      `Profit = ${pct}% of ${cp} = ₹${(cp * pct) / 100}. SP = ${cp} + ${(cp * pct) / 100} = ₹${sp}.`,
      'SP = CP × (1 + Profit%/100)'
    );
  }

  // 5. Time & Work (10)
  for (const [a, b] of [[10,15],[6,12],[12,24],[8,24],[20,30],[12,36],[15,30],[6,3],[10,40],[18,36]]) {
    const together = Number(((a * b) / (a + b)).toFixed(2));
    add('Time & Work', 'Medium',
      `A finishes a task in ${a} days and B in ${b} days. Working together, how many days do they take?`,
      `${together} days`, [`${together + 2} days`, `${(a + b) / 2} days`, `${Math.max(1, together - 1)} days`, `${a} days`],
      `Combined rate = 1/${a} + 1/${b} = ${a + b}/${a * b}, so time = ${a * b}/${a + b} = ${together} days.`,
      'Time = (A × B) / (A + B)'
    );
  }

  // 6. Time, Speed & Distance (10)
  for (const [len, sec] of [[120,6],[150,10],[200,10],[180,9],[250,10],[100,5],[300,15],[240,12],[160,8],[90,6]]) {
    const ms = len / sec;
    const kmh = Number((ms * 3.6).toFixed(1));
    add('Speed & Distance', 'Medium',
      `A train ${len} m long crosses a pole in ${sec} seconds. What is its speed in km/h?`,
      `${kmh} km/h`, [`${kmh + 10} km/h`, `${kmh - 8} km/h`, `${ms} km/h`, `${kmh + 18} km/h`],
      `Speed = ${len}/${sec} = ${ms} m/s. Multiply by 18/5 => ${kmh} km/h.`,
      'km/h = (m/s) × 18/5'
    );
  }

  // 7. Probability (10)
  const probData = [
    ['tossing 2 fair coins and getting at least one head', '3/4', ['1/4', '1/2', '1'], '3 of 4 outcomes (HH, HT, TH) have ≥1 head.'],
    ['tossing 2 fair coins and getting two heads', '1/4', ['1/2', '3/4', '1/3'], 'Only HH out of 4 equally likely outcomes.'],
    ['rolling a fair die and getting an even number', '1/2', ['1/3', '2/3', '1/6'], '3 even faces (2, 4, 6) out of 6.'],
    ['rolling a fair die and getting a number > 4', '1/3', ['1/2', '1/6', '2/3'], 'Only 5 and 6 out of 6 faces.'],
    ['rolling a fair die and getting a prime number', '1/2', ['1/3', '2/3', '5/6'], 'Primes on a die are 2, 3, 5 (3/6 = 1/2).'],
    ['drawing a red card from a standard 52-card deck', '1/2', ['1/4', '1/13', '3/4'], '26 red cards out of 52.'],
    ['drawing an ace from a standard 52-card deck', '1/13', ['1/4', '4/13', '1/26'], '4 aces out of 52 = 1/13.'],
    ['drawing a spade from a standard 52-card deck', '1/4', ['1/2', '1/13', '3/4'], '13 spades out of 52 = 1/4.'],
    ['rolling 2 fair dice and getting sum 7', '1/6', ['1/12', '1/9', '5/36'], '6 pairs sum to 7 out of 36 outcomes.'],
    ['rolling 2 fair dice and getting sum 2', '1/36', ['1/18', '1/12', '1/6'], 'Only (1,1) out of 36 outcomes.'],
  ];
  for (const [ev, ans, dist, exp] of probData) {
    add('Probability', 'Medium', `What is the probability of ${ev}?`, ans, dist, exp, 'P(E) = Favorable / Total');
  }

  // 8. Permutations & Combinations (10)
  const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
  const nCr = (n, r) => fact(n) / (fact(r) * fact(n - r));
  for (const [n, r] of [[5,2],[6,2],[6,3],[7,2],[8,2],[5,3],[4,2],[9,2],[7,3],[8,3]]) {
    const ans = nCr(n, r);
    add('Permutations & Combinations', 'Medium',
      `In how many ways can you choose ${r} distinct items from ${n} items?`,
      ans, [ans + r, ans * r, fact(n) / fact(n - r), Math.max(1, ans - 2)],
      `C(${n}, ${r}) = ${n}! / (${r}! × ${n - r}!) = ${ans}.`,
      'nCr = n! / (r!(n-r)!)'
    );
  }

  // 9. Number System (10)
  for (let n = 10; n < 20; n++) {
    const sum = (n * (n + 1)) / 2;
    add('Number System', 'Easy',
      `What is the sum of the first ${n} positive integers?`,
      sum, [sum + n, sum - n, n * n, sum + 5],
      `${n} × (${n} + 1) / 2 = ${sum}.`,
      'Sum = n(n+1)/2'
    );
  }

  // 10. Interest (10)
  for (const [p, r, t] of [[1000,10,2],[2000,5,3],[5000,8,2],[1500,6,4],[4000,10,3],[2500,12,2],[3000,5,4],[1200,10,5],[6000,7,2],[800,15,2]]) {
    const si = (p * r * t) / 100;
    add('Interest', 'Easy',
      `Find the simple interest on ₹${p} at ${r}% per annum for ${t} years.`,
      `₹${si}`, [`₹${si + 50}`, `₹${si - 20}`, `₹${si * 2}`, `₹${p + si}`],
      `SI = (${p} × ${r} × ${t}) / 100 = ₹${si}.`,
      'SI = (P × R × T) / 100'
    );
  }

  // 11. Logical Reasoning (10)
  for (let k = 1; k <= 10; k++) {
    const a = k * 3, b = a + k + 2;
    add('Logical Reasoning', 'Medium',
      `If all Alpha are Beta, and ${a} items are Alpha while ${b} items are Beta, how many Alpha items are definitely Beta?`,
      a, [b, b - a, 0, a + b],
      `Since every Alpha is a Beta, all ${a} Alpha items must be Beta.`,
      'Subset relation: A ⊆ B => |A ∩ B| = |A|'
    );
  }

  // 12. Coding-Decoding (10)
  const words = ['CODE','JAVA','DATA','NODE','TREE','HEAP','LIST','SORT','HASH','EDGE'];
  words.forEach((w, idx) => {
    const shift = (idx % 3) + 1;
    const enc = w.split('').map((ch) => String.fromCharCode(((ch.charCodeAt(0) - 65 + shift) % 26) + 65)).join('');
    const wrong1 = w.split('').map((ch) => String.fromCharCode(((ch.charCodeAt(0) - 65 + shift + 1) % 26) + 65)).join('');
    const wrong2 = w.split('').map((ch) => String.fromCharCode(((ch.charCodeAt(0) - 65 + 26 - shift) % 26) + 65)).join('');
    const wrong3 = enc.split('').reverse().join('');
    add('Coding-Decoding', 'Easy',
      `In a Caesar shift cipher adding +${shift} to each letter, how is "${w}" encoded?`,
      enc, [wrong1, wrong2, wrong3],
      `Shift each letter in ${w} forward by ${shift} positions => ${enc}.`,
      'C = (P + k) mod 26'
    );
  });

  // 13. Number Series (10)
  for (let n = 4; n <= 13; n++) {
    const seq = [n - 3, n - 2, n - 1, n].map((x) => x * (x + 1));
    const next = (n + 1) * (n + 2);
    add('Number Series', 'Easy',
      `Find the next term in the series: ${seq.join(', ')}, ?`,
      next, [next + 2, next - 2, next + n, n * n],
      `Pattern is k(k+1): next term is ${n + 1} × ${n + 2} = ${next}.`,
      'a_k = k(k + 1)'
    );
  }

  // 14. Seating Arrangement (10)
  for (let n = 3; n <= 12; n++) {
    const ways = n <= 6 ? fact(n - 1) : `${n - 1}!`;
    const wrong = n <= 6 ? [fact(n), fact(n - 1) + n, n * (n - 1)] : [`${n}!`, `${n - 2}!`, `${n * 2}`];
    add('Seating Arrangement', 'Medium',
      `In how many distinct ways can ${n} people be seated around a circular table (rotations identical)?`,
      ways, wrong,
      `Fixing one seat removes rotational duplicates, leaving (${n} - 1)! = ${ways} arrangements.`,
      'Circular permutations = (n - 1)!'
    );
  }

  // 15. Verbal Ability (10)
  const verbal = [
    ['Choose the synonym of "CONCISE".', 'Brief', ['Verbose', 'Lengthy', 'Vague'], 'Concise means expressing clearly in few words.'],
    ['Choose the antonym of "ROBUST".', 'Fragile', ['Sturdy', 'Resilient', 'Strong'], 'Fragile is the opposite of strong/robust.'],
    ['Choose the synonym of "AMBIGUOUS".', 'Unclear', ['Exact', 'Explicit', 'Definite'], 'Ambiguous means open to more than one interpretation.'],
    ['Choose the antonym of "OPTIMISTIC".', 'Pessimistic', ['Hopeful', 'Confident', 'Positive'], 'Pessimistic expects unfavorable outcomes.'],
    ['Choose the synonym of "MITIGATE".', 'Alleviate', ['Worsen', 'Amplify', 'Ignore'], 'Mitigate means to make less severe.'],
    ['Choose the antonym of "SCARCE".', 'Abundant', ['Rare', 'Limited', 'Meager'], 'Abundant means plentiful.'],
    ['Choose the synonym of "PRAGMATIC".', 'Practical', ['Idealistic', 'Impractical', 'Reckless'], 'Pragmatic focuses on sensible practical results.'],
    ['Choose the antonym of "TRANSPARENT".', 'Opaque', ['Clear', 'Open', 'Honest'], 'Opaque blocks clarity or visibility.'],
    ['Choose the correctly spelled word.', 'Occurrence', ['Occurence', 'Ocurrence', 'Occurrance'], 'Occurrence has double c and double r.'],
    ['Choose the correctly spelled word.', 'Separate', ['Seperate', 'Separete', 'Seperete'], 'Remember "a rat" inside sep-a-rate.'],
  ];
  for (const [prompt, ans, dist, exp] of verbal) {
    add('Verbal Ability', 'Easy', prompt, ans, dist, exp, 'Vocabulary & Standard English');
  }

  return qs;
}

const APTITUDE_QUESTIONS_150 = buildAptitude150();

module.exports = { APTITUDE_QUESTIONS_150 };
