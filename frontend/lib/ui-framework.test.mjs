import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getBottomNavItems, getNavSections, getSearchItems } from "./navigation.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(__dirname, "..");

function read(relPath) {
  return fs.readFileSync(path.join(frontendRoot, relPath), "utf8");
}

function routeFileExists(href) {
  const clean = href.replace(/^\//, "");
  const pagePath = clean
    ? path.join(frontendRoot, "app", clean, "page.tsx")
    : path.join(frontendRoot, "app", "page.tsx");
  return fs.existsSync(pagePath);
}

test("every navigation, bottom-bar, and search href maps to a real Next.js page.tsx", () => {
  const combos = [
    { isStaff: false, aiOn: false, forumOn: false },
    { isStaff: true, aiOn: true, forumOn: true },
  ];

  for (const opts of combos) {
    const hrefs = new Set([
      ...getNavSections(opts).flatMap((s) => s.items.map((i) => i.href)),
      ...getBottomNavItems({ isStaff: opts.isStaff }).map((i) => i.href),
      ...getSearchItems(opts).map((i) => i.href),
    ]);
    for (const href of hrefs) {
      assert.equal(routeFileExists(href), true, `Missing page.tsx for navigation route: ${href}`);
    }
  }
});

test("keyboard shortcut targets all resolve to existing routes and never reference /dashboard/learn", () => {
  const src = read("hooks/useKeyboardShortcuts.ts");
  assert.equal(src.includes('"/dashboard/learn"'), false, "Dead /dashboard/learn shortcut found");
  const navMapMatch = src.match(/const NAV_MAP:\s*Record<string,\s*string>\s*=\s*\{([\s\S]*?)\};/);
  assert.ok(navMapMatch, "Missing NAV_MAP in useKeyboardShortcuts.ts");
  const matches = [...navMapMatch[1].matchAll(/:\s*"(\/[^"]+)"/g)].map((m) => m[1]);
  assert.ok(matches.length >= 6, "Expected navigation keyboard shortcuts");
  for (const href of matches) {
    assert.equal(routeFileExists(href), true, `Missing page.tsx for keyboard shortcut: ${href}`);
  }
});

test("globals.css defines core semantic tokens in both light (:root) and dark (.dark) themes", () => {
  const css = read("app/globals.css");
  const requiredTokens = [
    "--background",
    "--foreground",
    "--card",
    "--primary",
    "--muted",
    "--text-secondary",
    "--surface-subtle",
    "--border",
    "--destructive",
  ];
  const rootMatch = css.match(/:root\s*\{([\s\S]*?)\}/);
  const darkMatch = css.match(/\.dark\s*\{([\s\S]*?)\}/);
  assert.ok(rootMatch, "Missing :root block in globals.css");
  assert.ok(darkMatch, "Missing .dark block in globals.css");
  assert.ok(css.includes("--color-muted-foreground: var(--text-secondary)"), "Missing muted-foreground theme mapping");
  assert.ok(css.includes("--navbar-height: 64px"), "Missing aligned --navbar-height: 64px token");

  for (const token of requiredTokens) {
    assert.ok(rootMatch[1].includes(token), `Missing ${token} in :root light theme`);
    assert.ok(darkMatch[1].includes(token), `Missing ${token} in .dark theme`);
  }
});

test("shared UI primitives provide required accessibility semantics", () => {
  const pageHeader = read("components/ui/page-header.tsx");
  assert.ok(pageHeader.includes('aria-label="Breadcrumb"'));

  const confirmDialog = read("components/ui/confirm-dialog.tsx");
  assert.ok(confirmDialog.includes('role="dialog"'));
  assert.ok(confirmDialog.includes('aria-modal="true"'));
  assert.ok(confirmDialog.includes('"Escape"'));

  const sidebar = read("app/components/Sidebar.tsx");
  assert.ok(sidebar.includes('aria-current={isActive ? "page" : undefined}'));
  assert.ok(sidebar.includes('aria-label="Primary navigation"'));

  const bottomNav = read("app/components/MobileBottomNav.tsx");
  assert.ok(bottomNav.includes("aria-current="));
  assert.ok(bottomNav.includes("aria-label="));

  const mainLayout = read("app/components/MainLayout.tsx");
  assert.ok(mainLayout.includes("MobileBottomNav"));
  assert.ok(mainLayout.includes("onOpenDrawer"));

  const themeContext = read("context/ThemeContext.tsx");
  assert.ok(themeContext.includes("<ThemeContext.Provider"));

  const themeToggle = read("app/components/ThemeToggle.tsx");
  assert.ok(themeToggle.includes("aria-label="), "ThemeToggle missing aria-label");
  assert.ok(themeToggle.includes("dark:opacity-100"), "ThemeToggle must render icon reliably in system mode");

  const hero = read("app/components/HeroSection.tsx");
  assert.equal(hero.includes("<main"), false, "HeroSection must not nest a second <main> inside app/page.tsx");
});

test("all 44 app pages stay free of alert/confirm dialogs, light-only shells, and dead dashboard redirects", () => {
  const allPages = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name === "page.tsx") allPages.push(full);
    }
  }
  walk(path.join(frontendRoot, "app"));
  assert.ok(allPages.length >= 44, `Expected at least 44 pages, found ${allPages.length}`);

  const deadTargets = [
    "'/dashboard/teacher/sessions'",
    '"/dashboard/teacher/sessions"',
    "'/dashboard/student'",
    '"/dashboard/student"',
    "'/dashboard/teacher'",
    '"/dashboard/teacher"',
  ];

  for (const full of allPages) {
    const rel = path.relative(frontendRoot, full).split(path.sep).join("/");
    const src = fs.readFileSync(full, "utf8");
    assert.equal(/\bwindow\.confirm\s*\(/.test(src), false, `Found window.confirm in ${rel}`);
    assert.equal(/(?<![\w.])alert\s*\(/.test(src), false, `Found alert() in ${rel}`);
    assert.equal(/\bbg-white\b|\bbg-gray-50\b|\bbg-gray-100\b/.test(src), false, `Found light-only surface class in ${rel}`);
    for (const dead of deadTargets) {
      assert.equal(src.includes(dead), false, `Found dead route link ${dead} in ${rel}`);
    }
  }

  const progressCard = read("app/components/dashboard/ProgressCard.tsx");
  assert.equal(progressCard.includes("+2.4h vs last week"), false, "Hardcoded weekly delta remains in ProgressCard");

  const practice = read("app/dashboard/practice/[topicId]/page.tsx");
  assert.ok(practice.includes('role="progressbar"'), "Practice page missing progress bar role");
  assert.ok(practice.includes('role="alert"'), "Practice page missing alert role for errors");

  const teacherScreens = [
    "app/dashboard/teacher/announcements/page.tsx",
    "app/dashboard/teacher/classes/page.tsx",
    "app/dashboard/teacher/analytics/page.tsx",
    "app/dashboard/teacher/analytics/student/[id]/page.tsx",
    "app/dashboard/teacher/question-bank/page.tsx",
    "app/dashboard/teacher/pilot-report/page.tsx",
    "app/dashboard/teacher/content-gen/page.tsx",
    "app/dashboard/teacher/content-gen/review/[draftId]/page.tsx",
    "app/dashboard/teacher/lesson-builder/page.tsx",
    "app/dashboard/teacher/worksheet-builder/page.tsx",
  ];
  for (const rel of teacherScreens) {
    const src = read(rel);
    assert.ok(src.includes("<MainLayout>"), `${rel} must wrap content in <MainLayout>`);
    assert.ok(src.includes("<PageHeader"), `${rel} must use <PageHeader>`);
  }
});
