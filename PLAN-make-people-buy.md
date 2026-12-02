# HYCROS: plan to make people want to buy it and keep using it

Written 2026-11-30 on branch `hotfix/sales_ready`. **Nothing in the site was changed.** This is a review and a to-do list.
Tick items, cross out the ones you disagree with, and tell me which to build.

---

## 1. Where things stand (what I found)

**Already good. Keep these:**
- The hero promise is clear: "Know what your team is working on. Without chasing." Most competitors don't say it this plainly.
- Real product screenshots, the animated hero and the `/try/` demos (chat, clutter slider, Monday game, cost calculator) stand out.
- Pricing is simple per person, has 3 currencies and a yearly discount, and the `/compare/` page says honestly where a specialist tool is better. That honesty builds trust.
- Lighthouse, CSP, structured data and analytics are already done.

**What stops people buying today (biggest first):**

| # | Problem | Why it costs sales |
|---|---------|-------------------|
| 1 | **Sales-led mode has no real way to book a demo.** `signupOpen` is `false` and `demoUrl` is empty, so every "Book a demo" button goes to `/contact/`. That page's form only opens the visitor's email app (`mailto`). | Most visitors on a work laptop or phone won't finish a mailto form. This is the main way leads get lost right now. |
| 2 | **Proof is thin and self-referential.** The only client is Succeed Technologies (50 people), the company behind HYCROS. There are no quotes, names, faces or numbers. | Buyers ask "who else uses this?" first. One in-house client looks like no clients to a careful buyer. |
| 3 | **Legal pages aren't finished.** The `legal` block in `site.config.json` is empty, the terms are an outline and both pages are `noindex` with a draft notice. | An HR or IT buyer checks privacy and terms before signing. A draft notice stops the deal. |
| 4 | **The trial rules are hard to follow.** "7-day trial → free for up to 5 people for 2 months → read-only → suspended after 14 days" appears on the home, pricing and security pages and in the footer. | A buyer has to read it twice. Confusing offers lower sign-ups. 7 days is also short for a team tool: people need to invite the team and run one real week. |
| 5 | **No video or click-through tour of the product.** | In sales-led mode there's no trial, so this is the only way someone can "use" HYCROS before a call. |
| 6 | **One page for everyone.** Nothing speaks to a specific kind of business (agency, software company, IT services, office team). | People buy when the site describes *their* problem in *their* words. |
| 7 | **The menu has 7 links plus a button.** | Too many choices. Main CTAs get less attention. |
| 8 | **Security page lacks the facts IT asks for**: where data is hosted, encryption, backups, uptime, a status page, a data-processing agreement. | Mid-size and enterprise deals stall on a security questionnaire. |
| 9 | **Some things are stale.** The animated scenes in `screens.js` still draw the old product screens (README says so), and the brand guidelines show the old logo. | Small, but it looks careless to someone who compares the screens with the real app in a demo. |

---

## 2. The plan, in phases

### Phase 1: Ready to sell (this week, ~2–3 days of work)
Goal: every visitor who's interested can reach a person in one click, and nothing on the site looks unfinished.

- [ ] **1.1 Real demo booking.** Create a Cal.com or Calendly link (free tier is enough) and put it in `demoUrl`. Every "Book a demo" button then opens a calendar, with no email app involved. *(Config only. You need to create the account.)*
- [ ] **1.2 Real contact form.** Replace the mailto form with one that actually sends, e.g. Formspree, Web3Forms, or a small endpoint on the platform-admin service. Show a "Thanks, we'll reply within 1 working day" message. The CSP in `_headers` and `deploy/marketing-site.sh` must allow the form's endpoint.
- [ ] **1.3 WhatsApp / call button** on contact and pricing (most buyers in India will use it). Show it as a small floating button on mobile only.
- [ ] **1.4 Finish the legal pages.** Fill the `legal` block, get the privacy policy approved, write the terms, and remove `noindex` and the draft notice. *(Needs your legal adviser. I can draft the terms text for review.)*
- [ ] **1.5 Fix the stale bits.** Redraw the `screens.js` scenes to match the new screenshots. Update the logo in the brand guidelines.
- [ ] **1.6 Track the funnel.** Add Plausible goals: Book demo clicked, Contact form sent, Pricing viewed, Try demo finished, Currency switched. Without these you can't tell which changes work.

### Phase 2: Make people believe it (weeks 2–4)
Goal: a stranger trusts HYCROS as much as a well-known tool.

- [ ] **2.1 One real case study with numbers** from Succeed Technologies, e.g. "Timesheet chasing went from X hours to 0", "Status meetings cut from 5 to 1 a week". Include a named person, their role and a photo. Put a short version on the home page.
- [ ] **2.2 Get 3–5 more early customers**, even on a free or discounted pilot, in exchange for a quote and logo use. Change `/clients/` to show quotes once there are more than 2 clients. Until then, fold it into the home page and drop it from the menu.
- [ ] **2.3 Founder / team section** ("Who builds HYCROS"): real faces, where you're based, why you built it. Small SaaS companies win trust through people, not size.
- [ ] **2.4 2-minute product video** on the home page (a manager's Monday: open Team, see who's stretched, approve leave, export a report). Plus a **click-through tour** (Arcade, Storylane, or our own HTML scenes) so people can "use" it without signing up.
- [ ] **2.5 Security page facts**: hosting provider and region, encryption at rest and in transit, daily backups and how long they're kept, an uptime target, a public status page (e.g. UptimeRobot free), and a downloadable **security one-pager PDF + DPA** for IT teams. Only claim what's true. No badges you don't have.
- [ ] **2.6 Guarantee line** near pricing: "Not right for you in the first 30 days? Full refund." *(Business decision. It removes the risk of buying.)*

### Phase 3: Make the offer easy to say yes to (weeks 3–6)
- [ ] **3.1 Simplify the trial.** Suggested: **14-day free trial of everything → then pick a plan. Free forever for up to 3–5 people on Starter.** One sentence instead of four. *(Business decision. Pick one.)*
- [ ] **3.2 "Pilot" offer for sales-led mode**: "Free 30-day pilot for one team, set up with you on a call." This suits a sales-led motion better than a self-serve trial.
- [ ] **3.3 Put the cost calculator on the pricing page.** Show "your chasing costs ₹X/month, HYCROS costs ₹Y/month" next to the plans. Right now it's hidden on `/try/`.
- [ ] **3.4 Plan cards that sell the result, not the feature**: e.g. Starter: "Stop chasing timesheets". Pro: "Run delivery, sales and leave in one place".
- [ ] **3.5 Pricing check.** $5 / $9 (₹199 / ₹399) is low for 107 features. Too cheap can signal "not serious". Consider testing ₹299 / ₹599 with a launch discount, or add a minimum team price. *(Business decision. Talk it through before changing anything.)*
- [ ] **3.6 Trim the menu** to: Product ▾ (Features, Try it, Security), Pricing, Customers, then a **Book a demo** button. Move Contact to the footer.

### Phase 4: Get found by the right people (month 2–3)
- [ ] **4.1 Use-case pages** (one each, with the same layout and different words and screenshots):
  - Agencies and studios: client progress page, billable hours, budgets
  - Software and IT services: sprints, bug tracker, delivery log, Teams connection
  - Office and operations teams: checklists, recurring duties, leave
  - India SMBs: INR pricing, GST invoices, attendance machine (eTimeOffice), WhatsApp support
- [ ] **4.2 "Alternative to" pages**: "HYCROS vs Jira + Clockify", "vs Zoho Projects", "vs Trello + spreadsheets", "vs Keka for leave + work". Fair, factual and dated. These catch people who are already looking to switch.
- [ ] **4.3 Free tools that bring traffic**: timesheet template (Excel), leave policy template, "status meeting cost calculator" as its own page. Each one ends with a link to HYCROS.
- [ ] **4.4 A short blog / guide section** (2 posts a month): "How to stop chasing status updates", "Timesheets your team will actually fill in", etc.
- [ ] **4.5 Listings** on Capterra, G2, GetApp and SaaSworthy (an Indian SaaS directory). Ask the first clients for reviews there.

### Phase 5: Make people *want to keep using it* (product repo, not this site)
These belong in the HYCROS product, but they decide whether a trial or pilot turns into a paying customer.

- [ ] **5.1 First-login checklist** in the app (the same 7 steps as the home page: invite, project, timer, board, report) with a progress bar.
- [ ] **5.2 Sample data button**: "Fill my workspace with an example team" so an empty workspace isn't the first thing people see.
- [ ] **5.3 Import from Excel / CSV, Trello and Jira.** Moving data over is the biggest blocker to switching.
- [ ] **5.4 Trial emails / WhatsApp nudges**: day 1 welcome, day 2 "invite your team", day 4 "your first report is ready", the day before the trial ends "here's what your team did this week".
- [ ] **5.5 Weekly manager digest email**: "Your team this week: hours, overdue tasks, who's stretched". This brings managers back without them having to open the app.
- [ ] **5.6 Notifications where people already are**: Microsoft Teams (Enterprise has it; consider for Pro), Google Calendar sync, WhatsApp reminders.
- [ ] **5.7 iOS app** (only Windows and Android today). Many managers carry iPhones. Even a PWA with "Add to home screen" helps.
- [ ] **5.8 In-app "What's new"** and a public changelog page on the site, which shows the product is alive and improving.

---

## 3. How we'll know it's working

| Measure | Now | Target after Phase 2 |
|---|---|---|
| Visitor → demo booked / form sent | unknown (not tracked) | 2–3% |
| Demo → pilot started | n/a | 40% |
| Pilot / trial → paying | n/a | 25–30% |
| Named clients on the site | 1 | 5+ with quotes |
| People who finish a `/try/` demo | unknown | tracked, then improved |

---

## 4. Decisions only you can make (please answer before I build)

1. **Sales-led or self-serve at launch?** Phase 1 assumes sales-led (`signupOpen: false`). If the trial opens soon, some items change.
2. **Trial shape:** keep 7 days + 2 months free for 5 people, or move to 14 days + free forever for small teams?
3. **Prices:** keep $5 / $9 or test higher?
4. **Refund guarantee:** yes / no, and how many days?
5. **Booking tool and form service:** Cal.com / Calendly? Formspree / our own endpoint?
6. **Can we name Succeed Technologies people** in a case study and add founder photos?
7. **WhatsApp business number** for the site?

## 5. What I'd do first if you say "go"

1.1 demo booking → 1.2 working contact form → 1.6 tracking → 1.5 stale screens → 3.6 menu → 3.3 calculator on pricing.
All of these are site changes I can make in this repo in about a day, once you answer questions 1 and 5.
