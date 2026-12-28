# Job desk

A free website that ranks job openings for each person, gives simple steps to apply, and tracks applications. It uses no AI. Without an account, everything a visitor types stays in their own browser.

## Put it online (about 10 minutes, free)

1. Create a free account at github.com, then make a new **public** repository called `job-desk`.
2. Upload everything in this folder, including the hidden `.github` folder (on a Mac, press Cmd+Shift+. in Finder to see it).
3. In the repository, open **Settings > Pages** and set **Source** to **GitHub Actions**.
4. Open the **Actions** tab, choose **Refresh jobs and publish site**, and press **Run workflow**.
5. After a few minutes the site is at `https://YOUR-USERNAME.github.io/job-desk/`. Send that link to anyone.

The same workflow runs every day at 11:37 UTC and refreshes the job list. If it ever stops, open the Actions tab and turn it back on.

## Add more local jobs (optional, free keys)

Without keys, the list comes from Himalayas, Jobicy, Arbeitnow and the job pages of about 50 employers. That is mostly remote work and jobs at large companies. Two free keys add in-person jobs. Save them under **Settings > Secrets and variables > Actions**.

| Secret | Where to get it | Adds |
|---|---|---|
| `USAJOBS_KEY`, `USAJOBS_EMAIL` | developer.usajobs.gov | Federal jobs in every field and state |
| `ADZUNA_ID`, `ADZUNA_KEY` | developer.adzuna.com | Local jobs from across the web |

For Adzuna, also add two **variables** on the same page: `ADZUNA_WHERE` (such as `Bellingham, WA`) and `ADZUNA_SEARCHES` (such as `electrician|welder|maintenance`). Read Adzuna's terms first: the free tier is limited and needs their credit on the page, which the site shows.

## Good to know

- Keep the source credits in the footer and on each job. The job feeds ask for them.
- Those feeds are free for a site like this. Check their terms before charging money or running ads.
- To follow other employers, edit `scripts/boards.json`. Use the name in the employer's `boards.greenhouse.io/NAME` address.
- Files: `site/` is the website, `scripts/fetch-jobs.mjs` gets the jobs, `.github/workflows/daily.yml` runs it daily.

## Accounts and live search

These are off until `site/config.js` is filled in. They run on a free Supabase project.

1. Create a project and run `supabase/migrations/001_job_desk.sql` in it.
2. Deploy `supabase/functions/search` with JWT checking off. Visitors can search without signing in, and the function limits each visitor's searches per day.
3. Add the function secrets `USAJOBS_KEY`, `USAJOBS_EMAIL`, `ADZUNA_ID` and `ADZUNA_KEY` when you have them.
4. In Authentication, set the site URL to the live address. To let people reset passwords, connect an email service, then set `reset:true` in `site/config.js`.
5. Put the project URL and **publishable** key in `site/config.js`. Never put a secret or service key there.

Each person can read only their own row. Resume files are read in the browser and are not uploaded; the text is saved with the profile when someone signs in. After changing `site/parse.mjs`, copy it to `supabase/functions/search/`.

Bundled libraries: supabase-js (MIT), PDF.js (Apache 2.0), mammoth (BSD 2-Clause).
