/** Single source of truth for app navigation, grouped sections, mobile bottom bar, and command search. */

/**
 * @param {{ isStaff?: boolean; aiOn?: boolean; forumOn?: boolean }} opts
 */
export function getNavSections({ isStaff = false, aiOn = false, forumOn = false } = {}) {
  const sections = [
    {
      id: "core",
      title: "Core Learning",
      items: [
        { id: "dashboard", name: "Dashboard", href: "/dashboard", icon: "LayoutDashboard", description: "Your learning overview" },
        { id: "subjects", name: "My Subjects", href: "/dashboard/subjects", icon: "BookOpen", description: "Browse subjects and topics" },
        { id: "mock-tests", name: "Practice Quizzes", href: "/dashboard/mock-tests", icon: "FileText", description: "Quizzes from reviewed items" },
        { id: "sessions", name: "Recent Sessions", href: "/dashboard/sessions", icon: "Clock", description: "Review past quiz sessions" },
        { id: "weak-topics", name: "Weak Topics", href: "/dashboard/weak-topics", icon: "AlertCircle", description: "Topics needing practice" },
      ],
    },
    {
      id: "progress",
      title: "Progress & Tools",
      items: [
        { id: "analytics", name: "My Analytics", href: "/dashboard/analytics", icon: "TrendingUp", description: "Charts and progress trends" },
        { id: "leaderboard", name: "Leaderboard", href: "/dashboard/leaderboard", icon: "Trophy", description: "Rank among classmates" },
        { id: "goals", name: "Goals", href: "/dashboard/goals", icon: "Target", description: "Weekly XP and study targets" },
        { id: "schedule", name: "Schedule", href: "/dashboard/schedule", icon: "Calendar", description: "Plan your study sessions" },
        ...(forumOn
          ? [{ id: "discussion", name: "Discussion", href: "/dashboard/discussion", icon: "MessageSquare", description: "Class forum" }]
          : []),
        ...(aiOn
          ? [{ id: "report", name: "AI Progress Report", href: "/dashboard/report", icon: "Sparkles", description: "AI-generated progress report" }]
          : []),
      ],
    },
  ];

  if (isStaff) {
    sections.push({
      id: "teacher",
      title: "Teacher Tools",
      items: [
        { id: "t-analytics", name: "Analytics Hub", href: "/dashboard/teacher/analytics", icon: "BarChart2", description: "Cohort performance and roster" },
        { id: "t-classes", name: "Classes & Roster", href: "/dashboard/teacher/classes", icon: "Users", description: "Create classes and enroll students" },
        { id: "t-bank", name: "Question Bank", href: "/dashboard/teacher/question-bank", icon: "Library", description: "Subjects, topics, and reviewed items" },
        { id: "t-pilot", name: "Pilot Report", href: "/dashboard/teacher/pilot-report", icon: "ClipboardCheck", description: "Session metrics and item flags" },
        { id: "t-announcements", name: "Announcements", href: "/dashboard/teacher/announcements", icon: "Megaphone", description: "Class notices" },
        ...(aiOn
          ? [{ id: "t-content", name: "AI Content Studio", href: "/dashboard/teacher/content-gen", icon: "Wand2", description: "AI-generated drafts" }]
          : []),
      ],
    });
  }

  sections.push({
    id: "account",
    title: "Account",
    items: [
      { id: "profile", name: "Profile", href: "/dashboard/profile", icon: "User", description: "Display name, badges, consent status" },
      { id: "settings", name: "Settings", href: "/dashboard/settings", icon: "Settings", description: "Preferences, theme, password" },
    ],
  });

  return sections;
}

/**
 * @param {{ isStaff?: boolean }} opts
 */
export function getBottomNavItems({ isStaff = false } = {}) {
  if (isStaff) {
    return [
      { name: "Home", href: "/dashboard", icon: "LayoutDashboard" },
      { name: "Classes", href: "/dashboard/teacher/classes", icon: "Users" },
      { name: "Bank", href: "/dashboard/teacher/question-bank", icon: "Library" },
      { name: "Analytics", href: "/dashboard/teacher/analytics", icon: "BarChart2" },
      { name: "Settings", href: "/dashboard/settings", icon: "Settings" },
    ];
  }
  return [
    { name: "Home", href: "/dashboard", icon: "LayoutDashboard" },
    { name: "Subjects", href: "/dashboard/subjects", icon: "BookOpen" },
    { name: "Practice", href: "/dashboard/mock-tests", icon: "FileText" },
    { name: "History", href: "/dashboard/sessions", icon: "Clock" },
    { name: "Settings", href: "/dashboard/settings", icon: "Settings" },
  ];
}

/**
 * Flat search list derived from the exact same sections so GlobalSearch never drifts or links to 404s.
 * @param {{ isStaff?: boolean; aiOn?: boolean; forumOn?: boolean }} opts
 */
export function getSearchItems(opts = {}) {
  const sections = getNavSections(opts);
  return sections.flatMap((section) =>
    section.items.map((item) => ({ ...item, category: section.title })),
  );
}
