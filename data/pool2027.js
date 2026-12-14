/**
 * 2027 pool settings. Update this ONE file each year (copy it for 2028).
 * The 2027 pages under /2027 read everything tournament-specific from here.
 */
export const POOL = {
  year: 2027,
  poolName: "Masters Pool",
  host: "Mendoza's",
  edition: 'The 91st Masters',
  dates: 'April 8–11, 2027',
  place: 'Augusta, Georgia',

  // Entry form locks at this moment.
  deadline: '2027-04-07T23:59:00-04:00',
  deadlineLabel: 'Wed, April 7 at 11:59 PM ET',
  deadlineShort: 'Apr 7',

  // Fees and payment. entryFee is a placeholder until the Chairman confirms.
  entryFee: 30,
  venmoHandle: 'Alex-Mendoza-7',

  // Shared access code from the invitation. Anyone with it can view the pool pages.
  accessCode: 'MendozaPool2027',

  // false = preview mode: the entry form works end to end but saves nothing.
  // Set true only after running scripts/migrations/2026-12-13-pool-2027.sql.
  entriesOpen: false,

  // Optional full-bleed photo behind the masthead, e.g. '/2027/hero.jpg'.
  // Leave null for the plain paper masthead.
  heroImage: null,
  heroAlt: '',

  // Golfer groups. `columns` are the entries-table columns each pick is saved to.
  // PLACEHOLDER FIELD: replace golfers and amateurs when the Chairman sets the 2027 groups.
  fieldIsSample: true,
  groups: [
    { key: 'g1', name: 'Group One', pick: 1, columns: ['group1'],
      golfers: ['Scottie Scheffler', 'Rory McIlroy', 'Bryson DeChambeau', 'Jon Rahm', 'Xander Schauffele', 'Ludvig \u00c5berg'] },
    { key: 'g2', name: 'Group Two', pick: 2, columns: ['group2a', 'group2b'],
      golfers: ['Collin Morikawa', 'Tommy Fleetwood', 'Hideki Matsuyama', 'Jordan Spieth', 'Justin Thomas', 'Viktor Hovland', 'Cameron Young', 'Matt Fitzpatrick',
        'Patrick Cantlay', 'Tyrrell Hatton', 'Brooks Koepka', 'Wyndham Clark', 'Tony Finau', 'Russell Henley', 'Sepp Straka', 'Justin Rose', 'Keegan Bradley', 'Min Woo Lee', 'Jason Day', 'Sahith Theegala'] },
    { key: 'g3', name: 'Group Three', pick: 2, columns: ['group3a', 'group3b'],
      golfers: ['Shane Lowry', 'Corey Conners', 'Sungjae Im', 'Sam Burns', 'Max Homa', 'Cameron Smith', 'Akshay Bhatia', 'Robert MacIntyre',
        'Tom Kim', 'Adam Scott', 'Will Zalatoris', 'Dustin Johnson', 'Patrick Reed', 'Sergio Garcia', 'Billy Horschel', 'Harris English', 'Denny McCarthy', 'Brian Harman', 'Nick Taylor', 'Si Woo Kim'] },
    { key: 'g4', name: 'Group Four', pick: 1, columns: ['group4'],
      golfers: ['Zach Johnson', 'Danny Willett', 'Fred Couples', 'Vijay Singh', 'Mike Weir', 'Jos\u00e9 Mar\u00eda Olaz\u00e1bal'] },
  ],
  amateurs: ['Amateur A', 'Amateur B', 'Amateur C', 'Amateur D'],
  winningScore: { min: -30, max: 10, start: -12 },
};
