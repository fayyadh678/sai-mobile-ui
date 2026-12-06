export type Category = "waiting" | "tasks" | "agents" | "email";
export type Task = {
  id: string;
  title: string;
  agent: string;
  initials: string;
  color: "blue" | "purple" | "green" | "orange";
  status: string;
  time: string;
  description: string;
  action: string;
};

export const site = {
  placeholder: true,
  categories: [
    { id: "waiting", label: "Waiting on you", heading: "A little input. A lot unlocked.", description: "Your agents are ready for the next step." },
    { id: "tasks", label: "Tickets & tasks", heading: "Everything moving forward.", description: "Small steps toward your next big thing." },
    { id: "agents", label: "Agents & runners", heading: "Your team, at a glance.", description: "A few helpful hands behind the scenes." },
    { id: "email", label: "Email", heading: "Only what needs your attention.", description: "A quieter inbox, with the important bits first." },
  ] as const,
  tasks: {
    waiting: [
      { id: "w1", title: "Approve landing page", agent: "Design agent", initials: "D", color: "purple", status: "Approval", time: "12m ago", description: "The first landing page direction is ready. Review the layout, typography, and mobile flow before the design agent continues.", action: "Approve design" },
      { id: "w2", title: "Review weekly report", agent: "Research agent", initials: "R", color: "blue", status: "Review", time: "28m ago", description: "Your weekly research summary is ready. This demo report covers product updates, competitor notes, and three ideas to explore next.", action: "Mark as reviewed" },
      { id: "w3", title: "Confirm meeting schedule", agent: "Calendar agent", initials: "C", color: "green", status: "Your input", time: "45m ago", description: "The team catch-up is proposed for tomorrow at 10:00 AM. Confirm this time to finish the scheduling handoff.", action: "Confirm schedule" },
      { id: "w4", title: "Choose a campaign direction", agent: "Content agent", initials: "C", color: "orange", status: "Your input", time: "1h ago", description: "The content agent recommends a short product walkthrough for the next campaign. Confirm this direction to continue drafting.", action: "Confirm direction" },
      { id: "w5", title: "Review onboarding copy", agent: "Design agent", initials: "D", color: "purple", status: "Review", time: "2h ago", description: "The new onboarding copy is ready for your review. The flow introduces the workspace, agent handoffs, and tool library.", action: "Mark as reviewed" },
    ],
    tasks: [
      { id: "t1", title: "Polish the mobile navigation", agent: "Design agent", initials: "D", color: "purple", status: "In progress", time: "Today", description: "Refine the two-tab bottom navigation and check touch targets on small screens.", action: "Mark as complete" },
      { id: "t2", title: "Collect product references", agent: "Research agent", initials: "R", color: "blue", status: "In progress", time: "Today", description: "Gather product UI references for the next design review.", action: "Mark as complete" },
      { id: "t3", title: "Draft the launch email", agent: "Content agent", initials: "C", color: "orange", status: "Queued", time: "Tomorrow", description: "Write a short introduction to the new workspace and its agent tools.", action: "Mark as complete" },
      { id: "t4", title: "Check onboarding flow", agent: "Design agent", initials: "D", color: "purple", status: "Queued", time: "Tomorrow", description: "Walk through the first-time user journey and note confusing steps.", action: "Mark as complete" },
      { id: "t5", title: "Organize project notes", agent: "Research agent", initials: "R", color: "blue", status: "Queued", time: "This week", description: "Group the current research notes into one readable project outline.", action: "Mark as complete" },
      { id: "t6", title: "Prepare meeting agenda", agent: "Calendar agent", initials: "C", color: "green", status: "Queued", time: "This week", description: "Prepare a short agenda with decisions, open questions, and next steps.", action: "Mark as complete" },
    ],
    agents: [
      { id: "a1", title: "Design agent", agent: "Working on mobile navigation", initials: "D", color: "purple", status: "Running", time: "Just now", description: "Checks layouts, prepares UI directions, and hands over design decisions for your approval. This is a demo agent preview.", action: "Dismiss preview" },
      { id: "a2", title: "Research agent", agent: "Your weekly report is ready", initials: "R", color: "blue", status: "Ready", time: "28m ago", description: "Collects references and turns research into readable summaries. No research service is connected in this local demo.", action: "Dismiss preview" },
      { id: "a3", title: "Calendar agent", agent: "Waiting for your confirmation", initials: "C", color: "green", status: "Waiting", time: "45m ago", description: "Helps prepare agendas and meeting proposals. No calendar account is connected in this local demo.", action: "Dismiss preview" },
    ],
    email: [
      { id: "e1", title: "A few thoughts on the new design", agent: "Nadia · Product team", initials: "N", color: "purple", status: "Unread", time: "9:41 AM", description: "Hey Fayyadh, the mobile direction looks good. Could we give the task list a little more breathing room? Happy to review the next version.", action: "Mark as read" },
      { id: "e2", title: "Your project notes are ready", agent: "Research agent", initials: "R", color: "blue", status: "Unread", time: "9:12 AM", description: "The project references and summary are organized and ready for your next planning session.", action: "Mark as read" },
      { id: "e3", title: "Catch-up tomorrow?", agent: "Rizky · Design team", initials: "R", color: "green", status: "Unread", time: "Yesterday", description: "Let’s walk through the mobile flow tomorrow. Does 10:00 AM work for you?", action: "Mark as read" },
    ],
  } satisfies Record<Category, Task[]>,
  tools: [
    { name: "Meetings", icon: "Mic", description: "Make room for the conversation.", detail: "Capture meeting notes, decisions, and next steps in one place." },
    { name: "Templates", icon: "LayoutGrid", description: "A head start for your next idea.", detail: "Start from a meeting agenda, research brief, or project outline." },
    { name: "Data Books", icon: "Database", description: "Coming soon", detail: "Your data, organized into useful collections.", comingSoon: true },
    { name: "Livestream Analysis", icon: "Video", description: "Find the moments that matter.", detail: "Review a livestream and collect key moments and useful takeaways." },
    { name: "Knowledge", icon: "BookOpen", description: "A home for what you know.", detail: "Keep documents, references, and agent context together." },
    { name: "Apps", icon: "Blocks", description: "Connect your everyday tools.", detail: "Bring your favorite tools into the workspace. No apps are connected yet." },
    { name: "Projects", icon: "ListTodo", description: "Give your work a place.", detail: "Organize tasks, notes, and decisions around a shared goal." },
    { name: "AI Studio", icon: "Sparkles", description: "Make an agent your own.", detail: "Explore instructions and workflows for your own agents." },
    { name: "Access Requests", icon: "ClipboardCheck", description: "The right access, with your say.", detail: "Review requests before an agent connects to a service." },
    { name: "Help & Docs", icon: "FileText", description: "A little help along the way.", detail: "Home holds your task queue and chat. Swipe the categories to switch queues. More opens the full queue. Explore helps you find tools." },
  ],
};
