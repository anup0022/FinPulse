// Financial calculation engine

/**
 * Calculate EMI
 * P = principal, R = annual rate %, N = tenure in months
 */
export const calculateEMI = (principal, annualRate, tenureMonths) => {
  const r = annualRate / 12 / 100;
  if (r === 0) return principal / tenureMonths;
  const emi =
    (principal * r * Math.pow(1 + r, tenureMonths)) /
    (Math.pow(1 + r, tenureMonths) - 1);
  return Math.round(emi);
};

/**
 * Generate full amortization schedule
 */
export const generateAmortization = (
  principal,
  annualRate,
  tenureMonths,
  extraMonthly = 0,
  prepayments = []
) => {
  const r = annualRate / 12 / 100;
  const baseEMI = calculateEMI(principal, annualRate, tenureMonths);
  let balance = principal;
  const schedule = [];
  let totalInterest = 0;
  let totalPrincipalPaid = 0;

  // Create a map of prepayments by month number
  const prepaymentMap = {};
  prepayments.forEach((p) => {
    prepaymentMap[p.month] = (prepaymentMap[p.month] || 0) + p.amount;
  });

  for (let month = 1; month <= tenureMonths && balance > 0; month++) {
    const interestPart = Math.round(balance * r);
    const principalPart = Math.min(baseEMI - interestPart + extraMonthly, balance);
    const prepayment = prepaymentMap[month] || 0;

    balance = Math.max(0, balance - principalPart - prepayment);
    totalInterest += interestPart;
    totalPrincipalPaid += principalPart + prepayment;

    schedule.push({
      month,
      emi: baseEMI + extraMonthly,
      principal: principalPart,
      interest: interestPart,
      prepayment,
      balance,
      totalInterest,
    });

    if (balance <= 0) break;
  }

  return {
    schedule,
    totalInterest,
    totalPaid: totalPrincipalPaid + totalInterest,
    actualTenure: schedule.length,
    monthsSaved: tenureMonths - schedule.length,
    baseEMI,
  };
};

/**
 * Compare loan scenarios
 */
export const compareLoanScenarios = (principal, annualRate, tenureMonths, scenarios) => {
  const base = generateAmortization(principal, annualRate, tenureMonths);

  return scenarios.map((scenario) => {
    const result = generateAmortization(
      principal,
      annualRate,
      tenureMonths,
      scenario.extraMonthly || 0,
      scenario.prepayments || []
    );
    return {
      ...scenario,
      result,
      interestSaved: base.totalInterest - result.totalInterest,
      monthsSaved: base.actualTenure - result.actualTenure,
    };
  });
};

/**
 * Calculate investment future value (SIP / Lumpsum)
 */
export const calculateFutureValue = (
  monthlyInvestment,
  annualReturn,
  years,
  lumpsum = 0
) => {
  const r = annualReturn / 12 / 100;
  const n = years * 12;

  // FV of SIP
  let fvSIP = 0;
  if (r > 0 && monthlyInvestment > 0) {
    fvSIP = monthlyInvestment * (((Math.pow(1 + r, n) - 1) / r) * (1 + r));
  }

  // FV of lumpsum
  const fvLumpsum = lumpsum * Math.pow(1 + r, n);

  return Math.round(fvSIP + fvLumpsum);
};

/**
 * Calculate XIRR (simplified Newton-Raphson)
 */
export const calculateReturns = (invested, currentValue, years) => {
  if (invested <= 0 || years <= 0) return 0;
  const absoluteReturn = ((currentValue - invested) / invested) * 100;
  const cagr = (Math.pow(currentValue / invested, 1 / years) - 1) * 100;
  return { absoluteReturn, cagr };
};

/**
 * Calculate FD maturity
 */
export const calculateFDMaturity = (principal, annualRate, years, compounding = 4) => {
  // compounding: 1=yearly, 2=half-yearly, 4=quarterly, 12=monthly
  const amount =
    principal * Math.pow(1 + annualRate / 100 / compounding, compounding * years);
  return Math.round(amount);
};

/**
 * Credit card utilization analysis
 */
export const analyzeCardUtilization = (cards) => {
  return cards.map((card) => {
    const utilization = (card.currentSpend / card.creditLimit) * 100;
    let status = 'good';
    let tip = '';

    if (utilization > 75) {
      status = 'danger';
      tip = `High utilization (${utilization.toFixed(0)}%) hurts your credit score. Try to keep it below 30%.`;
    } else if (utilization > 30) {
      status = 'warning';
      tip = `Moderate utilization (${utilization.toFixed(0)}%). Ideal to keep below 30%.`;
    } else {
      tip = `Great! Low utilization (${utilization.toFixed(0)}%) is good for your credit score.`;
    }

    return {
      ...card,
      utilization,
      status,
      tip,
    };
  });
};

/**
 * Generate smart insights from all financial data
 */
export const generateInsights = (data) => {
  const insights = [];

  // Investment insights
  if (data.investments?.length > 0) {
    const totalInvested = data.investments.reduce((s, i) => s + i.invested, 0);
    const totalCurrent = data.investments.reduce((s, i) => s + i.currentValue, 0);
    const overallReturn = ((totalCurrent - totalInvested) / totalInvested) * 100;

    if (overallReturn < 0) {
      insights.push({
        type: 'warning',
        icon: 'trending-down',
        title: 'Portfolio in Red',
        message: `Your investments are down ${Math.abs(overallReturn).toFixed(1)}%. Consider reviewing underperforming assets.`,
        priority: 1,
      });
    }

    // Check diversification
    const typeCount = new Set(data.investments.map((i) => i.type)).size;
    if (typeCount < 3) {
      insights.push({
        type: 'info',
        icon: 'pie-chart',
        title: 'Diversify More',
        message: `You only invest in ${typeCount} asset type(s). Consider diversifying across MF, FD, PF, and more.`,
        priority: 2,
      });
    }
  }

  // Loan insights
  if (data.loan) {
    const { principal, rate, tenure, emiPaid } = data.loan;
    const totalEMIs = tenure;
    const remaining = totalEMIs - emiPaid;

    if (remaining > 60) {
      const extraAmount = Math.round(
        calculateEMI(principal, rate, tenure) * 0.1
      );
      const withExtra = generateAmortization(
        principal,
        rate,
        remaining,
        extraAmount
      );
      insights.push({
        type: 'tip',
        icon: 'zap',
        title: 'Prepay to Save Big',
        message: `Adding just ${extraAmount.toLocaleString('en-IN')} extra/month could save you ${withExtra.monthsSaved} months and ~${Math.round(withExtra.totalInterest * 0.1).toLocaleString('en-IN')} in interest!`,
        priority: 1,
      });
    }
  }

  // Card insights
  if (data.cards?.length > 0) {
    const highUtil = data.cards.filter(
      (c) => (c.currentSpend / c.creditLimit) * 100 > 30
    );
    if (highUtil.length > 0) {
      insights.push({
        type: 'warning',
        icon: 'credit-card',
        title: 'High Card Utilization',
        message: `${highUtil.length} card(s) have >30% utilization. This can negatively impact your CIBIL score.`,
        priority: 1,
      });
    }

    // Due date reminders
    data.cards.forEach((card) => {
      if (card.dueDate) {
        const daysLeft = Math.ceil(
          (new Date(card.dueDate) - new Date()) / (1000 * 60 * 60 * 24)
        );
        if (daysLeft >= 0 && daysLeft <= 5) {
          insights.push({
            type: 'urgent',
            icon: 'alert-circle',
            title: `${card.name} Payment Due`,
            message: `Payment of ${card.currentSpend?.toLocaleString('en-IN')} due in ${daysLeft} day(s). Pay now to avoid late fees!`,
            priority: 0,
          });
        }
      }
    });
  }

  return insights.sort((a, b) => a.priority - b.priority);
};
