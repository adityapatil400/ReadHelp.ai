import { DifficultyThreshold } from '@/types'

const B1_WORDS = new Set([
  'achieve', 'adequate', 'allocate', 'analyze', 'anticipate', 'apparent',
  'architecture', 'assess', 'assume', 'authentic', 'capacity', 'coherent',
  'collaborate', 'comprehensive', 'conclude', 'concurrent', 'confident',
  'consequence', 'consistent', 'constitute', 'constraint', 'consume',
  'context', 'contrast', 'crucial', 'cultivate', 'declare', 'decline',
  'deliberate', 'demonstrate', 'derive', 'determine', 'diminish',
  'distinct', 'distribute', 'diverse', 'domain', 'durable', 'dynamic',
  'efficient', 'elaborate', 'elastic', 'eliminate', 'emerge', 'emphasis',
  'enable', 'encounter', 'enhance', 'ensure', 'equivalent', 'essential',
  'establish', 'evaluate', 'evident', 'evolve', 'exceed', 'exclude',
  'explicit', 'expose', 'extract', 'facilitate', 'flexible', 'fluctuate',
  'fundamental', 'generate', 'guarantee', 'hierarchy', 'hypothesis',
  'identify', 'illustrate', 'implement', 'imply', 'incentive', 'incorporate',
  'indicate', 'infer', 'inherent', 'initiate', 'innovate', 'insight',
  'integrate', 'intense', 'interpret', 'interval', 'isolate', 'justify',
  'maintain', 'mechanism', 'mediate', 'migrate', 'minimize', 'modify',
  'monitor', 'mutual', 'neglect', 'objective', 'obtain', 'obvious',
  'occur', 'optimize', 'outcome', 'overcome', 'parallel', 'perceive',
  'persist', 'perspective', 'precise', 'predict', 'preserve', 'primary',
  'principle', 'priority', 'proceed', 'proportion', 'pursue', 'qualify',
  'rational', 'refine', 'reinforce', 'relevant', 'reliable', 'reluctant',
  'rely', 'remarkable', 'resolve', 'resource', 'respond', 'restore',
  'restrict', 'retain', 'reveal', 'significant', 'simultaneous',
  'specify', 'stabilize', 'strategy', 'subsequent', 'sufficient',
  'sustain', 'threshold', 'tolerant', 'transform', 'transmit', 'ultimate',
  'undergo', 'underlying', 'uniform', 'utilize', 'validate', 'verify',
])

const B2_WORDS = new Set([
  'abstract', 'accelerate', 'accommodate', 'accumulate', 'acknowledge',
  'acquire', 'advocate', 'aggregate', 'ambiguity', 'ambiguous', 'analogous',
  'anomaly', 'arbitrary', 'assert', 'attribute', 'autonomous', 'benchmark',
  'bottleneck', 'calibrate', 'capability', 'catalyst', 'chronological',
  'cohesive', 'compensate', 'compile', 'complement', 'complexity',
  'comply', 'comprise', 'conceive', 'consolidate', 'contemplate',
  'contradict', 'converge', 'correlate', 'credible', 'cumulative',
  'decouple', 'deduce', 'deficiency', 'delegate', 'deprecate', 'deviate',
  'diagnose', 'dichotomy', 'differentiate', 'discrepancy', 'disperse',
  'disrupt', 'distort', 'divergent', 'dominant', 'empirical', 'encapsulate',
  'endeavor', 'encompass', 'enforce', 'entail', 'equilibrium', 'erratic',
  'escalate', 'evade', 'exacerbate', 'exemplify', 'exhaustive',
  'exponential', 'feasible', 'fluctuation', 'formulate', 'fragmented',
  'granular', 'heterogeneous', 'holistic', 'homogeneous', 'hypothetical',
  'imperative', 'implicit', 'inadvertent', 'incentivize', 'inclined',
  'indispensable', 'induce', 'inevitable', 'inhibit', 'instantiate',
  'intricate', 'intrinsic', 'intuitive', 'invoke', 'leverage', 'lucid',
  'manifest', 'mitigate', 'modulate', 'monolithic', 'negligible',
  'notwithstanding', 'nuance', 'obsolete', 'orchestrate', 'paradigm',
  'paradox', 'parameter', 'perpetuate', 'pervasive', 'phenomenon',
  'plausible', 'pragmatic', 'precedent', 'preclude', 'predominant',
  'preliminary', 'premise', 'prevalent', 'profound', 'proliferate',
  'propagate', 'prudent', 'qualitative', 'quantitative', 'reconcile',
  'redundant', 'refute', 'resilience', 'resilient', 'rigorous',
  'robust', 'salient', 'saturate', 'scalable', 'scrutinize', 'skepticism',
  'speculate', 'spurious', 'stringent', 'substantiate', 'subtle',
  'suppress', 'susceptible', 'synthesize', 'tangible', 'tentative',
  'theoretical', 'throughput', 'transient', 'transparent', 'trivial',
  'unanimous', 'unprecedented', 'unveil', 'viable', 'volatile', 'vulnerable',
])

const C1_WORDS = new Set([
  'aberration', 'acquiesce', 'alleviate', 'amalgamate', 'ameliorate',
  'anachronism', 'antithesis', 'apathy', 'arbitrary', 'arduous',
  'ascertain', 'attenuate', 'auspicious', 'axiomatic', 'brevity',
  'capricious', 'circumscribe', 'coalesce', 'cogent', 'commensurate',
  'concomitant', 'conjecture', 'conspicuous', 'convoluted', 'corroborate',
  'cryptic', 'cursory', 'dearth', 'delineate', 'dichotomous',
  'disseminate', 'ebullient', 'eclectic', 'ephemeral', 'equanimity',
  'equivocal', 'esoteric', 'exacerbate', 'exculpate', 'expedient',
  'extrapolate', 'facetious', 'fastidious', 'fortuitous', 'gregarious',
  'idempotent', 'idiosyncratic', 'immutable', 'impeccable', 'impervious',
  'implausible', 'inchoate', 'incongruous', 'indefatigable', 'ineffable',
  'inexorable', 'ingenuous', 'insidious', 'intractable', 'intransigent',
  'inundate', 'inviolable', 'juxtapose', 'laconic', 'magnanimous',
  'meticulous', 'mollify', 'munificent', 'nebulous', 'obfuscate',
  'oblique', 'onerous', 'ostensible', 'panacea', 'parsimonious',
  'pedantic', 'penchant', 'perfunctory', 'pernicious', 'persevere',
  'perspicacious', 'platitude', 'plethora', 'precipitate', 'prevaricate',
  'proclivity', 'prodigious', 'profligate', 'propensity', 'prosaic',
  'quintessential', 'recalcitrant', 'redolent', 'relegate', 'repudiate',
  'reticent', 'sagacious', 'salubrious', 'sanguine', 'serendipity',
  'solicitous', 'specious', 'spurious', 'stolid', 'strident',
  'superfluous', 'surreptitious', 'sycophant', 'taciturn', 'tantamount',
  'temerity', 'tenacious', 'trepidation', 'ubiquitous', 'unequivocal',
  'unmistakable', 'vacillate', 'venerable', 'veracity', 'vicarious',
  'vindicate', 'vituperate', 'zealous',
])

const COMMON_EVERYDAY_WORDS = new Set([
  'the', 'and', 'that', 'have', 'for', 'not', 'with', 'you', 'this', 'but',
  'his', 'from', 'they', 'say', 'her', 'she', 'will', 'one', 'all', 'would',
  'there', 'their', 'what', 'out', 'about', 'who', 'get', 'which', 'when',
  'make', 'can', 'like', 'time', 'just', 'him', 'know', 'take', 'into',
  'year', 'your', 'some', 'could', 'them', 'see', 'other', 'than', 'then',
  'now', 'look', 'only', 'come', 'its', 'over', 'think', 'also', 'back',
  'after', 'use', 'two', 'how', 'our', 'work', 'first', 'well', 'way',
  'even', 'new', 'want', 'because', 'any', 'these', 'give', 'most', 'very',
  'through', 'more', 'each', 'where', 'while', 'does', 'were', 'been', 'are',
  'was', 'had', 'has', 'being', 'every', 'chapter', 'page', 'read', 'reading',
  'words', 'word', 'sentence', 'book', 'books', 'english', 'language',
  // Common everyday & basic technical words students already know (avoid noise)
  'application', 'applications', 'available', 'availability', 'balancing',
  'balancer', 'computer', 'computing', 'connected', 'connection', 'connections',
  'container', 'containers', 'different', 'distributes', 'distributed',
  'example', 'examples', 'features', 'function', 'functions', 'important',
  'including', 'individual', 'information', 'instance', 'instances', 'internet',
  'multiple', 'network', 'networks', 'operating', 'overview', 'platform',
  'problems', 'process', 'processing', 'program', 'programming', 'requests',
  'resources', 'routing', 'section', 'sections', 'security', 'server',
  'servers', 'service', 'services', 'software', 'specific', 'storage',
  'structure', 'students', 'supports', 'supporting', 'system', 'systems',
  'targets', 'technology', 'traffic', 'typically', 'understand', 'understanding',
  'usually', 'website', 'websites', 'without', 'working',
])

export function cleanWordToken(raw: string): string {
  return raw.toLowerCase().replace(/^[^a-zA-Z']+|[^a-zA-Z']+$/g, '')
}

export function estimateWordCefrLevel(rawWord: string): 'A1-A2' | 'B1' | 'B2' | 'C1' {
  const cleaned = cleanWordToken(rawWord)
  if (!cleaned || cleaned.length < 5 || COMMON_EVERYDAY_WORDS.has(cleaned)) {
    return 'A1-A2'
  }
  if (C1_WORDS.has(cleaned)) return 'C1'
  if (B2_WORDS.has(cleaned)) return 'B2'
  if (B1_WORDS.has(cleaned)) return 'B1'

  // Fallback morphological heuristic for uncommon academic/engineering vocabulary
  const hasAdvancedAffix =
    /(tion|sion|ment|ance|ence|ity|ous|ive|able|ible|ology|graphy|metric)$/i.test(cleaned)
  if (cleaned.length >= 12 || (cleaned.length >= 10 && hasAdvancedAffix)) return 'B2'
  if (cleaned.length >= 9 && hasAdvancedAffix) return 'B1'
  return 'A1-A2'
}

export function isDifficultWord(
  rawWord: string,
  threshold: DifficultyThreshold = 'B2'
): boolean {
  const level = estimateWordCefrLevel(rawWord)
  if (level === 'A1-A2') return false
  if (threshold === 'C1') return level === 'C1'
  if (threshold === 'B2') return level === 'B2' || level === 'C1'
  return true
}
