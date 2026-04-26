import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Colors, Spacing, BorderRadius, FontSize, Shadow } from '../theme/colors';
import { useApp } from '../context/AppContext';
import { INVESTMENT_TYPES } from '../data/cardDeals';
import { formatCurrency, formatPercent, formatDate } from '../utils/formatters';
import {
  calculateFDMaturity,
  calculateFutureValue,
  calculateReturns,
} from '../utils/calculations';

const TYPE_ICONS = {
  mutualFund: '📊',
  fd: '🔒',
  pf: '🛡️',
  lic: '❤️',
  stocks: '📈',
  gold: '🥇',
  realEstate: '🏠',
  crypto: '⚡',
};

const TYPE_COLORS = {
  mutualFund: Colors.category.mutualFund,
  fd: Colors.category.fd,
  pf: Colors.category.pf,
  lic: Colors.category.lic,
  stocks: Colors.category.stocks,
  gold: Colors.category.gold,
  realEstate: Colors.category.realEstate,
  crypto: Colors.category.crypto,
};

const FORM_FIELDS = {
  mutualFund: ['name', 'invested', 'currentValue', 'sipAmount', 'startDate'],
  stocks: ['name', 'invested', 'currentValue', 'sipAmount', 'startDate'],
  fd: ['name', 'principal', 'interestRate', 'tenure', 'startDate'],
  pf: ['monthlyContribution', 'employerMatchPct', 'currentBalance', 'interestRate'],
  lic: ['name', 'annualPremium', 'sumAssured', 'policyTerm', 'paidTill'],
  gold: ['quantityGrams', 'buyPricePerGram', 'currentPricePerGram'],
  realEstate: ['name', 'invested', 'currentValue', 'startDate'],
  crypto: ['name', 'invested', 'currentValue', 'startDate'],
};

const FIELD_LABELS = {
  name: 'Name',
  invested: 'Invested Amount',
  currentValue: 'Current Value',
  sipAmount: 'Monthly SIP (optional)',
  startDate: 'Start Date (YYYY-MM-DD)',
  principal: 'Principal Amount',
  interestRate: 'Interest Rate (%)',
  tenure: 'Tenure (years)',
  monthlyContribution: 'Monthly Contribution',
  employerMatchPct: 'Employer Match (%)',
  currentBalance: 'Current Balance',
  annualPremium: 'Annual Premium',
  sumAssured: 'Sum Assured',
  policyTerm: 'Policy Term (years)',
  paidTill: 'Paid Till (YYYY-MM-DD)',
  quantityGrams: 'Quantity (grams)',
  buyPricePerGram: 'Buy Price / gram',
  currentPricePerGram: 'Current Price / gram',
};

const getInvestedAndCurrent = (inv) => {
  switch (inv.type) {
    case 'fd': {
      const invested = Number(inv.principal) || 0;
      const current = calculateFDMaturity(
        invested,
        Number(inv.interestRate) || 0,
        Number(inv.tenure) || 0
      );
      return { invested, current };
    }
    case 'pf': {
      const balance = Number(inv.currentBalance) || 0;
      const monthly = Number(inv.monthlyContribution) || 0;
      const matchPct = Number(inv.employerMatchPct) || 0;
      const totalMonthly = monthly * (1 + matchPct / 100);
      // rough invested = balance minus interest earned (approximate as balance * 0.85)
      const invested = balance;
      const rate = Number(inv.interestRate) || 8.1;
      const projectedYear = calculateFutureValue(totalMonthly, rate, 1, balance);
      return { invested: balance, current: projectedYear };
    }
    case 'lic': {
      const premium = Number(inv.annualPremium) || 0;
      const term = Number(inv.policyTerm) || 0;
      const paidYears = inv.paidTill
        ? Math.max(0, new Date(inv.paidTill).getFullYear() - new Date(inv.startDate || Date.now()).getFullYear() + 1)
        : 0;
      const invested = premium * (paidYears || 1);
      const current = Number(inv.sumAssured) || invested;
      return { invested, current };
    }
    case 'gold': {
      const qty = Number(inv.quantityGrams) || 0;
      const buyPrice = Number(inv.buyPricePerGram) || 0;
      const curPrice = Number(inv.currentPricePerGram) || 0;
      return { invested: qty * buyPrice, current: qty * curPrice };
    }
    default:
      return {
        invested: Number(inv.invested) || 0,
        current: Number(inv.currentValue) || 0,
      };
  }
};

export default function InvestmentsScreen() {
  const { state, dispatch } = useApp();
  const [filter, setFilter] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [formType, setFormType] = useState('mutualFund');
  const [formData, setFormData] = useState({});

  const investments = state.investments || [];

  const filtered = useMemo(() => {
    if (filter === 'All') return investments;
    const typeObj = INVESTMENT_TYPES.find((t) => t.shortLabel === filter);
    return typeObj ? investments.filter((i) => i.type === typeObj.key) : investments;
  }, [investments, filter]);

  const portfolio = useMemo(() => {
    let totalInvested = 0;
    let totalCurrent = 0;
    const allocationMap = {};

    investments.forEach((inv) => {
      const { invested, current } = getInvestedAndCurrent(inv);
      totalInvested += invested;
      totalCurrent += current;
      allocationMap[inv.type] = (allocationMap[inv.type] || 0) + invested;
    });

    const years = investments.length > 0 ? Math.max(1, investments.reduce((max, inv) => {
      if (inv.startDate) {
        const y = (Date.now() - new Date(inv.startDate).getTime()) / (365.25 * 24 * 3600 * 1000);
        return Math.max(max, y);
      }
      return max;
    }, 1)) : 1;

    const returns = totalInvested > 0
      ? calculateReturns(totalInvested, totalCurrent, years)
      : { absoluteReturn: 0, cagr: 0 };

    return { totalInvested, totalCurrent, returns, allocationMap };
  }, [investments]);

  // Growth projections from SIPs
  const projections = useMemo(() => {
    const totalMonthlySIP = investments.reduce((sum, inv) => {
      return sum + (Number(inv.sipAmount) || Number(inv.monthlyContribution) || 0);
    }, 0);
    if (totalMonthlySIP === 0) return null;
    const rate = 12; // assumed annual return
    return {
      sip: totalMonthlySIP,
      y10: calculateFutureValue(totalMonthlySIP, rate, 10, portfolio.totalCurrent),
      y20: calculateFutureValue(totalMonthlySIP, rate, 20, portfolio.totalCurrent),
      y30: calculateFutureValue(totalMonthlySIP, rate, 30, portfolio.totalCurrent),
    };
  }, [investments, portfolio.totalCurrent]);

  const handleAdd = () => {
    const typeInfo = INVESTMENT_TYPES.find((t) => t.key === formType);
    const payload = {
      id: Date.now().toString(),
      type: formType,
      ...formData,
    };

    // Auto-calculate for FD
    if (formType === 'fd') {
      const p = Number(formData.principal) || 0;
      const r = Number(formData.interestRate) || 0;
      const t = Number(formData.tenure) || 0;
      payload.maturityAmount = calculateFDMaturity(p, r, t);
      if (formData.startDate) {
        const start = new Date(formData.startDate);
        start.setFullYear(start.getFullYear() + t);
        payload.maturityDate = start.toISOString().split('T')[0];
      }
    }

    dispatch({ type: 'ADD_INVESTMENT', payload });
    setShowModal(false);
    setFormData({});
  };

  const handleDelete = (id) => {
    Alert.alert('Delete Investment', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => dispatch({ type: 'DELETE_INVESTMENT', payload: id }) },
    ]);
  };

  const openAddModal = () => {
    setFormType('mutualFund');
    setFormData({});
    setShowModal(true);
  };

  const typeLabel = (key) => INVESTMENT_TYPES.find((t) => t.key === key)?.shortLabel || key;

  const renderAllocationBar = () => {
    const total = portfolio.totalInvested;
    if (total === 0) return null;
    const entries = Object.entries(portfolio.allocationMap).filter(([, v]) => v > 0);
    return (
      <View style={styles.allocBar}>
        {entries.map(([type, amount]) => (
          <View
            key={type}
            style={[
              styles.allocSegment,
              {
                flex: amount / total,
                backgroundColor: TYPE_COLORS[type] || Colors.textMuted,
              },
            ]}
          />
        ))}
      </View>
    );
  };

  const renderAllocationLegend = () => {
    const total = portfolio.totalInvested;
    if (total === 0) return null;
    const entries = Object.entries(portfolio.allocationMap).filter(([, v]) => v > 0);
    return (
      <View style={styles.legendRow}>
        {entries.map(([type, amount]) => (
          <View key={type} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: TYPE_COLORS[type] }]} />
            <Text style={styles.legendText}>
              {typeLabel(type)} {((amount / total) * 100).toFixed(0)}%
            </Text>
          </View>
        ))}
      </View>
    );
  };

  const renderInvestmentCard = (inv) => {
    const { invested, current } = getInvestedAndCurrent(inv);
    const returnPct = invested > 0 ? ((current - invested) / invested) * 100 : 0;
    const isProfit = returnPct >= 0;
    const color = TYPE_COLORS[inv.type] || Colors.textMuted;
    const tInfo = INVESTMENT_TYPES.find((t) => t.key === inv.type);

    return (
      <View key={inv.id} style={styles.invCard}>
        <View style={styles.invCardHeader}>
          <View style={[styles.typeBadge, { backgroundColor: color + '22' }]}>
            <Text style={styles.typeBadgeIcon}>{TYPE_ICONS[inv.type] || '💰'}</Text>
            <Text style={[styles.typeBadgeText, { color }]}>{tInfo?.shortLabel || inv.type}</Text>
          </View>
          <TouchableOpacity onPress={() => handleDelete(inv.id)} style={styles.deleteBtn}>
            <Text style={styles.deleteBtnText}>✕</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.invName} numberOfLines={1}>
          {inv.name || inv.type}
        </Text>

        <View style={styles.invRow}>
          <View style={styles.invCol}>
            <Text style={styles.invLabel}>Invested</Text>
            <Text style={styles.invValue}>{formatCurrency(invested, true)}</Text>
          </View>
          <View style={styles.invCol}>
            <Text style={styles.invLabel}>Current</Text>
            <Text style={styles.invValue}>{formatCurrency(current, true)}</Text>
          </View>
          <View style={[styles.invCol, { alignItems: 'flex-end' }]}>
            <Text style={styles.invLabel}>Return</Text>
            <Text style={[styles.invReturn, { color: isProfit ? Colors.profit : Colors.loss }]}>
              {formatPercent(returnPct)}
            </Text>
          </View>
        </View>

        {/* Type-specific details */}
        {inv.sipAmount && Number(inv.sipAmount) > 0 && (
          <Text style={styles.invExtra}>SIP: {formatCurrency(inv.sipAmount)}/mo</Text>
        )}
        {inv.type === 'fd' && inv.maturityDate && (
          <Text style={styles.invExtra}>
            Maturity: {formatDate(inv.maturityDate)} · {formatCurrency(inv.maturityAmount, true)}
          </Text>
        )}
        {inv.type === 'pf' && (
          <Text style={styles.invExtra}>
            Employee: {formatCurrency(inv.monthlyContribution)}/mo
            {inv.employerMatchPct ? ` · Employer: ${inv.employerMatchPct}%` : ''}
          </Text>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Portfolio Summary */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Portfolio Summary</Text>
          <View style={styles.summaryRow}>
            <View style={styles.summaryCol}>
              <Text style={styles.summaryLabel}>Invested</Text>
              <Text style={styles.summaryAmount}>{formatCurrency(portfolio.totalInvested, true)}</Text>
            </View>
            <View style={styles.summaryCol}>
              <Text style={styles.summaryLabel}>Current Value</Text>
              <Text style={[styles.summaryAmount, { color: Colors.primary }]}>
                {formatCurrency(portfolio.totalCurrent, true)}
              </Text>
            </View>
          </View>
          <View style={styles.summaryReturnRow}>
            <Text style={[
              styles.summaryReturn,
              { color: portfolio.returns.absoluteReturn >= 0 ? Colors.profit : Colors.loss },
            ]}>
              {formatPercent(portfolio.returns.absoluteReturn)} return
            </Text>
            <Text style={styles.summaryCagr}>
              CAGR {formatPercent(portfolio.returns.cagr)}
            </Text>
          </View>
          {renderAllocationBar()}
          {renderAllocationLegend()}
        </View>

        {/* Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroll}
          contentContainerStyle={styles.filterContent}
        >
          {['All', ...INVESTMENT_TYPES.map((t) => t.shortLabel)].map((label) => {
            const active = filter === label;
            return (
              <TouchableOpacity
                key={label}
                style={[styles.filterPill, active && styles.filterPillActive]}
                onPress={() => setFilter(label)}
              >
                <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Investment List */}
        {filtered.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📭</Text>
            <Text style={styles.emptyTitle}>No investments yet</Text>
            <Text style={styles.emptySubtitle}>
              Start tracking your portfolio by adding your first investment below.
            </Text>
          </View>
        ) : (
          filtered.map(renderInvestmentCard)
        )}

        {/* Growth Projections */}
        {projections && (
          <View style={styles.projectionsCard}>
            <Text style={styles.projectionsTitle}>Growth Projections</Text>
            <Text style={styles.projectionsSubtitle}>
              If you continue SIPs of {formatCurrency(projections.sip)}/mo at 12% p.a.
            </Text>
            {[
              { label: '10 years', value: projections.y10 },
              { label: '20 years', value: projections.y20 },
              { label: '30 years', value: projections.y30 },
            ].map((p) => (
              <View key={p.label} style={styles.projRow}>
                <Text style={styles.projLabel}>{p.label}</Text>
                <Text style={styles.projValue}>{formatCurrency(p.value, true)}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={openAddModal} activeOpacity={0.8}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      {/* Add Investment Modal */}
      <Modal visible={showModal} animationType="slide" transparent>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Investment</Text>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Type Selector */}
              <Text style={styles.formLabel}>Investment Type</Text>
              <View style={styles.typeGrid}>
                {INVESTMENT_TYPES.map((t) => {
                  const active = formType === t.key;
                  return (
                    <TouchableOpacity
                      key={t.key}
                      style={[
                        styles.typeChip,
                        active && { backgroundColor: TYPE_COLORS[t.key] + '33', borderColor: TYPE_COLORS[t.key] },
                      ]}
                      onPress={() => {
                        setFormType(t.key);
                        setFormData({});
                      }}
                    >
                      <Text style={styles.typeChipIcon}>{TYPE_ICONS[t.key]}</Text>
                      <Text style={[styles.typeChipText, active && { color: TYPE_COLORS[t.key] }]}>
                        {t.shortLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Dynamic Fields */}
              {(FORM_FIELDS[formType] || []).map((field) => (
                <View key={field} style={styles.fieldWrap}>
                  <Text style={styles.formLabel}>{FIELD_LABELS[field]}</Text>
                  <TextInput
                    style={styles.input}
                    placeholderTextColor={Colors.textMuted}
                    placeholder={FIELD_LABELS[field]}
                    value={formData[field] || ''}
                    onChangeText={(val) => setFormData((prev) => ({ ...prev, [field]: val }))}
                    keyboardType={
                      ['name', 'startDate', 'paidTill'].includes(field) ? 'default' : 'numeric'
                    }
                  />
                </View>
              ))}

              {/* FD auto-calc preview */}
              {formType === 'fd' && formData.principal && formData.interestRate && formData.tenure && (
                <View style={styles.previewBox}>
                  <Text style={styles.previewLabel}>Maturity Amount</Text>
                  <Text style={styles.previewValue}>
                    {formatCurrency(
                      calculateFDMaturity(
                        Number(formData.principal),
                        Number(formData.interestRate),
                        Number(formData.tenure)
                      ),
                      true
                    )}
                  </Text>
                </View>
              )}

              <TouchableOpacity style={styles.addButton} onPress={handleAdd}>
                <Text style={styles.addButtonText}>Add Investment</Text>
              </TouchableOpacity>

              <View style={{ height: 40 }} />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingTop: Spacing.xl,
  },

  // Summary Card
  summaryCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
    ...Shadow.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  summaryTitle: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: Spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  summaryCol: {},
  summaryLabel: {
    color: Colors.textMuted,
    fontSize: FontSize.xs,
    marginBottom: 2,
  },
  summaryAmount: {
    color: Colors.textPrimary,
    fontSize: FontSize.xxl,
    fontWeight: '700',
  },
  summaryReturnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  summaryReturn: {
    fontSize: FontSize.lg,
    fontWeight: '700',
  },
  summaryCagr: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
  },
  allocBar: {
    flexDirection: 'row',
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: Spacing.sm,
  },
  allocSegment: {
    height: '100%',
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    color: Colors.textMuted,
    fontSize: FontSize.xs,
  },

  // Filter
  filterScroll: {
    marginTop: Spacing.lg,
    marginBottom: Spacing.md,
    marginHorizontal: -Spacing.lg,
  },
  filterContent: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
  },
  filterPill: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.bgCardAlt,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterPillActive: {
    backgroundColor: Colors.primaryGlow,
    borderColor: Colors.primary,
  },
  filterPillText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '600',
  },
  filterPillTextActive: {
    color: Colors.primary,
  },

  // Investment Card
  invCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  invCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
    gap: 4,
  },
  typeBadgeIcon: {
    fontSize: FontSize.sm,
  },
  typeBadgeText: {
    fontSize: FontSize.xs,
    fontWeight: '700',
  },
  deleteBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtnText: {
    color: Colors.loss,
    fontSize: FontSize.sm,
    fontWeight: '700',
  },
  invName: {
    color: Colors.textPrimary,
    fontSize: FontSize.lg,
    fontWeight: '600',
    marginBottom: Spacing.sm,
  },
  invRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  invCol: {},
  invLabel: {
    color: Colors.textMuted,
    fontSize: FontSize.xs,
    marginBottom: 2,
  },
  invValue: {
    color: Colors.textPrimary,
    fontSize: FontSize.md,
    fontWeight: '600',
  },
  invReturn: {
    fontSize: FontSize.md,
    fontWeight: '700',
  },
  invExtra: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    marginTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.sm,
  },

  // Empty
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: Spacing.md,
  },
  emptyTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.xl,
    fontWeight: '700',
    marginBottom: Spacing.sm,
  },
  emptySubtitle: {
    color: Colors.textMuted,
    fontSize: FontSize.md,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: Spacing.xxl,
  },

  // Projections
  projectionsCard: {
    backgroundColor: Colors.bgCardAlt,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginTop: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  projectionsTitle: {
    color: Colors.accent,
    fontSize: FontSize.md,
    fontWeight: '700',
    marginBottom: 4,
  },
  projectionsSubtitle: {
    color: Colors.textMuted,
    fontSize: FontSize.sm,
    marginBottom: Spacing.md,
  },
  projRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  projLabel: {
    color: Colors.textSecondary,
    fontSize: FontSize.md,
  },
  projValue: {
    color: Colors.primary,
    fontSize: FontSize.md,
    fontWeight: '700',
  },

  // FAB
  fab: {
    position: 'absolute',
    bottom: 30,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.elevated,
  },
  fabText: {
    color: Colors.textInverse,
    fontSize: 28,
    fontWeight: '700',
    marginTop: -2,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.bgModal,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    padding: Spacing.xl,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  modalTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.xl,
    fontWeight: '700',
  },
  modalClose: {
    color: Colors.textMuted,
    fontSize: FontSize.xl,
    padding: Spacing.sm,
  },

  // Form
  formLabel: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '600',
    marginBottom: Spacing.xs,
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.bgInput,
    gap: 4,
  },
  typeChipIcon: {
    fontSize: FontSize.sm,
  },
  typeChipText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '600',
  },
  fieldWrap: {
    marginBottom: Spacing.md,
  },
  input: {
    backgroundColor: Colors.bgInput,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    color: Colors.textPrimary,
    fontSize: FontSize.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  previewBox: {
    backgroundColor: Colors.primaryGlow,
    borderRadius: BorderRadius.sm,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
    alignItems: 'center',
  },
  previewLabel: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    marginBottom: 4,
  },
  previewValue: {
    color: Colors.primary,
    fontSize: FontSize.xxl,
    fontWeight: '700',
  },
  addButton: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.sm,
    paddingVertical: Spacing.lg,
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  addButtonText: {
    color: Colors.textInverse,
    fontSize: FontSize.lg,
    fontWeight: '700',
  },
});
