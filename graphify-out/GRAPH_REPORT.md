# Graph Report - vacharapol  (2026-12-11)

## Corpus Check
- Corpus is ~161 words - fits in a single context window. You may not need a graph.

## Summary
- 9 nodes · 10 edges · 2 communities
- Extraction: 70% EXTRACTED · 30% INFERRED · 0% AMBIGUOUS · INFERRED: 3 edges (avg confidence: 0.92)
- Token cost: 93,250 input · 0 output

## Community Hubs (Navigation)
- Tab-Switch Lockout Logic
- Quiz Page Layout

## God Nodes (most connected - your core abstractions)
1. `showOverlay()` - 6 edges
2. `visibilitychange Event Listener` - 3 edges
3. `Embedded Google Form Quiz (iframe)` - 2 edges
4. `Tab-Switch Warning Overlay (#overlay)` - 2 edges
5. `lock state flag` - 2 edges
6. `Anti-Cheat Tab-Switch Lockout (60s penalty)` - 2 edges
7. `Online Quiz Page (แบบทดสอบออนไลน์)` - 1 edges
8. `Countdown Timer Element (#timer)` - 1 edges
9. `countdown interval handle` - 1 edges

## Surprising Connections (you probably didn't know these)
- `showOverlay()` --references--> `Tab-Switch Warning Overlay (#overlay)`  [EXTRACTED]
  index.html → index.html  _Bridges community 1 → community 0_

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Tab-switch lockout flow** — index_visibilitychange_handler, index_showoverlay, index_lock, index_overlay, index_timer, index_countdown [EXTRACTED 1.00]

## Communities (2 total, 0 thin omitted)

### Community 0 - "Tab-Switch Lockout Logic"
Cohesion: 0.47
Nodes (5): countdown interval handle, lock state flag, showOverlay(), Countdown Timer Element (#timer), visibilitychange Event Listener

### Community 1 - "Quiz Page Layout"
Cohesion: 0.67
Nodes (3): Embedded Google Form Quiz (iframe), Tab-Switch Warning Overlay (#overlay), Online Quiz Page (แบบทดสอบออนไลน์)

## Knowledge Gaps
- **3 isolated node(s):** `Online Quiz Page (แบบทดสอบออนไลน์)`, `Countdown Timer Element (#timer)`, `countdown interval handle`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 3 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `showOverlay()` connect `Tab-Switch Lockout Logic` to `Quiz Page Layout`?**
  _High betweenness centrality (0.804) - this node is a cross-community bridge._
- **What connects `Online Quiz Page (แบบทดสอบออนไลน์)`, `Countdown Timer Element (#timer)`, `countdown interval handle` to the rest of the system?**
  _3 weakly-connected nodes found - possible missing edges._
- **Why does `Tab-Switch Warning Overlay (#overlay)` connect `Quiz Page Layout` to `Tab-Switch Lockout Logic`?**
  _High betweenness centrality (0.429) - this node is a cross-community bridge._