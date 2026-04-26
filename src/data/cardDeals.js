// Curated credit card deals database for Indian cards
// This acts as a local knowledge base - in production, this would come from an API

export const CARD_DATABASE = {
  // HDFC Cards
  'HDFC Regalia': {
    bank: 'HDFC',
    network: 'visa',
    annualFee: 2500,
    rewardRate: '4 points per Rs.150',
    loungAccess: '8 domestic + 6 international/year',
    bestFor: ['Travel', 'Dining', 'Premium Shopping'],
    deals: [
      {
        id: 'hdfc-reg-1',
        merchant: 'Amazon',
        offer: '10% instant discount up to Rs.1500',
        category: 'shopping',
        minSpend: 5000,
        validTill: '2026-06-30',
        exclusive: true,
      },
      {
        id: 'hdfc-reg-2',
        merchant: 'Swiggy',
        offer: '20% off up to Rs.200 on orders above Rs.500',
        category: 'food',
        minSpend: 500,
        validTill: '2026-05-31',
        exclusive: false,
      },
      {
        id: 'hdfc-reg-3',
        merchant: 'MakeMyTrip',
        offer: 'Flat Rs.2000 off on flights + 2X reward points',
        category: 'travel',
        minSpend: 10000,
        validTill: '2026-07-15',
        exclusive: true,
      },
      {
        id: 'hdfc-reg-4',
        merchant: 'Flipkart',
        offer: '10% instant discount up to Rs.1750',
        category: 'shopping',
        minSpend: 5000,
        validTill: '2026-06-15',
        exclusive: false,
      },
      {
        id: 'hdfc-reg-5',
        merchant: 'Zomato',
        offer: '15% off up to Rs.300 + free delivery',
        category: 'food',
        minSpend: 400,
        validTill: '2026-05-30',
        exclusive: false,
      },
    ],
    tips: [
      'Use for international transactions to earn 2X reward points',
      'Redeem points on SmartBuy for flights/hotels for best value (1 point = Rs.0.50)',
      'Use at partner restaurants for complimentary membership in dining programs',
    ],
  },

  'HDFC Millennia': {
    bank: 'HDFC',
    network: 'visa',
    annualFee: 1000,
    rewardRate: '5% cashback on Amazon/Flipkart/Myntra',
    loungAccess: '4 domestic/year',
    bestFor: ['Online Shopping', 'Cashback', 'Millennials'],
    deals: [
      {
        id: 'hdfc-mil-1',
        merchant: 'Amazon',
        offer: '5% cashback on all purchases (no cap during sale)',
        category: 'shopping',
        minSpend: 0,
        validTill: '2026-12-31',
        exclusive: true,
      },
      {
        id: 'hdfc-mil-2',
        merchant: 'Myntra',
        offer: '5% cashback + extra 10% during EORS',
        category: 'shopping',
        minSpend: 2000,
        validTill: '2026-06-30',
        exclusive: true,
      },
      {
        id: 'hdfc-mil-3',
        merchant: 'BookMyShow',
        offer: 'Buy 1 Get 1 on movie tickets (up to Rs.250)',
        category: 'entertainment',
        minSpend: 0,
        validTill: '2026-08-31',
        exclusive: false,
      },
    ],
    tips: [
      'Stack Amazon Pay balance + this card for maximum cashback',
      'Spend Rs.1L+ annually to get annual fee waiver',
      '1% cashback on all other spends with no upper limit',
    ],
  },

  'HDFC Infinia': {
    bank: 'HDFC',
    network: 'visa',
    annualFee: 12500,
    rewardRate: '5 points per Rs.150 (worth Rs.1.66)',
    loungAccess: 'Unlimited domestic + international',
    bestFor: ['Super Premium', 'Travel', 'Luxury'],
    deals: [
      {
        id: 'hdfc-inf-1',
        merchant: 'SmartBuy',
        offer: '10X reward points on flights & hotels (worth 33% savings)',
        category: 'travel',
        minSpend: 0,
        validTill: '2026-12-31',
        exclusive: true,
      },
      {
        id: 'hdfc-inf-2',
        merchant: 'Taj Hotels',
        offer: 'Complimentary Epicure membership + 2N free stay',
        category: 'travel',
        minSpend: 0,
        validTill: '2026-12-31',
        exclusive: true,
      },
      {
        id: 'hdfc-inf-3',
        merchant: 'International Spend',
        offer: 'No forex markup + 2X points on international transactions',
        category: 'travel',
        minSpend: 0,
        validTill: '2026-12-31',
        exclusive: true,
      },
    ],
    tips: [
      'Book flights on SmartBuy to get 33% return value',
      'Convert points to air miles for even better value on business class',
      'Use the complimentary golf program for networking',
    ],
  },

  // SBI Cards
  'SBI SimplyCLICK': {
    bank: 'SBI',
    network: 'visa',
    annualFee: 499,
    rewardRate: '10X points on partner sites',
    loungAccess: 'None',
    bestFor: ['Online Shopping', 'Budget-Friendly'],
    deals: [
      {
        id: 'sbi-sc-1',
        merchant: 'Amazon',
        offer: '10X reward points on all Amazon spends',
        category: 'shopping',
        minSpend: 0,
        validTill: '2026-12-31',
        exclusive: true,
      },
      {
        id: 'sbi-sc-2',
        merchant: 'Cleartrip',
        offer: '10X points + Rs.500 off on flights above Rs.5000',
        category: 'travel',
        minSpend: 5000,
        validTill: '2026-06-30',
        exclusive: false,
      },
      {
        id: 'sbi-sc-3',
        merchant: 'Swiggy/Zomato',
        offer: '5X reward points on food delivery',
        category: 'food',
        minSpend: 0,
        validTill: '2026-09-30',
        exclusive: false,
      },
    ],
    tips: [
      'Use exclusively for Amazon purchases for maximum value',
      'Spend Rs.1L annually to waive next year annual fee',
      'Pair with Amazon Pay for double dip on cashback',
    ],
  },

  'SBI ELITE': {
    bank: 'SBI',
    network: 'visa',
    annualFee: 4999,
    rewardRate: '2X on dining/groceries/movies',
    loungAccess: '6 domestic + 6 international/year',
    bestFor: ['Lifestyle', 'Dining', 'Movies'],
    deals: [
      {
        id: 'sbi-el-1',
        merchant: 'Dining Partners',
        offer: '2X reward points + 15% off at partner restaurants',
        category: 'food',
        minSpend: 0,
        validTill: '2026-12-31',
        exclusive: true,
      },
      {
        id: 'sbi-el-2',
        merchant: 'BookMyShow',
        offer: 'Buy 1 Get 1 on movie tickets (2 per month)',
        category: 'entertainment',
        minSpend: 0,
        validTill: '2026-12-31',
        exclusive: true,
      },
    ],
    tips: [
      'Use for all dining and grocery purchases for 2X points',
      'Complimentary Hpcl fuel surcharge waiver up to Rs.250/month',
    ],
  },

  // ICICI Cards
  'ICICI Amazon Pay': {
    bank: 'ICICI',
    network: 'visa',
    annualFee: 0,
    rewardRate: '5% on Amazon for Prime members',
    loungAccess: 'None',
    bestFor: ['Amazon Shopping', 'No Annual Fee'],
    deals: [
      {
        id: 'icici-ap-1',
        merchant: 'Amazon',
        offer: '5% cashback for Prime members (2% for non-Prime)',
        category: 'shopping',
        minSpend: 0,
        validTill: '2026-12-31',
        exclusive: true,
      },
      {
        id: 'icici-ap-2',
        merchant: 'Amazon Pay Partners',
        offer: '2% cashback at Swiggy, Zomato, BookMyShow via Amazon Pay',
        category: 'food',
        minSpend: 0,
        validTill: '2026-12-31',
        exclusive: false,
      },
      {
        id: 'icici-ap-3',
        merchant: 'D-Mart/BigBasket',
        offer: '1% cashback on all other spends including groceries',
        category: 'shopping',
        minSpend: 0,
        validTill: '2026-12-31',
        exclusive: false,
      },
    ],
    tips: [
      'Best no-annual-fee card if you shop frequently on Amazon',
      'Cashback auto-credited as Amazon Pay balance',
      'Stack with Amazon sale coupons for maximum savings',
    ],
  },

  'ICICI Coral': {
    bank: 'ICICI',
    network: 'visa',
    annualFee: 500,
    rewardRate: '2 PAYBACK points per Rs.100',
    loungAccess: '4 domestic/year',
    bestFor: ['Movies', 'Entry Premium'],
    deals: [
      {
        id: 'icici-co-1',
        merchant: 'BookMyShow',
        offer: 'Buy 1 Get 1 on movie tickets (4 per month)',
        category: 'entertainment',
        minSpend: 0,
        validTill: '2026-12-31',
        exclusive: true,
      },
      {
        id: 'icici-co-2',
        merchant: 'Dining',
        offer: '15% off at partner restaurants via Culinary Treats',
        category: 'food',
        minSpend: 0,
        validTill: '2026-12-31',
        exclusive: false,
      },
    ],
    tips: [
      'Best card for movie buffs - 4 BOGO offers per month',
      'Lounge access 4 times/year makes the Rs.500 fee worthwhile',
    ],
  },

  // Axis Cards
  'Axis Flipkart': {
    bank: 'Axis',
    network: 'visa',
    annualFee: 500,
    rewardRate: '5% on Flipkart/Myntra',
    loungAccess: '4 domestic/year',
    bestFor: ['Flipkart Shopping', 'Cashback'],
    deals: [
      {
        id: 'axis-fk-1',
        merchant: 'Flipkart',
        offer: '5% unlimited cashback on Flipkart & Myntra',
        category: 'shopping',
        minSpend: 0,
        validTill: '2026-12-31',
        exclusive: true,
      },
      {
        id: 'axis-fk-2',
        merchant: 'Preferred Partners',
        offer: '4% cashback on Uber, PVR, Swiggy, Zomato',
        category: 'food',
        minSpend: 0,
        validTill: '2026-12-31',
        exclusive: false,
      },
      {
        id: 'axis-fk-3',
        merchant: 'Others',
        offer: '1.5% cashback on all other spends',
        category: 'shopping',
        minSpend: 0,
        validTill: '2026-12-31',
        exclusive: false,
      },
    ],
    tips: [
      'Use during Flipkart Big Billion Days for massive stacking',
      'Cashback is unlimited on Flipkart - no cap!',
      'Keep annual spend above Rs.2L for fee reversal',
    ],
  },

  'Axis Magnus': {
    bank: 'Axis',
    network: 'visa',
    annualFee: 12500,
    rewardRate: '12 EDGE points per Rs.200 (worth Rs.6)',
    loungAccess: 'Unlimited domestic + 8 international',
    bestFor: ['Super Premium', 'Travel', 'Fine Dining'],
    deals: [
      {
        id: 'axis-mag-1',
        merchant: 'Travel Edge',
        offer: '25X EDGE points on travel bookings via portal',
        category: 'travel',
        minSpend: 0,
        validTill: '2026-12-31',
        exclusive: true,
      },
      {
        id: 'axis-mag-2',
        merchant: 'Dining Partners',
        offer: '20% off at 2000+ partner restaurants',
        category: 'food',
        minSpend: 0,
        validTill: '2026-12-31',
        exclusive: true,
      },
    ],
    tips: [
      'Transfer points to airline miles for 2-3X value on business class',
      'Use Meet & Greet service at airports for free',
      'Complimentary domestic flight ticket on spending Rs.15L/year',
    ],
  },

  // AMEX Cards
  'Amex Membership Rewards': {
    bank: 'Amex',
    network: 'amex',
    annualFee: 4500,
    rewardRate: '1 MR point per Rs.50',
    loungAccess: '4 domestic/year',
    bestFor: ['Reward Points', 'Travel Transfers'],
    deals: [
      {
        id: 'amex-mr-1',
        merchant: 'Amazon',
        offer: '10% off up to Rs.600 on Rs.3000+ spend',
        category: 'shopping',
        minSpend: 3000,
        validTill: '2026-06-30',
        exclusive: false,
      },
      {
        id: 'amex-mr-2',
        merchant: 'Amex Offers',
        offer: 'Get Rs.200-1000 statement credits on targeted offers',
        category: 'shopping',
        minSpend: 0,
        validTill: '2026-12-31',
        exclusive: true,
      },
      {
        id: 'amex-mr-3',
        merchant: 'Marriott/Hilton',
        offer: 'Transfer MR points 1:1 to hotel loyalty programs',
        category: 'travel',
        minSpend: 0,
        validTill: '2026-12-31',
        exclusive: true,
      },
    ],
    tips: [
      'Amex offers tab in app gives targeted cashback - check weekly!',
      'Transfer points to airline partners during bonus transfer promotions',
      'Spend Rs.1.5L in first 90 days for welcome bonus of 4000 MR points',
    ],
  },

  // AU Small Finance Bank
  'AU LIT': {
    bank: 'AU Small Finance',
    network: 'rupay',
    annualFee: 0,
    rewardRate: 'Up to 7% cashback',
    loungAccess: 'None',
    bestFor: ['Customizable', 'No Annual Fee', 'Cashback'],
    deals: [
      {
        id: 'au-lit-1',
        merchant: 'Custom Category',
        offer: '7% cashback on your chosen top category',
        category: 'shopping',
        minSpend: 0,
        validTill: '2026-12-31',
        exclusive: true,
      },
      {
        id: 'au-lit-2',
        merchant: 'UPI Payments',
        offer: '1% cashback on UPI linked card payments',
        category: 'other',
        minSpend: 0,
        validTill: '2026-12-31',
        exclusive: true,
      },
    ],
    tips: [
      'Set your highest spending category for 7% cashback',
      'Change category every billing cycle based on your upcoming expenses',
      'Zero annual fee makes it a must-have secondary card',
    ],
  },
};

// Available card names for autocomplete
export const CARD_NAMES = Object.keys(CARD_DATABASE);

// Helper to get deals by category
export const getDealsByCategory = (cardName, category) => {
  const card = CARD_DATABASE[cardName];
  if (!card) return [];
  if (!category) return card.deals;
  return card.deals.filter((d) => d.category === category);
};

// Helper to get all active deals across all user cards
export const getAllActiveDeals = (userCardNames) => {
  const allDeals = [];
  const now = new Date();

  userCardNames.forEach((cardName) => {
    const card = CARD_DATABASE[cardName];
    if (!card) return;

    card.deals.forEach((deal) => {
      if (new Date(deal.validTill) >= now) {
        allDeals.push({
          ...deal,
          cardName,
          bank: card.bank,
        });
      }
    });
  });

  return allDeals.sort((a, b) => (b.exclusive ? 1 : 0) - (a.exclusive ? 1 : 0));
};

// Smart deal recommendations based on spending pattern
export const getSmartDealRecommendations = (cardName, expenses) => {
  const card = CARD_DATABASE[cardName];
  if (!card || !expenses?.length) return [];

  // Analyze spending categories
  const categoryTotals = {};
  expenses.forEach((exp) => {
    categoryTotals[exp.category] =
      (categoryTotals[exp.category] || 0) + exp.amount;
  });

  // Sort categories by spend amount
  const topCategories = Object.entries(categoryTotals)
    .sort((a, b) => b[1] - a[1])
    .map(([cat]) => cat);

  // Match deals to top spending categories
  const recommendations = [];
  topCategories.forEach((cat) => {
    const matchingDeals = card.deals.filter(
      (d) => d.category === cat && new Date(d.validTill) >= new Date()
    );
    matchingDeals.forEach((deal) => {
      recommendations.push({
        ...deal,
        reason: `You spend a lot on ${cat}. This deal could save you money!`,
        potentialSaving: Math.round(categoryTotals[cat] * 0.1), // rough estimate
      });
    });
  });

  return recommendations;
};

// Investment type definitions
export const INVESTMENT_TYPES = [
  { key: 'mutualFund', label: 'Mutual Fund', icon: 'trending-up', shortLabel: 'MF' },
  { key: 'fd', label: 'Fixed Deposit', icon: 'lock', shortLabel: 'FD' },
  { key: 'pf', label: 'Provident Fund', icon: 'shield', shortLabel: 'PF' },
  { key: 'lic', label: 'LIC / Insurance', icon: 'heart', shortLabel: 'LIC' },
  { key: 'stocks', label: 'Stocks', icon: 'bar-chart-2', shortLabel: 'STK' },
  { key: 'gold', label: 'Gold / SGB', icon: 'award', shortLabel: 'GOLD' },
  { key: 'realEstate', label: 'Real Estate', icon: 'home', shortLabel: 'RE' },
  { key: 'crypto', label: 'Crypto', icon: 'zap', shortLabel: 'CRY' },
];

// Expense categories
export const EXPENSE_CATEGORIES = [
  { key: 'food', label: 'Food & Dining', icon: 'coffee' },
  { key: 'shopping', label: 'Shopping', icon: 'shopping-bag' },
  { key: 'travel', label: 'Travel', icon: 'map-pin' },
  { key: 'bills', label: 'Bills & Utilities', icon: 'file-text' },
  { key: 'entertainment', label: 'Entertainment', icon: 'film' },
  { key: 'health', label: 'Health & Fitness', icon: 'activity' },
  { key: 'fuel', label: 'Fuel', icon: 'droplet' },
  { key: 'groceries', label: 'Groceries', icon: 'shopping-cart' },
  { key: 'emi', label: 'EMI / Loan', icon: 'repeat' },
  { key: 'other', label: 'Other', icon: 'more-horizontal' },
];
