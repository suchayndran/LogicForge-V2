# LogicForge V2

**Design. Simulate. Analyse. Innovate.**

An independent, greenfield digital logic design, simulation, and analysis platform built with HTML5, CSS3, and modular Vanilla JavaScript (ES Modules).

> **Current Status:** **Phase 1 — Foundation** (awaiting review before Phase 2).  
> No circuit simulation, Boolean solver, Verilog checker, or synthesis metrics are claimed as active yet.

## Implemented in Phase 1

- **Design System:** Dark theme by default (charcoal/near-black with electric blue & violet accents), persisted light mode toggle, responsive desktop/tablet/mobile shell.
- **Application Shell:** Collapsible sidebar, mobile navigation drawer, top navigation bar, hash-based router, native `<dialog>` modals, toast notifications, tooltips, empty states.
- **Dashboard:** Welcome header, Create New Circuit action, Import Project action, real dynamically computed project statistics, tool shortcuts, recent & recently opened project lists.
- **Local Project Management:** Create, open, edit name/description, duplicate, delete (with confirmation), search/sort, export (`.logicforge.json`), and validated import with schema `v1.0.0`, referential integrity checks, manifest recovery, and `QuotaExceededError` handling.
- **Pure Testable Architecture:** Zero runtime dependencies; unit tests run via Node.js built-in test runner.

## Quick Start

Requires **Node.js 20+** (verified on `v24.21.0`). No `npm install` is needed in Phase 1.

```bash
npm run dev   # Serves at http://127.0.0.1:4173
npm test      # Runs automated unit tests (node --test)
```

## Development Phases

1. **Phase 1 — Foundation** *(Current — implemented, awaiting review)*
2. **Phase 2 — Circuit Designer** *(Planned)*
3. **Phase 3 — Boolean Engineering Tools** *(Planned)*
4. **Phase 4 — Verilog Tools** *(Planned)*
5. **Phase 5 — Advanced Analysis** *(Planned)*
6. **Phase 6 — Learning Centre** *(Planned)*
7. **Phase 7 — Finalisation** *(Planned)*

See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for architecture invariants and module boundaries.

## License

MIT — see [LICENSE](./LICENSE).
