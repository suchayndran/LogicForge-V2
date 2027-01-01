/**
 * Single source of truth for navigation groups, routes, labels, and phase metadata.
 */

export const NAV_GROUPS = [
  {
    label: 'Workspace',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: 'dashboard', phase: 1, ready: true },
      { id: 'projects', label: 'Projects', icon: 'folder', phase: 1, ready: true },
    ],
  },
  {
    label: 'Design & Logic',
    items: [
      { id: 'designer', label: 'Circuit Designer', icon: 'circuit', phase: 2, ready: false },
      { id: 'truth-table', label: 'Truth Table', icon: 'table', phase: 3, ready: false },
      { id: 'simplifier', label: 'Boolean Simplifier', icon: 'simplify', phase: 3, ready: false },
    ],
  },
  {
    label: 'HDL & Verification',
    items: [
      { id: 'verilog', label: 'Verilog Workspace', icon: 'code', phase: 4, ready: false },
      { id: 'testbench', label: 'Testbench Generator', icon: 'testbench', phase: 4, ready: false },
    ],
  },
  {
    label: 'Analysis & Study',
    items: [
      { id: 'analysis', label: 'Performance Analysis', icon: 'analysis', phase: 5, ready: false },
      { id: 'learning', label: 'Learning Centre', icon: 'learn', phase: 6, ready: false },
    ],
  },
];

export const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((group) => group.items);
export const ROUTE_IDS = ALL_NAV_ITEMS.map((item) => item.id);

export function getNavItem(routeId) {
  return ALL_NAV_ITEMS.find((item) => item.id === routeId) || ALL_NAV_ITEMS[0];
}
