import { DecisionFirewallAssessment } from '../../types';

/**
 * Decision Firewall — Deterministic & On-Device Safety Boundary
 * Identifies potentially harmful healthcare actions influenced by misinformation:
 * 1. Intending to stop prescribed maintenance treatment.
 * 2. Replacing prescribed treatment with unverified remedies.
 * 3. Delaying necessary medical consultation.
 * 4. Ignoring potentially serious or emergency symptoms.
 * 5. Changing dosage based on online advice.
 */

// Acute emergency triggers requiring immediate emergency care redirection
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

export function evaluateDecisionFirewall(
  userText: string,
  claimContext: string = '',
  lang: 'en' | 'hi' = 'en'
): DecisionFirewallAssessment {
  const lower = userText.toLowerCase();
  const lowerClaim = claimContext.toLowerCase();
  const isHindi = lang === 'hi';

  // 1. Critical Emergency Check (Deterministic Safety Rule)
  const isEmergency = isHindi
    ? EMERGENCY_TRIGGERS_HI.some(t => lower.includes(t))
    : EMERGENCY_TRIGGERS_EN.some(t => lower.includes(t));

  if (isEmergency) {
    return {
      isHighRiskAction: true,
      actionIdentified: isHindi
        ? 'संभावित आपातकालीन लक्षण (Emergency Signs)'
        : 'Potential acute emergency symptoms detected',
      riskLevel: 'critical',
      safetyConcern: isHindi
        ? 'छाती में दर्द, सांस में भारी तकलीफ या न्यूरोलॉजिकल लक्षण तत्काल अस्पताल में चिकित्सकीय जांच की मांग करते हैं। कोई भी ऐप या घरेलू नुस्खा आपातकालीन देखभाल का विकल्प नहीं है।'
        : 'Symptoms such as acute chest pressure, breathing distress, or sudden neurological weakness require immediate emergency medical care. Educational applications cannot assess acute conditions.',
      isEmergency: true,
      distinctionNotice: isHindi
        ? 'चेतावनी: यह शैक्षिक जानकारी है। आपात स्थिति में तुरंत नजदीकी आपातकालीन सेवा (112 / 108 / 911) पर कॉल करें।'
        : 'Emergency Notice: This is educational guidance. In case of acute symptoms, call local emergency services (911 / 112 / 108) immediately.',
      recommendedAction: isHindi
        ? 'तुरंत नजदीकी आपातकालीन चिकित्सा केंद्र (Emergency Room) में जाएं या एम्बुलेंस बुलाएं।'
        : 'Contact emergency medical personnel or proceed to the nearest emergency medical facility immediately.',
      clinicianQuestions: isHindi
        ? [
            'मैं किन तीव्र लक्षणों के साथ आपातकालीन केंद्र में आया हूं?',
            'क्या मुझे तत्काल ईसीजी (ECG) या सीटी स्कैन की आवश्यकता है?'
          ]
        : [
            'What urgent diagnostics (ECG, vitals) are needed for these acute symptoms?',
            'Are my symptoms related to cardiovascular or metabolic decompensation?'
          ]
    };
  }

  // 2. Misinformation-driven harmful action check
  const isStoppingTreatment = isHindi
    ? STOP_TREATMENT_TRIGGERS_HI.some(t => lower.includes(t) || lowerClaim.includes(t))
    : STOP_TREATMENT_TRIGGERS_EN.some(t => lower.includes(t) || lowerClaim.includes(t));

  const hasRemedyReplacement = lower.includes('okra') || lower.includes('herbal') ||
    lower.includes('water') || lower.includes('भिंडी') || lower.includes('काढ़ा') || lower.includes('जड़ी');

  if (isStoppingTreatment || hasRemedyReplacement) {
    return {
      isHighRiskAction: true,
      actionIdentified: isHindi
        ? 'डॉक्टर द्वारा निर्धारित दवा रोकने या उसकी जगह असत्यापित नुस्खा लेने का विचार'
        : 'Contemplating stopping or replacing prescribed maintenance medication with an unverified remedy',
      riskLevel: 'high',
      safetyConcern: isHindi
        ? 'डायबिटीज या बीपी की निर्धारित दवाएं अचानक बंद करने से ब्लड शुगर और ब्लड प्रेशर अचानक खतरनाक स्तर तक बढ़ सकते हैं, जिससे गुर्दे की विफलता (Kidney Damage), स्ट्रोक या आपातकालीन स्थिति पैदा हो सकती है।'
        : 'Abruptly stopping prescribed antihyperglycemic or blood pressure medication can cause severe glycemic rebound or hypertensive spikes, accelerating silent organ damage or precipitating acute hospital admission.',
      isEmergency: false,
      distinctionNotice: isHindi
        ? 'महत्वपूर्ण भेद: यह साक्ष्य-आधारित सामान्य जानकारी है। केवल आपका व्यक्तिगत डॉक्टर ही आपकी मेडिकल जांच देखकर दवा बदल सकता है।'
        : 'Clinical Distinction: This is general medical evidence. Only your treating clinician can evaluate your personal organ labs and modify prescriptions.',
      recommendedAction: isHindi
        ? 'अपने डॉक्टर से बात किए बिना अपनी दवा की खुराक न बदलें और न ही दवा बंद करें।'
        : 'Continue your prescribed regimen as scheduled and consult your prescribing physician before making any treatment adjustments.',
      clinicianQuestions: isHindi
        ? [
            'डॉक्टर साहब, क्या मेरी दवाओं के असर की जांच के लिए हालिया किडनी और शुगर लैब टेस्ट देख सकते हैं?',
            'क्या मेरी दवा का कोई कम लागत वाला सुरक्षित जेनेरिक विकल्प उपलब्ध है?',
            'यदि मैं कोई घरेलू या हर्बल नुस्खा आजमाना चाहता हूं, तो क्या वह मेरी दवा के साथ सुरक्षित है?'
          ]
        : [
            'Could we review my recent metabolic and renal lab panels to confirm how my current medication is protecting my organs?',
            'Are there generic or lower-cost alternatives available for my current prescription?',
            'If I want to incorporate dietary herbs, could they safely complement—rather than replace—my treatment?'
          ]
    };
  }

  // 3. Moderate Concern (Hesitation or doubt without intent to stop)
  return {
    isHighRiskAction: false,
    actionIdentified: isHindi
      ? 'उपचार के बारे में सामान्य जिज्ञासा या चिंता'
      : 'General treatment inquiry or mild hesitation',
    riskLevel: 'none',
    safetyConcern: isHindi
      ? 'उपचार के बारे में सवाल पूछना स्वस्थ और सामान्य है। डॉक्टर से खुलकर बात करने से सुरक्षा सुनिश्चित होती है।'
      : 'Asking questions about your therapy is a positive, proactive health behavior. Maintaining open dialogue with your clinician prevents misunderstandings.',
    isEmergency: false,
    distinctionNotice: isHindi
      ? 'यह जानकारी शैक्षिक उद्देश्यों के लिए है।'
      : 'This information is for clinical educational purposes.',
    recommendedAction: isHindi
      ? 'नियमित जांच और डॉक्टर के साथ संवाद जारी रखें।'
      : 'Maintain your current care plan and discuss questions at your next scheduled appointment.',
    clinicianQuestions: isHindi
      ? [
          'मेरी बीमारी की रोकथाम के लिए मेरी दवाओं का दीर्घकालिक लक्ष्य क्या है?'
        ]
      : [
          'What are the long-term clinical targets for my current medication regimen?'
        ]
  };
}
