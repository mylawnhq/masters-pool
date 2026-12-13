// Sample admin data, shown only when the server keys are not configured. Never mixed with real entries.
export const SAMPLE_ENTRIES = [
  ['1', 'Pat Example', 'pat@example.com', '@pat-example', 'MP-AKWU', 'pending_payment'],
  ['2', 'Jordan Sample', 'jordan@example.com', '@jsample', 'MP-7KQ2', 'pending_payment'],
  ['3', 'Casey Demo', 'casey@example.com', '@casey-demo', 'MP-R4TX', 'pending_payment'],
  ['4', 'Morgan Placeholder', 'morgan@example.com', '@morgan-p', 'MP-9BHC', 'pending_payment'],
  ['5', 'Riley Mock', 'riley@example.com', '@rileymock', 'MP-D3FZ', 'confirmed'],
  ['6', 'Taylor Tryout', 'taylor@example.com', '@ttryout', 'MP-W8NP', 'pending_payment'],
].map(([id, name, email, venmo, payment_code, status]) => ({ id, name, email, phone: null, venmo, payment_code, status, submitted_at: '2027-03-20T14:00:00Z', confirmed_at: null }));

export const SAMPLE_CSV = [
  'Account Statement - (@Alex-Mendoza-7) ,,,,,,,,,,,,,,,,,,',
  'Account Activity,,,,,,,,,,,,,,,,,,',
  ',ID,Datetime,Type,Status,Note,From,To,Amount (total),Amount (tip),Amount (fee),Funding Source,Destination,Beginning Balance,Ending Balance,Statement Period Venmo Fees,Terminal Location,Year to Date Venmo Fees,Disclaimer',
  ',,,,,,,,,,,,,$0.00,,,,,',
  ',4100000000000000001,2027-03-21T15:02:11,Payment,Complete,MP-AKWU,Pat Example,Alex Mendoza,+ $30.00,,,,Venmo balance,,,,Venmo,,',
  ',4100000000000000002,2027-03-21T16:40:52,Payment,Complete,mp 7kq2 good luck,Jordan Sample,Alex Mendoza,+ $30.00,,,,Venmo balance,,,,Venmo,,',
  ',4100000000000000003,2027-03-21T18:05:00,Payment,Complete,MP-R4TX,Casey Demo,Alex Mendoza,+ $25.00,,,,Venmo balance,,,,Venmo,,',
  ',4100000000000000004,2027-03-22T09:15:30,Payment,Complete,pool,Morgan Placeholder,Alex Mendoza,+ $30.00,,,,Venmo balance,,,,Venmo,,',
  ',4100000000000000005,2027-03-22T10:01:09,Payment,Complete,MP-D3FZ,Riley Mock,Alex Mendoza,+ $30.00,,,,Venmo balance,,,,Venmo,,',
  ',4100000000000000006,2027-03-22T11:30:00,Payment,Complete,dinner,Sam Stranger,Alex Mendoza,+ $42.00,,,,Venmo balance,,,,Venmo,,',
  ',4100000000000000007,2027-03-22T12:00:00,Payment,Complete,lunch,Alex Mendoza,Chris Friend,- $18.00,,,Venmo balance,,,,,Venmo,,',
  ',,,,,,,,,,,,,,$139.00,$0.00,,$0.00,',
].join('\n');
