export interface TopicRule {
  topic: string;
  keywords: string[];
}

const TOPIC_RULES: TopicRule[] = [
  {
    topic: 'Data Structures',
    keywords: ['stack', 'queue', 'linked list', 'binary tree', 'avl', 'heap', 'hash table', 'graph traversal', 'lifo', 'fifo', 'array', 'trie', 'node', 'pointer', 'traversal', 'depth first', 'breadth first'],
  },
  {
    topic: 'Algorithms',
    keywords: ['quicksort', 'mergesort', 'binary search', 'dynamic programming', 'dijkstra', 'greedy', 'time complexity', 'big o', 'recursion', 'sorting', 'memoization', 'asymptotic', 'divide and conquer'],
  },
  {
    topic: 'Database Concepts',
    keywords: ['sql', 'rdbms', 'acid', 'primary key', 'foreign key', 'normalization', 'join', 'indexing', 'transaction', 'schema', 'nosql', 'relational', 'query', 'table', 'view', 'select', 'insert'],
  },
  {
    topic: 'Operating Systems',
    keywords: ['process', 'thread', 'deadlock', 'semaphore', 'paging', 'virtual memory', 'cpu scheduling', 'kernel', 'mutex', 'syscall', 'round robin', 'context switch', 'inter-process', 'page replacement'],
  },
  {
    topic: 'Computer Networks',
    keywords: ['tcp', 'udp', 'ip address', 'osi model', 'dns', 'http', 'router', 'subnet', 'mac address', 'packet', 'handshake', 'port', 'ethernet', 'bandwidth', 'latency', 'socket'],
  },
  {
    topic: 'Software Engineering',
    keywords: ['agile', 'scrum', 'design pattern', 'solid', 'singleton', 'refactoring', 'unit test', 'ci/cd', 'git', 'oop', 'inheritance', 'polymorphism', 'encapsulation', 'abstraction'],
  },
  {
    topic: 'Web Development',
    keywords: ['javascript', 'react', 'css', 'html', 'dom', 'api', 'rest', 'json', 'typescript', 'frontend', 'backend', 'state', 'component', 'props', 'hook', 'browser'],
  },
  {
    topic: 'Cybersecurity',
    keywords: ['encryption', 'firewall', 'malware', 'cipher', 'authentication', 'hash', 'ssl', 'tls', 'vulnerability', 'phishing', 'rsa', 'symmetric', 'asymmetric', 'jwt'],
  }
];

export function inferTopic(questionText: string, options: string[] = []): string {
  const combined = (questionText + ' ' + options.join(' ')).toLowerCase();
  
  let bestTopic = 'General Concepts';
  let maxMatches = 0;

  for (const rule of TOPIC_RULES) {
    let matches = 0;
    for (const kw of rule.keywords) {
      if (combined.includes(kw)) {
        matches++;
      }
    }
    if (matches > maxMatches) {
      maxMatches = matches;
      bestTopic = rule.topic;
    }
  }

  return bestTopic;
}

export function inferDifficulty(questionText: string, options: string[] = []): 'Easy' | 'Medium' | 'Hard' {
  const combined = questionText + ' ' + options.join(' ');
  const wordCount = combined.split(/\s+/).length;
  
  if (wordCount > 60 || /derive|proof|calculate|worst-case|scenario|optimal/i.test(combined)) {
    return 'Hard';
  } else if (wordCount > 25 || /compare|difference|explain|implement/i.test(combined)) {
    return 'Medium';
  }
  return 'Easy';
}

export function inferQuestionType(questionText: string, options: string[]): string {
  if (options.length === 2 && options.some(o => /true/i.test(o)) && options.some(o => /false/i.test(o))) {
    return 'True / False';
  }
  if (/problem|calculate|output of|following code|snippet/i.test(questionText)) {
    return 'Problem Solving';
  }
  if (/which of the following is used for|real-world|scenario|in case of/i.test(questionText)) {
    return 'Application';
  }
  return 'Conceptual';
}
