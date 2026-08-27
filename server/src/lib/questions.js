const MARKS_PER_TEST = 20;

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
  }
];

function serializeQuestion(question) {
  return {
    id: question.id,
    title: question.title,
    difficulty: question.difficulty,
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
    difficulty: question.difficulty
  }));
}

function getDefaultQuestion() {
  return QUESTION_BANK[0];
}

export { LANGUAGE_OPTIONS, MARKS_PER_TEST, getDefaultQuestion, getQuestionById, getQuestionList, serializeQuestion };
