import { Document, Paragraph, TextRun, HeadingLevel, Packer } from 'docx';
import fs from 'node:fs';
import path from 'node:path';

export const SAMPLE_DIR = path.resolve(process.cwd(), 'sample_files');
if (!fs.existsSync(SAMPLE_DIR)) {
  fs.mkdirSync(SAMPLE_DIR, { recursive: true });
}

export async function createSampleDocxFormatA(): Promise<Buffer> {
  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({
            text: 'Computer Science Core Assessment - Question Bank',
            heading: HeadingLevel.HEADING_1,
          }),
          new Paragraph({
            text: 'Instructions: Each question is followed by multiple choices. Correct answers are indicated below each question.',
          }),
          new Paragraph({ text: '' }),

          // Q1 - Data Structures
          new Paragraph({ children: [new TextRun({ text: '1. Which data structure follows the Last-In, First-Out (LIFO) principle?', bold: true })] }),
          new Paragraph({ text: 'A. Queue' }),
          new Paragraph({ text: 'B. Stack' }),
          new Paragraph({ text: 'C. Linked List' }),
          new Paragraph({ text: 'D. Binary Tree' }),
          new Paragraph({ text: 'Answer: B' }),
          new Paragraph({ text: 'Topic: Data Structures' }),
          new Paragraph({ text: 'Explanation: A stack is a linear data structure where elements are added and removed from the same end (top), adhering to LIFO.' }),
          new Paragraph({ text: '' }),

          // Q2 - Operating Systems
          new Paragraph({ children: [new TextRun({ text: '2. Which of the following CPU scheduling algorithms is non-preemptive?', bold: true })] }),
          new Paragraph({ text: 'A. Round Robin' }),
          new Paragraph({ text: 'B. Shortest Remaining Time First (SRTF)' }),
          new Paragraph({ text: 'C. First-Come, First-Served (FCFS)' }),
          new Paragraph({ text: 'D. Priority Scheduling (Preemptive version)' }),
          new Paragraph({ text: 'Answer: C' }),
          new Paragraph({ text: 'Topic: Operating Systems' }),
          new Paragraph({ text: 'Explanation: In FCFS, once a process gets CPU allocation, it keeps the CPU until it terminates or requests I/O.' }),
          new Paragraph({ text: '' }),

          // Q3 - Database Concepts
          new Paragraph({ children: [new TextRun({ text: '3. What does the "I" in ACID database properties stand for?', bold: true })] }),
          new Paragraph({ text: 'A. Integrity' }),
          new Paragraph({ text: 'B. Isolation' }),
          new Paragraph({ text: 'C. Iteration' }),
          new Paragraph({ text: 'D. Indexing' }),
          new Paragraph({ text: 'Answer: B' }),
          new Paragraph({ text: 'Topic: Database Concepts' }),
          new Paragraph({ text: 'Explanation: ACID stands for Atomicity, Consistency, Isolation, and Durability.' }),
          new Paragraph({ text: '' }),

          // Q4 - Algorithms
          new Paragraph({ children: [new TextRun({ text: '4. What is the average time complexity of QuickSort?', bold: true })] }),
          new Paragraph({ text: 'A. O(n)' }),
          new Paragraph({ text: 'B. O(n log n)' }),
          new Paragraph({ text: 'C. O(n^2)' }),
          new Paragraph({ text: 'D. O(log n)' }),
          new Paragraph({ text: 'Answer: B' }),
          new Paragraph({ text: 'Topic: Algorithms' }),
          new Paragraph({ text: 'Explanation: QuickSort averages O(n log n) comparisons when pivot partition balances the halves.' }),
          new Paragraph({ text: '' }),

          // Q5 - Operating Systems
          new Paragraph({ children: [new TextRun({ text: '5. Which condition is NOT necessary for a deadlock to occur?', bold: true })] }),
          new Paragraph({ text: 'A. Mutual Exclusion' }),
          new Paragraph({ text: 'B. Hold and Wait' }),
          new Paragraph({ text: 'C. Preemption Allowed' }),
          new Paragraph({ text: 'D. Circular Wait' }),
          new Paragraph({ text: 'Answer: C' }),
          new Paragraph({ text: 'Topic: Operating Systems' }),
          new Paragraph({ text: 'Explanation: Coffman condition requires "No Preemption" (resources cannot be forcibly confiscated), not preemption allowed.' }),
          new Paragraph({ text: '' }),

          // Q6 - Computer Networks
          new Paragraph({ children: [new TextRun({ text: '6. In the OSI model, which layer is responsible for end-to-end reliability and flow control?', bold: true })] }),
          new Paragraph({ text: 'A. Network Layer' }),
          new Paragraph({ text: 'B. Transport Layer' }),
          new Paragraph({ text: 'C. Data Link Layer' }),
          new Paragraph({ text: 'D. Session Layer' }),
          new Paragraph({ text: 'Answer: B' }),
          new Paragraph({ text: 'Topic: Computer Networks' }),
          new Paragraph({ text: 'Explanation: The Transport Layer (e.g. TCP) provides transparent and reliable transfer of data between end systems.' }),
          new Paragraph({ text: '' }),

          // Q7 - Data Structures
          new Paragraph({ children: [new TextRun({ text: '7. What is the worst-case lookup time in an unbalanced Binary Search Tree (BST)?', bold: true })] }),
          new Paragraph({ text: 'A. O(1)' }),
          new Paragraph({ text: 'B. O(log n)' }),
          new Paragraph({ text: 'C. O(n)' }),
          new Paragraph({ text: 'D. O(n log n)' }),
          new Paragraph({ text: 'Answer: C' }),
          new Paragraph({ text: 'Topic: Data Structures' }),
          new Paragraph({ text: 'Explanation: If elements are inserted in sorted order, an unbalanced BST degenerates into a linked list of length n.' }),
          new Paragraph({ text: '' }),

          // Q8 - Database Concepts
          new Paragraph({ children: [new TextRun({ text: '8. Which normal form eliminates transitive dependencies?', bold: true })] }),
          new Paragraph({ text: 'A. 1NF' }),
          new Paragraph({ text: 'B. 2NF' }),
          new Paragraph({ text: 'C. 3NF' }),
          new Paragraph({ text: 'D. BCNF' }),
          new Paragraph({ text: 'Answer: C' }),
          new Paragraph({ text: 'Topic: Database Concepts' }),
          new Paragraph({ text: 'Explanation: Third Normal Form (3NF) requires 2NF and that no non-prime attribute is transitively dependent on the primary key.' }),
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  return buffer;
}

export async function createSampleDocxFormatD(): Promise<Buffer> {
  // Format D with separate answer key at bottom
  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            text: 'System Engineering Practice Test (Separate Answer Key)',
            heading: HeadingLevel.HEADING_1,
          }),
          new Paragraph({ text: 'Questions:' }),
          new Paragraph({ text: '' }),

          new Paragraph({ children: [new TextRun({ text: '1. What data structure is commonly used to implement Breadth-First Search (BFS)?', bold: true })] }),
          new Paragraph({ text: 'A. Stack' }),
          new Paragraph({ text: 'B. Queue' }),
          new Paragraph({ text: 'C. Priority Queue' }),
          new Paragraph({ text: 'D. Hash Map' }),
          new Paragraph({ text: 'Topic: Data Structures' }),
          new Paragraph({ text: '' }),

          new Paragraph({ children: [new TextRun({ text: '2. Which protocol operates at the Application Layer to resolve domain names to IP addresses?', bold: true })] }),
          new Paragraph({ text: 'A. ARP' }),
          new Paragraph({ text: 'B. DNS' }),
          new Paragraph({ text: 'C. ICMP' }),
          new Paragraph({ text: 'D. BGP' }),
          new Paragraph({ text: 'Topic: Computer Networks' }),
          new Paragraph({ text: '' }),

          new Paragraph({ children: [new TextRun({ text: '3. What happens during a thrashing state in an Operating System?', bold: true })] }),
          new Paragraph({ text: 'A. CPU executes tasks at maximum efficiency' }),
          new Paragraph({ text: 'B. CPU spends more time swapping pages than executing instructions' }),
          new Paragraph({ text: 'C. Processes are indefinitely locked in a semaphore wait' }),
          new Paragraph({ text: 'D. Disk read head suffers mechanical failure' }),
          new Paragraph({ text: 'Topic: Operating Systems' }),
          new Paragraph({ text: '' }),

          new Paragraph({ children: [new TextRun({ text: '4. What is the time complexity of searching an element in a balanced AVL tree?', bold: true })] }),
          new Paragraph({ text: 'A. O(1)' }),
          new Paragraph({ text: 'B. O(log n)' }),
          new Paragraph({ text: 'C. O(n)' }),
          new Paragraph({ text: 'D. O(n log n)' }),
          new Paragraph({ text: 'Topic: Data Structures' }),
          new Paragraph({ text: '' }),

          new Paragraph({ text: '' }),
          new Paragraph({
            text: 'Answer Key',
            heading: HeadingLevel.HEADING_2,
          }),
          new Paragraph({ text: '1. B' }),
          new Paragraph({ text: '2. B' }),
          new Paragraph({ text: '3. B' }),
          new Paragraph({ text: '4. B' }),
        ],
      },
    ],
  });

  return await Packer.toBuffer(doc);
}
