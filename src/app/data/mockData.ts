import { format } from 'date-fns';

export interface MetricDetail {
  label: string;
  value: string | number;
  change: number;
  trend: 'up' | 'down' | 'neutral';
}

export interface MetricGroup {
  title: string;
  metrics: MetricDetail[];
}

export interface Prediction {
  date: string;
  fullDate: string;
  jibeaiRsat: number;
  actualRsat: number;
  jibeaiResolution: number;
  actualResolution: number;
}

export interface WordCloudItem {
  text: string;
  value: number;
  sentiment: 'positive' | 'negative' | 'neutral';
  parentReason: string;
}

export interface AgentPerformance {
  id: string;
  name: string;
  rsat: number;
  XY: number; // Keeping this as it was in the usage, though name is weird
  resolution: number;
  rank: number;
  volume: number;
}

export interface SubReason {
  title: string;
  percentage: number;
  quotes: string[];
}

export interface ContactReasonDetail {
  id: string;
  reason: string;
  volume: number;
  sentiment: number;
  predictionAccuracy: number;
  rootCause: string;
  subReasons: SubReason[];
  processFlow: string[];
  topAgents: AgentPerformance[];
  bottomAgents: AgentPerformance[];
  trendData: number[]; // Last 7 days volume
  sentimentBreakdown: { positive: number; neutral: number; negative: number };
  sentimentCategory: 'positive' | 'negative' | 'neutral';
  rsat: number;
  resolution: number;
}

export interface Transcript {
  id: string;
  customerName: string;
  agentName: string;
  date: string;
  category: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  summary: string;
  duration: string;
  rsat?: number;
  resolution?: number;
  volume?: number;
}

export const overallMetrics: MetricGroup[] = [
  {
    title: 'CSAT Score',
    metrics: [
      { label: 'JibeAI Predicted', value: '66%', change: 0.8, trend: 'up' },
      { label: 'Customer Actual', value: '64%', change: 1.2, trend: 'up' },
      { label: 'Goal', value: '65%', change: 0, trend: 'neutral' }
    ]
  },
  {
    title: 'Resolution Rate',
    metrics: [
      { label: 'JibeAI Predicted', value: '67%', change: -0.5, trend: 'down' },
      { label: 'Customer Actual', value: '65%', change: 0.2, trend: 'neutral' },
      { label: 'Goal', value: '70%', change: 0, trend: 'neutral' }
    ]
  }
];

const DEMO_HISTORY_END = new Date(2026, 5, 17, 12, 0, 0);

const deterministicUnit = (index: number, salt: number): number => {
  let value = Math.imul(index + 1, 0x45d9f3b) ^ Math.imul(salt + 1, 0x27d4eb2d);
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
};

export const performanceHistory: Prediction[] = Array.from({ length: 90 }, (_, i) => {
  const date = new Date(DEMO_HISTORY_END);
  date.setDate(date.getDate() - (89 - i)); // Fixed 90-day demo window ending June 17, 2026
  return {
    date: format(date, 'MMM dd'),
    fullDate: date.toISOString(),
    jibeaiRsat: Math.round(62 + deterministicUnit(i, 0) * 8),
    actualRsat: Math.round(60 + deterministicUnit(i, 1) * 8),
    jibeaiResolution: Math.round(63 + deterministicUnit(i, 2) * 8),
    actualResolution: Math.round(61 + deterministicUnit(i, 3) * 8),
  };
});

export const wordCloudData: WordCloudItem[] = [
  { text: 'Blackouts', value: 99, sentiment: 'negative', parentReason: 'Content Availability' },
  { text: 'MLB.TV', value: 95, sentiment: 'positive', parentReason: 'Streaming Service' },
  { text: 'Password Reset', value: 90, sentiment: 'neutral', parentReason: 'Authentication' },
  { text: 'Ball Park App', value: 88, sentiment: 'positive', parentReason: 'Mobile Application' },
  { text: 'Device Support', value: 85, sentiment: 'negative', parentReason: 'Technical Support' },
  { text: 'Subscription', value: 82, sentiment: 'positive', parentReason: 'Account Management' },
  { text: 'Ticketing', value: 78, sentiment: 'negative', parentReason: 'Sales' },
  { text: 'Streaming Issues', value: 70, sentiment: 'negative', parentReason: 'Streaming Service' },
  { text: 'Login Error', value: 68, sentiment: 'negative', parentReason: 'Authentication' },
  { text: 'App Crash', value: 58, sentiment: 'negative', parentReason: 'Mobile Application' },
];

const topicData: Record<string, Partial<ContactReasonDetail>> = {
  "Blackouts": {
    rootCause: `Analysis of recent contact volumes reveals a significant spike in inquiries related to blackout restrictions, primarily driven by a misunderstanding of local broadcast territories vs. national exclusivity rights. Customers are frequently confused by zip code boundaries that place them in a 'home' market despite being hundreds of miles from the stadium. Additionally, a notable segment of users is experiencing incorrect location detection while using cellular data, which routes their IP address through a different region, triggering false blackout enforcements. This friction point is generating high negative sentiment and repeat contacts.`,
    subReasons: [
      {
        title: "In-Market Restriction Confusion",
        percentage: 65,
        quotes: [
          "I paid for the whole season but I can't watch my home team.",
          "It says I'm blacked out but I'm 300 miles away from the stadium.",
          "Why can't I watch the game if it's not on local TV?"
        ]
      },
      {
        title: "IP Address Location Errors",
        percentage: 25,
        quotes: [
          "My ISP shows me in a different city so I'm getting blacked out incorrectly.",
          "I'm using my phone data and it still says restricted."
        ]
      }
    ],
    processFlow: [
      "Verify user's current physical location and IP location.",
      "Check Zip Code Lookup tool for specific game restrictions.",
      "Explain the national vs. regional broadcast rights.",
      "Offer audio feed alternative if video is restricted."
    ]
  },
  "MLB.TV": {
    rootCause: `Customer sentiment has trended overwhelmingly positive following the latest update, with specific praise directed at the new multi-view functionality which allows fans to watch up to four games simultaneously. Stability metrics also indicate a sharp decrease in buffering reports across supported devices. Users are actively engaging with the 'catch-up' feature, citing it as a major value-add for joining games in progress. This successful feature adoption is correlating with higher renewal intent and improved Net Promoter Scores for the streaming service.`,
    subReasons: [
      {
        title: "Feature Adoption",
        percentage: 65,
        quotes: [
          "Love watching 4 games at once, this is a game changer!",
          "The catch-up feature lets me see all the key plays I missed."
        ]
      },
      {
        title: "Streaming Quality",
        percentage: 25,
        quotes: [
          "Picture is crystal clear this season, no buffering at all.",
          "Works perfectly on my 5G connection while traveling."
        ]
      }
    ],
    processFlow: [
      "Highlight new features in monthly newsletter.",
      "Gather specific feedback on UI preferences for future iterations.",
      "Reward power users with beta access to upcoming tools.",
      "Share positive testimonials with the engineering team."
    ]
  },
  "Password Reset": {
    rootCause: `A persistent issue with email deliverability is driving a high volume of 'Password Reset' tickets. Approximately 60% of these contacts stem from users who are not receiving the automated reset link, likely due to it being flagged by aggressive spam filters or delivered to outdated email addresses on file. A secondary driver is user confusion regarding account existence; many users are attempting to reset passwords for emails that are not associated with an active account, suggesting a need for clearer error messaging during the recovery flow.`,
    subReasons: [
      {
        title: "Email Delivery Failure",
        percentage: 60,
        quotes: [
          "I clicked 'forgot password' three times but haven't gotten an email.",
          "I'm not getting the reset link, checked spam already."
        ]
      },
      {
        title: "Account Does Not Exist",
        percentage: 20,
        quotes: [
          "It says no account found with this email, but I know I signed up.",
          "Maybe I used my work email? I can't remember."
        ]
      }
    ],
    processFlow: [
      "Verify email address spelling and validity.",
      "Check backend for 'Hard Bounce' or 'Suppressed' status.",
      "Manually trigger a password reset email.",
      "If email fails, verify identity and update email address."
    ]
  },
  "Ball Park App": {
    rootCause: `The Ball Park App is achieving high customer satisfaction scores, largely attributed to the seamless integration of digital ticketing and mobile food ordering. Venue entry times have decreased, and fans are praising the speed of NFC 'tap-to-enter' technology. The mobile ordering adoption rate has surpassed projections, with users highlighting the convenience of skipping concession lines. Minor issues related to wayfinding within the app are present but are overshadowed by the positive impact of the core utility features.`,
    subReasons: [
      {
        title: "Digital Entry Speed",
        percentage: 60,
        quotes: [
          "The NFC tap to enter was super fast, no lines!",
          "So much easier than printing tickets, just scanned my phone."
        ]
      },
      {
        title: "Mobile Ordering",
        percentage: 30,
        quotes: [
          "Ordered food from my seat and it was ready when I got there.",
          "Love not missing the game standing in concession lines."
        ]
      }
    ],
    processFlow: [
      "Analyze peak entry times to optimize staffing further.",
      "Expand mobile ordering to more concession stands.",
      "Promote app usage for merchandise discounts.",
      "Monitor app stability during high-traffic events."
    ]
  },
  "Streaming Issues": {
    rootCause: `Technical playback issues remain a critical driver of negative sentiment, with 'buffering' and 'freezing' accounting for the majority of reports. These incidents are highly correlated with peak usage times during popular matchups, suggesting potential capacity bottlenecks in specific CDNs. Users are reporting that video quality frequently downgrades to SD resolution or freezes entirely, requiring a manual stream restart. While some cases are traced to user-side bandwidth limitations, the pattern suggests infrastructure optimization is required for high-concurrency events.`,
    subReasons: [
      {
        title: "Buffering/Freezing",
        percentage: 70,
        quotes: [
          "The game keeps freezing every 30 seconds.",
          "I'm getting a spinning circle in the middle of the inning."
        ]
      },
      {
        title: "Video Quality Drops",
        percentage: 20,
        quotes: [
          "The picture is blurry and pixelated.",
          "It keeps switching between HD and SD."
        ]
      }
    ],
    processFlow: [
      "Check user's internet download speed.",
      "Advise clearing app cache or browser cookies.",
      "Suggest restarting the router or modem.",
      "Escalate to technical team if widespread outage."
    ]
  },
  "Device Support": {
    rootCause: `Inquiries regarding device compatibility are elevated, particularly among users with Smart TVs manufactured prior to 2019 and older gaming consoles. The recent app update deprecated support for these legacy platforms, catching many users off guard. This has resulted in a wave of frustration as customers realize their primary viewing device is no longer supported. Confusion also exists around the installation process on PlayStation consoles, where search discoverability issues are hindering app downloads.`,
    subReasons: [
      {
        title: "Legacy Device Issues",
        percentage: 50,
        quotes: [
          "The app isn't loading on my 2018 Samsung TV.",
          "I got a message saying my device is no longer supported."
        ]
      },
      {
        title: "Installation Problems",
        percentage: 30,
        quotes: [
          "I can't find the app in the PlayStation store.",
          "The update fails every time I try to download it."
        ]
      }
    ],
    processFlow: [
      "Verify device model and OS version against supported list.",
      "Guide user to update device firmware.",
      "Suggest alternative supported device (mobile/web) if legacy.",
      "Walk through uninstall/reinstall process."
    ]
  },
  "Subscription": {
    rootCause: `The introduction of flexible 'Single Team' and 'Monthly' plan options has been met with positive reception, driving an uptick in subscription retention. customers perceive these tiered options as high value, allowing them to tailor their spend to their specific viewing habits. The student discount program is also performing well, generating positive word-of-mouth. However, clarity around the exact coverage of these plans—specifically regarding postseason access—remains a minor point of confusion that could be addressed with improved checkout copy.`,
    subReasons: [
      {
        title: "Plan Flexibility",
        percentage: 50,
        quotes: [
          "I like that I can just pay for my team instead of the whole league.",
          "Easy to pause my subscription when I'm away."
        ]
      },
      {
        title: "Value for Money",
        percentage: 35,
        quotes: [
          "Cheaper than cable and I get to see every game.",
          "The student discount really helps, great deal."
        ]
      }
    ],
    processFlow: [
      "Target satisfied users for referral programs.",
      "Analyze usage patterns of flexible plan users.",
      "Highlight cost savings in renewal communications.",
      "Consider bundling options for high-value segments."
    ]
  },
  "Ticketing": {
    rootCause: `Friction in the digital ticket transfer process is a primary pain point. Users are reporting that the 'Forward Ticket' functionality is often greyed out or that recipients are not receiving the transfer emails in a timely manner. This anxiety is compounded closer to game time, resulting in urgent support calls. Additionally, a subset of users is encountering generic error messages during the purchase checkout flow, leading to uncertainty about whether their transaction was successful and creating potential for accidental double-charges.`,
    subReasons: [
      {
        title: "Ticket Transfer Issues",
        percentage: 50,
        quotes: [
          "I sent the tickets to my friend but he hasn't received them.",
          "The 'Forward Ticket' button is grayed out."
        ]
      },
      {
        title: "Purchase Errors",
        percentage: 30,
        quotes: [
          "I got an error after putting in my credit card.",
          "Did my order go through? I didn't get a confirmation."
        ]
      }
    ],
    processFlow: [
      "Check status of ticket inventory and order history.",
      "Verify email address used for transfer.",
      "Resend ticket transfer email.",
      "Escalate to box office if payment failed but hold exists."
    ]
  },
  "Login Error": {
    rootCause: `Authentication failures are clustering around two distinct issues: a 'login loop' where valid credentials fail to authenticate due to aggressive caching or token mismatch, and frequent session timeouts. Users report being logged out daily or even during active sessions, forcing repeated sign-ins. This friction is particularly high for users who access the service across multiple devices, suggesting a synchronization issue with the session management service that needs investigation.`,
    subReasons: [
      {
        title: "Invalid Credentials Loop",
        percentage: 45,
        quotes: [
          "I know my password is right but it keeps saying invalid.",
          "It just loops back to the login screen after I enter my info."
        ]
      },
      {
        title: "Session Expiry",
        percentage: 35,
        quotes: [
          "It logs me out every time I close the browser.",
          "I have to sign in every single day."
        ]
      }
    ],
    processFlow: [
      "Clear browser cache and cookies.",
      "Attempt login in Incognito/Private mode.",
      "Reset password to force credential update.",
      "Check for active service outages impacting auth."
    ]
  },
  "Renewal": {
    rootCause: `The annual auto-renewal cycle is generating a predictable spike in contacts, primarily from customers who were unaware of their enrollment in automatic billing. This 'surprise' factor is the leading cause of cancellation requests and refund demands. While the notification emails are being sent, open rates appear low, or the messaging is being missed. A significant portion of these contacts could be preempted by more prominent in-app notifications leading up to the renewal date.`,
    subReasons: [
      {
        title: "Unexpected Auto-Renewal",
        percentage: 60,
        quotes: [
          "I didn't know I was set to auto-renew.",
          "I want to cancel before the charge hits my card."
        ]
      },
      {
        title: "Price Increase Queries",
        percentage: 20,
        quotes: [
          "Why is the price higher than last year?",
          "Do you have any renewal discounts?"
        ]
      }
    ],
    processFlow: [
      "Confirm auto-renewal date and status.",
      "Explain terms agreed to at initial sign-up.",
      "Turn off auto-renewal if requested.",
      "Offer retention promotion if eligible."
    ]
  },
  "Refund Request": {
    rootCause: `Refund requests are heavily skewed towards 'unwanted renewals,' validating the friction observed in the 'Renewal' topic. Customers consistently cite that they forgot to cancel before the season started or haven't used the service enough to justify the cost. A smaller but vocal group is demanding refunds due to persistent technical issues (blackouts, streaming quality), arguing that the service did not deliver on its promised value. Strict adherence to the refund window policy is currently the main friction point in these interactions.`,
    subReasons: [
      {
        title: "Unwanted Renewal",
        percentage: 75,
        quotes: [
          "Please refund the charge, I haven't watched a game all year.",
          "I forgot to cancel before the season started."
        ]
      },
      {
        title: "Technical Issues",
        percentage: 15,
        quotes: [
          "I want a refund because the service never works for me.",
          "Too many blackouts, not worth the money."
        ]
      }
    ],
    processFlow: [
      "Check refund eligibility window (e.g., 5 days).",
      "Verify if the account has been used since the charge.",
      "Process refund if within policy.",
      "Deny and explain policy if outside window."
    ]
  },
  "App Crash": {
    rootCause: `Stability issues on mobile are critical, with crash reports spiking immediately after the v5.2 update. The majority of crashes occur either immediately upon launch or when attempting to switch the player to full-screen mode. These crashes are disproportionately affecting Android users on specific OS versions, pointing to a potential regression in the media player library. Detailed crash logs suggest a memory leak issue during high-resolution playback is the likely culprit.`,
    subReasons: [
      {
        title: "Crash on Launch",
        percentage: 55,
        quotes: [
          "The app closes immediately when I tap the icon.",
          "I can't even get to the home screen."
        ]
      },
      {
        title: "Crash During Playback",
        percentage: 35,
        quotes: [
          "It crashes every time I try to go full screen.",
          "The app shuts down after 10 minutes of watching."
        ]
      }
    ],
    processFlow: [
      "Check for pending app updates in the store.",
      "Force close app and restart device.",
      "Uninstall and reinstall the application.",
      "Collect crash logs if possible."
    ]
  },
  "Account Access": {
    rootCause: `Account lockout policies are proving too aggressive for genuine users, resulting in a high volume of unlock requests. Users are triggering the lockout after only a few failed attempts, often due to forgotten passwords, and then struggling to find the unlock path. There is also significant confusion among users who have inadvertently created multiple accounts over the years, leading to situations where they are logged into a free account while their paid subscription sits inactive on a different email.`,
    subReasons: [
      {
        title: "Account Lockout",
        percentage: 40,
        quotes: [
          "It says my account is locked due to too many attempts.",
          "How do I unlock my account?"
        ]
      },
      {
        title: "Multiple Accounts",
        percentage: 30,
        quotes: [
          "I think I have two accounts and don't know which one has the sub.",
          "Can you merge my accounts?"
        ]
      }
    ],
    processFlow: [
      "Search for accounts by name, email, and billing info.",
      "Send unlock link to registered email.",
      "Consolidate multiple accounts if necessary.",
      "Verify identity before providing access details."
    ]
  },
  "Billing Update": {
    rootCause: `Payment processing failures are driving contact volume, with 'Generic Decline' being the most common error code. Customers are frustrated because their payment methods are valid and working elsewhere, suggesting over-sensitive fraud detection triggers or gateway timeouts. Additionally, the UI for updating payment information is reported as non-intuitive, with some users struggling to switch between payment providers (e.g., from PayPal to Credit Card) without cancelling their subscription first.`,
    subReasons: [
      {
        title: "Card Decline",
        percentage: 60,
        quotes: [
          "I got an email saying my payment failed.",
          "My card is valid, why is it being declined?"
        ]
      },
      {
        title: "Updating Information",
        percentage: 30,
        quotes: [
          "I need to change the card on file before it expires.",
          "How do I switch from PayPal to a credit card?"
        ]
      }
    ],
    processFlow: [
      "Identify the specific decline code (insufficient funds, fraud block).",
      "Direct user to the secure billing page to update info.",
      "Retry payment once new details are entered.",
      "Advise contacting the bank if declines persist."
    ]
  },
  "Audio Feed": {
    rootCause: `The synchronization between the radio audio overlay and the video feed is a major quality of life issue. Users report the audio is consistently 3-5 seconds ahead of the video, spoiling plays before they are seen. This desynchronization renders the feature unusable for many. Furthermore, availability gaps for Spanish language broadcasts and specific away team feeds are generating complaints from users who specifically subscribed for these localized options.`,
    subReasons: [
      {
        title: "Audio Sync",
        percentage: 45,
        quotes: [
          "The radio audio is 5 seconds ahead of the video.",
          "The announcers are talking about a play I haven't seen yet."
        ]
      },
      {
        title: "Feed Availability",
        percentage: 40,
        quotes: [
          "I can't select the away team's radio feed.",
          "There is no sound on the Spanish broadcast."
        ]
      }
    ],
    processFlow: [
      "Refresh the stream to re-sync buffers.",
      "Check 'Audio Overlay' settings in the player.",
      "Verify if the specific feed is being broadcasted.",
      "Switch to alternative feed if primary is down."
    ]
  },
  "Cancellation": {
    rootCause: `The cancellation flow is being described as 'hidden' or 'deliberately difficult' by users. A high percentage of contacts are simply asking 'How do I cancel?', indicating that the self-service option is not discoverable. Complexity is added by third-party billing (Roku, Apple, Amazon), where users believe they have cancelled via the MLB website but continue to be charged by the third-party provider, leading to disputes and negative sentiment.`,
    subReasons: [
      {
        title: "Hard to Find",
        percentage: 60,
        quotes: [
          "Where is the cancel button? I've been looking everywhere.",
          "You make it impossible to cancel online."
        ]
      },
      {
        title: "Third-Party Billing",
        percentage: 30,
        quotes: [
          "I cancelled on the website but still got charged by Roku.",
          "It says I have to manage my subscription elsewhere."
        ]
      }
    ],
    processFlow: [
      "Identify billing provider (Direct, Apple, Google, Roku, Amazon).",
      "Provide specific cancellation instructions for that provider.",
      "Process cancellation directly if billed by us.",
      "Send confirmation email immediately."
    ]
  }
};

const hashString = (str: string): number => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
};

export const getReasonDetail = (topic: string, category: string, parentSentiment: 'positive' | 'negative' | 'neutral', volume: number, rsat?: number, resolution?: number): ContactReasonDetail => {
  const defaults = topicData[topic] || topicData["MLB.TV"]; // Fallback

  // Deterministic random generation based on topic string
  let seed = 0;
  for (let i = 0; i < topic.length; i++) {
    seed = (seed << 5) - seed + topic.charCodeAt(i);
    seed |= 0;
  }
  seed = Math.abs(seed);

  // Use passed volume for consistency
  const vol = volume;

  // Calculate sentiment based on parentSentiment to ensure consistency
  let sent: number;
  let sPos: number, sNeu: number, sNeg: number;

  if (parentSentiment === 'positive') {
    sent = 75 + (seed % 20); // 75-95%
    sPos = sent;
    sNeu = Math.floor((100 - sPos) * 0.7);
    sNeg = 100 - sPos - sNeu;
  } else if (parentSentiment === 'negative') {
    sent = 15 + (seed % 20); // 15-35% (Net sentiment is usually % positive, so low is correct for negative topic)
    sPos = 10 + (seed % 20); // 10-30% Positive
    sNeg = 60 + (seed % 30); // 60-90% Negative
    sNeu = 100 - sPos - sNeg;
    if (sNeu < 0) { sNeu = 0; sNeg = 100 - sPos; } // Normalize
    sent = sPos;
  } else { // Neutral
    sent = 40 + (seed % 20); // 40-60%
    sPos = sent;
    sNeu = 30 + (seed % 20);
    sNeg = 100 - sPos - sNeu;
    if (sNeg < 0) sNeg = 0;
  }

  // Generate mock trend data (7 days)
  const trendData = Array.from({ length: 7 }, (_, i) => Math.floor(vol / 7 + (Math.sin(i + seed) * 50)));

  return {
    id: topic.toLowerCase().replace(/\s/g, '-'),
    reason: category || "General Support",
    volume: vol,
    sentiment: sent, // This is % Positive
    predictionAccuracy: Math.round(90 + (seed % 8)),
    rootCause: defaults.rootCause || "Analysis indicates standard inquiry patterns.",
    subReasons: defaults.subReasons || [],
    processFlow: defaults.processFlow || [],
    trendData,
    sentimentBreakdown: { positive: sPos, neutral: sNeu, negative: sNeg },
    sentimentCategory: parentSentiment,
    topAgents: [
      {
        id: '1',
        name: 'Sarah J.',
        rsat: 98,
        XY: 0,
        resolution: topic === 'Blackouts' ? 95 : 98,
        rank: 1,
        volume: topic === 'Blackouts' ? 87 : 30 + Math.floor(hashString(topic) % 70)
      },
      {
        id: '2',
        name: 'Mike T.',
        rsat: 96,
        XY: 0,
        resolution: topic === 'Blackouts' ? 93 : 96,
        rank: 2,
        volume: topic === 'Blackouts' ? 72 : 30 + Math.floor((hashString(topic) * 2) % 70)
      },
      {
        id: '3',
        name: 'Elena R.',
        rsat: 96,
        XY: 0,
        resolution: 95,
        rank: 3,
        volume: 30 + Math.floor((hashString(topic) * 3) % 70)
      },
    ],
    bottomAgents: [
      {
        id: '4',
        name: 'John D.',
        rsat: 64,
        XY: 0,
        resolution: 72,
        rank: 45,
        volume: 30 + Math.floor((hashString(topic) * 4) % 50)
      },
      {
        id: '5',
        name: 'Alex P.',
        rsat: topic === 'Blackouts' ? 62 : 62,
        XY: 0,
        resolution: topic === 'Blackouts' ? 58 : 68,
        rank: 46,
        volume: topic === 'Blackouts' ? 45 : 30 + Math.floor((hashString(topic) * 5) % 50)
      },
      {
        id: '6',
        name: 'Sam W.',
        rsat: 58,
        XY: 0,
        resolution: topic === 'Blackouts' ? 54 : 65,
        rank: 47,
        volume: topic === 'Blackouts' ? 34 : 30 + Math.floor((hashString(topic) * 6) % 50)
      },
    ],
    rsat: rsat ?? (parentSentiment === 'positive' ? 85 + (seed % 10) : parentSentiment === 'negative' ? 35 + (seed % 20) : 65 + (seed % 12)),
    resolution: resolution ?? (parentSentiment === 'positive' ? 88 + (seed % 10) : parentSentiment === 'negative' ? 30 + (seed % 20) : 68 + (seed % 12))
  };
};

export const mockTranscripts: Transcript[] = [
  {
    id: 'TR-2024-8521',
    customerName: 'James Wilson',
    agentName: 'Sarah J.',
    date: 'Oct 24, 2:30 PM',
    category: 'Blackouts',
    sentiment: 'negative',
    summary: 'Customer frustrated about being unable to watch local game despite having subscription.',
    duration: '12m 45s',
    rsat: 40,
    resolution: 45,
    volume: 87
  },
  {
    id: 'TR-2024-8522',
    customerName: 'Maria Garcia',
    agentName: 'Mike T.',
    date: 'Oct 24, 2:15 PM',
    category: 'Password Reset',
    sentiment: 'neutral',
    summary: 'Assisted customer with password reset flow after they got locked out.',
    duration: '5m 20s',
    rsat: 92,
    resolution: 95,
    volume: 65
  },
  {
    id: 'TR-2024-8523',
    customerName: 'Robert Chen',
    agentName: 'Elena R.',
    date: 'Oct 24, 1:45 PM',
    category: 'Streaming Issues',
    sentiment: 'negative',
    summary: 'Reported buffering during live game. Troubleshot internet connection.',
    duration: '18m 10s',
    rsat: 58,
    resolution: 62,
    volume: 74
  },
  {
    id: 'TR-2024-8524',
    customerName: 'Sarah Miller',
    agentName: 'John D.',
    date: 'Oct 24, 1:30 PM',
    category: 'Billing Update',
    sentiment: 'neutral',
    summary: 'Updated credit card information for upcoming renewal.',
    duration: '4m 15s',
    rsat: 88,
    resolution: 90,
    volume: 52
  },
  {
    id: 'TR-2024-8525',
    customerName: 'David Thompson',
    agentName: 'Sarah J.',
    date: 'Oct 24, 1:15 PM',
    category: 'Blackouts',
    sentiment: 'negative',
    summary: 'Question about blackout restrictions for away games.',
    duration: '8m 30s',
    rsat: 75,
    resolution: 78,
    volume: 87
  },
  {
    id: 'TR-2024-8526',
    customerName: 'Jennifer Lopez',
    agentName: 'Mike T.',
    date: 'Oct 24, 12:50 PM',
    category: 'MLB.TV',
    sentiment: 'positive',
    summary: 'Inquiry about multi-view features on Apple TV. Feature explained successfully.',
    duration: '6m 45s',
    rsat: 95,
    resolution: 98,
    volume: 68
  },
  {
    id: 'TR-2024-8527',
    customerName: 'Michael Brown',
    agentName: 'Alex P.',
    date: 'Oct 24, 12:30 PM',
    category: 'Device Support',
    sentiment: 'negative',
    summary: 'App crashing on older Samsung TV model.',
    duration: '15m 20s',
    rsat: 22,
    resolution: 25,
    volume: 45
  },
  {
    id: 'TR-2024-8528',
    customerName: 'Lisa Anderson',
    agentName: 'Sam W.',
    date: 'Oct 24, 12:15 PM',
    category: 'Ticketing',
    sentiment: 'neutral',
    summary: 'Trouble transferring tickets to a friend via the Ballpark app.',
    duration: '10m 05s',
    rsat: 78,
    resolution: 82,
    volume: 56
  },
  {
    id: 'TR-2024-8529',
    customerName: 'Thomas White',
    agentName: 'Elena R.',
    date: 'Oct 24, 11:45 AM',
    category: 'Subscription',
    sentiment: 'positive',
    summary: 'Upgraded subscription from single team to all teams package.',
    duration: '5m 50s',
    rsat: 96,
    resolution: 98,
    volume: 71
  },
  {
    id: 'TR-2024-8530',
    customerName: 'Jessica Taylor',
    agentName: 'Sarah J.',
    date: 'Oct 24, 11:30 AM',
    category: 'Blackouts',
    sentiment: 'negative',
    summary: 'Customer traveling and unable to watch home team game.',
    duration: '9m 15s',
    rsat: 55,
    resolution: 60,
    volume: 87
  },
  {
    id: 'TR-2024-8531',
    customerName: 'Kevin Martinez',
    agentName: 'John D.',
    date: 'Oct 24, 11:00 AM',
    category: 'Blackouts',
    sentiment: 'negative',
    summary: 'Unable to watch game despite being outside blackout region.',
    duration: '14m 30s',
    rsat: 2
  },
  {
    id: 'TR-2024-8532',
    customerName: 'Amanda Rodriguez',
    agentName: 'Mike T.',
    date: 'Oct 24, 10:45 AM',
    category: 'Blackouts',
    sentiment: 'negative',
    summary: 'Confusion about playoff blackout restrictions.',
    duration: '11m 20s',
    rsat: 3
  },
  {
    id: 'TR-2024-8533',
    customerName: 'Brandon Lee',
    agentName: 'Elena R.',
    date: 'Oct 24, 10:30 AM',
    category: 'Blackouts',
    sentiment: 'negative',
    summary: 'VPN detected and service blocked during game.',
    duration: '16m 45s',
    rsat: 1
  },
  {
    id: 'TR-2024-8534',
    customerName: 'Michelle Johnson',
    agentName: 'Alex P.',
    date: 'Oct 24, 10:15 AM',
    category: 'Blackouts',
    sentiment: 'negative',
    summary: 'Mobile location services causing incorrect blackout.',
    duration: '13m 10s',
    rsat: 2
  },
  {
    id: 'TR-2024-8535',
    customerName: 'Christopher Davis',
    agentName: 'Sam W.',
    date: 'Oct 24, 10:00 AM',
    category: 'Blackouts',
    sentiment: 'negative',
    summary: 'Multiple team blackout affecting viewing options.',
    duration: '10m 55s',
    rsat: 3
  },
  {
    id: 'TR-2024-8536',
    customerName: 'Nicole Brown',
    agentName: 'Sarah J.',
    date: 'Oct 24, 9:45 AM',
    category: 'Blackouts',
    sentiment: 'negative',
    summary: 'College student in dorm experiencing blackout issues.',
    duration: '12m 05s',
    rsat: 2
  },
  {
    id: 'TR-2024-8537',
    customerName: 'Ryan Wilson',
    agentName: 'John D.',
    date: 'Oct 24, 9:30 AM',
    category: 'Blackouts',
    sentiment: 'negative',
    summary: 'Rural area with satellite internet causing location errors.',
    duration: '15m 35s',
    rsat: 2
  },
  {
    id: 'TR-2024-8538',
    customerName: 'Stephanie Garcia',
    agentName: 'Mike T.',
    date: 'Oct 24, 9:15 AM',
    category: 'Blackouts',
    sentiment: 'negative',
    summary: 'Newly moved to area and confused about new blackout rules.',
    duration: '9m 40s',
    rsat: 3
  },
  {
    id: 'TR-2024-8539',
    customerName: 'Daniel Anderson',
    agentName: 'Elena R.',
    date: 'Oct 24, 9:00 AM',
    category: 'Blackouts',
    sentiment: 'negative',
    summary: 'Split household between two team territories.',
    duration: '11m 25s',
    rsat: 3
  },
  {
    id: 'TR-2024-8540',
    customerName: 'Rachel Martinez',
    agentName: 'Alex P.',
    date: 'Oct 24, 8:45 AM',
    category: 'Blackouts',
    sentiment: 'negative',
    summary: 'National broadcast exclusion not clearly communicated.',
    duration: '8m 50s',
    rsat: 2
  },
  {
    id: 'TR-2024-8541',
    customerName: 'Joshua Taylor',
    agentName: 'Sam W.',
    date: 'Oct 24, 8:30 AM',
    category: 'Blackouts',
    sentiment: 'negative',
    summary: 'International subscriber experiencing unexpected blackouts.',
    duration: '17m 15s',
    rsat: 1
  },
  {
    id: 'TR-2024-8542',
    customerName: 'Emily Thompson',
    agentName: 'Sarah J.',
    date: 'Oct 24, 8:15 AM',
    category: 'Blackouts',
    sentiment: 'negative',
    summary: 'Weekend game blackout affecting family viewing.',
    duration: '10m 30s',
    rsat: 3
  },
  {
    id: 'TR-2024-8543',
    customerName: 'Matthew Lee',
    agentName: 'John D.',
    date: 'Oct 24, 8:00 AM',
    category: 'Blackouts',
    sentiment: 'negative',
    summary: 'ISP routing through different city causing false blackout.',
    duration: '13m 45s',
    rsat: 2
  },
  {
    id: 'TR-2024-8544',
    customerName: 'Olivia Rodriguez',
    agentName: 'Mike T.',
    date: 'Oct 24, 7:45 AM',
    category: 'Blackouts',
    sentiment: 'negative',
    summary: 'Playoff game blackout not mentioned during subscription.',
    duration: '12m 20s',
    rsat: 2
  },
  {
    id: 'TR-2024-8545',
    customerName: 'William Davis',
    agentName: 'Elena R.',
    date: 'Oct 24, 7:30 AM',
    category: 'Blackouts',
    sentiment: 'negative',
    summary: 'Multiple devices showing different blackout status.',
    duration: '14m 55s',
    rsat: 1
  },
  {
    id: 'TR-2024-8546',
    customerName: 'Sophia Johnson',
    agentName: 'Alex P.',
    date: 'Oct 24, 7:15 AM',
    category: 'Blackouts',
    sentiment: 'negative',
    summary: 'Premium subscription still affected by blackouts.',
    duration: '11m 10s',
    rsat: 2
  },
  {
    id: 'TR-2024-8547',
    customerName: 'Alexander Wilson',
    agentName: 'Sam W.',
    date: 'Oct 24, 7:00 AM',
    category: 'Blackouts',
    sentiment: 'negative',
    summary: 'Regional sports network conflict with streaming service.',
    duration: '16m 25s',
    rsat: 1
  },
  {
    id: 'TR-2024-8548',
    customerName: 'Isabella Brown',
    agentName: 'Sarah J.',
    date: 'Oct 24, 6:45 AM',
    category: 'Blackouts',
    sentiment: 'negative',
    summary: 'Archive game unexpectedly blacked out after live broadcast.',
    duration: '9m 35s',
    rsat: 3
  },
  {
    id: 'TR-2024-8549',
    customerName: 'Ethan Garcia',
    agentName: 'John D.',
    date: 'Oct 24, 6:30 AM',
    category: 'Blackouts',
    sentiment: 'negative',
    summary: 'Business account experiencing blackout restrictions.',
    duration: '13m 20s',
    rsat: 2
  },
  {
    id: 'TR-2024-8550',
    customerName: 'Mia Martinez',
    agentName: 'Mike T.',
    date: 'Oct 24, 6:15 AM',
    category: 'Blackouts',
    sentiment: 'negative',
    summary: 'Geographic blackout boundary dispute at state line.',
    duration: '15m 05s',
    rsat: 2
  },
  // MLB.TV Transcripts (Positive)
  {
    id: 'TR-2024-9001',
    customerName: 'Marcus Johnson',
    agentName: 'Elena R.',
    date: 'Oct 24, 5:45 PM',
    category: 'MLB.TV',
    sentiment: 'positive',
    summary: 'Customer praising the new multi-view feature for watching multiple games.',
    duration: '4m 20s',
    rsat: 5
  },
  {
    id: 'TR-2024-9002',
    customerName: 'Linda Parker',
    agentName: 'Sarah J.',
    date: 'Oct 24, 5:30 PM',
    category: 'MLB.TV',
    sentiment: 'positive',
    summary: 'Inquiry about catch-up feature, very satisfied with the explanation.',
    duration: '3m 45s',
    rsat: 5
  },
  {
    id: 'TR-2024-9003',
    customerName: 'Carlos Rivera',
    agentName: 'Mike T.',
    date: 'Oct 24, 5:15 PM',
    category: 'MLB.TV',
    sentiment: 'positive',
    summary: 'Upgraded streaming quality and commended the HD quality.',
    duration: '5m 10s',
    rsat: 5
  },
  // Password Reset Transcripts (Neutral)
  {
    id: 'TR-2024-9101',
    customerName: 'Patricia Collins',
    agentName: 'John D.',
    date: 'Oct 24, 5:00 PM',
    category: 'Password Reset',
    sentiment: 'neutral',
    summary: 'Customer not receiving password reset email, manually triggered.',
    duration: '6m 30s',
    rsat: 4
  },
  {
    id: 'TR-2024-9102',
    customerName: 'George Hamilton',
    agentName: 'Alex P.',
    date: 'Oct 24, 4:45 PM',
    category: 'Password Reset',
    sentiment: 'neutral',
    summary: 'Email address not found in system, helped customer locate correct account.',
    duration: '8m 15s',
    rsat: 4
  },
  {
    id: 'TR-2024-9103',
    customerName: 'Diana Foster',
    agentName: 'Sam W.',
    date: 'Oct 24, 4:30 PM',
    category: 'Password Reset',
    sentiment: 'neutral',
    summary: 'Reset link in spam folder, guided customer to whitelist emails.',
    duration: '5m 55s',
    rsat: 5
  },
  // Ball Park App Transcripts (Positive)
  {
    id: 'TR-2024-9201',
    customerName: 'Trevor Mason',
    agentName: 'Elena R.',
    date: 'Oct 24, 4:15 PM',
    category: 'Ball Park App',
    sentiment: 'positive',
    summary: 'Customer loved the NFC ticket entry feature at the stadium.',
    duration: '3m 30s',
    rsat: 5
  },
  {
    id: 'TR-2024-9202',
    customerName: 'Vanessa Wright',
    agentName: 'Sarah J.',
    date: 'Oct 24, 4:00 PM',
    category: 'Ball Park App',
    sentiment: 'positive',
    summary: 'Mobile food ordering saved time, very satisfied with experience.',
    duration: '4m 10s',
    rsat: 5
  },
  {
    id: 'TR-2024-9203',
    customerName: 'Harold Bennett',
    agentName: 'Mike T.',
    date: 'Oct 24, 3:45 PM',
    category: 'Ball Park App',
    sentiment: 'positive',
    summary: 'Praised the digital ticketing and ease of sharing with family.',
    duration: '3m 50s',
    rsat: 5
  },
  // Device Support Transcripts (Negative)
  {
    id: 'TR-2024-9301',
    customerName: 'Roger Stevens',
    agentName: 'John D.',
    date: 'Oct 24, 3:30 PM',
    category: 'Device Support',
    sentiment: 'negative',
    summary: '2018 Samsung TV no longer supported, customer frustrated.',
    duration: '12m 40s',
    rsat: 2
  },
  {
    id: 'TR-2024-9302',
    customerName: 'Janet Murray',
    agentName: 'Alex P.',
    date: 'Oct 24, 3:15 PM',
    category: 'Device Support',
    sentiment: 'negative',
    summary: 'Cannot find app in PlayStation store, search issues.',
    duration: '14m 25s',
    rsat: 1
  },
  {
    id: 'TR-2024-9303',
    customerName: 'Kenneth Price',
    agentName: 'Sam W.',
    date: 'Oct 24, 3:00 PM',
    category: 'Device Support',
    sentiment: 'negative',
    summary: 'Legacy Roku device compatibility ended without notice.',
    duration: '16m 10s',
    rsat: 2
  },
  // Subscription Transcripts (Positive)
  {
    id: 'TR-2024-9401',
    customerName: 'Angela Morris',
    agentName: 'Elena R.',
    date: 'Oct 24, 2:45 PM',
    category: 'Subscription',
    sentiment: 'positive',
    summary: 'Happy with single team plan option, great value.',
    duration: '4m 35s',
    rsat: 5
  },
  {
    id: 'TR-2024-9402',
    customerName: 'Brian Hughes',
    agentName: 'Sarah J.',
    date: 'Oct 24, 2:30 PM',
    category: 'Subscription',
    sentiment: 'positive',
    summary: 'Student discount helped with affordability, very appreciative.',
    duration: '3m 55s',
    rsat: 5
  },
  {
    id: 'TR-2024-9403',
    customerName: 'Cynthia Ross',
    agentName: 'Mike T.',
    date: 'Oct 24, 2:15 PM',
    category: 'Subscription',
    sentiment: 'positive',
    summary: 'Upgraded to full league access, loves the flexibility.',
    duration: '5m 20s',
    rsat: 5
  },
  // Ticketing Transcripts (Negative)
  {
    id: 'TR-2024-9501',
    customerName: 'Derek Campbell',
    agentName: 'John D.',
    date: 'Oct 24, 2:00 PM',
    category: 'Ticketing',
    sentiment: 'negative',
    summary: 'Ticket transfer not received by friend, resent successfully.',
    duration: '10m 15s',
    rsat: 3
  },
  {
    id: 'TR-2024-9502',
    customerName: 'Erica Powell',
    agentName: 'Alex P.',
    date: 'Oct 24, 1:45 PM',
    category: 'Ticketing',
    sentiment: 'negative',
    summary: 'Purchase error during checkout, uncertain if order processed.',
    duration: '13m 30s',
    rsat: 2
  },
  {
    id: 'TR-2024-9503',
    customerName: 'Frank Sanders',
    agentName: 'Sam W.',
    date: 'Oct 24, 1:30 PM',
    category: 'Ticketing',
    sentiment: 'negative',
    summary: 'Forward ticket button grayed out close to game time.',
    duration: '11m 50s',
    rsat: 3
  },
  // Streaming Issues Transcripts (Negative)
  {
    id: 'TR-2024-9601',
    customerName: 'Gloria Peterson',
    agentName: 'Elena R.',
    date: 'Oct 24, 1:15 PM',
    category: 'Streaming Issues',
    sentiment: 'negative',
    summary: 'Constant buffering during live game, internet speed adequate.',
    duration: '17m 20s',
    rsat: 2
  },
  {
    id: 'TR-2024-9602',
    customerName: 'Howard Barnes',
    agentName: 'Sarah J.',
    date: 'Oct 24, 1:00 PM',
    category: 'Streaming Issues',
    sentiment: 'negative',
    summary: 'Video quality drops to SD during peak hours.',
    duration: '15m 45s',
    rsat: 2
  },
  {
    id: 'TR-2024-9603',
    customerName: 'Irene Coleman',
    agentName: 'Mike T.',
    date: 'Oct 24, 12:45 PM',
    category: 'Streaming Issues',
    sentiment: 'negative',
    summary: 'Stream freezing every few minutes, required restart multiple times.',
    duration: '19m 10s',
    rsat: 1
  },
  // Login Error Transcripts (Negative)
  {
    id: 'TR-2024-9701',
    customerName: 'Jack Russell',
    agentName: 'John D.',
    date: 'Oct 24, 12:30 PM',
    category: 'Login Error',
    sentiment: 'negative',
    summary: 'Login loop issue, correct credentials not accepted.',
    duration: '11m 30s',
    rsat: 2
  },
  {
    id: 'TR-2024-9702',
    customerName: 'Karen Griffin',
    agentName: 'Alex P.',
    date: 'Oct 24, 12:15 PM',
    category: 'Login Error',
    sentiment: 'negative',
    summary: 'Session expires daily, forced to re-login constantly.',
    duration: '9m 55s',
    rsat: 3
  },
  {
    id: 'TR-2024-9703',
    customerName: 'Larry Henderson',
    agentName: 'Sam W.',
    date: 'Oct 24, 12:00 PM',
    category: 'Login Error',
    sentiment: 'negative',
    summary: 'Multi-device login issues, session not syncing properly.',
    duration: '13m 15s',
    rsat: 2
  },
  // App Crash Transcripts (Negative)
  {
    id: 'TR-2024-9801',
    customerName: 'Monica Jenkins',
    agentName: 'Elena R.',
    date: 'Oct 24, 11:45 AM',
    category: 'App Crash',
    sentiment: 'negative',
    summary: 'App crashes on launch immediately, Android device.',
    duration: '14m 40s',
    rsat: 1
  },
  {
    id: 'TR-2024-9802',
    customerName: 'Nathan Cooper',
    agentName: 'Sarah J.',
    date: 'Oct 24, 11:30 AM',
    category: 'App Crash',
    sentiment: 'negative',
    summary: 'Crash when going full screen during playback.',
    duration: '16m 20s',
    rsat: 2
  },
  {
    id: 'TR-2024-9803',
    customerName: 'Olivia Reed',
    agentName: 'Mike T.',
    date: 'Oct 24, 11:15 AM',
    category: 'App Crash',
    sentiment: 'negative',
    summary: 'App shuts down after 10 minutes of watching consistently.',
    duration: '15m 55s',
    rsat: 1
  }
];
