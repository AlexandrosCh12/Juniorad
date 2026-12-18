

https://github.com/user-attachments/assets/7c8fee1a-9a52-4960-9576-ad0402541486







# Juniorad

Juniorad is a private job tracker for junior developers. Paste a listing, see how its technologies line up with your profile, then decide whether to apply, wait, or skip. The match runs on your phone. Supabase stores the account, the listing, and your own notes about companies.

## Paste, score, track

```mermaid
flowchart LR
  profile[Your profile]
  listing[Pasted listing]
  score[Keyword score]
  signals[Company signals]
  decision[Apply, maybe, or skip]
  track[Status over time]

  profile --> score
  listing --> score
  score --> signals
  signals --> decision
  decision --> track
```

1. Sign in and write the skills you actually have.
2. Paste a title, a company name, and the listing text.
3. The app scores the listing against your skills and, when the company is in your book, adjusts the reading with your notes.
4. You keep the result and move it through Saved, Applied, Interview, Offer, or Rejected.

Nothing in that score is sent to an AI. `analyzeJob` and `getCompanySignals` are plain functions in `lib/`.

## What the score means

The score is a keyword overlap, not a judgment of the role.

```mermaid
flowchart TD
  text[Listing text]
  found[Technologies found in the catalog]
  matched[Technologies also on your profile]
  score["Score = matched / found"]

  text --> found --> matched --> score
```

A listing with no catalog technologies scores 0. Otherwise the score is the share of found technologies that also appear in your skills, rounded to a whole number.

| Score | Badge | Reading |
| --- | --- | --- |
| 60 and above | Lime `#C6F432` | Strong keyword overlap |
| 40 to 59 | Amber `#FFD37A` | Partial overlap |
| Below 40 | Coral `#FFD2CD` | Thin overlap |

Red flags are separate from the score. The parser marks senior or lead wording, a demand for five or more years, unpaid or commission-only language, and a requirements list longer than fifteen technologies.

## How a company changes the advice

Company notes are your estimates, not official data. The Greek line on the company book says that outright. Names are matched after accents, punctuation, and trailing legal forms such as Α.Ε. or Ltd are stripped, so `Pelagos Mobile Α.Ε.` can meet `Pelagos Mobile`.

```mermaid
flowchart TD
  start[Score and company notes]
  high{Score at least 60?}
  juniors{Score at least 40 and the company hires juniors?}
  thin{Score under 25 and no positive signal?}
  apply[Apply]
  maybe[Maybe]
  skip[Skip]

  start --> high
  high -->|yes| apply
  high -->|no| juniors
  juniors -->|yes| apply
  juniors -->|no| thin
  thin -->|yes| skip
  thin -->|no| maybe
```

When you have marked that a company hires juniors and values portfolio over years, experience flags stay visible but are tagged as likely ignorable. An internship note is a positive signal. A flexible starting salary adds a caution that pay may be lower. If the company is missing, or every field is still unknown, the listing gets a single caution and no boost.

## Screens

```mermaid
flowchart TB
  signin[Sign in]
  jobs[Jobs]
  add[New listing]
  analysis[Analysis]
  companies[Company book]
  edit[Edit company]
  profile[Profile]

  signin --> jobs
  jobs --> add
  jobs --> analysis
  analysis --> edit
  companies --> edit
  jobs --- companies
  jobs --- profile
```

The floating bar has four stops: Jobs, a plus button that opens a new listing, Companies, and Profile. Add, analysis, and the company form hide the bar so the form can use the full screen.

| Screen | What you do there |
| --- | --- |
| Sign in | Email and password, or create an account |
| Jobs | Counts for tracked, applied, and interview, plus a status filter |
| New listing | Title, company, and the pasted text. Analyze saves the result |
| Analysis | Score, keywords, flags, signals, summary, status, delete |
| Company book | Search your notes. Tags show hiring, portfolio, and internships |
| Edit company | Hiring, salary, portfolio, internships, source, notes |
| Profile | Skills, experience, and target roles, comma-separated |

An analysis for a company you have not saved yet offers **Πρόσθεσε εταιρεία**, which opens the company form with the name filled in.

## Architecture

```mermaid
flowchart LR
  subgraph device [On the phone]
    screens[Expo Router screens]
    lib[analyzeJob, signals, name matching]
  end

  subgraph cloud [Supabase]
    auth[Email auth]
    db[profiles, jobs, companies]
  end

  screens --> lib
  screens --> auth
  screens --> db
  auth --> db
```

Row level security keeps every row on the signed-in user. Creating an account also inserts an empty profile. The session is stored in Expo SecureStore on a device, split into chunks because the store has a size limit, and in `localStorage` on the web.

| Table | Holds |
| --- | --- |
| `profiles` | Skills, experience summary, target roles |
| `jobs` | Listing text, score, keywords, flags, summary, status, recommendation, signals |
| `companies` | Your notes, keyed by a normalized name unique to you |

Status values stored in the database are `saved`, `applied`, `interview`, `rejected`, and `offer`. Recommendations are `apply`, `maybe`, and `skip`.

## Run it locally

You need Node.js and a Supabase project.

```bash
npm install
```

Copy the environment file and fill in the project URL and the anon key. Both names are public client keys. Do not put the service role key here.

```bash
copy .env.example .env
```

```
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=
```

In the Supabase SQL editor, run the migrations in order:

1. `supabase/migrations/001_init.sql` creates profiles, jobs, policies, and the signup trigger.
2. `supabase/migrations/002_companies.sql` creates the company book.
3. `supabase/migrations/003_job_signals.sql` adds `recommendation` and `signals` on jobs.

Then start Expo:

```bash
npx expo start
```

`a` opens Android, `i` opens iOS, and `w` opens the web build. The first native run after adding a native module needs a development build. Expo Go is enough for the modules this project already uses.

## Checks

```bash
npx tsc --noEmit
npx jest
npx expo lint
```

Jest covers keyword scoring, company-name normalization, and the recommendation rules. It does not render screens.

## Layout

```
app/                 screens and navigators (Expo Router)
  login.tsx          sign in and create account
  (tabs)/jobs        list, new listing, analysis
  (tabs)/companies   book and edit form
  (tabs)/profile.tsx skills and experience
components/          glass cards, score badge, status pill, tab bar, sheets
theme/tokens.ts      color, type, radius, spacing
lib/                 scoring, signals, company names, Supabase client
supabase/migrations  schema, in order
types/               shared row types
```

Routes live under `app/`. Shared UI stays outside that folder.

## Design

The interface is a light glass layout on `#F2F4FA`.

| Role | Color |
| --- | --- |
| Ink | `#0E1530` |
| Primary | `#2F5BFF` |
| Pressed primary | `#1E3FD1` |
| Lime accent | `#C6F432` |
| Coral | `#FF5A4E` |
| Secondary text | `#3A4366` |
| Placeholder | `#AEB6D6` |
| Destructive | `#B3261E` |

Titles use Bricolage Grotesque. Interface text uses Geist. Scores and counts use Geist Mono. Cards are translucent white with a soft blur. Three colored discs sit behind the content. On Android the blur needs a `BlurTargetView`. On the web the blur is lighter than on iOS, and the discs fade with a radial gradient rather than a CSS blur.
