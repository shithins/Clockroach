# Clockroach pricing strategy

## The constraint

Clockroach is self-hosted and offline-licensed. The customer owns the Supabase
project or Google Sheet, so **employee counts cannot be enforced**. Any seat
limit is a soft check that a customer can bypass directly in the database.

That is why the pricing is **feature-gated, not usage-gated**:

- No employee cap.
- No “free runs out” block.
- Free users can track time forever.
- Paid users unlock manager tools and the desktop app.

## Decision

| Plan | Price | What it includes |
|---|---|---|
| **Free** | $0 | Chrome extension, 1 workspace, **unlimited employees**, timer, projects/tasks, pause/resume, personal dashboard/history, offline-safe entries, team setup/invites, own CSV |
| **Team** | **$10 one-time (unlimited workspaces)** | Everything in Free + manager reports/analytics, daily worksheet + check-in, smart reminders, weekly timesheet approvals, advanced exports, desktop app + widget, priority support |

One workspace = one company database: one Supabase project or one Google Sheet. Free includes one; Team unlocks unlimited workspaces.

- No subscription.
- No per-seat fees.
- 12 months of updates; the version you buy keeps working.
- Workspace count is honour-based; there is no workspace-count server.

## Why $10 and not $1 or $2.99

- **$1** is effectively a donation. Payment fees, refunds, and one support email
  make it negative, and it signals “toy” to a business buyer.
- **$2.99** has the same problem and anchors the product at near-zero.
- **$10** is still an easy impulse purchase for a manager, but it covers payment
  fees and leaves room for support. It is not the main revenue driver; the
  desktop app and manager tools are.

## What stays free (important)

Do not paywall the things that make time data accurate:

- Timer start/stop/pause/resume
- Projects and tasks
- Offline queue
- Personal dashboard and own CSV

If people track worse on the free plan, the paid reports become worthless.

## What is paid (extension)

- Manager reports and analytics
- Daily worksheet + check-in
- Smart reminders
- Weekly timesheet approvals
- Advanced exports
- Priority support

The basic admin setup (employees, projects, departments, settings) stays free
so a team can actually use the product.

## Desktop app

The desktop app + widget is the clearest paid product. It should be:

- distributed as a **signed binary to licence holders**;
- **source private** (not in the public extension repo);
- activated with the same offline licence key.

The Chrome extension remains open source. Its paid features are honour-system:
a technical user can edit the code. That is acceptable; do not build DRM.

## How the gating works in the extension

- Free: Reports and Timesheets tabs are hidden; the daily worksheet and reminder
  settings are hidden; background reminders do not fire. Employees/projects/
  settings remain available.
- Team: all tabs shown.
- No employee limit anywhere.
- Admin licence card shows the active employee count for information only.
- License remains offline ECDSA; no phone-home.

## Rollout

1. Launch at **$10**.
2. Watch conversion, refunds, and support load.
3. If conversion is high and support is manageable, consider **$15** later for
   new buyers; grandfather early buyers.
4. If conversion is low, do not drop to $1. Improve the paid value: desktop
   widget, manager reports, onboarding.

## Checkout

- Lemon Squeezy or Paddle as merchant of record (VAT/sales tax handled).
- One-time product, no subscription.
- Pricing page currently uses an email fallback; replace with the checkout URL
  when the product is live.
- Issue keys with `tools/license/issue.js`; keep `private-key.pem` offline and
  backed up.
