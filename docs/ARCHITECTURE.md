# LogicForge V2 — Architecture Reference

> **Current Phase:** Phase 1 — Foundation  
> **Tagline:** Design. Simulate. Analyse. Innovate.

## Core Design Principles

1. **Pure Engine Separation:** Engineering engines under `src/core/` must remain free of DOM, `localStorage`, and network dependencies so every algorithm can be unit-tested directly under Node.js (`npm test`).
2. **Unidirectional Dependencies:**
   - `ui/` → `services/`, `content/`, `core/`
   - `services/` → `core/project/`
   - `core/` → never imports `services/` or `ui/`
3. **Strict Engineering Honesty:**
   - No fabricated simulation results, FPGA timing, area, or power measurements.
   - Verilog **Structural Syntax Check**, **Logical Verification**, and **External HDL Compilation/Simulation** are strictly separated across APIs, data types, and UI status badges.
   - Performance metrics carry explicit provenance tiers: *Theoretical Estimate*, *User Parameter Model*, or *Imported Synthesis Report*.
4. **Boolean Operator Precedence Lock:**
   - `NAND` has the **same precedence as `AND`**.
   - `NOR` has the **same precedence as `OR`**.
   - Unparenthesized chains mixing `AND`/`NAND`, `OR`/`NOR`, `XOR`/`XNOR`, or non-associative chains (`A NAND B NAND C`, `A NOR B NOR C`) are rejected as ambiguous and require explicit parentheses.
5. **Phase-Gate Delivery:**
   - Phase `N` is implemented, tested, verified, and presented for approval before Phase `N+1` begins.

## Layer Map

- `src/core/project/` — Versioned project schema (`1.0.0`), deep validation, migration registry, safe import/export serializer. (Phase 1)
- `src/services/` — Event bus, hash router, theme manager, notification queue, `StorageAdapter` contract, `LocalStorageAdapter`, export helpers, central store. (Phase 1)
- `src/ui/` — Responsive shell (topbar, collapsible sidebar), reusable accessible primitives (modal, toast, tooltip, empty state, icons), Dashboard, Projects manager, and honest phase-scheduled workspace views. (Phase 1)
- `src/core/circuit/` — Scheduled for Phase 2 (4-state graph model, Tarjan cycle detection, topo evaluator, undo/redo commands).
- `src/core/boolean/` — Scheduled for Phase 3 (lexer, AST parser, truth table, algebraic steps, QM + Petrick, equivalence verifier).
- `src/core/verilog/` — Scheduled for Phase 4 (subset parser, structural validator, formatter, testbench generator, `SimulatorAdapter`).
- `src/core/analysis/` — Scheduled for Phase 5 (gate count, DAG depth, delay model, comparisons, synthesis report seam).
- `src/content/lessons/` — Scheduled for Phase 6 (15 interactive ECE lessons).

## Development & Testing

```bash
npm run dev   # Start local ES-module static server at http://127.0.0.1:4173
npm test      # Run pure unit tests via Node.js built-in test runner
```
