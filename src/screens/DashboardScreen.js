import React, { useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { formatCurrency, formatPercent, formatShortDate } from '../utils/formatters';
import { generateInsights, calculateEMI, generateAmortization } from '../utils/calculations';
import { Colors, Spacing, BorderRadius, FontSize, Shadow } from '../theme/colors';

const getGreeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
};

const INSIGHT_COLORS = {
  warning: Colors.warning,
  tip: Colors.profit,
  urgent: Colors.loss,
  info: Colors.info,
};

const INSIGHT_EMOJI = {
  warning: '⚠️',
  tip: '💡',
  urgent: '🚨',
  info: 'ℹ️',
};

const CATEGORY_EMOJI = {
  food: '🍔',
  shopping: '🛍️',
  travel: '✈️',
  bills: '📄',
  entertainment: '🎬',
  health: '💊',
  other: '📌',
};

export default function DashboardScreen({ navigation }) {
  const { state } = useApp();
  const { investments, cards, expenses, loan, profile } = state;

  const hasData =
    investments.length > 0 ||
    cards.length > 0 ||
    expenses.length > 0 ||
    loan !== null;

  // Computed values
  const stats = useMemo(() => {
    const totalInvested = investments.reduce((s, i) => s + (i.invested || 0), 0);
    const totalCurrent = investments.reduce((s, i) => s + (i.currentValue || 0), 0);
    const returnPct = totalInvested > 0
      ? ((totalCurrent - totalInvested) / totalInvested) * 100
      : 0;

    const monthlyExpenses = expenses
      .filter((e) => {
        const d = new Date(e.date);
        const now = new Date();
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      })
      .reduce((s, e) => s + (e.amount || 0), 0);

    const loanOutstanding = loan
      ? (() => {
          const paid = loan.emiPaid || 0;
          const remaining = (loan.tenure || 0) - paid;
          if (remaining <= 0) return 0;
          const amort = generateAmortization(loan.principal, loan.rate, loan.tenure);
          const entry = amort.schedule[paid - 1];
          return entry ? entry.balance : loan.principal;
        })()
      : 0;

    const loanProgress = loan
      ? ((loan.emiPaid || 0) / (loan.tenure || 1)) * 100
      : 0;

    const netWorth = totalCurrent - loanOutstanding;

    // Last month net worth approximation (use invested as proxy for simplicity)
    const lastMonthExpenses = expenses
      .filter((e) => {
        const d = new Date(e.date);
        const now = new Date();
        const lastMonth = now.getMonth() === 0 ? 11 : now.getMonth() - 1;
        const lastYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
        return d.getMonth() === lastMonth && d.getFullYear() === lastYear;
      })
      .reduce((s, e) => s + (e.amount || 0), 0);

    const monthlyChange = lastMonthExpenses > 0
      ? monthlyExpenses - lastMonthExpenses
      : 0;

    // Credit score estimate from utilization
    const totalLimit = cards.reduce((s, c) => s + (c.creditLimit || 0), 0);
    const totalSpend = cards.reduce((s, c) => s + (c.currentSpend || 0), 0);
    const utilization = totalLimit > 0 ? (totalSpend / totalLimit) * 100 : 0;
    // Simple heuristic: 750 base, subtract for high utilization
    const creditScore = totalLimit > 0
      ? Math.round(Math.max(300, Math.min(900, 800 - utilization * 2)))
      : null;

    // Asset allocation segments
    const allocation = [];
    const typeMap = {};
    investments.forEach((inv) => {
      const t = inv.type || 'other';
      typeMap[t] = (typeMap[t] || 0) + (inv.currentValue || 0);
    });
    const allocTotal = Object.values(typeMap).reduce((a, b) => a + b, 0) || 1;
    Object.entries(typeMap).forEach(([type, value]) => {
      allocation.push({
        type,
        pct: (value / allocTotal) * 100,
        color: Colors.category[type] || Colors.category.other,
      });
    });

    return {
      totalInvested,
      totalCurrent,
      returnPct,
      monthlyExpenses,
      loanOutstanding,
      loanProgress,
      netWorth,
      monthlyChange,
      creditScore,
      allocation,
    };
  }, [investments, cards, expenses, loan]);

  const insights = useMemo(
    () => generateInsights({ investments, cards, expenses, loan }),
    [investments, cards, expenses, loan]
  );

  const recentExpenses = useMemo(
    () => [...expenses].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5),
    [expenses]
  );

  // --- Empty State ---
  if (!hasData) {
    return (
      <View style={styles.container}>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>📊</Text>
          <Text style={styles.emptyTitle}>Welcome to FinPulse</Text>
          <Text style={styles.emptySubtitle}>
            Start by adding your investments, credit cards, or loan details to see your financial dashboard come alive.
          </Text>
          <View style={styles.emptyActions}>
            <TouchableOpacity
              style={styles.emptyBtn}
              onPress={() => navigation.navigate('Investments')}
            >
              <Text style={styles.emptyBtnText}>📈 Add Investment</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.emptyBtn}
              onPress={() => navigation.navigate('Expenses')}
            >
              <Text style={styles.emptyBtnText}>💳 Add Expense</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  // --- Main Dashboard ---
  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>{getGreeting()},</Text>
            <Text style={styles.userName}>{profile.name || 'there'}</Text>
          </View>
          <View style={styles.brandBadge}>
            <Text style={styles.brandText}>FinPulse</Text>
          </View>
        </View>

        {/* Net Worth Card */}
        <View style={[styles.card, styles.heroCard]}>
          <Text style={styles.heroLabel}>Net Worth</Text>
          <Text style={styles.heroValue}>
            {formatCurrency(stats.netWorth, true)}
          </Text>
          {stats.monthlyChange !== 0 && (
            <View style={styles.changeRow}>
              <Text
                style={[
                  styles.changeText,
                  { color: stats.monthlyChange <= 0 ? Colors.profit : Colors.loss },
                ]}
              >
                {stats.monthlyChange <= 0 ? '▼' : '▲'}{' '}
                {formatCurrency(Math.abs(stats.monthlyChange), true)} vs last month expenses
              </Text>
            </View>
          )}
          {stats.allocation.length > 0 && (
            <View style={styles.allocationBar}>
              {stats.allocation.map((seg) => (
                <View
                  key={seg.type}
                  style={[
                    styles.allocationSeg,
                    { flex: seg.pct, backgroundColor: seg.color },
                  ]}
                />
              ))}
            </View>
          )}
          {stats.allocation.length > 0 && (
            <View style={styles.allocationLegend}>
              {stats.allocation.map((seg) => (
                <View key={seg.type} style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: seg.color }]} />
                  <Text style={styles.legendText}>
                    {seg.type} {seg.pct.toFixed(0)}%
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Quick Stats 2x2 */}
        <View style={styles.statsGrid}>
          <TouchableOpacity
            style={styles.statCard}
            onPress={() => navigation.navigate('Investments')}
            activeOpacity={0.7}
          >
            <Text style={styles.statEmoji}>📈</Text>
            <Text style={styles.statLabel}>Investments</Text>
            <Text style={styles.statValue}>
              {formatCurrency(stats.totalCurrent, true)}
            </Text>
            <Text
              style={[
                styles.statSub,
                { color: stats.returnPct >= 0 ? Colors.profit : Colors.loss },
              ]}
            >
              {formatPercent(stats.returnPct)}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.statCard}
            onPress={() => navigation.navigate('Expenses')}
            activeOpacity={0.7}
          >
            <Text style={styles.statEmoji}>💳</Text>
            <Text style={styles.statLabel}>Monthly Expenses</Text>
            <Text style={styles.statValue}>
              {formatCurrency(stats.monthlyExpenses, true)}
            </Text>
            <Text style={styles.statSub}>This month</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.statCard}
            onPress={() => navigation.navigate('Loan')}
            activeOpacity={0.7}
          >
            <Text style={styles.statEmoji}>🏠</Text>
            <Text style={styles.statLabel}>Loan Outstanding</Text>
            <Text style={styles.statValue}>
              {formatCurrency(stats.loanOutstanding, true)}
            </Text>
            {loan && (
              <>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${Math.min(stats.loanProgress, 100)}%` },
                    ]}
                  />
                </View>
                <Text style={styles.statSub}>
                  {stats.loanProgress.toFixed(0)}% paid
                </Text>
              </>
            )}
          </TouchableOpacity>

          <View style={styles.statCard}>
            <Text style={styles.statEmoji}>🏆</Text>
            <Text style={styles.statLabel}>Credit Score</Text>
            <Text
              style={[
                styles.statValue,
                {
                  color: stats.creditScore
                    ? stats.creditScore >= 700
                      ? Colors.profit
                      : stats.creditScore >= 500
                      ? Colors.warning
                      : Colors.loss
                    : Colors.textMuted,
                },
              ]}
            >
              {stats.creditScore ?? '---'}
            </Text>
            <Text style={styles.statSub}>
              {stats.creditScore ? 'Estimated' : 'Add cards'}
            </Text>
          </View>
        </View>

        {/* Smart Insights */}
        {insights.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>💡 Smart Insights</Text>
            {insights.slice(0, 3).map((insight, idx) => (
              <View
                key={idx}
                style={[
                  styles.insightCard,
                  { borderLeftColor: INSIGHT_COLORS[insight.type] || Colors.info },
                ]}
              >
                <View style={styles.insightHeader}>
                  <Text style={styles.insightIcon}>
                    {INSIGHT_EMOJI[insight.type] || '💡'}
                  </Text>
                  <Text
                    style={[
                      styles.insightTitle,
                      { color: INSIGHT_COLORS[insight.type] || Colors.info },
                    ]}
                  >
                    {insight.title}
                  </Text>
                </View>
                <Text style={styles.insightMessage}>{insight.message}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Recent Transactions */}
        {recentExpenses.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionRow}>
              <Text style={styles.sectionTitle}>Recent Transactions</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Expenses')}>
                <Text style={styles.seeAll}>See All</Text>
              </TouchableOpacity>
            </View>
            {recentExpenses.map((exp) => (
              <View key={exp.id} style={styles.txnRow}>
                <Text style={styles.txnEmoji}>
                  {CATEGORY_EMOJI[exp.category] || '📌'}
                </Text>
                <View style={styles.txnInfo}>
                  <Text style={styles.txnName} numberOfLines={1}>
                    {exp.merchant || exp.note || exp.category || 'Expense'}
                  </Text>
                  <Text style={styles.txnDate}>{formatShortDate(exp.date)}</Text>
                </View>
                <Text style={styles.txnAmount}>
                  -{formatCurrency(exp.amount, true)}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={styles.actionPill}
            onPress={() => navigation.navigate('Investments')}
          >
            <Text style={styles.actionPillText}>+ Investment</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionPill}
            onPress={() => navigation.navigate('Expenses')}
          >
            <Text style={styles.actionPillText}>+ Expense</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionPill, styles.actionPillAlt]}
            onPress={() => navigation.navigate('LoanCalc')}
          >
            <Text style={[styles.actionPillText, styles.actionPillTextAlt]}>
              Loan Calc
            </Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: Spacing.xxxl }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xxxl + Spacing.xl,
    paddingBottom: Spacing.xxxl,
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xxl,
  },
  greeting: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  userName: {
    fontSize: FontSize.xxl,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 2,
  },
  brandBadge: {
    backgroundColor: Colors.primaryGlow,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  brandText: {
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: Colors.primary,
    letterSpacing: 1,
  },

  // Hero Card
  card: {
    backgroundColor: Colors.bgCard,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    ...Shadow.card,
  },
  heroCard: {
    borderWidth: 1,
    borderColor: Colors.borderAccent,
    marginBottom: Spacing.xl,
  },
  heroLabel: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: Spacing.xs,
  },
  heroValue: {
    fontSize: FontSize.hero,
    fontWeight: '800',
    color: Colors.primary,
    marginBottom: Spacing.sm,
  },
  changeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  changeText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
  },
  allocationBar: {
    flexDirection: 'row',
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    marginTop: Spacing.sm,
    gap: 2,
  },
  allocationSeg: {
    borderRadius: 3,
    minWidth: 4,
  },
  allocationLegend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: Spacing.sm,
    gap: Spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: Spacing.xs,
  },
  legendText: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    textTransform: 'capitalize',
  },

  // Stats Grid
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  statCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    width: '48%',
    flexGrow: 1,
    ...Shadow.card,
  },
  statEmoji: {
    fontSize: 22,
    marginBottom: Spacing.sm,
  },
  statLabel: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: Spacing.xs,
  },
  statValue: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  statSub: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  progressTrack: {
    height: 4,
    backgroundColor: Colors.bgElevated,
    borderRadius: 2,
    marginTop: Spacing.sm,
    overflow: 'hidden',
  },
  progressFill: {
    height: 4,
    backgroundColor: Colors.primary,
    borderRadius: 2,
  },

  // Section
  section: {
    marginBottom: Spacing.xl,
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
  },
  seeAll: {
    fontSize: FontSize.sm,
    color: Colors.primary,
    fontWeight: '600',
    marginBottom: Spacing.md,
  },

  // Insights
  insightCard: {
    backgroundColor: Colors.bgCardAlt,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderLeftWidth: 3,
  },
  insightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  insightIcon: {
    fontSize: 14,
    marginRight: Spacing.sm,
  },
  insightTitle: {
    fontSize: FontSize.md,
    fontWeight: '700',
  },
  insightMessage: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    lineHeight: 18,
    paddingLeft: 22,
  },

  // Transactions
  txnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bgCard,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  txnEmoji: {
    fontSize: 20,
    marginRight: Spacing.md,
  },
  txnInfo: {
    flex: 1,
  },
  txnName: {
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    fontWeight: '500',
  },
  txnDate: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    marginTop: 2,
  },
  txnAmount: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.loss,
  },

  // Quick Actions
  quickActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  actionPill: {
    flex: 1,
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
  },
  actionPillText: {
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: Colors.textInverse,
  },
  actionPillAlt: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  actionPillTextAlt: {
    color: Colors.primary,
  },

  // Empty state
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xxxl,
  },
  emptyEmoji: {
    fontSize: 56,
    marginBottom: Spacing.xl,
  },
  emptyTitle: {
    fontSize: FontSize.xxl,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  emptySubtitle: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: Spacing.xxl,
  },
  emptyActions: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  emptyBtn: {
    backgroundColor: Colors.bgCard,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  emptyBtnText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
});
