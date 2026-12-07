export interface Faq {
  q: string;
  a: string;
}

export const faqs: Faq[] = [
  {
    q: "What is Clockroach?",
    a: "Clockroach is a Chrome time tracker for teams. It records time against projects and tasks in the browser, then writes each entry to a Supabase database or Google Sheet your company controls. There is no Clockroach server between your team and your data."
  },
  {
    q: "How does a self-hosted time tracker work?",
    a: "Self-hosted means the time data lives in infrastructure you choose. Clockroach connects to your Supabase project or Google Sheet using credentials you set up once; employees track time in Chrome and each entry goes directly to that database."
  },
  {
    q: "Is Clockroach free?",
    a: "Yes. The Chrome extension is free for one workspace with unlimited employees, and includes the timer, projects, pause/resume, personal dashboard and history, offline-safe entries, team setup and CSV export of your own time. The optional $10 Team licence adds unlimited workspaces, manager reports, daily worksheet and check-in, smart reminders, approvals, advanced exports and the desktop app."
  },
  {
    q: "Is Clockroach a good free time tracker for companies?",
    a: "Yes, if you want a free Chrome extension for company time tracking without per-seat fees. It supports one workspace and unlimited employees. The $10 Team licence adds unlimited workspaces, manager reports, worksheet, reminders, approvals and the desktop app."
  },
  {
    q: "Can Clockroach be our company's work time tracker?",
    a: "Yes. It is a work time tracker for teams that records project and task time in Chrome and writes entries to the company's own Supabase database or Google Sheet. Managers can review reports and approve timesheets with the Team licence."
  },
  {
    q: "Is Clockroach an open-source time tracker?",
    a: "The Chrome extension is built in the open: its source code is public on GitHub, so teams can review how time data is handled and self-host the stack. The core extension is free; the optional Team tools are a one-time licence."
  },
  {
    q: "Does Clockroach work with Supabase and Google Sheets?",
    a: "Yes. You can connect Clockroach to a Supabase project or a Google Sheet. The extension writes time entries directly to the backend you choose, so your team's hours stay in an account you already control."
  },
  {
    q: "Can managers see reports and approve timesheets?",
    a: "Yes, with the $10 Team licence. Managers can filter reports by employee, project, department and date, review weekly timesheets, and approve a week before payroll or client billing. Free teams still track time and manage employees; the manager reporting tools are the paid part."
  },
  {
    q: "Does Clockroach work offline?",
    a: "Yes. The timer keeps running if the connection drops and queues entries locally. When the browser reconnects, Clockroach sends the queued entries to your database, so short outages do not lose tracked time."
  },
  {
    q: "Is Clockroach GDPR-friendly?",
    a: "Clockroach is designed around data ownership: your team's time data stays in your Supabase or Google account, under your policies and retention rules. Whether you are GDPR-compliant also depends on your own agreements and processes; Clockroach does not act as a data processor."
  },
  {
    q: "How is Clockroach different from typical time trackers?",
    a: "Most time trackers host your data and charge per seat. Clockroach writes to your own database, lets unlimited employees track for free, and charges $10 once when a manager needs reports, approvals and the desktop app."
  },
  {
    q: "Who is Clockroach for?",
    a: "It suits agencies, consultancies, software teams, and remote companies that bill by the hour or need reliable project time records but do not want employee data sitting in a vendor's cloud."
  },
  {
    q: "Do I need a Clockroach account?",
    a: "No Clockroach account is required. You connect the extension to your own Supabase project or Google Sheet and sign in with the workspace credentials you create there. Clockroach does not run a central account service."
  },
  {
    q: "How many workspaces can I use?",
    a: "The free plan includes one workspace. The $10 Team licence unlocks unlimited workspaces, so you can run separate company or client databases without another charge."
  },
  {
    q: "What does the $10 Team licence include?",
    a: "The Team licence includes unlimited workspaces and adds manager reports and analytics, daily worksheet and check-in, smart reminders, weekly timesheet approvals, advanced exports, the desktop app with its always-on-top widget, and priority email support."
  }
];
