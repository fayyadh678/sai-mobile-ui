"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { gsap } from "gsap";
import {
  ArrowLeft, ArrowRight, ArrowUp, BookOpen, Blocks, Check, CheckCheck,
  ChevronDown, ChevronRight, ClipboardCheck, Database, FileText,
  House, Inbox, LayoutGrid, ListTodo, Menu, MessageCircle, Mic,
  Paperclip, Plus, Search, Settings2, Sparkles, SquarePen, Video, X,
  type LucideIcon,
} from "lucide-react";
import { site, type Category, type Task } from "@/data/site";
import { CategoryNavigation } from "@/components/category-navigation";

const toolIcons: Record<string, LucideIcon> = {
  Mic, LayoutGrid, Database, Video, BookOpen, Blocks, ListTodo, Sparkles, ClipboardCheck, FileText,
};

type Sheet =
  | { type: "all" }
  | { type: "task"; task: Task; fromList?: boolean }
  | { type: "tool"; index: number }
  | { type: "settings" }
  | { type: "history" }
  | { type: "voice" };
type Message = { id: number; role: "user" | "assistant"; text: string };

function AgentAvatar({ task }: { task: Task }) {
  return <span className={`agent-avatar ${task.color}`} aria-hidden="true">{task.initials}</span>;
}

function TaskRow({ task, onClick }: { task: Task; onClick: () => void }) {
  return <li>
    <button className="task-row" onClick={onClick}>
      <AgentAvatar task={task} />
      <span className="task-copy">
        <span className="task-title">{task.title}</span>
        <span className="task-agent">{task.agent}<span className="meta-dot">·</span>{task.time}</span>
        <span className={`task-status ${task.status === "Running" ? "running" : ""}`}>
          <span className="status-dot" />{task.status}
        </span>
      </span>
      <ChevronRight className="row-chevron" size={17} aria-hidden="true" />
    </button>
  </li>;
}

export function MobileApp({ page }: { page: "home" | "explore" }) {
  const [category, setCategory] = useState<Category>("waiting");
  const [completed, setCompleted] = useState<string[]>([]);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [attachments, setAttachments] = useState<string[]>([]);
  const [announcement, setAnnouncement] = useState("");
  const [mode, setMode] = useState("Auto");
  const [chatStarted, setChatStarted] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const main = useRef<HTMLElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const selectedCategory = site.categories.find((item) => item.id === category)!;
  const tasks = site.tasks[category].filter((task) => !completed.includes(task.id));
  const visibleTools = site.tools.map((tool, index) => ({ ...tool, index }))
    .filter((tool) => `${tool.name} ${tool.description}`.toLowerCase().includes(query.trim().toLowerCase()));

  useEffect(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(".page-enter", { y: 9 }, {
        y: 0, duration: 0.35, stagger: 0.045, ease: "power2.out",
      });
    }, root);
    return () => media.revert();
  }, [page]);

  useEffect(() => {
    const viewport = window.visualViewport;
    const update = () => {
      if (!root.current) return;
      root.current.style.setProperty("--app-height", `${viewport?.height ?? window.innerHeight}px`);
      root.current.style.setProperty("--viewport-top", `${viewport?.offsetTop ?? 0}px`);
      root.current.dataset.keyboard = String((viewport?.height ?? window.innerHeight) < window.innerHeight * 0.78);
    };
    update();
    viewport?.addEventListener("resize", update);
    viewport?.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    return () => {
      viewport?.removeEventListener("resize", update);
      viewport?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  useEffect(() => {
    if (sheet && !dialog.current?.open) dialog.current?.showModal();
  }, [sheet]);

  useEffect(() => {
    if (messages.length) main.current?.scrollTo({ top: main.current.scrollHeight });
  }, [messages]);

  useEffect(() => {
    if (!announcement) return;
    const timeout = window.setTimeout(() => setAnnouncement(""), 3500);
    return () => window.clearTimeout(timeout);
  }, [announcement]);

  function closeSheet() {
    dialog.current?.close();
  }

  function resolveTask(task: Task) {
    if (category !== "agents") {
      setCompleted((items) => [...items, task.id]);
      setAnnouncement(category === "email" ? "Email marked as read." : "Done. One less thing waiting on you.");
    }
    closeSheet();
  }

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim() && !attachments.length) return;
    const text = [draft.trim(), attachments.length ? `Attached: ${attachments.join(", ")}` : ""].filter(Boolean).join("\n");
    const id = Date.now();
    setMessages((items) => [...items,
      { id, role: "user", text },
      { id: id + 1, role: "assistant", text: "Message received. This is a local UI demo, so I’m not connected to AI or external tools yet. Your message stays in this preview." },
    ]);
    setDraft("");
    setAttachments([]);
    setChatStarted(true);
    input.current?.focus();
  }

  function newChat() {
    setMessages([]);
    setDraft("");
    setAttachments([]);
    setChatStarted(true);
    input.current?.focus();
  }

  return <div className={`app-shell ${page}`} ref={root}>
    <a className="skip-link" href="#page-title">Skip to content</a>

    {page === "home" ? <header className="home-header">
      <button className="icon-button header-circle" aria-label="Open conversations" onClick={() => setSheet({ type: "history" })}>
        <Menu size={21} aria-hidden="true" />
      </button>
      <h1 id="page-title" tabIndex={-1}>Home</h1>
      <button className="icon-button header-circle" aria-label="New chat" onClick={newChat}>
        <SquarePen size={20} aria-hidden="true" />
      </button>
    </header> : <header className="explore-header page-enter">
      <div><h1 id="page-title" tabIndex={-1}>Explore</h1><p>A little more possibility.</p></div>
      <button className="icon-button header-circle" aria-label="Open settings" onClick={() => setSheet({ type: "settings" })}>
        <Settings2 size={21} aria-hidden="true" />
      </button>
    </header>}

    <main className="main-scroll" ref={main}>
      {page === "home" ? <>
        <CategoryNavigation selected={category} completed={completed} onSelect={setCategory} />

        {site.categories.map((item) => <div role="tabpanel" aria-labelledby={`category-${item.id}`}
          hidden={category !== item.id} key={item.id}>
          {category === item.id && <section className="task-section page-enter">
            <div className="section-topline">
              <div className="section-heading">
                <h2>{item.label}</h2>
                <span className="queue-count">{tasks.length} {tasks.length === 1 ? "task" : "tasks"}</span>
              </div>
              <button className="more-button" onClick={() => setSheet({ type: "all" })}>More<ArrowRight size={15} aria-hidden="true" /></button>
            </div>
            {tasks.length ? <>
              <ul className="task-list grouped-tasks" role="list" aria-label={`${item.label} tasks`}>
                {tasks.map((task) => <TaskRow key={task.id} task={task} onClick={() => setSheet({ type: "task", task })} />)}
              </ul>
            </> : <div className="empty-queue">
              <CheckCheck size={29} aria-hidden="true" /><h3>All caught up.</h3><p>Nothing waiting on you. Enjoy the breathing room.</p>
            </div>}
          </section>}
        </div>)}

        {messages.length ? <section className="conversation" aria-label="Demo conversation">
          <div className="chat-divider"><span>THIS CONVERSATION</span></div>
          <ol role="list">{messages.map((message) => <li className={`message ${message.role}`} key={message.id}>
            {message.role === "assistant" && <span className="assistant-label"><Sparkles size={13} aria-hidden="true" />SAI<span>Local demo</span></span>}
            <p>{message.text}</p>
          </li>)}</ol>
        </section> : chatStarted ? <section className="chat-empty page-enter" aria-label="Start a conversation">
          <span className="quiet-chat-icon"><MessageCircle size={25} strokeWidth={1.4} aria-hidden="true" /></span>
          <h2>{chatStarted ? "A fresh conversation." : "What’s on your mind?"}</h2>
          <p>Your next step can start with a conversation.</p>
          <div className="suggestion-row">
            <button onClick={() => { setDraft("Help me plan my day"); input.current?.focus(); }}><ListTodo size={14} aria-hidden="true" />Plan my day</button>
            <button onClick={() => { setDraft("Summarize my latest updates"); input.current?.focus(); }}><Sparkles size={14} aria-hidden="true" />Catch me up</button>
          </div>
        </section> : <div className="chat-breathing-room" />}
      </> : <section className="explore-content" aria-label="Workspace tools">
        <ul className="tool-grid" role="list">
          {visibleTools.map((tool) => {
            const Icon = toolIcons[tool.icon];
            return <li key={tool.name} className="page-enter">
              <button className={`tool-card ${tool.comingSoon ? "coming-soon" : ""}`}
                onClick={() => setSheet({ type: "tool", index: tool.index })}>
                <span className="tool-name">{tool.name}</span>
                {tool.comingSoon && <span className="coming-soon-label">Coming soon</span>}
                <Icon className="tool-art" strokeWidth={1.15} aria-hidden="true" />
                <span className="tool-arrow" aria-hidden="true"><ArrowUp size={15} /></span>
              </button>
            </li>;
          })}
        </ul>
        {!visibleTools.length && <div className="no-results"><Search size={30} aria-hidden="true" />
          <h2>No tools found.</h2><p>Try a different name, like “Projects”.</p>
          <button className="text-button" onClick={() => setQuery("")}>Show all tools</button>
        </div>}
        <p className="explore-footnote">Your workspace. A few more ways to use it.</p>
      </section>}
    </main>

    <footer className="bottom-dock">
      {page === "home" ? <div className="composer-wrap">
        <form className="composer" onSubmit={send}>
          {attachments.length > 0 && <div className="attachment-list">{attachments.map((name, index) =>
            <span key={`${name}-${index}`}><Paperclip size={12} aria-hidden="true" /><span>{name}</span>
              <button type="button" aria-label={`Remove ${name}`} onClick={() => setAttachments((items) => items.filter((_, i) => i !== index))}><X size={13} aria-hidden="true" /></button>
            </span>)}</div>}
          <label htmlFor="chat-input" className="sr-only">Chat with SAI</label>
          <textarea id="chat-input" ref={input} placeholder="Chat with SAI…" rows={1} maxLength={4000}
            value={draft} onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }} />
          <div className="composer-controls">
            <button className="icon-button add-button" type="button" aria-label="Attach files" onClick={() => file.current?.click()}><Plus size={22} aria-hidden="true" /></button>
            <input ref={file} type="file" className="sr-only" tabIndex={-1} multiple aria-label="Choose attachments"
              onChange={(event) => {
                const names = Array.from(event.target.files || []).map((item) => item.name);
                setAttachments((items) => [...items, ...names].slice(0, 5));
                event.currentTarget.value = "";
              }} />
            <div className="mode-select">
              <Sparkles size={13} aria-hidden="true" />
              <label className="sr-only" htmlFor="agent-mode">Agent mode</label>
              <select id="agent-mode" value={mode} onChange={(event) => setMode(event.target.value)}>
                <option>Auto</option><option>Design</option><option>Research</option>
              </select><ChevronDown size={13} aria-hidden="true" />
            </div>
            <span className="composer-spacer" />
            <button className="icon-button mic-button" type="button" aria-label="Voice input information" onClick={() => setSheet({ type: "voice" })}><Mic size={20} aria-hidden="true" /></button>
            <button className="icon-button send-button" type="submit" aria-label="Send message" disabled={!draft.trim() && !attachments.length}><ArrowUp size={23} strokeWidth={2.3} aria-hidden="true" /></button>
          </div>
        </form>
        <p className={`composer-note ${announcement ? "has-feedback" : ""}`} role="status">
          {announcement || "Local preview · No AI connected"}
        </p>
      </div> : <div className="search-wrap">
        <div className="search-field">
          <Search size={21} aria-hidden="true" />
          <label htmlFor="tool-search" className="sr-only">Search tools</label>
          <input id="tool-search" type="search" placeholder="Search tools" value={query} onChange={(event) => setQuery(event.target.value)} />
          {query ? <button className="icon-button" aria-label="Clear search" onClick={() => setQuery("")}><X size={18} aria-hidden="true" /></button>
            : <span className="search-hint">10 tools</span>}
        </div>
      </div>}

      <nav className="bottom-nav" aria-label="Primary">
        <Link href="/" aria-current={page === "home" ? "page" : undefined} className="nav-link">
          <House size={24} strokeWidth={page === "home" ? 2.6 : 1.8} aria-hidden="true" /><span className="sr-only">Home</span>
        </Link>
        <Link href="/explore/" aria-current={page === "explore" ? "page" : undefined} className="nav-link">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <circle cx="6.5" cy="6.5" r="4" /><circle cx="17.5" cy="6.5" r="4" />
            <circle cx="6.5" cy="17.5" r="4" /><circle cx="17.5" cy="17.5" r="4" />
          </svg><span className="sr-only">Explore</span>
        </Link>
      </nav>
    </footer>

    <dialog ref={dialog} className="sheet" aria-labelledby="sheet-title" onClose={() => setSheet(null)}>
      <div className="sheet-handle" aria-hidden="true" />
      <div className="sheet-topbar">
        {sheet?.type === "task" && sheet.fromList
          ? <button className="icon-button" aria-label="Back to all tasks" onClick={() => setSheet({ type: "all" })}><ArrowLeft size={20} aria-hidden="true" /></button>
          : <span className="sheet-eyebrow">{sheet?.type === "task" ? "TASK DETAILS" : "YOUR WORKSPACE"}</span>}
        <button className="icon-button close-button" aria-label="Close dialog" onClick={closeSheet} autoFocus><X size={20} aria-hidden="true" /></button>
      </div>
      {sheet?.type === "all" && <>
        <h1 id="sheet-title">{selectedCategory.label}<span className="sheet-count">{tasks.length}</span></h1>
        <p className="sheet-description">The full picture, in one place.</p>
        <ul className="task-list sheet-task-list grouped-tasks" role="list">{tasks.map((task) => <TaskRow task={task} key={task.id}
          onClick={() => setSheet({ type: "task", task, fromList: true })} />)}</ul>
        {!tasks.length && <div className="empty-queue"><CheckCheck size={28} aria-hidden="true" /><p>You’re all caught up.</p></div>}
        <p className="demo-note">Demo workspace · Sample tasks</p>
      </>}
      {sheet?.type === "task" && <>
        <div className="detail-agent"><AgentAvatar task={sheet.task} /><span>{sheet.task.agent}<small>Demo workspace</small></span></div>
        <h1 id="sheet-title" className="detail-title">{sheet.task.title}</h1>
        <span className="detail-status"><span className="status-dot" />{sheet.task.status}</span>
        <p className="detail-description">{sheet.task.description}</p>
        <dl className="detail-meta"><div><dt>Received</dt><dd>{sheet.task.time}</dd></div><div><dt>Workspace</dt><dd>Personal</dd></div></dl>
        <button className="primary-button" onClick={() => resolveTask(sheet.task)}><Check size={18} aria-hidden="true" />{sheet.task.action}</button>
        <p className="demo-note">Preview only. No external action will be taken.</p>
      </>}
      {sheet?.type === "tool" && (() => {
        const tool = site.tools[sheet.index];
        const Icon = toolIcons[tool.icon];
        return <>
          <div className="tool-detail-icon"><Icon size={33} strokeWidth={1.35} aria-hidden="true" /></div>
          <h1 id="sheet-title">{tool.name}</h1><p className="sheet-description">{tool.description}</p>
          <p className="detail-description">{tool.detail}</p>
          <div className="preview-notice"><Sparkles size={17} aria-hidden="true" /><p>{tool.comingSoon ? "This tool is coming soon." : "You’re looking at a tool preview. Integrations will be connected in a later version."}</p></div>
          <button className="secondary-button" onClick={closeSheet}>Back to Explore<ArrowRight size={16} aria-hidden="true" /></button>
        </>;
      })()}
      {sheet?.type === "settings" && <>
        <h1 id="sheet-title">Keep it personal.</h1><p className="sheet-description">A quieter workspace, by design.</p>
        <dl className="settings-list"><div><dt>Appearance</dt><dd>Dark<span className="settings-swatch" /></dd></div>
          <div><dt>Workspace</dt><dd>Personal</dd></div><div><dt>Version</dt><dd>Local preview · 0.1</dd></div></dl>
        <p className="detail-description">This preview uses sample data. No account, AI service, or external app is connected.</p>
      </>}
      {sheet?.type === "history" && <>
        <h1 id="sheet-title">Conversations</h1><p className="sheet-description">A space to pick up where you left off.</p>
        {messages.length ? <button className="history-row" onClick={closeSheet}><MessageCircle size={20} aria-hidden="true" /><span>Current conversation<small>{messages[0].text.slice(0, 65)}</small></span><ChevronRight size={17} aria-hidden="true" /></button>
          : <div className="empty-queue"><Inbox size={30} strokeWidth={1.3} aria-hidden="true" /><h2>A clean slate.</h2><p>Your conversations will show up here.</p></div>}
        <button className="primary-button" onClick={() => { closeSheet(); newChat(); }}><Plus size={19} aria-hidden="true" />Start a new chat</button>
        <button className="text-button" lang="id" onClick={() => {
          closeSheet();
          (document.getElementById("category-settings") as HTMLDialogElement | null)?.showModal();
        }}>Atur kategori</button>
        <p className="demo-note">Demo messages reset when you leave or reload this page.</p>
      </>}
      {sheet?.type === "voice" && <>
        <div className="tool-detail-icon"><Mic size={31} strokeWidth={1.4} aria-hidden="true" /></div>
        <h1 id="sheet-title">A voice, soon.</h1><p className="sheet-description">For now, let your keyboard do the talking.</p>
        <p className="detail-description">Voice input isn’t connected in this local preview. Your microphone hasn’t been accessed.</p>
        <button className="secondary-button" onClick={() => { closeSheet(); input.current?.focus(); }}>Write a message<ArrowRight size={16} aria-hidden="true" /></button>
      </>}
    </dialog>
  </div>;
}
