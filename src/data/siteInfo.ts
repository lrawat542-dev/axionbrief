/**
 * SITE & CONTACT INFO
 * Edit the fields below to personalize your About Me and Contact Us modal tabs.
 */
export const SITE_INFO = {
  creatorName: 'Lokesh Rawat',
  creatorRole: 'Independent Developer',
  creatorAvatar: './avatar.jpeg',
  aboutBio:
    'Independent developer, technoskeptic, and recreational runner. I built AxionBrief as a fast, zero-tracking daily briefing to cut through the noise across AI, cybersecurity, health, space, world, and India news.',
  missionPoints: [
    'Curates 18 open-distribution feeds daily across 6 high-signal beats.',
    '100% static and privacy-first — zero logins, ads, or tracking.',
    'Designed for quick skimming, reading progress, and hands-free audio listening.',
  ],
  contactEmail: 'lrawat542@gmail.com',
  responseNote: 'Typically replies within 24–48 hours.',
  legal: {
    copyrightLine:
      '© 2026 AxionBrief · Lokesh Rawat. Original design and code reserved.',
    attributionNotice:
      'AxionBrief is an independent, non-commercial daily briefing and link aggregator. Headlines and short excerpts are sourced from public-domain government agencies and institutions (CISA, NIST, NASA, RBI), Open Government Licence feeds (UK NCSC), public-service broadcasters (DD News / Prasar Bharati), and Creative Commons or open-distribution publishers (arXiv, WHO, PLOS, ESA, UN News, Global Voices & Global Voices India). Every brief credits its originating agency with "Courtesy: <Source Name>" and links directly to the original publication, and all third-party content and trademarks remain the property of their respective owners.',
    noAffiliationNotice:
      'AxionBrief is not affiliated with, sponsored by, or endorsed by any listed agency, research institution, or publisher.',
    takedownNotice:
      'If you are a copyright owner or publisher and want an attribution updated, a headline or excerpt adjusted, or an RSS feed removed, please email lrawat542@gmail.com and it will be addressed promptly.',
    infoDisclaimer:
      'Briefings across AI, Cyber Security, Health & Fitness, Space, World News, and India News are for general informational purposes only and do not constitute medical, legal, financial, or professional security advice.',
  },
  hi: {
    creatorRole: 'स्वतंत्र डेवलपर',
    aboutBio:
      'स्वतंत्र डेवलपर, तकनीक के प्रति सजग पाठक और शौकिया धावक। मैंने AxionBrief को एक तेज़, शून्य-ट्रैकिंग दैनिक समाचार सारांश के रूप में बनाया है ताकि एआई, साइबर सुरक्षा, स्वास्थ्य, अंतरिक्ष, विश्व और भारत समाचार बिना शोर के मिल सकें।',
    missionPoints: [
      '6 प्रमुख श्रेणियों में प्रतिदिन 18 ओपन-डिस्ट्रीब्यूशन फ़ीड का संकलन।',
      '100% स्टैटिक और गोपनीयता-प्रथम — कोई लॉगिन, विज्ञापन या ट्रैकिंग नहीं।',
      'तेज़ पठन, प्रगति ट्रैकिंग और बिना हाथ लगाए ऑडियो सुनने के लिए डिज़ाइन किया गया।',
    ],
    responseNote: 'आमतौर पर 24–48 घंटों के भीतर उत्तर दिया जाता है।',
    legal: {
      copyrightLine:
        '© 2026 AxionBrief · Lokesh Rawat. मूल डिज़ाइन और कोड सर्वाधिकार सुरक्षित।',
      attributionNotice:
        'AxionBrief एक स्वतंत्र, गैर-व्यावसायिक दैनिक समाचार सारांश और लिंक एग्रीगेटर है। सुर्खियाँ और संक्षिप्त अंश सार्वजनिक डोमेन सरकारी एजेंसियों एवं संस्थानों (CISA, NIST, NASA, RBI), ओपन गवर्नमेंट लाइसेंस फ़ीड (UK NCSC), सार्वजनिक प्रसारक (DD News / Prasar Bharati), और क्रिएटिव कॉमन्स या ओपन-डिस्ट्रीब्यूशन प्रकाशकों (arXiv, WHO, PLOS, ESA, UN News, Global Voices व Global Voices India) से लिए जाते हैं। प्रत्येक सारांश में "सौजन्य: <स्रोत का नाम>" के साथ मूल प्रकाशन का सीधा लिंक दिया जाता है, और सभी तृतीय-पक्ष सामग्री एवं ट्रेडमार्क उनके संबंधित स्वामियों के हैं।',
      noAffiliationNotice:
        'AxionBrief किसी भी सूचीबद्ध एजेंसी, शोध संस्थान या प्रकाशक से संबद्ध, प्रायोजित या समर्थित नहीं है।',
      takedownNotice:
        'यदि आप कॉपीराइट स्वामी या प्रकाशक हैं और किसी श्रेय में बदलाव, सुर्खी या अंश का संशोधन, या किसी RSS फ़ीड को हटाना चाहते हैं, तो कृपया lrawat542@gmail.com पर ईमेल करें — उस पर शीघ्र कार्रवाई की जाएगी।',
      infoDisclaimer:
        'एआई, साइबर सुरक्षा, स्वास्थ्य और फिटनेस, अंतरिक्ष, विश्व समाचार और भारत समाचार से संबंधित सारांश केवल सामान्य जानकारी के लिए हैं और ये चिकित्सकीय, कानूनी, वित्तीय या पेशेवर सुरक्षा सलाह नहीं हैं।',
    },
  },
} as const;

export function getSiteInfo(lang: 'en' | 'hi') {
  if (lang === 'hi') {
    return {
      creatorName: SITE_INFO.creatorName,
      creatorAvatar: SITE_INFO.creatorAvatar,
      contactEmail: SITE_INFO.contactEmail,
      creatorRole: SITE_INFO.hi.creatorRole,
      aboutBio: SITE_INFO.hi.aboutBio,
      missionPoints: SITE_INFO.hi.missionPoints,
      responseNote: SITE_INFO.hi.responseNote,
      legal: SITE_INFO.hi.legal,
    };
  }
  return {
    creatorName: SITE_INFO.creatorName,
    creatorAvatar: SITE_INFO.creatorAvatar,
    contactEmail: SITE_INFO.contactEmail,
    creatorRole: SITE_INFO.creatorRole,
    aboutBio: SITE_INFO.aboutBio,
    missionPoints: SITE_INFO.missionPoints,
    responseNote: SITE_INFO.responseNote,
    legal: SITE_INFO.legal,
  };
}
