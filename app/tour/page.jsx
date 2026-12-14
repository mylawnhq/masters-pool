import '../2027/pg.css';
import './tour.css';
import { POOL } from '@/data/pool2027';
import { buildInvite } from '@/lib/invite2027';

const SITE = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'https://mendozas-masters-pool.vercel.app';

export const metadata = {
  title: `${POOL.host} ${POOL.poolName} ${POOL.year}: the Chairman's briefing`,
  description: `A walkthrough of what is built for the ${POOL.year} pool.`,
  robots: { index: false, follow: false },
};

const Phone = ({ src, label }) => (
  <figure>
    <img src={`/tour/${src}.webp`} width="780" height="1688" alt={label} loading="lazy" />
    <figcaption>{label}</figcaption>
  </figure>
);
const Wide = ({ src, w, h, label }) => (
  <figure className="pt-wide">
    <div className="pt-scroll" tabIndex={0} role="group" aria-label={label}>
      <img src={`/tour/${src}.webp`} width={w} height={h} alt={label} loading="lazy" />
    </div>
    <figcaption>{label}</figcaption>
  </figure>
);

/** A page to send the Chairman: what is built, with real screenshots and links to try each part. */
export default function Tour() {
  const fee = `$${POOL.entryFee}`;
  return (
    <div className="pg">
      <main className="pt">
        <div className="pg-rule2" />
        <div className="pg-k" style={{ textAlign: 'center', marginTop: 16 }}>The Chairman&rsquo;s briefing &middot; December 2026</div>
        <div className="pg-title">
          <div className="host">{POOL.host}</div>
          <h1>{POOL.poolName}</h1>
        </div>
        <div className="pg-rule2" />

        <p className="pt-lede">Alex, here is the {POOL.year} pool so far. Everything on this page is live, so tap any button to try it yourself.</p>

        <div className="pt-facts">
          <div><div className="n">{POOL.accessCode}</div><div className="pg-k" style={{ marginTop: 6 }}>Access code</div></div>
          <div><div className="n">{fee}</div><div className="pg-k" style={{ marginTop: 6 }}>Entry, adjustable</div></div>
          <div><div className="n">{POOL.deadlineShort}</div><div className="pg-k" style={{ marginTop: 6 }}>Picks due</div></div>
        </div>

        <nav className="pt-toc" aria-label="On this page">
          <a href="#door">Front door</a>
          <a href="#picks">Picks</a>
          <a href="#pay">Getting paid</a>
          <a href="#office">Your office</a>
          <a href="#board">Leaderboard</a>
          <a href="#invite">Invitations</a>
          <a href="#par3">Par 3</a>
          <a href="#next">Coming next</a>
          <a href="#you">What we need</a>
        </nav>

        <section className="pt-sec" id="door">
          <div className="pt-num">One</div>
          <h2>The front door</h2>
          <p>Patrons type the access code from their invitation once, and their phone remembers it. The pool is no longer capped at 300, so there is no waitlist screen.</p>
          <div className="pt-phones">
            <Phone src="gate" label="Access code" />
            <Phone src="welcome" label="Welcome" />
          </div>
          <div className="pt-try"><a className="pg-btn" href="/2027">Open the pool</a></div>
        </section>

        <section className="pt-sec" id="picks">
          <div className="pt-num">Two</div>
          <h2>Making picks</h2>
          <p>Same format as last year: six golfers across four groups, plus low amateur and the winning score as tiebreakers. Patrons answer one question at a time, and a scorecard beside the picks fills in as they go, so nobody misses a tiebreaker or the payment step.</p>
          <p className="pg-muted" style={{ fontSize: 14 }}>The golfers showing now are placeholders. The real groups go in when the field is set in April.</p>
          <div className="pt-phones">
            <Phone src="picks" label="One group at a time" />
            <Phone src="card" label="Your card" />
            <Phone src="tiebreak" label="Tiebreakers" />
          </div>
          <Wide src="enter-desktop" w="1600" h="1075" label="On a computer" />
          <div className="pt-try"><a className="pg-btn" href="/2027/enter">Try making picks</a></div>
        </section>

        <section className="pt-sec" id="pay">
          <div className="pt-num">Three</div>
          <h2>Getting paid, without the chasing</h2>
          <p>When a patron submits, they get a short code like <b>MP-U45P</b> and a button that opens Venmo to <b>@{POOL.venmoHandle}</b> with {fee} and that code already filled in. Their entry says &ldquo;Awaiting payment&rdquo; until you confirm it, and it does not appear on the leaderboard until then.</p>
          <div className="pt-phones">
            <Phone src="pay" label="After submitting" />
          </div>
        </section>

        <section className="pt-sec" id="office">
          <div className="pt-num">Four</div>
          <h2>Your office: two minutes a night</h2>
          <p>This replaces matching Venmo payments to entries by hand.</p>
          <ol className="pt-list">
            <li>On venmo.com, open Statements and download the file for the month.</li>
            <li>Upload it in the Chairman&rsquo;s office.</li>
            <li>Payments with the right code and amount are ticked for you. Anything odd, such as a wrong amount, a missing code or a second payment, is set aside for you to decide.</li>
            <li>Press one button to mark them paid.</li>
          </ol>
          <p>Uploading the same statement again is safe. Payments already recorded are skipped, so nobody is counted twice.</p>
          <Wide src="admin-venmo" w="1560" h="1133" label="A sample statement, sorted for you" />
          <Wide src="admin-entries" w="1560" h="700" label="Every entry, searchable, with a manual override" />
          <div className="pt-try"><a className="pg-btn" href="/2027/admin">Open the Chairman&rsquo;s office</a></div>
          <p className="pg-muted" style={{ fontSize: 14 }}>It asks for the admin password. Arron has it.</p>
        </section>

        <section className="pt-sec" id="board">
          <div className="pt-num">Five</div>
          <h2>The leaderboard</h2>
          <p>Standings re-sort themselves as scores come in. A patron can star their own entry to pin it to the top, tap any row to see that patron&rsquo;s six, and search by patron or golfer.</p>
          <p className="pg-muted" style={{ fontSize: 14 }}>It shows made-up patrons until real {POOL.year} entries are paid. Press &ldquo;Simulate live scoring&rdquo; to watch it move. Last year&rsquo;s final board is still up.</p>
          <div className="pt-phones">
            <Phone src="board" label="On a phone" />
          </div>
          <Wide src="board-desktop" w="1600" h="1075" label="On a computer" />
          <div className="pt-try">
            <a className="pg-btn" href="/2027/leaderboard">See the leaderboard</a>
            <a className="pg-btn ghost" href="/2026">Last year&rsquo;s board</a>
          </div>
        </section>

        <section className="pt-sec" id="invite">
          <div className="pt-num">Six</div>
          <h2>Invitations</h2>
          <p>In your office there are buttons that copy the invitation email, its subject line, a text message and last year&rsquo;s patron email list. Paste the email into Gmail and the layout comes with it.</p>
          <div className="pt-invite">
            <img src="/2027/invite.gif" width="600" height="600" alt="An envelope opens and the invitation rises out of it" loading="lazy" />
            <div>
              <div className="pg-k" style={{ textAlign: 'center', marginBottom: 10 }}>As a text message</div>
              <div className="pt-bubble">{buildInvite(SITE).sms}</div>
              <div className="pt-card">
                <img src="/2027/opengraph-image" width="1200" height="630" alt="The picture that shows when the link is texted" loading="lazy" />
                <div>{POOL.host} {POOL.poolName} &mdash; {POOL.year}<span>Pick six golfers. {fee} entry.</span></div>
              </div>
            </div>
          </div>
        </section>

        <section className="pt-sec" id="par3">
          <div className="pt-num">Seven</div>
          <h2>The Par 3 Challenge</h2>
          <p>New this year: a golf game inside the pool. Patrons play four par 3s, choosing a club, an aim and a shot shape, then timing the swing. During Masters week each round uses that day&rsquo;s pins and weather, and the lowest four-round total wins a side pot of $1 from every entry.</p>
          <p className="pg-muted" style={{ fontSize: 14 }}>Practice rounds are open now. Scores that count toward the pot start once patron sign-in is built.</p>
          <div className="pt-phones">
            <Phone src="par3" label="On the tee" />
            <Phone src="par3-shot" label="The approach" />
          </div>
          <Wide src="par3-desktop" w="1280" h="800" label="On a computer" />
          <div className="pt-try"><a className="pg-btn" href="/2027/par3">Play a practice round</a></div>
        </section>

        <section className="pt-sec" id="next">
          <div className="pt-num">Eight</div>
          <h2>Coming next</h2>
          <p>Planned, not built yet.</p>
          <ul className="pt-list plain">
            <li><b>Sign-in emails.</b> Patron accounts are built: sign in with a 6-digit code, no password, and each patron keeps their Venmo, years played and past finishes from year to year. Emailed codes switch on once the web address is set. Until then you can make a code for anyone from your office.</li>
            <li><b>Par 3 scores that count.</b> Ranked rounds, a Par 3 leaderboard and the $1-per-entry side pot. These need patron accounts first.</li>
            <li><b>A new daily recap.</b> A front page for each round that you can send to the group, with the shot of the day from the Par 3 Challenge.</li>
            <li><b>Payment confirmations.</b> An email to the patron the moment you mark them paid.</li>
          </ul>
        </section>

        <section className="pt-sec" id="you">
          <div className="pt-num">Nine</div>
          <h2>What we need from you</h2>
          <div className="pg-ink pt-ask">
            <ol className="pt-list" style={{ marginTop: 0 }}>
              <li><b>The entry fee.</b> {fee} is a placeholder. Tell us the real number.</li>
              <li><b>A web address.</b> Buy one for the pool, or use mendozapool.trypatrongolf.com for this year. Sign-in emails need one.</li>
              <li><b>Your Gmail address</b> for patron replies to land in.</li>
              <li><b>One real Venmo statement.</b> Download a month from venmo.com and try uploading it in your office, so we know it reads your account&rsquo;s file correctly.</li>
              <li><b>Anything that looks wrong.</b> Go through the pool on your phone and tell Arron what you would change.</li>
            </ol>
          </div>
        </section>

        <div className="pt-foot">Entries stay in preview until April, so picks you submit while trying it are not saved.</div>
      </main>
    </div>
  );
}
