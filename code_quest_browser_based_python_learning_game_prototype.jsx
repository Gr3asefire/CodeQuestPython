import React, { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Check, CircleHelp, Crown, Flame, Play, RefreshCcw, Shield, Sparkles, Trophy } from "lucide-react";

// -----------------------------
// CodeQuest: Python Adventures (Browser Prototype)
// No backend required. Progress persists to localStorage.
// Mini‑games: Predict Output, Fix the Bug (MCQ), Arrange Blocks (drag & drop), Quick Quiz.
// Designed for kids/teens: bright feedback, XP, levels, badges.
// -----------------------------

const STORAGE_KEY = "codequest_progress_v1";

// Challenge bank
const CHALLENGES = [
  {
    id: "c1",
    chapter: 1,
    type: "predict",
    title: "Say Hello",
    xp: 20,
    prompt: "What will this Python code print?",
    code: `name = "Boof"
print("Hello, " + name)
`,
    expected: "Hello, Boof",
    hint: "Strings can be joined with +",
  },
  {
    id: "c2",
    chapter: 1,
    type: "predict",
    title: "Counting",
    xp: 25,
    prompt: "Type exactly what this prints (each on a new line):",
    code: `for i in range(3):
    print(i)
`,
    expected: "0\n1\n2",
    hint: "range(3) starts at 0 and stops before 3",
  },
  {
    id: "c3",
    chapter: 2,
    type: "fix",
    title: "Energy Check",
    xp: 30,
    prompt: "Pick the fix that makes this code work.",
    code: `energy = 7
if energy > 5
    print("Awake!")
else:
    print("Sleep...")
`,
    choices: [
      { k: "A", text: "Add a colon after the if line: if energy > 5:", correct: true },
      { k: "B", text: "Replace else with otherwise", correct: false },
      { k: "C", text: "Remove print", correct: false },
    ],
    hint: "Python needs a : at the end of if/else lines.",
  },
  {
    id: "c4",
    chapter: 2,
    type: "quiz",
    title: "True or False?",
    xp: 25,
    prompt: "In Python, indentation matters.",
    options: [
      { text: "True", correct: true },
      { text: "False", correct: false },
    ],
    hint: "Blocks are defined by spaces/tabs.",
  },
  {
    id: "c5",
    chapter: 3,
    type: "order",
    title: "Build a Greeting",
    xp: 35,
    prompt: "Drag the steps to form a valid program that prints 'Hi, Ada'",
    pieces: [
      { id: "p1", text: "name = \"Ada\"" },
      { id: "p2", text: "print('Hi, ' + name)" },
      { id: "p3", text: "# set a name" },
    ],
    correctOrder: ["p3", "p1", "p2"],
    hint: "Comments can be at the top.",
  },
  {
    id: "c6",
    chapter: 3,
    type: "predict",
    title: "Sum It Up",
    xp: 30,
    prompt: "What will this print? (exactly)",
    code: `total = 2
for n in [3, 1]:
    total = total + n
print(total)
`,
    expected: "6",
    hint: "Start at 2, then add 3, then add 1.",
  },
  {
    id: "c7",
    chapter: 4,
    type: "quiz",
    title: "Choose the Right Type",
    xp: 30,
    prompt: "Which is a Python list?",
    options: [
      { text: "{1,2,3}", correct: false },
      { text: "[1,2,3]", correct: true },
      { text: "(1,2,3)", correct: false },
    ],
    hint: "Brackets [] are lists.",
  },
  {
    id: "c8",
    chapter: 5,
    type: "predict",
    title: "Function Power",
    xp: 40,
    prompt: "What does this print?",
    code: `def boost(x):
    return x * 2
print(boost(5))
`,
    expected: "10",
    hint: "The function doubles the input.",
  },
  {
    id: "c9",
    chapter: 6,
    type: "quiz",
    title: "Random Surprise",
    xp: 30,
    prompt: "Which module lets you make random choices?",
    options: [
      { text: "random", correct: true },
      { text: "math", correct: false },
      { text: "time", correct: false },
    ],
    hint: "It's literally called what it does.",
  },
  {
    id: "c10",
    chapter: 7,
    type: "predict",
    title: "Baby ML",
    xp: 60,
    prompt: "Imagine this trains a model. What does it print at the end?",
    code: `data = [1,1,0,0]
print("trained on ", len(data), "items")
`,
    expected: "trained on  4 items",
    hint: "len(data) counts items.",
  },
];

const CHAPTERS = [
  { n: 1, name: "The Awakening", icon: <Sparkles className="w-4 h-4" /> },
  { n: 2, name: "The Logic Gates", icon: <Shield className="w-4 h-4" /> },
  { n: 3, name: "The Loop Lab", icon: <Flame className="w-4 h-4" /> },
  { n: 4, name: "Data Nexus", icon: <CircleHelp className="w-4 h-4" /> },
  { n: 5, name: "Algorithm Arena", icon: <Trophy className="w-4 h-4" /> },
  { n: 6, name: "Vision Protocol", icon: <Crown className="w-4 h-4" /> },
  { n: 7, name: "The Deep Core", icon: <Crown className="w-4 h-4" /> },
];

function usePersistentState(key, initial) {
  const [val, setVal] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {}
  }, [key, val]);
  return [val, setVal];
}

function percent(n, d) {
  if (d === 0) return 0;
  return Math.round((n / d) * 100);
}

function LevelBadge({ xp }) {
  // Simple leveling: 0-99 L1, 100-199 L2, etc
  const lvl = Math.floor(xp / 100) + 1;
  return (
    <Badge className="text-xs" variant="secondary">Lvl {lvl}</Badge>
  );
}

function CodeBlock({ code }) {
  return (
    <pre className="bg-muted p-3 rounded-lg overflow-x-auto text-sm leading-6">
      <code>{code}</code>
    </pre>
  );
}

function PredictChallenge({ c, onComplete }) {
  const [input, setInput] = useState("");
  const [done, setDone] = useState(false);
  const check = () => {
    if (input.trim() === c.expected.trim()) {
      setDone(true);
      onComplete(true);
    } else {
      onComplete(false);
    }
  };
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{c.prompt}</p>
      <CodeBlock code={c.code} />
      <Textarea
        placeholder="Type the exact output here"
        value={input}
        onChange={(e) => setInput(e.target.value)}
      />
      <div className="flex items-center gap-2">
        <Button onClick={check} disabled={done}>
          <Play className="w-4 h-4 mr-2" /> Check Answer
        </Button>
        <Button variant="ghost" onClick={() => alert(c.hint)}>Hint</Button>
        {done && <Badge className="bg-green-600">Correct!</Badge>}
      </div>
    </div>
  );
}

function FixChallenge({ c, onComplete }) {
  const [choice, setChoice] = useState(null);
  const [done, setDone] = useState(false);
  const submit = () => {
    if (choice == null) return;
    const picked = c.choices.find((x) => x.k === choice);
    const ok = !!picked?.correct;
    if (ok) setDone(true);
    onComplete(ok);
  };
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{c.prompt}</p>
      <CodeBlock code={c.code} />
      <div className="grid gap-2">
        {c.choices.map((opt) => (
          <label key={opt.k} className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer ${choice===opt.k?"border-primary":"border-muted"}`}>
            <input
              type="radio"
              name={`fix-${c.id}`}
              className="accent-primary"
              onChange={() => setChoice(opt.k)}
              checked={choice === opt.k}
            />
            <span>{opt.k}. {opt.text}</span>
          </label>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <Button onClick={submit} disabled={done}><Check className="w-4 h-4 mr-2"/>Submit</Button>
        <Button variant="ghost" onClick={() => alert(c.hint)}>Hint</Button>
        {done && <Badge className="bg-green-600">Correct!</Badge>}
      </div>
    </div>
  );
}

function QuizChallenge({ c, onComplete }) {
  const [picked, setPicked] = useState(null);
  const [done, setDone] = useState(false);
  const submit = () => {
    if (picked == null) return;
    const ok = !!c.options[picked]?.correct;
    if (ok) setDone(true);
    onComplete(ok);
  };
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{c.prompt}</p>
      <div className="grid gap-2">
        {c.options.map((opt, idx) => (
          <label key={idx} className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer ${picked===idx?"border-primary":"border-muted"}`}>
            <input type="radio" name={`q-${c.id}`} className="accent-primary" checked={picked===idx} onChange={() => setPicked(idx)} />
            <span>{opt.text}</span>
          </label>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <Button onClick={submit} disabled={done}><Check className="w-4 h-4 mr-2"/>Submit</Button>
        <Button variant="ghost" onClick={() => alert(c.hint)}>Hint</Button>
        {done && <Badge className="bg-green-600">Correct!</Badge>}
      </div>
    </div>
  );
}

function OrderChallenge({ c, onComplete }) {
  const [order, setOrder] = useState(() => c.pieces.map(p => p.id));
  const [dragId, setDragId] = useState(null);
  const [done, setDone] = useState(false);

  const onDragStart = (id) => setDragId(id);
  const onDrop = (targetId) => {
    if (!dragId || dragId === targetId) return;
    const newOrder = [...order];
    const from = newOrder.indexOf(dragId);
    const to = newOrder.indexOf(targetId);
    newOrder.splice(to, 0, newOrder.splice(from, 1)[0]);
    setOrder(newOrder);
  };

  const submit = () => {
    const ok = JSON.stringify(order) === JSON.stringify(c.correctOrder);
    if (ok) setDone(true);
    onComplete(ok);
  };

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{c.prompt}</p>
      <div className="space-y-2">
        {order.map((pid) => {
          const piece = c.pieces.find(p => p.id === pid);
          return (
            <div
              key={pid}
              draggable
              onDragStart={() => onDragStart(pid)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => onDrop(pid)}
              className="p-2 rounded-md border bg-card hover:bg-accent cursor-move"
              title="Drag to reorder"
            >
              {piece.text}
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-2">
        <Button onClick={submit} disabled={done}><Check className="w-4 h-4 mr-2"/>Check Order</Button>
        <Button variant="ghost" onClick={() => alert(c.hint)}>Hint</Button>
        {done && <Badge className="bg-green-600">Correct!</Badge>}
      </div>
    </div>
  );
}

function ChallengeCard({ challenge, onWon }) {
  const [status, setStatus] = useState(null); // null | "right" | "wrong"
  const [attempts, setAttempts] = useState(0);

  const handleComplete = (ok) => {
    setAttempts(a => a + 1);
    setStatus(ok ? "right" : "wrong");
    if (ok) onWon();
  };

  return (
    <Card className="shadow-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {challenge.title}
          <Badge variant="outline">+{challenge.xp} XP</Badge>
        </CardTitle>
        <CardDescription>{challenge.prompt}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {challenge.type === "predict" && <PredictChallenge c={challenge} onComplete={handleComplete} />}
        {challenge.type === "fix" && <FixChallenge c={challenge} onComplete={handleComplete} />}
        {challenge.type === "quiz" && <QuizChallenge c={challenge} onComplete={handleComplete} />}
        {challenge.type === "order" && <OrderChallenge c={challenge} onComplete={handleComplete} />}
      </CardContent>
      <CardFooter className="justify-between">
        <div className="text-sm text-muted-foreground">Attempts: {attempts}</div>
        {status === "right" ? (
          <div className="flex items-center gap-2 text-green-600"><Check className="w-4 h-4"/> Nice work!</div>
        ) : status === "wrong" ? (
          <div className="text-rose-600">Not quite. Try again or tap Hint.</div>
        ) : (
          <div />
        )}
      </CardFooter>
    </Card>
  );
}

function ChapterSidebar({ current, setCurrent, progress }) {
  return (
    <div className="space-y-3">
      {CHAPTERS.map((ch) => {
        const chChallenges = CHALLENGES.filter(c => c.chapter === ch.n);
        const done = chChallenges.filter(c => progress.completed[c.id]).length;
        const pct = percent(done, chChallenges.length);
        return (
          <Card key={ch.n} className={`cursor-pointer ${current===ch.n?"ring-2 ring-primary":""}`} onClick={() => setCurrent(ch.n)}>
            <CardHeader className="py-3">
              <CardTitle className="text-base flex items-center gap-2">
                {ch.icon}
                {ch.name}
              </CardTitle>
              <CardDescription>Chapter {ch.n}</CardDescription>
            </CardHeader>
            <CardFooter>
              <div className="w-full">
                <Progress value={pct} />
                <div className="text-xs text-muted-foreground mt-1">{done}/{chChallenges.length} complete</div>
              </div>
            </CardFooter>
          </Card>
        );
      })}
    </div>
  );
}

function RewardToast({ lastXp, totalXp }) {
  if (!lastXp) return null;
  return (
    <div className="fixed bottom-4 right-4 bg-primary text-primary-foreground px-4 py-3 rounded-xl shadow-lg flex items-center gap-2">
      <Trophy className="w-5 h-5"/>
      <div>
        <div className="font-semibold">+{lastXp} XP</div>
        <div className="text-xs opacity-90">Total: {totalXp} XP</div>
      </div>
    </div>
  );
}

export default function CodeQuest() {
  const [progress, setProgress] = usePersistentState(STORAGE_KEY, {
    xp: 0,
    completed: {}, // id -> true
    seenWelcome: false,
  });
  const [currentChapter, setCurrentChapter] = useState(1);
  const [lastXp, setLastXp] = useState(0);

  // Filter challenges for chapter
  const items = useMemo(() => CHALLENGES.filter(c => c.chapter === currentChapter), [currentChapter]);

  const chapterCompleteCount = items.filter(c => progress.completed[c.id]).length;
  const chapterPct = percent(chapterCompleteCount, items.length);

  const onWin = (c) => {
    if (progress.completed[c.id]) return; // already counted
    const gain = c.xp;
    setProgress({
      ...progress,
      xp: progress.xp + gain,
      completed: { ...progress.completed, [c.id]: true },
    });
    setLastXp(gain);
    setTimeout(() => setLastXp(0), 1800);
  };

  const resetAll = () => {
    if (confirm("Reset all progress?")) {
      setProgress({ xp: 0, completed: {}, seenWelcome: false });
      setCurrentChapter(1);
    }
  };

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto">
      <header className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-primary"/>
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">CodeQuest: Python Adventures</h1>
            <p className="text-sm text-muted-foreground">Learn Python by playing mini‑games. Perfect for curious kids and teens.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <LevelBadge xp={progress.xp} />
          <Badge variant="outline">XP: {progress.xp}</Badge>
          <Button variant="ghost" onClick={resetAll}><RefreshCcw className="w-4 h-4 mr-2"/>Reset</Button>
        </div>
      </header>

      <div className="grid md:grid-cols-3 gap-4">
        <aside className="md:col-span-1">
          <ChapterSidebar current={currentChapter} setCurrent={setCurrentChapter} progress={progress} />
        </aside>
        <main className="md:col-span-2 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">Chapter {currentChapter}: {CHAPTERS.find(c=>c.n===currentChapter)?.name}
                <Badge variant="secondary" className="ml-2">{chapterPct}% complete</Badge>
              </CardTitle>
              <CardDescription>
                Solve each challenge to awaken the ancient AI core. Tap <em>Hint</em> anytime.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              {items.map((c) => (
                <div key={c.id} className={progress.completed[c.id] ? "opacity-80" : ""}>
                  <ChallengeCard challenge={c} onWon={() => onWin(c)} />
                  {progress.completed[c.id] && (
                    <div className="mt-2 text-xs text-green-600 flex items-center gap-1"><Check className="w-3 h-3"/> Completed</div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Parent / Mentor Tips</CardTitle>
              <CardDescription>Keep momentum fun and achievable.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <ul className="list-disc pl-5 space-y-1">
                <li>Celebrate small wins (every challenge grants XP).</li>
                <li>Encourage speaking out loud: “What do you think this prints and why?”</li>
                <li>Alternate play: you guess, your child explains (or swap roles).</li>
                <li>Limit sessions to 15–20 minutes to keep focus and excitement.</li>
              </ul>
            </CardContent>
          </Card>
        </main>
      </div>

      <RewardToast lastXp={lastXp} totalXp={progress.xp} />

      <footer className="mt-8 text-center text-xs text-muted-foreground">
        Built for the browser. No login, no ads, progress is saved on this device.
      </footer>
    </div>
  );
}
