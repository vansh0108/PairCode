const MARKS_PER_TEST = 20;

const QUESTION_TOPICS = {
  "sum-two-integers": "Math",
  "reverse-string": "Strings",
  "palindrome-check": "Strings",
  "max-of-three": "Arrays",
  "factorial-number": "Math",
  "fibonacci-number": "Dynamic Programming",
  "count-vowels": "Strings",
  "sort-three-numbers": "Sorting",
  "sum-of-array": "Arrays",
  "gcd-two-numbers": "Math",
  "count-even-numbers": "Arrays",
  "count-words": "Strings",
  "second-largest": "Arrays",
  "is-prime": "Math",
  "binary-search": "Binary Search",
  "two-sum": "Arrays",
  "missing-number": "Arrays",
  "power-of-two": "Bit Manipulation",
  "anagram-check": "Strings",
  "matrix-diagonal-sum": "Matrices",
  "longest-word": "Strings",
  "merge-sorted-arrays": "Sorting",
  "count-set-bits": "Bit Manipulation"
};

const LANGUAGE_OPTIONS = {
  cpp: {
    key: "cpp",
    label: "C++",
    monacoLanguage: "cpp",
    judge0LanguageId: 105
  },
  java: {
    key: "java",
    label: "Java",
    monacoLanguage: "java",
    judge0LanguageId: 91
  }
};

const QUESTION_BANK = [
  {
    id: "sum-two-integers",
    title: "Sum Two Integers",
    difficulty: "Easy",
    description:
      "You are given two integers separated by whitespace in standard input. Read both values and print their sum. Do not print extra text.",
    examples: [
      { input: "2 3", output: "5" },
      { input: "-4 10", output: "6" }
    ],
    visibleTests: [
      { input: "7 8", output: "15" },
      { input: "100 250", output: "350" }
    ],
    hiddenTests: [
      { input: "-20 5", output: "-15" },
      { input: "999 1", output: "1000" },
      { input: "42 -10", output: "32" }
    ],
    starterCode: {
      cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n  int a, b;\n  cin >> a >> b;\n\n  // Write your solution below.\n\n  return 0;\n}\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner scanner = new Scanner(System.in);\n    int a = scanner.nextInt();\n    int b = scanner.nextInt();\n\n    // Write your solution below.\n  }\n}\n`
    }
  },
  {
    id: "reverse-string",
    title: "Reverse String",
    difficulty: "Easy",
    description:
      "Read a single line from standard input and print the same string in reverse order. Preserve spaces and casing exactly.",
    examples: [
      { input: "paircode", output: "edocriap" },
      { input: "Hello World", output: "dlroW olleH" }
    ],
    visibleTests: [
      { input: "coding duel", output: "leud gnidoc" },
      { input: "abc123", output: "321cba" }
    ],
    hiddenTests: [
      { input: "A man a plan", output: "nalp a nam A" },
      { input: "room owner", output: "renwo moor" },
      { input: "monaco", output: "ocanom" }
    ],
    starterCode: {
      cpp: `#include <algorithm>\n#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n  string s;\n  getline(cin, s);\n\n  // Write your solution below.\n\n  return 0;\n}\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner scanner = new Scanner(System.in);\n    String s = scanner.nextLine();\n\n    // Write your solution below.\n  }\n}\n`
    }
  },
  {
    id: "palindrome-check",
    title: "Palindrome Check",
    difficulty: "Easy",
    description:
      "Read a single lowercase word from standard input. Print true if the word is a palindrome and false otherwise.",
    examples: [
      { input: "level", output: "true" },
      { input: "pair", output: "false" }
    ],
    visibleTests: [
      { input: "radar", output: "true" },
      { input: "coding", output: "false" }
    ],
    hiddenTests: [
      { input: "abba", output: "true" },
      { input: "hello", output: "false" },
      { input: "rotor", output: "true" }
    ],
    starterCode: {
      cpp: `#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n  string s;\n  cin >> s;\n\n  // Write your solution below.\n\n  return 0;\n}\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner scanner = new Scanner(System.in);\n    String s = scanner.next();\n\n    // Write your solution below.\n  }\n}\n`
    }
  },
  {
    id: "max-of-three",
    title: "Maximum Of Three Numbers",
    difficulty: "Easy",
    description:
      "Read three integers from standard input and print the largest value.",
    examples: [
      { input: "1 9 3", output: "9" },
      { input: "-5 -2 -10", output: "-2" }
    ],
    visibleTests: [
      { input: "12 7 19", output: "19" },
      { input: "4 4 2", output: "4" }
    ],
    hiddenTests: [
      { input: "0 -1 -2", output: "0" },
      { input: "99 23 98", output: "99" },
      { input: "5 17 17", output: "17" }
    ],
    starterCode: {
      cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n  int a, b, c;\n  cin >> a >> b >> c;\n\n  // Write your solution below.\n\n  return 0;\n}\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner scanner = new Scanner(System.in);\n    int a = scanner.nextInt();\n    int b = scanner.nextInt();\n    int c = scanner.nextInt();\n\n    // Write your solution below.\n  }\n}\n`
    }
  },
  {
    id: "factorial-number",
    title: "Factorial Number",
    difficulty: "Easy",
    description:
      "Read one non-negative integer n and print n factorial. You may assume 0 <= n <= 10.",
    examples: [
      { input: "4", output: "24" },
      { input: "0", output: "1" }
    ],
    visibleTests: [
      { input: "5", output: "120" },
      { input: "1", output: "1" }
    ],
    hiddenTests: [
      { input: "6", output: "720" },
      { input: "3", output: "6" },
      { input: "8", output: "40320" }
    ],
    starterCode: {
      cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n  int n;\n  cin >> n;\n\n  // Write your solution below.\n\n  return 0;\n}\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner scanner = new Scanner(System.in);\n    int n = scanner.nextInt();\n\n    // Write your solution below.\n  }\n}\n`
    }
  },
  {
    id: "fibonacci-number",
    title: "Nth Fibonacci Number",
    difficulty: "Medium",
    description:
      "Read one integer n and print the nth Fibonacci number using the sequence 0, 1, 1, 2, 3, 5, ... You may assume 0 <= n <= 30.",
    examples: [
      { input: "0", output: "0" },
      { input: "7", output: "13" }
    ],
    visibleTests: [
      { input: "5", output: "5" },
      { input: "10", output: "55" }
    ],
    hiddenTests: [
      { input: "1", output: "1" },
      { input: "8", output: "21" },
      { input: "12", output: "144" }
    ],
    starterCode: {
      cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n  int n;\n  cin >> n;\n\n  // Write your solution below.\n\n  return 0;\n}\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner scanner = new Scanner(System.in);\n    int n = scanner.nextInt();\n\n    // Write your solution below.\n  }\n}\n`
    }
  },
  {
    id: "count-vowels",
    title: "Count Vowels",
    difficulty: "Easy",
    description:
      "Read a single line and print how many English vowels (a, e, i, o, u in either uppercase or lowercase) appear in the string.",
    examples: [
      { input: "PairCode", output: "4" },
      { input: "rhythm", output: "0" }
    ],
    visibleTests: [
      { input: "hello world", output: "3" },
      { input: "AEIOU", output: "5" }
    ],
    hiddenTests: [
      { input: "Socket IO", output: "4" },
      { input: "bcd", output: "0" },
      { input: "Programming", output: "3" }
    ],
    starterCode: {
      cpp: `#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n  string s;\n  getline(cin, s);\n\n  // Write your solution below.\n\n  return 0;\n}\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner scanner = new Scanner(System.in);\n    String s = scanner.nextLine();\n\n    // Write your solution below.\n  }\n}\n`
    }
  },
  {
    id: "sort-three-numbers",
    title: "Sort Three Numbers",
    difficulty: "Easy",
    description:
      "Read three integers and print them in non-decreasing order separated by a single space.",
    examples: [
      { input: "3 1 2", output: "1 2 3" },
      { input: "5 5 1", output: "1 5 5" }
    ],
    visibleTests: [
      { input: "9 4 7", output: "4 7 9" },
      { input: "0 -1 1", output: "-1 0 1" }
    ],
    hiddenTests: [
      { input: "8 8 8", output: "8 8 8" },
      { input: "10 3 6", output: "3 6 10" },
      { input: "2 -5 -1", output: "-5 -1 2" }
    ],
    starterCode: {
      cpp: `#include <algorithm>\n#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n  int a, b, c;\n  cin >> a >> b >> c;\n\n  // Write your solution below.\n\n  return 0;\n}\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner scanner = new Scanner(System.in);\n    int a = scanner.nextInt();\n    int b = scanner.nextInt();\n    int c = scanner.nextInt();\n\n    // Write your solution below.\n  }\n}\n`
    }
  },
  {
    id: "sum-of-array",
    title: "Sum Of Array",
    difficulty: "Easy",
    description:
      "Read an integer n followed by n integers. Print the sum of the n integers.",
    examples: [
      { input: "4\n1 2 3 4", output: "10" },
      { input: "3\n5 -2 7", output: "10" }
    ],
    visibleTests: [
      { input: "5\n1 1 1 1 1", output: "5" },
      { input: "4\n10 20 30 40", output: "100" }
    ],
    hiddenTests: [
      { input: "3\n-1 -2 -3", output: "-6" },
      { input: "1\n99", output: "99" },
      { input: "6\n2 4 6 8 10 12", output: "42" }
    ],
    starterCode: {
      cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n  int n;\n  cin >> n;\n\n  // Write your solution below.\n\n  return 0;\n}\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner scanner = new Scanner(System.in);\n    int n = scanner.nextInt();\n\n    // Write your solution below.\n  }\n}\n`
    }
  },
  {
    id: "gcd-two-numbers",
    title: "Greatest Common Divisor",
    difficulty: "Medium",
    description:
      "Read two positive integers and print their greatest common divisor.",
    examples: [
      { input: "12 18", output: "6" },
      { input: "7 5", output: "1" }
    ],
    visibleTests: [
      { input: "24 36", output: "12" },
      { input: "81 27", output: "27" }
    ],
    hiddenTests: [
      { input: "100 25", output: "25" },
      { input: "14 21", output: "7" },
      { input: "17 19", output: "1" }
    ],
    starterCode: {
      cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n  int a, b;\n  cin >> a >> b;\n\n  // Write your solution below.\n\n  return 0;\n}\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner scanner = new Scanner(System.in);\n    int a = scanner.nextInt();\n    int b = scanner.nextInt();\n\n    // Write your solution below.\n  }\n}\n`
    }
  },
  {
    id: "count-even-numbers",
    title: "Count Even Numbers",
    difficulty: "Easy",
    description:
      "Read an integer n followed by n integers. Print how many of those integers are even.",
    examples: [
      { input: "5\n1 2 3 4 5", output: "2" },
      { input: "4\n2 4 6 8", output: "4" }
    ],
    visibleTests: [
      { input: "6\n10 11 12 13 14 15", output: "3" },
      { input: "3\n1 3 5", output: "0" }
    ],
    hiddenTests: [
      { input: "1\n2", output: "1" },
      { input: "5\n0 7 8 9 10", output: "3" },
      { input: "4\n-2 -3 -4 -5", output: "2" }
    ],
    starterCode: {
      cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n  int n;\n  cin >> n;\n\n  // Write your solution below.\n\n  return 0;\n}\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner scanner = new Scanner(System.in);\n    int n = scanner.nextInt();\n\n    // Write your solution below.\n  }\n}\n`
    }
  },
  {
    id: "count-words",
    title: "Count Words In A Line",
    difficulty: "Medium",
    description:
      "Read a full line and print how many words it contains. Words are separated by one or more spaces. Ignore leading and trailing spaces.",
    examples: [
      { input: "pair code duel", output: "3" },
      { input: "  hello   world  ", output: "2" }
    ],
    visibleTests: [
      { input: "one two three four", output: "4" },
      { input: "   single   ", output: "1" }
    ],
    hiddenTests: [
      { input: "", output: "0" },
      { input: "socket io chat", output: "3" },
      { input: "  split   by   spaces ", output: "3" }
    ],
    starterCode: {
      cpp: `#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n  string s;\n  getline(cin, s);\n\n  // Write your solution below.\n\n  return 0;\n}\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner scanner = new Scanner(System.in);\n    String s = scanner.nextLine();\n\n    // Write your solution below.\n  }\n}\n`
    }
  },
  {
    id: "second-largest",
    title: "Second Largest Number",
    difficulty: "Medium",
    description:
      "Read an integer n followed by n distinct integers. Print the second largest value. You may assume n >= 2.",
    examples: [
      { input: "4\n3 9 1 6", output: "6" },
      { input: "2\n8 5", output: "5" }
    ],
    visibleTests: [
      { input: "5\n10 4 8 2 6", output: "8" },
      { input: "3\n-1 -5 -3", output: "-3" }
    ],
    hiddenTests: [
      { input: "6\n1 2 3 4 5 6", output: "5" },
      { input: "4\n20 11 15 9", output: "15" },
      { input: "3\n100 50 75", output: "75" }
    ],
    starterCode: {
      cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n  int n;\n  cin >> n;\n\n  // Write your solution below.\n\n  return 0;\n}\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner scanner = new Scanner(System.in);\n    int n = scanner.nextInt();\n\n    // Write your solution below.\n  }\n}\n`
    }
  },
  {
    id: "is-prime",
    title: "Prime Number Check",
    difficulty: "Easy",
    description: "Read an integer n and print true if it is prime, otherwise print false. Values may range from 0 to 1,000,000.",
    examples: [{ input: "7", output: "true" }, { input: "12", output: "false" }],
    visibleTests: [{ input: "2", output: "true" }, { input: "1", output: "false" }],
    hiddenTests: [{ input: "0", output: "false" }, { input: "97", output: "true" }, { input: "100", output: "false" }],
    starterCode: {
      cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n  int n;\n  cin >> n;\n\n  // Write your solution below.\n\n  return 0;\n}\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner scanner = new Scanner(System.in);\n    int n = scanner.nextInt();\n\n    // Write your solution below.\n  }\n}\n`
    }
  },
  {
    id: "binary-search",
    title: "Binary Search",
    difficulty: "Medium",
    description: "Read n, then n ascending integers, then a target. Print its zero-based index, or -1 if the target is absent.",
    examples: [{ input: "5\n1 3 5 7 9\n7", output: "3" }, { input: "3\n2 4 6\n5", output: "-1" }],
    visibleTests: [{ input: "4\n1 4 8 10\n1", output: "0" }, { input: "6\n2 5 7 9 11 14\n14", output: "5" }],
    hiddenTests: [{ input: "1\n3\n3", output: "0" }, { input: "5\n1 2 3 4 5\n0", output: "-1" }, { input: "5\n1 2 3 4 5\n3", output: "2" }],
    starterCode: {
      cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n  int n;\n  cin >> n;\n  vector<int> values(n);\n  for (int &value : values) cin >> value;\n  int target;\n  cin >> target;\n\n  // Write your solution below.\n\n  return 0;\n}\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner scanner = new Scanner(System.in);\n    int n = scanner.nextInt();\n    int[] values = new int[n];\n    for (int i = 0; i < n; i++) values[i] = scanner.nextInt();\n    int target = scanner.nextInt();\n\n    // Write your solution below.\n  }\n}\n`
    }
  },
  {
    id: "two-sum",
    title: "Two Sum",
    difficulty: "Easy",
    description: "Read n, then n integers, then a target. Print the two distinct zero-based indices whose values sum to the target. Exactly one pair exists.",
    examples: [{ input: "4\n2 7 11 15\n9", output: "0 1" }, { input: "3\n3 2 4\n6", output: "1 2" }],
    visibleTests: [{ input: "4\n1 5 3 8\n11", output: "2 3" }, { input: "5\n4 6 1 9 2\n8", output: "0 1" }],
    hiddenTests: [{ input: "2\n0 5\n5", output: "0 1" }, { input: "4\n-2 7 3 9\n5", output: "0 2" }, { input: "3\n10 20 30\n50", output: "1 2" }],
    starterCode: {
      cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n  int n;\n  cin >> n;\n  vector<int> values(n);\n  for (int &value : values) cin >> value;\n  int target;\n  cin >> target;\n\n  // Write your solution below.\n\n  return 0;\n}\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner scanner = new Scanner(System.in);\n    int n = scanner.nextInt();\n    int[] values = new int[n];\n    for (int i = 0; i < n; i++) values[i] = scanner.nextInt();\n    int target = scanner.nextInt();\n\n    // Write your solution below.\n  }\n}\n`
    }
  },
  {
    id: "missing-number",
    title: "Missing Number",
    difficulty: "Easy",
    description: "Read n followed by n distinct integers from the range 0 to n. Print the one number missing from the range.",
    examples: [{ input: "3\n3 0 1", output: "2" }, { input: "2\n0 1", output: "2" }],
    visibleTests: [{ input: "4\n0 1 3 4", output: "2" }, { input: "5\n5 2 3 1 0", output: "4" }],
    hiddenTests: [{ input: "1\n0", output: "1" }, { input: "3\n1 2 3", output: "0" }, { input: "6\n6 4 2 3 5 0", output: "1" }],
    starterCode: {
      cpp: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n  int n;\n  cin >> n;\n  vector<int> values(n);\n  for (int &value : values) cin >> value;\n\n  // Write your solution below.\n\n  return 0;\n}\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner scanner = new Scanner(System.in);\n    int n = scanner.nextInt();\n    int[] values = new int[n];\n    for (int i = 0; i < n; i++) values[i] = scanner.nextInt();\n\n    // Write your solution below.\n  }\n}\n`
    }
  },
  {
    id: "power-of-two",
    title: "Power Of Two",
    difficulty: "Easy",
    description: "Read an integer n and print true if it is a positive power of two, otherwise print false.",
    examples: [{ input: "16", output: "true" }, { input: "18", output: "false" }],
    visibleTests: [{ input: "1", output: "true" }, { input: "0", output: "false" }],
    hiddenTests: [{ input: "-8", output: "false" }, { input: "1024", output: "true" }, { input: "1023", output: "false" }],
    starterCode: {
      cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n  long long n;\n  cin >> n;\n\n  // Write your solution below.\n\n  return 0;\n}\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner scanner = new Scanner(System.in);\n    long n = scanner.nextLong();\n\n    // Write your solution below.\n  }\n}\n`
    }
  },
  {
    id: "anagram-check",
    title: "Anagram Check",
    difficulty: "Easy",
    description: "Read two lowercase words on separate lines. Print true if they contain the same letters with the same frequencies, otherwise print false.",
    examples: [{ input: "listen\nsilent", output: "true" }, { input: "rat\ncar", output: "false" }],
    visibleTests: [{ input: "dusty\nstudy", output: "true" }, { input: "hello\nworld", output: "false" }],
    hiddenTests: [{ input: "a\na", output: "true" }, { input: "aab\nabb", output: "false" }, { input: "triangle\nintegral", output: "true" }],
    starterCode: {
      cpp: `#include <algorithm>\n#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n  string a, b;\n  getline(cin, a);\n  getline(cin, b);\n\n  // Write your solution below.\n\n  return 0;\n}\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner scanner = new Scanner(System.in);\n    String a = scanner.nextLine();\n    String b = scanner.nextLine();\n\n    // Write your solution below.\n  }\n}\n`
    }
  },
  {
    id: "matrix-diagonal-sum",
    title: "Matrix Diagonal Sum",
    difficulty: "Easy",
    description: "Read n and an n by n matrix of integers. Print the sum of its main diagonal.",
    examples: [{ input: "3\n1 2 3\n4 5 6\n7 8 9", output: "15" }, { input: "2\n-1 3\n4 8", output: "7" }],
    visibleTests: [{ input: "1\n42", output: "42" }, { input: "2\n1 2\n3 4", output: "5" }],
    hiddenTests: [{ input: "3\n0 1 2\n3 4 5\n6 7 8", output: "12" }, { input: "2\n-5 9\n8 -2", output: "-7" }, { input: "4\n1 0 0 0\n0 2 0 0\n0 0 3 0\n0 0 0 4", output: "10" }],
    starterCode: {
      cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n  int n;\n  cin >> n;\n  int matrix[100][100];\n  for (int i = 0; i < n; i++)\n    for (int j = 0; j < n; j++) cin >> matrix[i][j];\n\n  // Write your solution below.\n\n  return 0;\n}\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner scanner = new Scanner(System.in);\n    int n = scanner.nextInt();\n    int[][] matrix = new int[n][n];\n    for (int i = 0; i < n; i++)\n      for (int j = 0; j < n; j++) matrix[i][j] = scanner.nextInt();\n\n    // Write your solution below.\n  }\n}\n`
    }
  },
  {
    id: "longest-word",
    title: "Longest Word",
    difficulty: "Easy",
    description: "Read a line of words separated by spaces and print the longest word. If multiple words tie, print the first one.",
    examples: [{ input: "PairCode builds skills", output: "PairCode" }, { input: "one three six", output: "three" }],
    visibleTests: [{ input: "algorithm practice daily", output: "algorithm" }, { input: "red blue", output: "red" }],
    hiddenTests: [{ input: "single", output: "single" }, { input: "a bb ccc bb", output: "ccc" }, { input: "first second", output: "first" }],
    starterCode: {
      cpp: `#include <iostream>\n#include <sstream>\n#include <string>\nusing namespace std;\n\nint main() {\n  string line;\n  getline(cin, line);\n\n  // Write your solution below.\n\n  return 0;\n}\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner scanner = new Scanner(System.in);\n    String line = scanner.nextLine();\n\n    // Write your solution below.\n  }\n}\n`
    }
  },
  {
    id: "merge-sorted-arrays",
    title: "Merge Sorted Arrays",
    difficulty: "Medium",
    description: "Read n, m, then two ascending arrays of those lengths. Print all values in ascending order, separated by spaces.",
    examples: [{ input: "3 3\n1 3 5\n2 4 6", output: "1 2 3 4 5 6" }, { input: "2 2\n-2 4\n0 3", output: "-2 0 3 4" }],
    visibleTests: [{ input: "1 3\n7\n1 5 9", output: "1 5 7 9" }, { input: "2 1\n1 2\n3", output: "1 2 3" }],
    hiddenTests: [{ input: "0 2\n\n4 8", output: "4 8" }, { input: "3 3\n1 1 5\n1 2 2", output: "1 1 1 2 2 5" }, { input: "2 2\n-5 -1\n-4 0", output: "-5 -4 -1 0" }],
    starterCode: {
      cpp: `#include <algorithm>\n#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n  int n, m;\n  cin >> n >> m;\n  vector<int> a(n), b(m);\n  for (int &value : a) cin >> value;\n  for (int &value : b) cin >> value;\n\n  // Write your solution below.\n\n  return 0;\n}\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner scanner = new Scanner(System.in);\n    int n = scanner.nextInt(), m = scanner.nextInt();\n    int[] a = new int[n], b = new int[m];\n    for (int i = 0; i < n; i++) a[i] = scanner.nextInt();\n    for (int i = 0; i < m; i++) b[i] = scanner.nextInt();\n\n    // Write your solution below.\n  }\n}\n`
    }
  },
  {
    id: "count-set-bits",
    title: "Count Set Bits",
    difficulty: "Easy",
    description: "Read a non-negative integer n and print the number of 1 bits in its binary representation.",
    examples: [{ input: "11", output: "3" }, { input: "8", output: "1" }],
    visibleTests: [{ input: "0", output: "0" }, { input: "15", output: "4" }],
    hiddenTests: [{ input: "1", output: "1" }, { input: "1023", output: "10" }, { input: "256", output: "1" }],
    starterCode: {
      cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n  unsigned int n;\n  cin >> n;\n\n  // Write your solution below.\n\n  return 0;\n}\n`,
      java: `import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner scanner = new Scanner(System.in);\n    int n = scanner.nextInt();\n\n    // Write your solution below.\n  }\n}\n`
    }
  }
];

function serializeQuestion(question) {
  return {
    id: question.id,
    title: question.title,
    difficulty: question.difficulty,
    topic: QUESTION_TOPICS[question.id] ?? "General",
    description: question.description,
    examples: question.examples,
    visibleTests: question.visibleTests,
    visibleTestCount: question.visibleTests.length,
    hiddenTestCount: question.hiddenTests.length,
    totalTestCount: question.visibleTests.length + question.hiddenTests.length,
    marksPerTest: MARKS_PER_TEST,
    starterCode: question.starterCode
  };
}

function getQuestionById(questionId) {
  return QUESTION_BANK.find((question) => question.id === questionId) ?? QUESTION_BANK[0];
}

function getQuestionList() {
  return QUESTION_BANK.map((question) => ({
    id: question.id,
    title: question.title,
    difficulty: question.difficulty,
    topic: QUESTION_TOPICS[question.id] ?? "General"
  }));
}

function getDefaultQuestion() {
  return QUESTION_BANK[0];
}

function getDailyQuestion(date = new Date()) {
  const dayNumber = Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 86400000);
  return QUESTION_BANK[((dayNumber % QUESTION_BANK.length) + QUESTION_BANK.length) % QUESTION_BANK.length];
}

export { LANGUAGE_OPTIONS, MARKS_PER_TEST, getDailyQuestion, getDefaultQuestion, getQuestionById, getQuestionList, serializeQuestion };
