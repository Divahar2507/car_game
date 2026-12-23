/* ==========================================================================
   TurboLane — Learning Question Bank (Maths + Coding/Tech)
   Generates endless mental math gates + beginner coding/web/Git questions.
   Every question returns:
     { category, prompt, options: [str, str, str], answerIndex, explain }
   ========================================================================== */

(function (global) {
  'use strict';

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function makeNumericChoices(correct, spread) {
    const set = new Set([correct]);
    const step = Math.max(1, spread);
    let tries = 0;
    while (set.size < 3 && tries < 40) {
      tries++;
      const offset = randInt(1, 3) * step * (Math.random() < 0.5 ? -1 : 1);
      const candidate = correct + offset;
      if (candidate >= 0 || correct < 0) set.add(candidate);
    }
    while (set.size < 3) set.add(correct + set.size);
    const shuffled = shuffle([...set]);
    return {
      options: shuffled.map(String),
      answerIndex: shuffled.indexOf(correct)
    };
  }

  // Endless mental math generator scaling gently with level
  function generateMathQuestion(level) {
    const lv = Math.max(1, level || 1);
    const roll = Math.random();

    if (roll < 0.3) {
      // Addition
      const max = Math.min(20 + lv * 12, 99);
      const a = randInt(6, max);
      const b = randInt(4, max);
      const ans = a + b;
      const { options, answerIndex } = makeNumericChoices(ans, Math.random() < 0.5 ? 2 : 10);
      return {
        category: 'MATH',
        prompt: `${a} + ${b} = ?`,
        options,
        answerIndex,
        explain: `${a} + ${b} = ${ans}`
      };
    }

    if (roll < 0.55) {
      // Subtraction
      const max = Math.min(25 + lv * 12, 99);
      const a = randInt(15, max);
      const b = randInt(4, a - 1);
      const ans = a - b;
      const { options, answerIndex } = makeNumericChoices(ans, Math.random() < 0.5 ? 2 : 10);
      return {
        category: 'MATH',
        prompt: `${a} − ${b} = ?`,
        options,
        answerIndex,
        explain: `${a} − ${b} = ${ans}`
      };
    }

    if (roll < 0.8) {
      // Multiplication
      const maxA = Math.min(6 + lv * 2, 15);
      const a = randInt(3, maxA);
      const b = randInt(3, Math.min(12, 6 + lv));
      const ans = a * b;
      const { options, answerIndex } = makeNumericChoices(ans, a);
      return {
        category: 'MATH',
        prompt: `${a} × ${b} = ?`,
        options,
        answerIndex,
        explain: `${a} × ${b} = ${ans}`
      };
    }

    // Division or Square
    if (Math.random() < 0.5) {
      const n = randInt(3, Math.min(15, 7 + lv));
      const ans = n * n;
      const { options, answerIndex } = makeNumericChoices(ans, Math.max(2, n));
      return {
        category: 'MATH',
        prompt: `${n}² = ?`,
        options,
        answerIndex,
        explain: `${n} × ${n} = ${ans}`
      };
    }

    const divisor = randInt(2, Math.min(12, 5 + lv));
    const quotient = randInt(3, Math.min(15, 6 + lv));
    const dividend = divisor * quotient;
    const { options, answerIndex } = makeNumericChoices(quotient, 1);
    return {
      category: 'MATH',
      prompt: `${dividend} ÷ ${divisor} = ?`,
      options,
      answerIndex,
      explain: `${dividend} ÷ ${divisor} = ${quotient}`
    };
  }

  // Curated beginner-friendly Coding, Web, Git & CS questions
  const CODING_BANK = [
    {
      prompt: 'JS: "1234".slice(0, -1) gives?',
      options: ['"123"', '"234"', '"12"'],
      answer: '"123"',
      explain: 'slice(0, -1) cuts off the last 1 character.'
    },
    {
      prompt: 'Which key event detects key presses?',
      options: ['keydown', 'click', 'hover'],
      answer: 'keydown',
      explain: 'addEventListener("keydown", ...) fires when a key is pressed.'
    },
    {
      prompt: 'HTTP status for "Not Found"?',
      options: ['404', '200', '500'],
      answer: '404',
      explain: '404 means the server could not find that resource.'
    },
    {
      prompt: 'HTTP status for "OK / Success"?',
      options: ['200', '301', '403'],
      answer: '200',
      explain: '200 OK means the request succeeded.'
    },
    {
      prompt: 'Git: download a remote repo?',
      options: ['git clone', 'git push', 'git init'],
      answer: 'git clone',
      explain: 'git clone copies a repo from GitHub to your laptop.'
    },
    {
      prompt: 'Git: switch to a new branch?',
      options: ['checkout -b', 'git merge', 'git status'],
      answer: 'checkout -b',
      explain: 'git checkout -b name creates and switches to a branch.'
    },
    {
      prompt: 'CSS: make a grid container?',
      options: ['display: grid', 'grid: true', 'layout: box'],
      answer: 'display: grid',
      explain: 'display: grid turns children into grid items.'
    },
    {
      prompt: 'JS: save data offline in browser?',
      options: ['localStorage', 'console.log', 'setTimeout'],
      answer: 'localStorage',
      explain: 'localStorage stores key-value pairs locally on the device.'
    },
    {
      prompt: 'PWA file that caches offline?',
      options: ['sw.js', 'index.css', 'readme.md'],
      answer: 'sw.js',
      explain: 'A Service Worker (sw.js) intercepts requests and serves cached files.'
    },
    {
      prompt: 'JS: convert string "42" to number?',
      options: ['Number("42")', 'String(42)', 'len("42")'],
      answer: 'Number("42")',
      explain: 'Number("42") or parseInt("42") returns 42.'
    },
    {
      prompt: 'HTML tag for clickable button?',
      options: ['<button>', '<click>', '<tap>'],
      answer: '<button>',
      explain: 'Always use <button> for interactive actions.'
    },
    {
      prompt: 'JS: strict equality check?',
      options: ['===', '=', '=='],
      answer: '===',
      explain: '=== checks both value AND data type.'
    },
    {
      prompt: 'Array length of [10, 20, 30]?',
      options: ['3', '2', '30'],
      answer: '3',
      explain: '.length counts total items (3).'
    },
    {
      prompt: 'Index of "b" in ["a", "b", "c"]?',
      options: ['1', '2', '0'],
      answer: '1',
      explain: 'Arrays are 0-indexed: a=0, b=1, c=2.'
    },
    {
      prompt: 'Python: print output function?',
      options: ['print()', 'echo()', 'log()'],
      answer: 'print()',
      explain: 'Python uses print("hello").'
    },
    {
      prompt: 'SQL: read rows from a table?',
      options: ['SELECT', 'DELETE', 'ALTER'],
      answer: 'SELECT',
      explain: 'SELECT * FROM users reads rows from the users table.'
    },
    {
      prompt: 'JS: stop browser default action?',
      options: ['preventDefault', 'stopLoop', 'clearAll'],
      answer: 'preventDefault',
      explain: 'e.preventDefault() stops the browser’s default key/form behavior.'
    },
    {
      prompt: 'Binary value of decimal 5?',
      options: ['101', '110', '011'],
      answer: '101',
      explain: '5 = 4 + 0 + 1 → 101 in binary.'
    },
    {
      prompt: 'Binary value of decimal 6?',
      options: ['110', '101', '111'],
      answer: '110',
      explain: '6 = 4 + 2 + 0 → 110 in binary.'
    },
    {
      prompt: '1 byte equals how many bits?',
      options: ['8 bits', '4 bits', '16 bits'],
      answer: '8 bits',
      explain: '1 byte = 8 bits.'
    },
    {
      prompt: 'What does API stand for?',
      options: ['App Prog. Int.', 'Auto Page Info', 'Array Path ID'],
      answer: 'App Prog. Int.',
      explain: 'API = Application Programming Interface (lets apps talk to servers).'
    },
    {
      prompt: 'JS: add item to end of array?',
      options: ['push()', 'pop()', 'shift()'],
      answer: 'push()',
      explain: 'arr.push(x) appends x to the end of an array.'
    },
    {
      prompt: 'JS: remove last item of array?',
      options: ['pop()', 'push()', 'unshift()'],
      answer: 'pop()',
      explain: 'arr.pop() removes and returns the last element.'
    },
    {
      prompt: 'CSS: color text red?',
      options: ['color: red', 'text: red', 'font-color: red'],
      answer: 'color: red',
      explain: 'The CSS property for text color is simply "color".'
    }
  ];

  let lastCodingIdx = -1;

  function pickCodingQuestion() {
    let idx = randInt(0, CODING_BANK.length - 1);
    if (idx === lastCodingIdx) idx = (idx + 1) % CODING_BANK.length;
    lastCodingIdx = idx;
    const q = CODING_BANK[idx];
    const shuffled = shuffle(q.options);
    return {
      category: 'CODE',
      prompt: q.prompt,
      options: shuffled,
      answerIndex: shuffled.indexOf(q.answer),
      explain: q.explain
    };
  }

  function getQuestion(mode, level) {
    if (mode === 'math') return generateMathQuestion(level);
    if (mode === 'code') return pickCodingQuestion();
    if (mode === 'mixed') {
      return Math.random() < 0.55 ? generateMathQuestion(level) : pickCodingQuestion();
    }
    return null;
  }

  global.TurboQuestions = { getQuestion, generateMathQuestion, pickCodingQuestion };
})(typeof window !== 'undefined' ? window : globalThis);
