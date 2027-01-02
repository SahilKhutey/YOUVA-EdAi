import test from "node:test";
import assert from "node:assert/strict";
import { getBottomNavItems, getNavSections, getSearchItems } from "./navigation.mjs";

test("student navigation hides teacher, AI, and forum links by default", () => {
  const sections = getNavSections();
  const ids = sections.map((s) => s.id);
  assert.deepEqual(ids, ["core", "progress", "account"]);

  const hrefs = sections.flatMap((s) => s.items.map((i) => i.href));
  assert.equal(hrefs.includes("/dashboard/teacher/analytics"), false);
  assert.equal(hrefs.includes("/dashboard/teacher/classes"), false);
  assert.equal(hrefs.includes("/dashboard/report"), false);
  assert.equal(hrefs.includes("/dashboard/discussion"), false);
  assert.equal(hrefs.includes("/dashboard/learn"), false);
  assert.equal(new Set(hrefs).size, hrefs.length, "navigation hrefs must be unique");
});

test("teacher navigation includes Teacher Tools and respects feature flags", () => {
  const sections = getNavSections({ isStaff: true, aiOn: true, forumOn: true });
  const ids = sections.map((s) => s.id);
  assert.deepEqual(ids, ["core", "progress", "teacher", "account"]);

  const hrefs = sections.flatMap((s) => s.items.map((i) => i.href));
  assert.equal(hrefs.includes("/dashboard/teacher/classes"), true);
  assert.equal(hrefs.includes("/dashboard/teacher/question-bank"), true);
  assert.equal(hrefs.includes("/dashboard/teacher/pilot-report"), true);
  assert.equal(hrefs.includes("/dashboard/teacher/announcements"), true);
  assert.equal(hrefs.includes("/dashboard/teacher/content-gen"), true);
  assert.equal(hrefs.includes("/dashboard/report"), true);
  assert.equal(hrefs.includes("/dashboard/discussion"), true);
  assert.equal(hrefs.includes("/dashboard/learn"), false);
  assert.equal(new Set(hrefs).size, hrefs.length, "navigation hrefs must be unique");
});

test("mobile bottom nav always exposes exactly 5 unique items for students and teachers", () => {
  const studentItems = getBottomNavItems({ isStaff: false });
  assert.equal(studentItems.length, 5);
  assert.equal(new Set(studentItems.map((i) => i.href)).size, 5);
  assert.equal(studentItems.some((i) => i.href.startsWith("/dashboard/teacher")), false);

  const teacherItems = getBottomNavItems({ isStaff: true });
  assert.equal(teacherItems.length, 5);
  assert.equal(new Set(teacherItems.map((i) => i.href)).size, 5);
  assert.equal(teacherItems.some((i) => i.href === "/dashboard/teacher/classes"), true);
  assert.equal(teacherItems.some((i) => i.href === "/dashboard/teacher/question-bank"), true);
});

test("global search items stay aligned with navigation sections and include categories", () => {
  const studentSearch = getSearchItems({ isStaff: false, aiOn: false, forumOn: false });
  const studentSections = getNavSections({ isStaff: false, aiOn: false, forumOn: false });
  const expectedCount = studentSections.reduce((acc, s) => acc + s.items.length, 0);
  assert.equal(studentSearch.length, expectedCount);
  assert.ok(studentSearch.every((item) => Boolean(item.category && item.href && item.name)));
  assert.equal(studentSearch.some((item) => item.href === "/dashboard/learn"), false);

  const teacherSearch = getSearchItems({ isStaff: true, aiOn: false, forumOn: false });
  assert.equal(teacherSearch.some((item) => item.category === "Teacher Tools"), true);
  assert.equal(teacherSearch.some((item) => item.href === "/dashboard/teacher/content-gen"), false);
});
