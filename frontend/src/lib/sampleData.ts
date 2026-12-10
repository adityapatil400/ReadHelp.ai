import { Book } from '@/types'

export const SAMPLE_BOOK: Book = {
  id: 'sample-deliberate-curiosity',
  title: 'The Art of Deliberate Curiosity',
  author: 'Eleanor Vance',
  coverColor: 'from-indigo-500 to-purple-600',
  totalPages: 4,
  currentPage: 1,
  progressPercent: 25,
  lastOpenedAt: new Date().toISOString(),
  createdAt: new Date().toISOString(),
  fileSizeBytes: 245760,
  bookmarks: [1],
  ragIndexed: true,
  isSample: true,
  pages: [
    {
      pageNumber: 1,
      wordCount: 158,
      text: `Chapter 1: The Remarkable Habit of Attention

She made remarkable progress the moment she stopped rushing through unfamiliar pages and began reading with patience. Every language reveals its architecture slowly, rewarding the reader who pauses to examine an eloquent phrase or a subtle shift in tone.

In modern life, attention is often treated as an ephemeral resource, scattered across dozens of notifications before noon. Yet deep reading cultivates a rare resilience of mind. When you linger on a difficult sentence and uncover its precise meaning, you transform passive exposure into durable understanding.

Consider how a musician practices a demanding passage. Rather than racing toward the final measure, they isolate each transition with meticulous care. Reading a second language requires that same deliberate curiosity. One unfamiliar word is not an obstacle; it is a doorway into nuance, culture, and sharper expression.`,
    },
    {
      pageNumber: 2,
      wordCount: 146,
      text: `Chapter 2: Building Mental Models Through Context

Context is the silent teacher behind every fluent reader. Even before you consult a dictionary, the surrounding clauses offer generous clues about whether a word carries warmth, urgency, or quiet skepticism.

To illustrate this principle, imagine encountering the word "lucid" in a biography about a scientist. If the paragraph praises her lectures for turning tangled equations into clear stories, you can infer that lucid means crystal clear and easy to follow.

Over time, this habit reshapes how you think. You begin to notice how authors weave transitions, balance contrasting ideas, and anchor abstract arguments in vivid, everyday examples. Fluency does not arrive in a sudden flash of serendipity; it accumulates page by page through steady reflection.`,
    },
    {
      pageNumber: 3,
      wordCount: 141,
      text: `Chapter 3: The Rhythm and Music of Spoken Prose

Written English carries a hidden cadence that becomes unmistakable once you hear it aloud. Stress patterns, natural pauses, and rising intonation guide the listener toward what matters most in a sentence.

When learners listen while following the printed words, two memory pathways reinforce each other simultaneously. The eye recognizes spelling and structure, while the ear absorbs melody and pacing. Soon, phrases that once felt stiff begin to sound natural in your own voice.

If a sentence feels complex, read it twice at a slower tempo. Notice where the speaker breathes, how clauses connect, and which verb drives the core action forward.`,
    },
    {
      pageNumber: 4,
      wordCount: 132,
      text: `Chapter 4: From Vocabulary to Personal Voice

Collecting words without revisiting them is like gathering seeds and leaving them in a drawer. True mastery begins when you connect a new term to a real memory, a personal example, or a conversation you care about.

Instead of memorizing isolated lists, ask yourself why a writer chose "persevere" instead of "continue," or "contemplate" instead of "think." Those small distinctions define voice and precision.

Keep your curiosity active, celebrate every completed chapter, and trust that consistent daily reading compounds faster than you expect.`,
    },
  ],
}
