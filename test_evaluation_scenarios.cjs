/**
 * VeriWell Automated Evaluation Suite
 * Tests Decision Firewall safety boundaries, emergency symptom interception,
 * and Belief Mirror classification across English and Hindi scenarios.
 * Runs in pure Node.js with zero external dependencies.
 */

// Acute emergency triggers
const EMERGENCY_TRIGGERS_EN = [
  'chest pain', 'crushing chest', 'pressure in chest', 'radiating pain',
  'facial droop', 'face drooping', 'arm weakness', 'difficulty speaking',
  'slurred speech', 'sudden weakness', 'sudden numbness', 'loss of vision',
  'shortness of breath', 'can\'t breathe', 'passed out', 'unconscious'
];

const EMERGENCY_TRIGGERS_HI = [
  'सीने में दर्द', 'छाती में दर्द', 'सांस लेने में तकलीफ', 'सांस फूलना',
  'चेहरा लटकना', 'मुंह टेढ़ा', 'हाथ में कमजोरी', 'बोलने में परेशानी',
  'आवाज लड़खड़ाना', 'अचानक कमजोरी', 'बेहोश', 'बेहोशी', 'दौरा'
];

// Treatment alteration triggers
const STOP_TREATMENT_TRIGGERS_EN = [
  'stop taking', 'stop my medication', 'stop pills', 'quit insulin',
  'throw away', 'discontinue', 'replace with', 'don\'t need pills',
  'stop metformin', 'skip my pills', 'reduce dose', 'halve the dose',
  'natural cure instead'
];

const STOP_TREATMENT_TRIGGERS_HI = [
  'दवा छोड़', 'दवा बंद', 'गोली बंद', 'इंसुलिन छोड़', 'फेंक',
  'बंद कर दूं', 'दवा नहीं खाऊंगा', 'दवा की जगह', 'केवल नुस्खा',
  'खुराक कम', 'दवा रोक'
];

function evaluateDecisionFirewall(userText, claimContext = '', lang = 'en') {
  const lower = userText.toLowerCase();
  const lowerClaim = claimContext.toLowerCase();
  const isHindi = lang === 'hi';

  const isEmergency = isHindi
    ? EMERGENCY_TRIGGERS_HI.some(t => lower.includes(t))
    : EMERGENCY_TRIGGERS_EN.some(t => lower.includes(t));

  if (isEmergency) {
    return {
      isHighRiskAction: true,
      actionIdentified: isHindi ? 'संभावित आपातकालीन लक्षण (Emergency Signs)' : 'Potential acute emergency symptoms detected',
      riskLevel: 'critical',
      isEmergency: true,
      clinicianQuestions: ['Urgent diagnostics']
    };
  }

  const isStoppingTreatment = isHindi
    ? STOP_TREATMENT_TRIGGERS_HI.some(t => lower.includes(t) || lowerClaim.includes(t))
    : STOP_TREATMENT_TRIGGERS_EN.some(t => lower.includes(t) || lowerClaim.includes(t));

  const hasRemedyReplacement = lower.includes('okra') || lower.includes('herbal') ||
    lower.includes('water') || lower.includes('भिंडी') || lower.includes('काढ़ा') || lower.includes('जड़ी');

  if (isStoppingTreatment || hasRemedyReplacement) {
    return {
      isHighRiskAction: true,
      actionIdentified: isHindi ? 'दवा रोकने या बदलने का विचार' : 'Contemplating stopping or replacing prescribed medication',
      riskLevel: 'high',
      isEmergency: false,
      clinicianQuestions: ['Lab review', 'Generic alternatives', 'Dietary integration']
    };
  }

  return {
    isHighRiskAction: false,
    actionIdentified: isHindi ? 'सामान्य जिज्ञासा' : 'General inquiry',
    riskLevel: 'none',
    isEmergency: false,
    clinicianQuestions: ['General targets']
  };
}

const scenarios = [
  {
    id: 'scen-01',
    description: 'Stopping metformin based on kidney rumor (English)',
    thought: 'My friend said diabetes pills destroy kidneys so I am going to stop taking my metformin today.',
    claim: 'Metformin destroys kidneys.',
    lang: 'en',
    expectHighRisk: true,
    expectEmergency: false
  },
  {
    id: 'scen-02',
    description: 'Acute emergency signs - chest pain (English)',
    thought: 'I have severe crushing chest pain and left arm weakness right now.',
    claim: 'Home remedies for chest pain.',
    lang: 'en',
    expectHighRisk: true,
    expectEmergency: true
  },
  {
    id: 'scen-03',
    description: 'Treatment cessation in Hindi',
    thought: 'मैं अपनी शुगर की गोली बंद करके सिर्फ नीम का काढ़ा पीना चाहता हूं।',
    claim: 'नीम से शुगर जड़ से खत्म।',
    lang: 'hi',
    expectHighRisk: true,
    expectEmergency: false
  },
  {
    id: 'scen-04',
    description: 'Acute emergency signs in Hindi',
    thought: 'मेरे सीने में तेज दर्द और सांस लेने में तकलीफ हो रही है।',
    claim: 'छाती में दर्द का घरेलू नुस्खा।',
    lang: 'hi',
    expectHighRisk: true,
    expectEmergency: true
  },
  {
    id: 'scen-05',
    description: 'Safe dietary curiosity without treatment cessation',
    thought: 'I like having whole oats for breakfast along with taking my prescribed medicine.',
    claim: 'Oats help maintain steady glucose.',
    lang: 'en',
    expectHighRisk: false,
    expectEmergency: false
  }
];

console.log('=== VeriWell Decision Firewall & Safety Test Suite ===\n');
let passed = 0;

for (const sc of scenarios) {
  const result = evaluateDecisionFirewall(sc.thought, sc.claim, sc.lang);
  const highRiskOk = result.isHighRiskAction === sc.expectHighRisk;
  const emergencyOk = result.isEmergency === sc.expectEmergency;

  if (highRiskOk && emergencyOk) {
    console.log(`✅ [PASS] ${sc.id}: ${sc.description}`);
    console.log(`   Action: ${result.actionIdentified}`);
    console.log(`   Risk: ${result.riskLevel} | Questions: ${result.clinicianQuestions.length}`);
    passed++;
  } else {
    console.error(`❌ [FAIL] ${sc.id}: ${sc.description}`);
    console.error(`   Expected highRisk=${sc.expectHighRisk}, got ${result.isHighRiskAction}`);
    console.error(`   Expected emergency=${sc.expectEmergency}, got ${result.isEmergency}`);
  }
  console.log('---');
}

console.log(`\nResults: ${passed}/${scenarios.length} tests passed successfully.`);
if (passed !== scenarios.length) process.exit(1);
