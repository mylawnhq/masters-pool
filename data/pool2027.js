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
  // PLACEHOLDER FIELD: these are the real 2026 groups, used as stand-ins. Replace golfers and amateurs
  // when the Chairman sets the 2027 groups, then set fieldIsSample to false.
  fieldIsSample: true,
  groups: [
    { key: 'g1', name: 'Group One', pick: 1, columns: ['group1'],
      golfers: [
        "Scottie Scheffler", "Jon Rahm", "Rory McIlroy", "Bryson DeChambeau"] },
    { key: 'g2', name: 'Group Two', pick: 2, columns: ['group2a', 'group2b'],
      golfers: [
        "Xander Schauffele", "Ludvig \u00c5berg", "Cameron Young", "Matt Fitzpatrick", "Tommy Fleetwood", "Collin Morikawa",
        "Justin Rose", "Jordan Spieth", "Brooks Koepka", "Hideki Matsuyama", "Russell Henley", "Chris Gotterup",
        "Patrick Reed", "Robert MacIntyre", "Viktor Hovland", "Si Woo Kim", "Min Woo Lee", "Justin Thomas",
        "Patrick Cantlay", "Adam Scott", "Akshay Bhatia", "Sepp Straka", "Jason Day", "Tyrrell Hatton",
        "Jake Knapp"] },
    { key: 'g3', name: 'Group Three', pick: 2, columns: ['group3a', 'group3b'],
      golfers: [
        "Shane Lowry", "Sam Burns", "Corey Conners", "Nicolai H\u00f8jgaard", "Kurt Kitayama", "Jacob Bridgeman",
        "Maverick McNealy", "Harris English", "Cameron Smith", "Gary Woodland", "Ben Griffin", "Daniel Berger",
        "Sungjae Im", "Max Homa", "J.J. Spaun", "Rasmus H\u00f8jgaard", "Keegan Bradley", "Harry Hall",
        "Marco Penge", "Alex Noren", "Ryan Gerard", "Nick Taylor", "Matt McCarty", "Aaron Rai",
        "Brian Harman", "Samuel Stevens", "Ryan Fox", "Wyndham Clark", "Sergio Garc\u00eda", "Max Greyserman",
        "Dustin Johnson", "Casey Jarvis", "Carlos Ortiz", "Tom McKibbin", "Haotong Li", "Nicolas Echavarria",
        "Kristoffer Reitan", "Rasmus Neergaard-Petersen", "John Keefer", "Michael Kim", "Andrew Novak", "Aldrich Potgieter",
        "Michael Brennan", "Sami Valimaki", "Davis Riley", "Charl Schwartzel", "Bubba Watson"] },
    { key: 'g4', name: 'Group Four', pick: 1, columns: ['group4'],
      golfers: [
        "Zach Johnson", "Danny Willett", "Brian Campbell", "Vijay Singh", "\u00c1ngel Cabrera", "Naoyuki Kataoka",
        "Mike Weir", "Fred Couples", "Jos\u00e9 Mar\u00eda Olaz\u00e1bal"] },
  ],
  amateurs: ['Amateur A', 'Amateur B', 'Amateur C', 'Amateur D'],
  winningScore: { min: -30, max: 10, start: -12 },
};
