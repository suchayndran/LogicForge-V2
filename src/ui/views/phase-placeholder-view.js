/**
 * Honest phase-scheduled workspace views for Phases 2-6.
 * No fake simulations or non-functional mockup controls.
 */

import { el } from '../components/dom.js';
import { icon } from '../components/icons.js';

const PHASE_SPECS = {
  designer: {
    phase: 'Phase 2',
    title: 'Interactive Circuit Designer',
    iconName: 'circuit',
    summary: 'Planned SVG-based digital logic design canvas backed by a pure 4-state combinational graph evaluation engine. Not yet implemented in Phase 1 to preserve strict phase-gate verification.',
    executionNote: 'Runs 100% in the browser once Phase 2 is built.',
    deliverables: [
      '8 logic gates (AND, OR, NOT, NAND, NOR, XOR, XNOR, BUFFER) plus Input/Output terminals.',
      'Interactive pin wiring, reconnection, component drag/drop, delete, zoom/pan, and undo/redo command stack.',
      '4-state IEEE-inspired logic engine (0, 1, X, Z) with controlling-value propagation.',
      'Tarjan SCC cycle detection so feedback loops report warnings and X rather than hanging.',
      'Full save/load roundtrip integrated with active LogicForge V2 project storage.',
    ],
    verification: [
      'Exhaustive gate truth tables (2-input + multi-input variants).',
      'Multi-gate tests: Half Adder, Full Adder, 2:1 & 4:1 MUX, fan-out & diamond paths.',
      'Wire integrity: direction check, single-driver conflict rejection, dangling-pin cleanup.',
      'Feedback loop isolation (self-loop, 2-gate loop, 3-gate ring) and save/load parity.',
    ],
  },
  'truth-table': {
    phase: 'Phase 3',
    title: 'Truth Table Generator',
    iconName: 'table',
    summary: 'Boolean expression parser and exhaustive truth-table evaluator scheduled for Phase 3.',
    executionNote: 'Runs 100% in the browser (practical cap: 10 variables / 1,024 rows, paginated above 8).',
    deliverables: [
      'Tokenizer and recursive-descent AST parser with exact column-offset syntax errors.',
      'Automatic variable detection and manual variable ordering.',
      'Equal precedence enforced: NAND = AND and NOR = OR, requiring parentheses for ambiguous mixed expressions.',
      'Formatted truth table output with RFC-4180 CSV export.',
    ],
    verification: [
      'Operator precedence matrix & ambiguity rejection tests.',
      'Known Boolean identities, constants, tautologies, and contradictions.',
      'CSV export escaping tests.',
    ],
  },
  simplifier: {
    phase: 'Phase 3',
    title: 'Boolean Algebra Simplifier',
    iconName: 'simplify',
    summary: 'Dual-strategy Boolean simplification engine combining human-readable law rewrites with exact Quine-McCluskey minimization.',
    executionNote: 'Runs 100% in the browser (QM warns > 6 vars, hard-capped at 8 vars).',
    deliverables: [
      'Step-by-step algebraic rewriting with named laws (Identity, Null, Idempotent, Complement, Double Negation, De Morgan, Distributive, Absorption).',
      'Canonical SOP/POS generation and Quine-McCluskey + Petrick cover with deterministic tie-breaking explanation.',
      'Mandatory row-by-row truth-table equivalence check against the original AST before presenting any result.',
    ],
    verification: [
      'Unit tests for every named Boolean law.',
      'Randomized brute-force fuzz verification across 2–6 variables.',
      'Equivalence verifier negative tests with injected mismatches.',
    ],
  },
  verilog: {
    phase: 'Phase 4',
    title: 'Verilog Workspace',
    iconName: 'code',
    summary: 'Integrated Verilog editor, template library, and structural checker. Strictly separates client-side syntax checks from real HDL compilation and simulation.',
    executionNote: 'Structural checks run in browser; actual compilation/simulation requires an external simulator (e.g., iverilog, Verilator, Vivado xsim).',
    deliverables: [
      'Zero-dependency syntax-highlighted overlay editor behind an EditorAdapter interface.',
      'Curated examples: gates, MUX, decoder, encoder, half/full adders, flip-flops, counters.',
      'Comment-aware subset parser and structural static checker (balanced blocks, ports, duplicates).',
      'SimulatorAdapter contract that honestly returns UNAVAILABLE when no external simulator is attached.',
    ],
    verification: [
      'ANSI & non-ANSI module parsing and vector range checks.',
      'Explicit rejection/warnings for unsupported HDL constructs.',
      'Verification that UI never claims code was compiled or simulated without a real simulator.',
    ],
  },
  testbench: {
    phase: 'Phase 4',
    title: 'Testbench Generator',
    iconName: 'testbench',
    summary: 'Module-aware Verilog testbench skeleton generator driven by the subset parser (scheduled for Phase 4).',
    executionNote: 'Generates unverified Verilog testbench templates; compile and simulate externally to verify.',
    deliverables: [
      'Automatic module name, parameter, and input/output port extraction.',
      'Named port-mapped DUT instantiation (.port(sig)).',
      'User-confirmed clock and reset polarity templates.',
      'Exhaustive stimulus for small combinational widths (<= 8 bits) or directed/random templates.',
    ],
    verification: [
      'Ambiguous/unsupported module handling with clear errors.',
      'Named port mapping accuracy and copy/export tests.',
    ],
  },
  analysis: {
    phase: 'Phase 5',
    title: 'Performance Analysis',
    iconName: 'analysis',
    summary: 'Engineering comparison module strictly distinguishing theoretical gate estimates, user parameters, and real imported synthesis reports.',
    executionNote: 'No FPGA timing, LUT/FF area, or power measurements are ever fabricated.',
    deliverables: [
      '3-tier provenance badges: Theoretical Estimate, User Parameter Model, Imported Synthesis Report.',
      'Gate counts, DAG critical-path logic depth, fan-out, and editable per-gate delay parameters.',
      'Side-by-side comparison charts (Chart.js vendored in Phase 5) including Full Adder architectures.',
      'Future Vivado synthesis report parser interface for manual report imports.',
    ],
    verification: [
      'Hand-verified gate count and DAG longest-path depth tests.',
      'Comparison accuracy across equivalent circuits.',
    ],
  },
  learning: {
    phase: 'Phase 6',
    title: 'Learning Centre',
    iconName: 'learn',
    summary: 'Structured educational hub covering 15 digital electronics topics with live interactive demos powered by the real circuit and Boolean engines.',
    executionNote: 'Interactive demos depend on Phase 2 & 3 engines so every demonstration evaluates live logic.',
    deliverables: [
      '15 modules: Number systems, Binary arithmetic, Logic gates, Boolean algebra, Truth tables, K-maps, Combinational circuits, Adders/subtractors, MUX/DEMUX, Encoders/decoders, Sequential circuits, Flip-flops, Registers, Counters, Intro to Verilog.',
      'Interactive truth-table demonstrations, circuit examples, and verified exercises.',
    ],
    verification: [
      'All exercises validated against actual engines.',
      'Responsive readability across desktop, tablet, and mobile.',
    ],
  },
};

/**
 * @param {{ route: string, activeProject: any, onNavigate: (route: string) => void }} props
 */
export function renderPhasePlaceholderView({ route, activeProject, onNavigate }) {
  const spec = PHASE_SPECS[route] || PHASE_SPECS.designer;

  const header = el('section', { className: 'phase-header' }, [
    el('div', { className: 'phase-header-meta' }, [
      el('div', { className: 'phase-header-badges' }, [
        el('span', { className: 'badge badge-violet', textContent: `Scheduled · ${spec.phase}` }),
        el('span', { className: 'badge', textContent: 'Phase 1 Gate Active' }),
        activeProject
          ? el('span', { className: 'badge badge-success', textContent: `Project: ${activeProject.meta.name}` })
          : null,
      ]),
      el('h2', { style: 'font-size:1.4rem;', textContent: spec.title }),
      el('p', {
        className: 'field-hint',
        style: 'font-size:0.9rem;max-width:72ch;color:var(--text-secondary);',
        textContent: spec.summary,
      }),
    ]),
    el('button', {
      type: 'button',
      className: 'btn',
      onclick: () => onNavigate('dashboard'),
    }, ['Back to Dashboard']),
  ]);

  const notice = el('div', { className: 'notice-banner info' }, [
    icon('info', { size: 'sm' }),
    el('span', { textContent: spec.executionNote }),
  ]);

  const cards = el('section', { className: 'spec-grid' }, [
    el('div', { className: 'card' }, [
      el('div', { className: 'card-header' }, [el('h3', { textContent: 'Approved Deliverables' })]),
      el('div', { className: 'card-body' }, [
        el('ul', { className: 'spec-list' }, spec.deliverables.map((item) => el('li', { textContent: item }))),
      ]),
    ]),
    el('div', { className: 'card' }, [
      el('div', { className: 'card-header' }, [el('h3', { textContent: 'Required Verification' })]),
      el('div', { className: 'card-body' }, [
        el('ul', { className: 'spec-list' }, spec.verification.map((item) => el('li', { textContent: item }))),
      ]),
    ]),
  ]);

  return el('div', { className: 'view-container' }, [header, notice, cards]);
}
