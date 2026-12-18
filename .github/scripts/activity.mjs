// Draws the contribution calendar as a dark green SVG (assets/activity.svg).
// Usage: GITHUB_TOKEN=... node .github/scripts/activity.mjs <login>
// Only public data is used: daily counts and levels, never repository names.
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';

const login = process.argv[2] ?? 'EkremYigit', fixture = process.argv[3];
const query = `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount contributionLevel weekday}}}}}}`;
async function load() {
  if (fixture) return JSON.parse(readFileSync(fixture, 'utf8'));
  const r = await fetch('https://api.github.com/graphql', {
    method: 'POST', headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables: { login } }),
  });
  if (!r.ok) throw new Error(`GitHub API ${r.status}`);
  return r.json();
}
const res = await load();
const cal = res.data?.user?.contributionsCollection?.contributionCalendar;
if (!cal) throw new Error(`No calendar: ${JSON.stringify(res.errors ?? res).slice(0, 300)}`);

const C = { bg: '#0B1410', border: '#1E3A2B', text: '#8FB8A0', title: '#D5F5E3', NONE: '#15241C', FIRST_QUARTILE: '#0E4429', SECOND_QUARTILE: '#006D32', THIRD_QUARTILE: '#26A641', FOURTH_QUARTILE: '#39D353' };
const CELL = 11, GAP = 3, STEP = CELL + GAP, LEFT = 48, TOP = 66;
const W = LEFT + cal.weeks.length * STEP + 18, H = TOP + 7 * STEP + 40;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const out = [];
let last = -1, lastX = -99;
cal.weeks.forEach((w, i) => {
  const x = LEFT + i * STEP, m = Number(w.contributionDays[0].date.slice(5, 7)) - 1;
  if (m !== last) { if (x - lastX >= 30 && i < cal.weeks.length - 1) { out.push(`<text x="${x}" y="${TOP - 9}">${MON[m]}</text>`); lastX = x; } last = m; }
  for (const d of w.contributionDays) out.push(`<rect x="${x}" y="${TOP + d.weekday * STEP}" width="${CELL}" height="${CELL}" rx="2.5" fill="${C[d.contributionLevel]}"><title>${d.date}: ${d.contributionCount}</title></rect>`);
});
[['Mon', 1], ['Wed', 3], ['Fri', 5]].forEach(([t, r]) => out.push(`<text x="18" y="${TOP + r * STEP + 9}">${t}</text>`));
const ly = H - 24, lx = W - 18 - 5 * STEP - 34;
out.push(`<text x="${lx - 8}" y="${ly + 9}" text-anchor="end">Less</text>`);
['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'].forEach((k, i) => out.push(`<rect x="${lx + i * STEP}" y="${ly}" width="${CELL}" height="${CELL}" rx="2.5" fill="${C[k]}"/>`));
out.push(`<text x="${lx + 5 * STEP + 4}" y="${ly + 9}">More</text>`);
const label = `${cal.totalContributions.toLocaleString('en-US')} contributions in the last year`;
mkdirSync('assets', { recursive: true });
writeFileSync('assets/activity.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="10" fill="${C.bg}" stroke="${C.border}"/>
<g font-family="-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif" font-size="11" fill="${C.text}">
<text x="18" y="30" font-size="15" font-weight="600" fill="${C.title}">${label}</text>
${out.join('\n')}
</g>
</svg>
`);
console.log(label);
