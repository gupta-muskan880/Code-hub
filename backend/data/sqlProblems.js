/**
 * Original, verified SQL interview problems covering SELECT, WHERE, JOIN,
 * GROUP BY, HAVING, subqueries, CTEs, aggregates, window functions, and ranking.
 * Hidden test datasets are stripped from public API responses.
 */
const SQL_PROBLEMS = [
  {
    id: 'sql-001',
    title: 'High Earning Engineers',
    difficulty: 'Easy',
    topics: ['SELECT', 'WHERE'],
    description: 'Return the name and salary of all employees in the "Engineering" department earning strictly more than 90000, ordered by salary descending.',
    schemaDescription: 'employees(id INT, name TEXT, department TEXT, salary INT)',
    starterSql: 'SELECT name, salary\nFROM employees\nWHERE department = \'Engineering\'\n  AND salary > 90000\nORDER BY salary DESC;',
    referenceSql: 'SELECT name, salary FROM employees WHERE department = \'Engineering\' AND salary > 90000 ORDER BY salary DESC',
    orderSensitive: true,
    datasets: [
      {
        isHidden: false,
        setupSql: `CREATE TABLE employees(id INT, name TEXT, department TEXT, salary INT);
INSERT INTO employees VALUES (1,'Asha','Engineering',120000),(2,'Rohan','Sales',95000),(3,'Maya','Engineering',88000),(4,'Vikram','Engineering',105000);`,
      },
      {
        isHidden: true,
        setupSql: `CREATE TABLE employees(id INT, name TEXT, department TEXT, salary INT);
INSERT INTO employees VALUES (1,'Dev','Engineering',90000),(2,'Isha','Engineering',91000),(3,'Neha','HR',150000);`,
      },
    ],
  },
  {
    id: 'sql-002',
    title: 'Department Average Salary',
    difficulty: 'Easy',
    topics: ['GROUP BY', 'Aggregate'],
    description: 'Compute the average salary (rounded to 2 decimals) per department, only for departments with average salary >= 80000.',
    schemaDescription: 'employees(id INT, name TEXT, department TEXT, salary INT)',
    starterSql: 'SELECT department, ROUND(AVG(salary), 2) AS avg_salary\nFROM employees\nGROUP BY department\nHAVING AVG(salary) >= 80000;',
    referenceSql: 'SELECT department, ROUND(AVG(salary), 2) AS avg_salary FROM employees GROUP BY department HAVING AVG(salary) >= 80000',
    orderSensitive: false,
    datasets: [
      {
        isHidden: false,
        setupSql: `CREATE TABLE employees(id INT, name TEXT, department TEXT, salary INT);
INSERT INTO employees VALUES (1,'A','Eng',100000),(2,'B','Eng',90000),(3,'C','Ops',70000),(4,'D','Ops',75000),(5,'E','Data',85000);`,
      },
      {
        isHidden: true,
        setupSql: `CREATE TABLE employees(id INT, name TEXT, department TEXT, salary INT);
INSERT INTO employees VALUES (1,'X','AI',80000),(2,'Y','QA',60000);`,
      },
    ],
  },
  {
    id: 'sql-003',
    title: 'Customers Without Orders',
    difficulty: 'Easy',
    topics: ['JOIN', 'WHERE'],
    description: 'Find the names of customers who have never placed an order.',
    schemaDescription: 'customers(id INT, name TEXT), orders(id INT, customer_id INT, amount INT)',
    starterSql: 'SELECT c.name\nFROM customers c\nLEFT JOIN orders o ON c.id = o.customer_id\nWHERE o.id IS NULL;',
    referenceSql: 'SELECT c.name FROM customers c LEFT JOIN orders o ON c.id = o.customer_id WHERE o.id IS NULL',
    orderSensitive: false,
    datasets: [
      {
        isHidden: false,
        setupSql: `CREATE TABLE customers(id INT, name TEXT); CREATE TABLE orders(id INT, customer_id INT, amount INT);
INSERT INTO customers VALUES (1,'Ananya'),(2,'Kabir'),(3,'Zoya');
INSERT INTO orders VALUES (10,1,250),(11,1,400);`,
      },
      {
        isHidden: true,
        setupSql: `CREATE TABLE customers(id INT, name TEXT); CREATE TABLE orders(id INT, customer_id INT, amount INT);
INSERT INTO customers VALUES (1,'Solo');`,
      },
    ],
  },
  {
    id: 'sql-004',
    title: 'Second Highest Salary',
    difficulty: 'Medium',
    topics: ['Subquery', 'Aggregate'],
    description: 'Return the second highest distinct salary from employees (or NULL if fewer than two distinct salaries exist).',
    schemaDescription: 'employees(id INT, salary INT)',
    starterSql: 'SELECT MAX(salary) AS second_highest\nFROM employees\nWHERE salary < (SELECT MAX(salary) FROM employees);',
    referenceSql: 'SELECT MAX(salary) AS second_highest FROM employees WHERE salary < (SELECT MAX(salary) FROM employees)',
    orderSensitive: false,
    datasets: [
      {
        isHidden: false,
        setupSql: `CREATE TABLE employees(id INT, salary INT); INSERT INTO employees VALUES (1,100),(2,200),(3,300),(4,300);`,
      },
      {
        isHidden: true,
        setupSql: `CREATE TABLE employees(id INT, salary INT); INSERT INTO employees VALUES (1,500),(2,500);`,
      },
    ],
  },
  {
    id: 'sql-005',
    title: 'Top Earner Per Department (Window Rank)',
    difficulty: 'Medium',
    topics: ['CTE', 'Window Function', 'Ranking'],
    description: 'Using a CTE and DENSE_RANK(), return department, name, and salary for the highest-paid employee(s) in each department.',
    schemaDescription: 'employees(id INT, name TEXT, department TEXT, salary INT)',
    starterSql: 'WITH ranked AS (\n  SELECT department, name, salary,\n    DENSE_RANK() OVER (PARTITION BY department ORDER BY salary DESC) AS rnk\n  FROM employees\n)\nSELECT department, name, salary FROM ranked WHERE rnk = 1;',
    referenceSql: 'WITH ranked AS (SELECT department, name, salary, DENSE_RANK() OVER (PARTITION BY department ORDER BY salary DESC) AS rnk FROM employees) SELECT department, name, salary FROM ranked WHERE rnk = 1',
    orderSensitive: false,
    datasets: [
      {
        isHidden: false,
        setupSql: `CREATE TABLE employees(id INT, name TEXT, department TEXT, salary INT);
INSERT INTO employees VALUES (1,'A','Eng',120),(2,'B','Eng',120),(3,'C','Eng',90),(4,'D','HR',80),(5,'E','HR',95);`,
      },
      {
        isHidden: true,
        setupSql: `CREATE TABLE employees(id INT, name TEXT, department TEXT, salary INT);
INSERT INTO employees VALUES (1,'X','ML',200),(2,'Y','ML',150);`,
      },
    ],
  },
  {
    id: 'sql-006',
    title: 'Duplicate Emails Finder',
    difficulty: 'Easy',
    topics: ['GROUP BY', 'HAVING'],
    description: 'Return all email addresses that appear more than once in the users table.',
    schemaDescription: 'users(id INT, email TEXT)',
    starterSql: 'SELECT email\nFROM users\nGROUP BY email\nHAVING COUNT(*) > 1;',
    referenceSql: 'SELECT email FROM users GROUP BY email HAVING COUNT(*) > 1',
    orderSensitive: false,
    datasets: [
      {
        isHidden: false,
        setupSql: `CREATE TABLE users(id INT, email TEXT); INSERT INTO users VALUES (1,'a@nq.dev'),(2,'b@nq.dev'),(3,'a@nq.dev');`,
      },
      {
        isHidden: true,
        setupSql: `CREATE TABLE users(id INT, email TEXT); INSERT INTO users VALUES (1,'x@nq.dev'),(2,'y@nq.dev');`,
      },
    ],
  },
  {
    id: 'sql-007',
    title: 'Running Total Revenue',
    difficulty: 'Medium',
    topics: ['Window Function', 'Aggregate'],
    description: 'Return sale_date, amount, and cumulative running total ordered by sale_date ascending.',
    schemaDescription: 'sales(sale_date TEXT, amount INT)',
    starterSql: 'SELECT sale_date, amount,\n  SUM(amount) OVER (ORDER BY sale_date) AS running_total\nFROM sales\nORDER BY sale_date;',
    referenceSql: 'SELECT sale_date, amount, SUM(amount) OVER (ORDER BY sale_date) AS running_total FROM sales ORDER BY sale_date',
    orderSensitive: true,
    datasets: [
      {
        isHidden: false,
        setupSql: `CREATE TABLE sales(sale_date TEXT, amount INT); INSERT INTO sales VALUES ('2026-01-01',100),('2026-01-02',250),('2026-01-03',150);`,
      },
      {
        isHidden: true,
        setupSql: `CREATE TABLE sales(sale_date TEXT, amount INT); INSERT INTO sales VALUES ('2026-02-01',50),('2026-02-02',75);`,
      },
    ],
  },
  {
    id: 'sql-008',
    title: 'Employees Earning More Than Manager',
    difficulty: 'Easy',
    topics: ['JOIN', 'Self Join'],
    description: 'Return names of employees whose salary exceeds their direct manager salary.',
    schemaDescription: 'employees(id INT, name TEXT, salary INT, manager_id INT)',
    starterSql: 'SELECT e.name\nFROM employees e\nJOIN employees m ON e.manager_id = m.id\nWHERE e.salary > m.salary;',
    referenceSql: 'SELECT e.name FROM employees e JOIN employees m ON e.manager_id = m.id WHERE e.salary > m.salary',
    orderSensitive: false,
    datasets: [
      {
        isHidden: false,
        setupSql: `CREATE TABLE employees(id INT, name TEXT, salary INT, manager_id INT);
INSERT INTO employees VALUES (1,'Boss',100,NULL),(2,'Dev',120,1),(3,'Jr',80,1);`,
      },
      {
        isHidden: true,
        setupSql: `CREATE TABLE employees(id INT, name TEXT, salary INT, manager_id INT);
INSERT INTO employees VALUES (1,'Lead',90,NULL),(2,'Eng',90,1);`,
      },
    ],
  },
];

const { EXTRA_SQL_PROBLEMS } = require('./sqlProblemsExtra');

const ALL_SQL_PROBLEMS = [...SQL_PROBLEMS, ...EXTRA_SQL_PROBLEMS];

function sanitizeSqlProblem(p) {
  return {
    id: p.id,
    title: p.title,
    difficulty: p.difficulty,
    topics: p.topics,
    description: p.description,
    schemaDescription: p.schemaDescription,
    starterSql: p.starterSql,
    orderSensitive: p.orderSensitive,
    publicDatasetCount: p.datasets.filter((d) => !d.isHidden).length,
    hiddenDatasetCount: p.datasets.filter((d) => d.isHidden).length,
  };
}

module.exports = { SQL_PROBLEMS: ALL_SQL_PROBLEMS, sanitizeSqlProblem };
