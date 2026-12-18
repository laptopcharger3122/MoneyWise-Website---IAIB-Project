import { addDaysISO } from './calc';
import { SavingsGoal, Transaction } from './types';

export function buildDemoTransactions(todayISO: string): Transaction[] {
  const baseTs = 1_760_000_000_000;

  const entries: Array<{
    daysAgo: number;
    type: 'in' | 'out';
    category: Transaction['category'];
    amountRupees: number;
    note: string;
  }> = [
    // Week 5 ago (days 34..28 ago)
    {
      daysAgo: 34,
      type: 'in',
      category: 'Pocket Money',
      amountRupees: 2500,
      note: 'Monthly pocket money from parents',
    },
    {
      daysAgo: 33,
      type: 'out',
      category: 'Books & Education',
      amountRupees: 420,
      note: 'Physics question bank & registers',
    },
    {
      daysAgo: 31,
      type: 'out',
      category: 'Food & Snacks',
      amountRupees: 110,
      note: 'Samosa & masala chai after tuition',
    },
    {
      daysAgo: 29,
      type: 'out',
      category: 'Travel',
      amountRupees: 180,
      note: 'Metro card recharge',
    },

    // Week 4 ago (days 27..21 ago)
    {
      daysAgo: 26,
      type: 'in',
      category: 'Gifts',
      amountRupees: 1500,
      note: 'Dadi gift for good unit test marks',
    },
    {
      daysAgo: 25,
      type: 'out',
      category: 'Food & Snacks',
      amountRupees: 165,
      note: 'School canteen lunch & juice',
    },
    {
      daysAgo: 24,
      type: 'out',
      category: 'Entertainment',
      amountRupees: 290,
      note: 'Weekend matinee movie ticket',
    },
    {
      daysAgo: 22,
      type: 'out',
      category: 'Shopping',
      amountRupees: 540,
      note: 'Canvas pencil pouch & school socks',
    },

    // Week 3 ago (days 20..14 ago)
    {
      daysAgo: 19,
      type: 'in',
      category: 'Pocket Money',
      amountRupees: 2000,
      note: 'Mid-month allowance',
    },
    {
      daysAgo: 18,
      type: 'out',
      category: 'Books & Education',
      amountRupees: 350,
      note: 'Maths Olympiad sample papers',
    },
    {
      daysAgo: 17,
      type: 'out',
      category: 'Food & Snacks',
      amountRupees: 210,
      note: 'Poha & cold coffee with classmates',
    },
    {
      daysAgo: 15,
      type: 'out',
      category: 'Travel',
      amountRupees: 140,
      note: 'Auto fare for science lab project',
    },

    // Previous 7 days (days 13..7 ago) -> total out: 280 + 190 + 320 + 150 = ₹940
    {
      daysAgo: 13,
      type: 'in',
      category: 'Other Income',
      amountRupees: 800,
      note: 'Inter-school coding quiz prize share',
    },
    {
      daysAgo: 12,
      type: 'out',
      category: 'Food & Snacks',
      amountRupees: 280,
      note: 'Veggie wrap & lassi during fest prep',
    },
    {
      daysAgo: 11,
      type: 'out',
      category: 'Travel',
      amountRupees: 190,
      note: 'Weekly bus pass top-up',
    },
    {
      daysAgo: 9,
      type: 'out',
      category: 'Shopping',
      amountRupees: 320,
      note: 'Water bottle for sports practice',
    },
    {
      daysAgo: 8,
      type: 'out',
      category: 'Other',
      amountRupees: 150,
      note: 'Class photography club print fee',
    },

    // Last 7 days including today (days 6..0 ago) -> total out: 185 + 120 + 240 + 145 + 75 = ₹765 (less than ₹940!)
    {
      daysAgo: 6,
      type: 'in',
      category: 'Pocket Money',
      amountRupees: 1800,
      note: 'Weekly pocket money',
    },
    {
      daysAgo: 5,
      type: 'out',
      category: 'Food & Snacks',
      amountRupees: 185,
      note: 'Momos & nimbu pani after coaching',
    },
    {
      daysAgo: 4,
      type: 'out',
      category: 'Travel',
      amountRupees: 120,
      note: 'Metro rides to library',
    },
    {
      daysAgo: 2,
      type: 'out',
      category: 'Entertainment',
      amountRupees: 240,
      note: 'Badminton court booking share',
    },
    {
      daysAgo: 1,
      type: 'out',
      category: 'Books & Education',
      amountRupees: 145,
      note: 'Graph sheets & gel pens',
    },
    {
      daysAgo: 0,
      type: 'out',
      category: 'Food & Snacks',
      amountRupees: 75,
      note: 'Canteen masala dosa',
    },
  ];

  // Total In = 2500 + 1500 + 2000 + 800 + 1800 = ₹8,600
  // Total Out = 420+110+180 + 165+290+540 + 350+210+140 + 280+190+320+150 + 185+120+240+145+75 = ₹4,115
  // Current Balance = ₹4,485

  return entries.map((item, idx) => ({
    id: `demo-tx-${idx + 1}`,
    date: addDaysISO(todayISO, -item.daysAgo),
    type: item.type,
    category: item.category,
    amountPaise: Math.round(item.amountRupees * 100),
    note: item.note,
    createdAt: baseTs + (entries.length - idx) * 1000,
  }));
}

export function buildDemoGoal(todayISO: string): SavingsGoal {
  return {
    category: 'tech',
    title: 'Study Desk & Tablet Fund',
    targetPaise: 6500 * 100, // ₹6,500 -> ~69% achieved with ₹4,485 balance, ₹2,015 remaining
    targetDate: addDaysISO(todayISO, 20), // ₹101/day required in 20 days
    updatedAt: Date.now(),
  };
}
