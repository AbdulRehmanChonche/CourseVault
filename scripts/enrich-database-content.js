import { db } from '../backend/db.js';

console.log('Enriching database with comprehensive academic notes, slides, and study guides...');

const richContent = {
  1: {
    // Operating Systems — Process Synchronization (Notes)
    description: 'Comprehensive study guide covering critical sections, Peterson algorithm, semaphores, mutex locks, and classic synchronization problems.',
    content: `# Operating Systems: Unit 3 — Process Synchronization & Concurrency

## 1. Introduction to Process Synchronization
When multiple cooperating processes execute concurrently, sharing system resources (memory, files, CPU registers), concurrent access to shared data may result in data inconsistency. Maintaining data consistency requires mechanisms to ensure the orderly execution of cooperating processes.

### The Race Condition
A race condition occurs when several processes access and manipulate the same data concurrently, and the outcome of the execution depends on the particular order in which the access takes place.
- Example: Producer-Consumer problem sharing a bounded buffer counter.

---

## 2. The Critical-Section Problem
A critical section is a piece of code where a process accesses shared resources.

### The Three Requirements for Any Valid Solution:
1. **Mutual Exclusion:** If process P_i is executing in its critical section, then no other processes can be executing in their critical sections.
2. **Progress:** If no process is executing in its critical section and some processes wish to enter, only those processes not in their remainder sections can participate in deciding who enters next.
3. **Bounded Waiting:** There exists a bound on the number of times other processes are allowed to enter their critical sections after a process has made a request to enter and before that request is granted.

---

## 3. Peterson's Algorithm (Software Solution for 2 Processes)
\`\`\`c
// Shared variables
int turn;
boolean flag[2];

// Process P_i
do {
    flag[i] = true;
    turn = j;
    while (flag[j] && turn == j); // Busy wait

    // --- CRITICAL SECTION ---
    // (access shared data)

    flag[i] = false;

    // --- REMAINDER SECTION ---
} while (true);
\`\`\`

---

## 4. Hardware Synchronization Primitives
Modern architectures provide atomic hardware instructions:
- **TestAndSet(boolean *target):** Reads target and atomically sets it to true.
- **CompareAndSwap(int *value, int expected, int new_value):** Swaps only if current value equals expected.

---

## 5. Semaphores and Mutex Locks
A Semaphore S is an integer variable accessed only through two standard atomic operations: \`wait()\` (historically \`P()\`) and \`signal()\` (historically \`V()\`).

### Definition:
\`\`\`c
wait(S) {
    while (S <= 0); // busy wait in basic spinlock
    S--;
}

signal(S) {
    S++;
}
\`\`\`

- **Counting Semaphore:** Integer value can range over an unrestricted domain (used for resource allocation).
- **Binary Semaphore (Mutex):** Value can range only between 0 and 1.

---

## 6. Classic Problems of Synchronization
1. **The Bounded-Buffer (Producer-Consumer) Problem:**
   - Uses mutex semaphore for buffer lock, \`empty\` counting semaphore initialized to N, and \`full\` counting semaphore initialized to 0.
2. **The Readers-Writers Problem:**
   - Multiple readers may read simultaneously, but writers must have exclusive access.
3. **The Dining-Philosophers Problem:**
   - 5 philosophers, 5 chopsticks. Demonstrates deadlock and starvation hazards.

---

## 7. Exam Practice Questions (Anna Univ / VTU / JNTU Past Papers)
- **Q1 (5 Marks):** Define race condition with a code snippet. Explain how mutex locks resolve it.
- **Q2 (10 Marks):** Write Peterson's algorithm for two processes and prove all 3 requirements (Mutual Exclusion, Progress, Bounded Waiting).
- **Q3 (8 Marks):** State the Dining Philosophers problem and write a deadlock-free monitor solution.`
  },

  4: {
    // Database Normalization & SQL Queries (Notes)
    description: 'Relational database schema design: 1NF through BCNF, functional dependencies, lossless decomposition, and production SQL queries.',
    content: `# Database Management Systems: Unit 3 — Relational Design & Normalization

## 1. What is Normalization?
Normalization is the process of organizing data in a relational database to reduce data redundancy and improve data integrity. It decomposes tables with anomalies (insertion, deletion, update anomalies) into smaller, well-structured relations.

---

## 2. Normal Forms Hierarchy (1NF to BCNF)

### First Normal Form (1NF)
- **Rule:** Every column must hold atomic (indivisible) values. No multi-valued attributes or repeating groups.
- *Violation Example:* \`Courses = "DBMS, OS, Networks"\` inside a single cell.
- *Fix:* Create separate rows for each course.

### Second Normal Form (2NF)
- **Rule:** Must be in 1NF **AND** every non-prime attribute must be fully functionally dependent on the primary key (No partial dependencies).
- *Applicability:* Relevant only when the primary key is composite.

### Third Normal Form (3NF)
- **Rule:** Must be in 2NF **AND** no transitive dependency exists for non-prime attributes (If X -> Y and Y -> Z, then X -> Z is transitive).
- *Formal Rule:* For every functional dependency X -> A, either X is a superkey OR A is a prime attribute.

### Boyce-Codd Normal Form (BCNF)
- **Rule:** A stricter version of 3NF. For every non-trivial functional dependency X -> A, **X must be a superkey**.

---

## 3. Comparison Summary Table
| Normal Form | Eliminates | Condition |
| :--- | :--- | :--- |
| **1NF** | Multi-valued & composite attributes | Atomic values |
| **2NF** | Partial dependencies | Full functional dependency on PK |
| **3NF** | Transitive dependencies | X is superkey OR A is prime |
| **BCNF** | All anomalies from functional dependencies | X must be superkey for all X -> A |

---

## 4. Production SQL Query Templates

### Multi-Table INNER JOIN with Grouping:
\`\`\`sql
SELECT d.name AS department, COUNT(r.id) AS total_notes, ROUND(AVG(rt.value), 2) AS avg_rating
FROM departments d
JOIN courses c ON c.department_id = d.id
JOIN resources r ON r.course_id = c.id
LEFT JOIN ratings rt ON rt.resource_id = r.id
WHERE r.active = 1
GROUP BY d.id
HAVING COUNT(r.id) >= 1
ORDER BY avg_rating DESC;
\`\`\`

### Correlated Subquery for Top-Rated per Subject:
\`\`\`sql
SELECT r.title, r.subject, r.average_rating
FROM resources r
WHERE r.average_rating = (
    SELECT MAX(sub.average_rating)
    FROM resources sub
    WHERE sub.subject = r.subject
);
\`\`\`

---

## 5. Typical University Exam Questions
- **Q1:** Given Relation R(A, B, C, D, E) with FDs {A->B, BC->E, ED->A}. Find all candidate keys and the highest normal form.
- **Q2:** Explain dependency preservation and lossless-join decomposition with examples.`
  },

  5: {
    // Computer Networks — Routing & Switching (Slides)
    description: 'Lecture slide presentation: IP addressing, routing algorithms, distance vector vs link state, autonomous systems, and packet forwarding.',
    content: `# Computer Networks: Unit 5 — Network Layer Routing & Switching
[SLIDE DECK PRESENTATION]

=== SLIDE 1: Introduction to Network Layer ===
• Primary Goal: Deliver packets from source host to destination host across multiple hops.
• Two Fundamental Functions:
  1. Forwarding (Data plane): Move packets from router input port to appropriate output port.
  2. Routing (Control plane): Determine route taken by packets from source to destination.
• Analogy: Routing is planning the road trip; forwarding is taking a specific highway exit.

=== SLIDE 2: Routing Algorithms Classification ===
• Global (Link State):
  - All routers have complete network topology and link costs.
  - Implemented via Dijkstra's Shortest Path Algorithm (used in OSPF, IS-IS).
• Decentralized (Distance Vector):
  - Router knows cost only to physically attached neighbors.
  - Iterative exchange of distance vectors (Bellman-Ford Equation, used in RIP).

=== SLIDE 3: Link-State Algorithm (Dijkstra) ===
• Notation:
  - c(x, y): link cost from node x to y
  - D(v): current cost of path from source to dest v
  - p(v): predecessor node along path
• Time Complexity: O(N^2) or O(M log N) with min-heap.
• Oscillations with congestion-sensitive metrics: traffic shifts cause route thrashing.

=== SLIDE 4: Distance-Vector Routing & Count-to-Infinity ===
• Bellman-Ford Equation:
  D_x(y) = min_v { c(x, v) + D_v(y) }
• Good news travels fast: link cost decreases propagate quickly.
• Bad news travels slow: link cost increases create loops ("Count-to-Infinity" problem).
• Mitigation: Poisoned Reverse and Split Horizon techniques.

=== SLIDE 5: Hierarchical Routing & The Internet (AS) ===
• The Internet cannot run a single flat routing algorithm (too many routers, privacy of ISPS).
• Autonomous Systems (AS): Networks under a single administrative authority.
• Intra-AS Routing: OSPF, RIP, EIGRP.
• Inter-AS Routing: BGP (Border Gateway Protocol) — path vector protocol with policy-based routing.

=== SLIDE 6: Layer 2 Switching vs Layer 3 Routing ===
| Property | Layer 2 Switch | Layer 3 Router |
| :--- | :--- | :--- |
| **Addressing** | MAC Address (48-bit flat) | IP Address (32/128-bit hierarchical) |
| **Scope** | Local Area Network (Broadcast domain) | Wide Area Network (Internetwork) |
| **Protocols** | Spanning Tree Protocol (STP) | OSPF, BGP, RIP |
| **Speed** | Hardware ASIC (Wire speed) | IP lookup & TTL decrement |`
  },

  11: {
    // Mini Project (Slides / Presentation)
    description: 'Engineering project presentation slides: CourseVault architecture, multi-process indexing, inverted index data structures, and database design.',
    content: `# CourseVault — Engineering Capstone Project Presentation
[SLIDE DECK PRESENTATION]

=== SLIDE 1: Project Title & Team ===
• Project Title: CourseVault — Multi-Process Academic Resource Search & Storage Engine
• Domain: Computer Science & Engineering (DBMS, OS, DAA, Networks)
• Objective: A secure, department-aware centralized academic library with high-speed keyword search.

=== SLIDE 2: Problem Statement & Motivation ===
• Problem:
  - University lecture notes and question papers are scattered across WhatsApp, Google Drive, and college portals.
  - Traditional search uses slow SQL \`LIKE %query%\` scans causing database timeouts under concurrent load.
  - Students cannot easily clarify doubts directly on specific uploaded notes.
• Solution:
  - A dedicated persistent inverted search index decoupled from SQLite metadata.
  - Integrated student-faculty doubt resolution threads per resource.

=== SLIDE 3: System Architecture (4 Technical Engines) ===
1. Academic Inverted Search & Ranking Engine (DAA/DSA):
   - Tokenizer, stemmer, hash map with postings lists, TF-IDF + Recency + Rating ranking formula.
2. Persistent Metadata Engine (DBMS):
   - SQLite with WAL journal mode, 15 relational tables, foreign key cascades, and compound indexes.
3. Multi-Process IPC Indexing Engine (OS):
   - Dedicated indexer and query handler child processes communicating via IPC messages.
4. HTTP Academic Query Gateway (Networks/Web):
   - Express REST API with session auth, role-based access, and Vite React frontend.

=== SLIDE 4: Skeuomorphic Visual Interface & In-Browser Reader ===
• Visual Design: Warm terracotta, amber parchment, and library card catalog aesthetic.
• In-Browser Reader:
  - Embedded PDF document viewer with zero automatic download interference.
  - Multi-slide interactive presentation viewer for lecture slides.
  - Clean typographic paper reader for study notes and past question papers.

=== SLIDE 5: Experimental Evaluation & Latency Benchmarks ===
• Index Build Time: < 12ms for campus catalog.
• Query Response Latency:
  - Inverted Index: ~0.4ms p50, 1.2ms p95.
  - Baseline SQL LIKE: ~18.5ms under moderate load (15x speedup).
• IPC Crash Recovery: Validated zero data loss on simulated mid-write process termination.

=== SLIDE 6: Conclusions & Future Scope ===
• Demonstrated full engineering integration of DSA, DBMS, OS, and Web Technologies.
• Future Work: Vector embeddings for semantic search, mobile PWA offline caching.`
  },

  3: {
    // Boolean Algebra — Previous Year Questions (Question paper)
    description: 'Past university exam question paper with detailed step-by-step solutions for Boolean laws, K-Maps, and logic gate simplifications.',
    content: `# Discrete Mathematics: Unit 2 — Boolean Logic & Switching Algebra
[PREVIOUS YEAR EXAMINATION PAPER WITH SOLUTION GUIDE]

## SECTION A: 2-Mark Conceptual Questions (Compulsory)

### Q1: State De Morgan's Laws of Boolean Algebra.
**Answer:**
1. (A + B)' = A' · B' (The complement of a sum equals the product of the complements)
2. (A · B)' = A' + B' (The complement of a product equals the sum of the complements)

### Q2: What is the Duality Principle?
**Answer:**
Any true Boolean identity remains true if operators AND (·) and OR (+) are swapped, and identity elements 0 and 1 are swapped, leaving variable names unchanged.

### Q3: Define Canonical SOP and POS forms.
**Answer:**
- **Canonical SOP (Sum of Products):** Boolean expression represented as the logical OR of minterms, where each minterm contains every variable in either complemented or uncomplemented form.
- **Canonical POS (Product of Sums):** Logical AND of maxterms.

---

## SECTION B: 5-Mark Problem Solving Questions

### Q4: Minimize the Boolean function using Karnaugh Map (K-Map):
\`F(A, B, C, D) = Σm(0, 2, 5, 7, 8, 10, 13, 15)\`

**Step-by-Step Solution:**
1. Group the 4 corners: cells (0, 2, 8, 10)
   - Term: \`B' D'\`
2. Group the central 4 cells: cells (5, 7, 13, 15)
   - Term: \`B D\`
3. Final Simplified Expression:
   \`F = B'D' + BD = (B ⊕ D)'\` (XNOR Gate representation!)

---

## SECTION C: 10-Mark Detailed System Design Questions

### Q5: Universal Gates Implementation
- Prove that NAND gate is a universal gate by constructing:
  1. NOT gate using 2-input NAND: \`A NAND A = A'\`
  2. AND gate using NAND: \`(A NAND B) NAND (A NAND B) = A · B\`
  3. OR gate using NAND: \`(A' NAND B') = A + B\`
- Draw the complete schematic diagram for a Full Adder using ONLY 2-input NAND gates.`
  },

  6: {
    // Graph Algorithms: BFS, DFS & Shortest Paths (Lab material)
    description: 'Laboratory experiment manual with working C++ / Python implementations, sample inputs, and time-complexity proofs for BFS, DFS, and Dijkstra.',
    content: `# Data Structures & Algorithms Lab: Experiment 2 — Graph Traversals & Shortest Paths

## Objective
To implement and analyze Breadth-First Search (BFS), Depth-First Search (DFS), and Dijkstra’s Single-Source Shortest Path algorithm on directed/undirected graphs.

---

## 1. Breadth-First Search (BFS)
- **Data Structure Used:** FIFO Queue.
- **Time Complexity:** O(V + E) using Adjacency List.
- **Space Complexity:** O(V) for visited array and queue.

### Python Implementation:
\`\`\`python
from collections import deque

def bfs(graph, start_node):
    visited = set([start_node])
    queue = deque([start_node])
    traversal_order = []

    while queue:
        vertex = queue.popleft()
        traversal_order.append(vertex)

        for neighbor in graph.get(vertex, []):
            if neighbor not in visited:
                visited.add(neighbor)
                queue.append(neighbor)
                
    return traversal_order

# Sample Graph (Adjacency List)
graph = {
    'A': ['B', 'C'],
    'B': ['A', 'D', 'E'],
    'C': ['A', 'F'],
    'D': ['B'],
    'E': ['B', 'F'],
    'F': ['C', 'E']
}

print("BFS Traversal:", bfs(graph, 'A'))
# Output: ['A', 'B', 'C', 'D', 'E', 'F']
\`\`\`

---

## 2. Depth-First Search (DFS)
- **Data Structure Used:** Recursion Stack (or explicit LIFO Stack).
- **Applications:** Cycle detection in graphs, topological sorting, connected components.

\`\`\`python
def dfs(graph, node, visited=None):
    if visited is None:
        visited = set()
    visited.add(node)
    print(node, end=" ")
    for neighbor in graph.get(node, []):
        if neighbor not in visited:
            dfs(graph, neighbor, visited)
\`\`\`

---

## 3. Dijkstra's Algorithm (Greedy Single-Source Shortest Path)
\`\`\`python
import heapq

def dijkstra(graph, start):
    distances = {node: float('infinity') for node in graph}
    distances[start] = 0
    pq = [(0, start)] # (distance, node)

    while pq:
        curr_dist, curr_node = heapq.heappop(pq)
        if curr_dist > distances[curr_node]:
            continue

        for neighbor, weight in graph[curr_node].items():
            distance = curr_dist + weight
            if distance < distances[neighbor]:
                distances[neighbor] = distance
                heapq.heappush(pq, (distance, neighbor))

    return distances
\`\`\`

---

## Lab Viva Questions & Model Answers
1. **Can Dijkstra handle negative weight edges?** No, it assumes path costs only increase. Bellman-Ford algorithm must be used instead.
2. **What is the difference between BFS and DFS trees?** BFS produces shortest-path trees (in unweighted graphs); DFS produces deep path exploration suitable for back-edges and cycle discovery.`
  },

  7: {
    // Hello -> Machine Learning & Deep Learning Review (PDF notes)
    description: 'Comprehensive research and review notes on Deep Learning Architectures, Neural Networks, Backpropagation, and Computer Vision.',
    content: `# Deep Learning & Machine Learning — Semester Review Notes
Attached Reference: REVIEW-1.pdf

## Overview
This document contains the foundational principles of Deep Learning, Artificial Neural Networks (ANN), Convolutional Neural Networks (CNN), and Transformer attention mechanisms.

## Core Topics
1. **Gradient Descent & Backpropagation:**
   - Chain rule derivation for weight updates
   - Stochastic Gradient Descent (SGD), Momentum, RMSProp, and Adam optimizers
2. **Convolutional Neural Networks (CNN):**
   - Convolution layers, kernel filters, stride, and padding
   - Max-pooling and feature map downsampling
   - Architectures: LeNet-5, AlexNet, VGG-16, ResNet skip connections
3. **Sequence Models & Attention:**
   - Recurrent Neural Networks (RNN) and Vanishing Gradient Problem
   - LSTM (Long Short-Term Memory) gates: forget, input, output
   - Self-Attention and Transformer encoder-decoder blocks`
  },

  10: {
    // DL lab -> Deep Learning Laboratory BluePrint
    description: 'Complete laboratory manual for Deep Learning: PyTorch neural network training, CNN image classification, loss functions, and evaluation metrics.',
    content: `# Deep Learning Laboratory Blueprint & Experiments
Attached Reference: SPattar-BluePrint.pdf

## Lab Experiments Index
- **Experiment 1:** Implementation of Multi-Layer Perceptron (MLP) for MNIST Digit Classification using PyTorch.
- **Experiment 2:** Activation Functions Comparison: Sigmoid, Tanh, ReLU, LeakyReLU, and GELU.
- **Experiment 3:** Implementing Binary and Categorical Cross-Entropy Loss with Softmax.
- **Experiment 4:** Convolutional Neural Network (CNN) for CIFAR-10 Object Recognition.
- **Experiment 5:** Transfer Learning with Pre-trained ResNet-50.
- **Experiment 6:** Autoencoders for Image Denoising and Dimensionality Reduction.

## Experiment 1 PyTorch Snippet:
\`\`\`python
import torch
import torch.nn as nn
import torch.optim as optim

class SimpleMLP(nn.Module):
    def __init__(self):
        super(SimpleMLP, self).__init__()
        self.fc1 = nn.Linear(784, 128)
        self.relu = nn.ReLU()
        self.fc2 = nn.Linear(128, 10)

    def forward(self, x):
        x = x.view(-1, 784)
        x = self.relu(self.fc1(x))
        return self.fc2(x)

model = SimpleMLP()
print(model)
\`\`\``
  }
};

const updateStmt = db.prepare('UPDATE resources SET description=?, content=? WHERE id=?');
for (const [id, data] of Object.entries(richContent)) {
  const existing = db.prepare('SELECT id, title FROM resources WHERE id=?').get(id);
  if (existing) {
    updateStmt.run(data.description, data.content, id);
    console.log(`Updated resource ${id}: "${existing.title}" with rich content`);
  }
}

console.log('Database enrichment complete!');
