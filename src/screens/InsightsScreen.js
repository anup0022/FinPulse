import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { Colors, Spacing, BorderRadius, FontSize, Shadow } from '../theme/colors';
import { formatCurrency, formatPercent, daysUntil, formatDate } from '../utils/formatters';
import {
  calculateEMI,
  calculateFutureValue,
  generateInsights,
  analyzeCardUtilization,
  generateAmortization,
  calculateReturns,
} from '../utils/calculations';
import {
  getAllActiveDeals,
  getSmartDealRecommendations,
  CARD_DATABASE,
} from '../data/cardDeals';

const INSIGHT_ICONS = { urgent: '🔴', warning: '🟠', tip: '🟢', info: '🔵' };

const InsightsScreen = () => {
  const { state } = useApp();
  const { investments, cards, expenses, loan, profile } = state;

  const [goalAmount, setGoalAmount] = useState('');
  const [goalYears, setGoalYears] = useState('');

  const hasData =
    investments.length > 0 ||
    cards.length > 0 ||
    expenses.length > 0 ||
    loan !== null ||
    profile.monthlyIncome > 0;

  // ─── Financial Health Score ───
  const healthScore = useMemo(() => {
    if (!hasData) return { score: 0, breakdown: {} };

    let score = 0;
    const breakdown = {};

    // 1. Investment diversification (max 20)
    if (investments.length > 0) {
      const types = new Set(investments.map((i) => i.type));
      const diversificationPts = Math.min(20, types.size * 5);
      score += diversificationPts;
      breakdown.diversification = diversificationPts;
    } else {
      breakdown.diversification = 0;
    }

    // 2. Card utilization < 30% (max 20)
    if (cards.length > 0) {
      const avgUtil =
        cards.reduce((s, c) => s + (c.currentSpend || 0) / (c.creditLimit || 1), 0) /
        cards.length;
      const utilPts = avgUtil <= 0.3 ? 20 : avgUtil <= 0.5 ? 12 : avgUtil <= 0.75 ? 6 : 0;
      score += utilPts;
      breakdown.cardUtilization = utilPts;
    } else {
      breakdown.cardUtilization = 10; // neutral
      score += 10;
    }

    // 3. Loan payment progress (max 20)
    if (loan) {
      const progress = (loan.emiPaid || 0) / (loan.tenure || 1);
      const loanPts = Math.min(20, Math.round(progress * 20));
      score += loanPts;
      breakdown.loanProgress = loanPts;
    } else {
      breakdown.loanProgress = 20; // no loan is great
      score += 20;
    }

    // 4. Emergency fund coverage (max 20) — estimate 6 months expenses
    const monthlyIncome = profile.monthlyIncome || 0;
    const monthlyExpenses = getMonthlyExpenses();
    const estimatedMonthlyExpense = monthlyExpenses > 0 ? monthlyExpenses : monthlyIncome * 0.6;
    const emergencyTarget = estimatedMonthlyExpense * 6;
    // Assume FDs + liquid investments as emergency fund
    const liquidAssets = investments
      .filter((i) => i.type === 'fd' || i.type === 'mutualFund')
      .reduce((s, i) => s + (i.currentValue || 0), 0);
    if (emergencyTarget > 0) {
      const coverage = Math.min(1, liquidAssets / emergencyTarget);
      const emergencyPts = Math.round(coverage * 20);
      score += emergencyPts;
      breakdown.emergencyFund = emergencyPts;
    } else {
      breakdown.emergencyFund = 0;
    }

    // 5. Regular investing/SIP (max 20)
    if (investments.length > 0) {
      const hasSIP = investments.some((i) => i.sipAmount && i.sipAmount > 0);
      const investedTotal = investments.reduce((s, i) => s + (i.invested || 0), 0);
      let sipPts = 0;
      if (hasSIP) sipPts += 12;
      if (investedTotal > monthlyIncome * 6) sipPts += 8;
      sipPts = Math.min(20, sipPts);
      score += sipPts;
      breakdown.regularInvesting = sipPts;
    } else {
      breakdown.regularInvesting = 0;
    }

    return { score: Math.min(100, score), breakdown };
  }, [investments, cards, expenses, loan, profile]);

  // ─── Helpers ───
  function getMonthlyExpenses() {
    const now = new Date();
    const thisMonth = now.getMonth();
    const thisYear = now.getFullYear();
    return expenses
      .filter((e) => {
        const d = new Date(e.date);
        return d.getMonth() === thisMonth && d.getFullYear() === thisYear;
      })
      .reduce((s, e) => s + (e.amount || 0), 0);
  }

  function getLastMonthExpenses() {
    const now = new Date();
    let month = now.getMonth() - 1;
    let year = now.getFullYear();
    if (month < 0) { month = 11; year--; }
    return expenses
      .filter((e) => {
        const d = new Date(e.date);
        return d.getMonth() === month && d.getFullYear() === year;
      })
      .reduce((s, e) => s + (e.amount || 0), 0);
  }

  function getCategoryBreakdown() {
    const now = new Date();
    const thisMonth = now.getMonth();
    const thisYear = now.getFullYear();
    const cats = {};
    expenses
      .filter((e) => {
        const d = new Date(e.date);
        return d.getMonth() === thisMonth && d.getFullYear() === thisYear;
      })
      .forEach((e) => {
        cats[e.category || 'other'] = (cats[e.category || 'other'] || 0) + (e.amount || 0);
      });
    return Object.entries(cats)
      .map(([cat, amount]) => ({ category: cat, amount }))
      .sort((a, b) => b.amount - a.amount);
  }

  // ─── Insights ───
  const allInsights = useMemo(() => {
    const base = generateInsights({ investments, cards, loan, expenses });

    // Extra insights
    const monthlyIncome = profile.monthlyIncome || 0;
    const monthlyExp = getMonthlyExpenses();

    if (monthlyIncome > 0 && monthlyExp > 0) {
      const savingsRate = ((monthlyIncome - monthlyExp) / monthlyIncome) * 100;
      if (savingsRate < 20) {
        base.push({
          type: 'warning',
          title: 'Low Savings Rate',
          message: `You're saving only ${savingsRate.toFixed(0)}% of income. Aim for at least 20%.`,
          priority: 1,
        });
      }
    }

    if (investments.length === 0 && monthlyIncome > 0) {
      base.push({
        type: 'urgent',
        title: 'Start Investing Today',
        message: `Even ${formatCurrency(Math.round(monthlyIncome * 0.1))} per month in a mutual fund can grow significantly over time.`,
        priority: 0,
      });
    }

    return base.sort((a, b) => a.priority - b.priority);
  }, [investments, cards, loan, expenses, profile]);

  // ─── Investment insights ───
  const investmentInsights = useMemo(() => {
    if (investments.length === 0) return null;

    const withReturns = investments.map((inv) => {
      const absReturn = inv.invested > 0
        ? ((inv.currentValue - inv.invested) / inv.invested) * 100
        : 0;
      return { ...inv, absReturn };
    });

    const best = withReturns.reduce((a, b) => (a.absReturn > b.absReturn ? a : b));
    const worst = withReturns.reduce((a, b) => (a.absReturn < b.absReturn ? a : b));

    const totalInvested = investments.reduce((s, i) => s + (i.invested || 0), 0);
    const totalCurrent = investments.reduce((s, i) => s + (i.currentValue || 0), 0);

    // SIP vs lumpsum comparison (12% return, 10 years)
    const monthlySIP = investments
      .filter((i) => i.sipAmount)
      .reduce((s, i) => s + i.sipAmount, 0);
    const sipFV = monthlySIP > 0 ? calculateFutureValue(monthlySIP, 12, 10) : 0;
    const lumpsumFV = totalInvested > 0 ? calculateFutureValue(0, 12, 10, totalInvested) : 0;

    return { best, worst, totalInvested, totalCurrent, sipFV, lumpsumFV, monthlySIP };
  }, [investments]);

  // ─── Loan insights ───
  const loanInsights = useMemo(() => {
    if (!loan) return null;

    const { principal, rate, tenure, emiPaid = 0 } = loan;
    const emi = calculateEMI(principal, rate, tenure);
    const amort = generateAmortization(principal, rate, tenure);
    const paidMonths = Math.min(emiPaid, amort.schedule.length);

    let principalPaid = 0;
    let interestPaid = 0;
    for (let i = 0; i < paidMonths; i++) {
      principalPaid += amort.schedule[i].principal;
      interestPaid += amort.schedule[i].interest;
    }

    const progressPercent = ((paidMonths / tenure) * 100).toFixed(1);

    // Prepayment suggestion: add 10% extra EMI
    const remainingPrincipal = principal - principalPaid;
    const remainingMonths = tenure - paidMonths;
    const extraAmount = Math.round(emi * 0.1);
    const withPrepay = generateAmortization(remainingPrincipal, rate, remainingMonths, extraAmount);
    const interestSaved = (() => {
      const withoutPrepay = generateAmortization(remainingPrincipal, rate, remainingMonths);
      return withoutPrepay.totalInterest - withPrepay.totalInterest;
    })();

    return {
      emi,
      progressPercent,
      principalPaid,
      interestPaid,
      extraAmount,
      monthsSaved: remainingMonths - withPrepay.actualTenure,
      interestSaved,
      remainingPrincipal,
    };
  }, [loan]);

  // ─── Card optimization ───
  const cardOptimization = useMemo(() => {
    if (cards.length === 0) return null;

    const utilization = analyzeCardUtilization(cards);
    const cardNames = cards.map((c) => c.name).filter((n) => CARD_DATABASE[n]);
    const activeDeals = getAllActiveDeals(cardNames);

    // Best card per category
    const categoryMap = {};
    activeDeals.forEach((deal) => {
      if (!categoryMap[deal.category]) {
        categoryMap[deal.category] = deal;
      }
    });

    // Upcoming due dates
    const upcoming = cards
      .filter((c) => c.dueDate && daysUntil(c.dueDate) !== null && daysUntil(c.dueDate) >= 0 && daysUntil(c.dueDate) <= 15)
      .sort((a, b) => daysUntil(a.dueDate) - daysUntil(b.dueDate));

    return { utilization, activeDeals, categoryMap, upcoming };
  }, [cards, expenses]);

  // ─── Goal Planner ───
  const goalResult = useMemo(() => {
    const amount = parseFloat(goalAmount);
    const years = parseFloat(goalYears);
    if (!amount || !years || amount <= 0 || years <= 0) return null;

    const annualReturn = 12;
    const r = annualReturn / 12 / 100;
    const n = years * 12;
    // Required monthly SIP: FV = P * [((1+r)^n - 1)/r] * (1+r)
    // P = FV / [((1+r)^n - 1)/r * (1+r)]
    const factor = ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
    const monthlySIP = Math.round(amount / factor);

    return { monthlySIP, totalInvested: monthlySIP * n, wealthGained: amount - monthlySIP * n };
  }, [goalAmount, goalYears]);

  // ─── Monthly summary ───
  const monthlySummary = useMemo(() => {
    const income = profile.monthlyIncome || 0;
    const thisMonthExp = getMonthlyExpenses();
    const lastMonthExp = getLastMonthExpenses();
    const savingsRate = income > 0 ? ((income - thisMonthExp) / income) * 100 : 0;
    const categories = getCategoryBreakdown();
    const maxCat = categories.length > 0 ? categories[0].amount : 1;
    return { income, thisMonthExp, lastMonthExp, savingsRate, categories, maxCat };
  }, [expenses, profile]);

  // ─── Score color ───
  const scoreColor =
    healthScore.score < 40 ? Colors.loss : healthScore.score <= 70 ? Colors.warning : Colors.profit;

  if (!hasData) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyIcon}>📊</Text>
        <Text style={styles.emptyTitle}>No Data Yet</Text>
        <Text style={styles.emptyText}>
          Add your financial data to get personalized insights
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* ─── 1. Financial Health Score ─── */}
      <View style={styles.heroCard}>
        <Text style={styles.heroLabel}>Financial Health Score</Text>
        <View style={styles.scoreRing}>
          <View style={[styles.ringOuter, { borderColor: scoreColor }]}>
            <View style={styles.ringInner}>
              <Text style={[styles.scoreNumber, { color: scoreColor }]}>
                {healthScore.score}
              </Text>
              <Text style={styles.scoreOutOf}>/ 100</Text>
            </View>
          </View>
        </View>
        <Text style={[styles.scoreLabel, { color: scoreColor }]}>
          {healthScore.score >= 70
            ? 'Excellent! Keep it up'
            : healthScore.score >= 40
            ? 'Good, but room to improve'
            : 'Needs attention'}
        </Text>
        <View style={styles.breakdownRow}>
          {[
            ['Diversify', healthScore.breakdown.diversification],
            ['Cards', healthScore.breakdown.cardUtilization],
            ['Loan', healthScore.breakdown.loanProgress],
            ['Emergency', healthScore.breakdown.emergencyFund],
            ['Investing', healthScore.breakdown.regularInvesting],
          ].map(([label, pts]) => (
            <View key={label} style={styles.breakdownItem}>
              <Text style={styles.breakdownPts}>{pts ?? 0}/20</Text>
              <Text style={styles.breakdownLabel}>{label}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* ─── 2. Actionable Insights ─── */}
      {allInsights.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>💡 Actionable Insights</Text>
          {allInsights.map((insight, idx) => (
            <View key={idx} style={styles.insightCard}>
              <View style={styles.insightHeader}>
                <Text style={styles.insightIcon}>
                  {INSIGHT_ICONS[insight.type] || '🔵'}
                </Text>
                <Text style={styles.insightTitle}>{insight.title}</Text>
              </View>
              <Text style={styles.insightMessage}>{insight.message}</Text>
              {insight.type === 'urgent' && (
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => Alert.alert('Action', insight.title)}
                >
                  <Text style={styles.actionBtnText}>Fix Now</Text>
                </TouchableOpacity>
              )}
              {insight.type === 'tip' && (
                <TouchableOpacity
                  style={[styles.actionBtn, { backgroundColor: Colors.primaryGlow }]}
                  onPress={() => Alert.alert('Tip', insight.message)}
                >
                  <Text style={[styles.actionBtnText, { color: Colors.primary }]}>
                    Learn More
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
        </View>
      )}

      {/* ─── 3. Monthly Summary ─── */}
      {(monthlySummary.income > 0 || monthlySummary.thisMonthExp > 0) && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📅 Monthly Summary</Text>
          <View style={styles.card}>
            <View style={styles.summaryRow}>
              <View style={styles.summaryCol}>
                <Text style={styles.summaryLabel}>Income</Text>
                <Text style={[styles.summaryValue, { color: Colors.profit }]}>
                  {formatCurrency(monthlySummary.income, true)}
                </Text>
              </View>
              <View style={styles.summaryCol}>
                <Text style={styles.summaryLabel}>Expenses</Text>
                <Text style={[styles.summaryValue, { color: Colors.loss }]}>
                  {formatCurrency(monthlySummary.thisMonthExp, true)}
                </Text>
              </View>
              <View style={styles.summaryCol}>
                <Text style={styles.summaryLabel}>Savings Rate</Text>
                <Text
                  style={[
                    styles.summaryValue,
                    {
                      color:
                        monthlySummary.savingsRate >= 20 ? Colors.profit : Colors.warning,
                    },
                  ]}
                >
                  {monthlySummary.savingsRate.toFixed(0)}%
                </Text>
              </View>
            </View>

            {monthlySummary.lastMonthExp > 0 && (
              <View style={styles.comparisonRow}>
                <Text style={styles.comparisonText}>
                  vs last month:{' '}
                  <Text
                    style={{
                      color:
                        monthlySummary.thisMonthExp <= monthlySummary.lastMonthExp
                          ? Colors.profit
                          : Colors.loss,
                    }}
                  >
                    {monthlySummary.thisMonthExp <= monthlySummary.lastMonthExp ? '↓' : '↑'}{' '}
                    {formatCurrency(
                      Math.abs(monthlySummary.thisMonthExp - monthlySummary.lastMonthExp),
                      true
                    )}
                  </Text>
                </Text>
              </View>
            )}

            {monthlySummary.categories.length > 0 && (
              <View style={styles.categoryBreakdown}>
                <Text style={styles.subSectionTitle}>Category Breakdown</Text>
                {monthlySummary.categories.slice(0, 6).map((cat) => (
                  <View key={cat.category} style={styles.barRow}>
                    <Text style={styles.barLabel}>
                      {cat.category.charAt(0).toUpperCase() + cat.category.slice(1)}
                    </Text>
                    <View style={styles.barTrack}>
                      <View
                        style={[
                          styles.barFill,
                          {
                            width: `${(cat.amount / monthlySummary.maxCat) * 100}%`,
                            backgroundColor:
                              Colors.category[cat.category] || Colors.primary,
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.barAmount}>
                      {formatCurrency(cat.amount, true)}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>
      )}

      {/* ─── 4. Investment Insights ─── */}
      {investmentInsights && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📈 Investment Insights</Text>
          <View style={styles.card}>
            <View style={styles.invRow}>
              <View style={styles.invCol}>
                <Text style={styles.invLabel}>🏆 Best Performer</Text>
                <Text style={styles.invName}>{investmentInsights.best.name}</Text>
                <Text style={[styles.invReturn, { color: Colors.profit }]}>
                  {formatPercent(investmentInsights.best.absReturn)}
                </Text>
              </View>
              <View style={styles.invCol}>
                <Text style={styles.invLabel}>⚠️ Worst Performer</Text>
                <Text style={styles.invName}>{investmentInsights.worst.name}</Text>
                <Text style={[styles.invReturn, { color: Colors.loss }]}>
                  {formatPercent(investmentInsights.worst.absReturn)}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <Text style={styles.subSectionTitle}>
              Recommended Allocation (Age 30s)
            </Text>
            <View style={styles.allocRow}>
              {[
                { label: 'Equity/MF', pct: '60%', color: Colors.category.mutualFund },
                { label: 'Debt/FD', pct: '20%', color: Colors.category.fd },
                { label: 'Gold', pct: '10%', color: Colors.category.gold },
                { label: 'Others', pct: '10%', color: Colors.category.pf },
              ].map((a) => (
                <View key={a.label} style={styles.allocItem}>
                  <View style={[styles.allocDot, { backgroundColor: a.color }]} />
                  <Text style={styles.allocLabel}>{a.label}</Text>
                  <Text style={styles.allocPct}>{a.pct}</Text>
                </View>
              ))}
            </View>

            {investmentInsights.monthlySIP > 0 && (
              <>
                <View style={styles.divider} />
                <Text style={styles.subSectionTitle}>SIP vs Lumpsum (10yr @ 12%)</Text>
                <View style={styles.summaryRow}>
                  <View style={styles.summaryCol}>
                    <Text style={styles.summaryLabel}>SIP</Text>
                    <Text style={styles.summaryValue}>
                      {formatCurrency(investmentInsights.sipFV, true)}
                    </Text>
                    <Text style={styles.summarySubtext}>
                      {formatCurrency(investmentInsights.monthlySIP)}/mo
                    </Text>
                  </View>
                  <View style={styles.summaryCol}>
                    <Text style={styles.summaryLabel}>Lumpsum</Text>
                    <Text style={styles.summaryValue}>
                      {formatCurrency(investmentInsights.lumpsumFV, true)}
                    </Text>
                    <Text style={styles.summarySubtext}>
                      {formatCurrency(investmentInsights.totalInvested, true)} today
                    </Text>
                  </View>
                </View>
              </>
            )}
          </View>
        </View>
      )}

      {/* ─── 5. Loan Optimization ─── */}
      {loanInsights && loan && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🏦 Loan Optimization</Text>
          <View style={styles.card}>
            <Text style={styles.loanProgress}>
              You've paid{' '}
              <Text style={{ color: Colors.primary, fontWeight: '700' }}>
                {loanInsights.progressPercent}%
              </Text>{' '}
              of your loan
            </Text>

            <View style={styles.loanBarTrack}>
              <View
                style={[
                  styles.loanBarFill,
                  { width: `${Math.min(100, parseFloat(loanInsights.progressPercent))}%` },
                ]}
              />
            </View>

            <View style={styles.summaryRow}>
              <View style={styles.summaryCol}>
                <Text style={styles.summaryLabel}>Principal Paid</Text>
                <Text style={[styles.summaryValue, { color: Colors.profit }]}>
                  {formatCurrency(loanInsights.principalPaid, true)}
                </Text>
              </View>
              <View style={styles.summaryCol}>
                <Text style={styles.summaryLabel}>Interest Paid</Text>
                <Text style={[styles.summaryValue, { color: Colors.loss }]}>
                  {formatCurrency(loanInsights.interestPaid, true)}
                </Text>
              </View>
              <View style={styles.summaryCol}>
                <Text style={styles.summaryLabel}>Ratio</Text>
                <Text style={styles.summaryValue}>
                  {loanInsights.interestPaid > 0
                    ? `1:${(loanInsights.interestPaid / Math.max(1, loanInsights.principalPaid)).toFixed(1)}`
                    : '---'}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <Text style={styles.subSectionTitle}>💡 Prepayment Suggestion</Text>
            <Text style={styles.loanTip}>
              Add just{' '}
              <Text style={{ color: Colors.accent, fontWeight: '700' }}>
                {formatCurrency(loanInsights.extraAmount)}
              </Text>{' '}
              extra per month (10% of EMI) to save{' '}
              <Text style={{ color: Colors.profit, fontWeight: '700' }}>
                {loanInsights.monthsSaved} months
              </Text>{' '}
              and{' '}
              <Text style={{ color: Colors.profit, fontWeight: '700' }}>
                {formatCurrency(loanInsights.interestSaved, true)}
              </Text>{' '}
              in interest!
            </Text>

            <View style={styles.divider} />

            <Text style={styles.subSectionTitle}>🧾 Tax Benefits</Text>
            <Text style={styles.taxTip}>
              • Section 24: Deduction up to ₹2L/yr on home loan interest{'\n'}
              • Section 80C: Deduction up to ₹1.5L/yr on principal repayment{'\n'}
              • Section 80EEA: Additional ₹1.5L for first-time homebuyers
            </Text>
          </View>
        </View>
      )}

      {/* ─── 6. Card Optimization ─── */}
      {cardOptimization && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>💳 Card Optimization</Text>

          {/* Best card per category */}
          {Object.keys(cardOptimization.categoryMap).length > 0 && (
            <View style={styles.card}>
              <Text style={styles.subSectionTitle}>Best Card by Category</Text>
              {Object.entries(cardOptimization.categoryMap).map(([cat, deal]) => (
                <View key={cat} style={styles.cardRecRow}>
                  <Text style={styles.cardRecCat}>
                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardRecName}>{deal.cardName}</Text>
                    <Text style={styles.cardRecOffer}>{deal.offer}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Upcoming due dates */}
          {cardOptimization.upcoming.length > 0 && (
            <View style={[styles.card, { marginTop: Spacing.md }]}>
              <Text style={styles.subSectionTitle}>⏰ Upcoming Due Dates</Text>
              {cardOptimization.upcoming.map((c) => {
                const days = daysUntil(c.dueDate);
                return (
                  <View key={c.id} style={styles.dueRow}>
                    <Text style={styles.dueName}>{c.name}</Text>
                    <Text
                      style={[
                        styles.dueDays,
                        { color: days <= 3 ? Colors.loss : Colors.warning },
                      ]}
                    >
                      {days === 0 ? 'Due Today!' : `${days} day${days > 1 ? 's' : ''} left`}
                    </Text>
                    <Text style={styles.dueAmount}>
                      {formatCurrency(c.currentSpend)}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}

          {/* Utilization tips */}
          <View style={[styles.card, { marginTop: Spacing.md }]}>
            <Text style={styles.subSectionTitle}>Utilization Tips</Text>
            {cardOptimization.utilization.map((c) => (
              <View key={c.id || c.name} style={styles.utilRow}>
                <View style={styles.utilHeader}>
                  <Text style={styles.utilName}>{c.name}</Text>
                  <Text
                    style={[
                      styles.utilPct,
                      {
                        color:
                          c.status === 'good'
                            ? Colors.profit
                            : c.status === 'warning'
                            ? Colors.warning
                            : Colors.loss,
                      },
                    ]}
                  >
                    {c.utilization.toFixed(0)}%
                  </Text>
                </View>
                <Text style={styles.utilTip}>{c.tip}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* ─── 7. Goal Planner ─── */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🎯 Goal Planner</Text>
        <View style={styles.card}>
          <Text style={styles.goalPrompt}>How much do you need and when?</Text>

          <View style={styles.goalInputRow}>
            <View style={styles.goalInputWrap}>
              <Text style={styles.goalInputLabel}>Target Amount (₹)</Text>
              <TextInput
                style={styles.goalInput}
                placeholder="e.g. 1000000"
                placeholderTextColor={Colors.textMuted}
                keyboardType="numeric"
                value={goalAmount}
                onChangeText={setGoalAmount}
              />
            </View>
            <View style={styles.goalInputWrap}>
              <Text style={styles.goalInputLabel}>In Years</Text>
              <TextInput
                style={styles.goalInput}
                placeholder="e.g. 5"
                placeholderTextColor={Colors.textMuted}
                keyboardType="numeric"
                value={goalYears}
                onChangeText={setGoalYears}
              />
            </View>
          </View>

          {goalResult && (
            <View style={styles.goalResult}>
              <Text style={styles.goalResultText}>
                Start investing{' '}
                <Text style={{ color: Colors.primary, fontWeight: '700', fontSize: FontSize.xl }}>
                  {formatCurrency(goalResult.monthlySIP)}
                </Text>
                /month to reach your goal
              </Text>
              <Text style={styles.goalSubtext}>
                Total investment: {formatCurrency(goalResult.totalInvested, true)} | Wealth
                gained: {formatCurrency(goalResult.wealthGained, true)}
              </Text>
              <Text style={styles.goalDisclaimer}>
                *Assuming 12% annual returns (equity MF average)
              </Text>
            </View>
          )}
        </View>
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: Spacing.lg },

  // Empty state
  emptyContainer: {
    flex: 1,
    backgroundColor: Colors.bg,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xxxl,
  },
  emptyIcon: { fontSize: 64, marginBottom: Spacing.lg },
  emptyTitle: {
    fontSize: FontSize.xxl,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  emptyText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },

  // Hero
  heroCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xxl,
    alignItems: 'center',
    marginBottom: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.card,
  },
  heroLabel: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: Spacing.lg,
  },
  scoreRing: { marginBottom: Spacing.md },
  ringOuter: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ringInner: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.bgCard,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scoreNumber: { fontSize: 48, fontWeight: '800' },
  scoreOutOf: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: -4 },
  scoreLabel: { fontSize: FontSize.md, fontWeight: '600', marginBottom: Spacing.lg },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
  },
  breakdownItem: { alignItems: 'center' },
  breakdownPts: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.textPrimary },
  breakdownLabel: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },

  // Sections
  section: { marginBottom: Spacing.xl },
  sectionTitle: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
  },
  subSectionTitle: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
  },

  // Card
  card: {
    backgroundColor: Colors.bgCard,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.card,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.md,
  },

  // Insights
  insightCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  insightHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.xs },
  insightIcon: { fontSize: 16, marginRight: Spacing.sm },
  insightTitle: { fontSize: FontSize.md, fontWeight: '700', color: Colors.textPrimary, flex: 1 },
  insightMessage: { fontSize: FontSize.sm, color: Colors.textSecondary, lineHeight: 20 },
  actionBtn: {
    marginTop: Spacing.sm,
    backgroundColor: 'rgba(255, 71, 87, 0.15)',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.sm,
    alignSelf: 'flex-start',
  },
  actionBtnText: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.loss },

  // Monthly summary
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  summaryCol: { flex: 1, alignItems: 'center' },
  summaryLabel: { fontSize: FontSize.xs, color: Colors.textMuted, marginBottom: 2 },
  summaryValue: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.textPrimary },
  summarySubtext: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  comparisonRow: { marginTop: Spacing.sm, alignItems: 'center' },
  comparisonText: { fontSize: FontSize.sm, color: Colors.textSecondary },

  // Category bars
  categoryBreakdown: { marginTop: Spacing.md },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  barLabel: {
    width: 90,
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  barTrack: {
    flex: 1,
    height: 8,
    backgroundColor: Colors.bgElevated,
    borderRadius: 4,
    marginHorizontal: Spacing.sm,
    overflow: 'hidden',
  },
  barFill: { height: 8, borderRadius: 4 },
  barAmount: { width: 60, fontSize: FontSize.xs, color: Colors.textMuted, textAlign: 'right' },

  // Investment
  invRow: { flexDirection: 'row', marginBottom: Spacing.sm },
  invCol: { flex: 1, alignItems: 'center' },
  invLabel: { fontSize: FontSize.xs, color: Colors.textMuted, marginBottom: 4 },
  invName: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  invReturn: { fontSize: FontSize.lg, fontWeight: '700', marginTop: 2 },

  // Allocation
  allocRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  allocItem: { flexDirection: 'row', alignItems: 'center', marginRight: Spacing.md },
  allocDot: { width: 10, height: 10, borderRadius: 5, marginRight: 6 },
  allocLabel: { fontSize: FontSize.xs, color: Colors.textSecondary, marginRight: 4 },
  allocPct: { fontSize: FontSize.xs, fontWeight: '700', color: Colors.textPrimary },

  // Loan
  loanProgress: {
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  loanBarTrack: {
    height: 10,
    backgroundColor: Colors.bgElevated,
    borderRadius: 5,
    marginBottom: Spacing.md,
    overflow: 'hidden',
  },
  loanBarFill: { height: 10, backgroundColor: Colors.primary, borderRadius: 5 },
  loanTip: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    lineHeight: 22,
  },
  taxTip: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    lineHeight: 22,
  },

  // Card optimization
  cardRecRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  cardRecCat: {
    width: 80,
    fontSize: FontSize.xs,
    fontWeight: '600',
    color: Colors.accent,
    textTransform: 'capitalize',
  },
  cardRecName: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.textPrimary },
  cardRecOffer: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  dueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  dueName: { flex: 1, fontSize: FontSize.sm, color: Colors.textPrimary, fontWeight: '600' },
  dueDays: { fontSize: FontSize.sm, fontWeight: '700', marginHorizontal: Spacing.sm },
  dueAmount: { fontSize: FontSize.sm, color: Colors.textSecondary },
  utilRow: { marginBottom: Spacing.md },
  utilHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  utilName: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.textPrimary },
  utilPct: { fontSize: FontSize.sm, fontWeight: '700' },
  utilTip: { fontSize: FontSize.xs, color: Colors.textMuted, lineHeight: 18 },

  // Goal planner
  goalPrompt: {
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    fontWeight: '600',
    marginBottom: Spacing.md,
  },
  goalInputRow: { flexDirection: 'row', gap: Spacing.md },
  goalInputWrap: { flex: 1 },
  goalInputLabel: { fontSize: FontSize.xs, color: Colors.textMuted, marginBottom: 4 },
  goalInput: {
    backgroundColor: Colors.bgInput,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    color: Colors.textPrimary,
    fontSize: FontSize.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  goalResult: {
    marginTop: Spacing.lg,
    backgroundColor: Colors.primaryGlow,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
  },
  goalResultText: {
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    lineHeight: 26,
    textAlign: 'center',
  },
  goalSubtext: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: Spacing.sm,
  },
  goalDisclaimer: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: Spacing.xs,
    fontStyle: 'italic',
  },
});

export default InsightsScreen;
