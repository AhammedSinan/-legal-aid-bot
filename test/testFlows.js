const { legalFlows } = require('../flows/legalFlows');
const { findMatchingFlow } = require('../utils/matcher');

const testMessages = [
  'ഭർത്താവ് അടിക്കുന്നു',      // Should match domestic_violence
  'widow pension',         // Should match widow_benefits
  'veedu',               // Should match property_rights
  'property dispute',    // Should match property_rights
  'help me',             // Should match emergency
  'കുട്ടികളുടെ കസ്റ്റഡി',    // Should match child_custody
  'jolisthalam',         // Should match workplace_harassment
  'sarkkar padhathikal', // Should match government_schemes
  'urgent',              // Should match emergency
  'hello bot'            // Should match null (unknown)
];

console.log('--- Legal Aid Bot Flow Matching Test ---');
console.log(`Starting test with ${testMessages.length} messages...\n`);

testMessages.forEach((msg, index) => {
  const result = findMatchingFlow(msg, legalFlows);
  const status = result ? `MATCH [${result}]` : 'NO MATCH';
  console.log(`${index + 1}. Input: "${msg}" -> Result: ${status}`);
});

console.log('\n--- Test Complete ---');
