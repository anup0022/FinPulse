import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { Colors, Spacing, BorderRadius, FontSize, Shadow } from '../theme/colors';
import { formatCurrency } from '../utils/formatters';
import {
  calculateEMI,
  generateAmortization,
  compareLoanScenarios,
} from '../utils/calculations';

// ─── Helpers ───────────────────────────────────────────────

const getCompletionDate = (startDate, months) => {
  const d = new Date(startDate);
  d.setMonth(d.getMonth() + months);
  return d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
};

const yearsMonths = (totalMonths) => {
  const y = Math.floor(totalMonths / 12);
  const m = totalMonths % 12;
  if (y === 0) return `${m} months`;
  if (m === 0) return `${y} years`;
  return `${y}y ${m}m`;
};

// ─── Sub-components ────────────────────────────────────────

const StatRow = ({ label, value, color, compact }) => (
  <View style={s.statRow}>
    <Text style={s.statLabel}>{label}</Text>
    <Text style={[s.statValue, color && { color }, compact && { fontSize: FontSize.md }]}>
      {value}
    </Text>
  </View>
);

const SectionHeader = ({ icon, title }) => (
  <View style={s.sectionHeader}>
    <Text style={s.sectionIcon}>{icon}</Text>
    <Text style={s.sectionTitle}>{title}</Text>
  </View>
);

const ProgressBar = ({ ratio, color = Colors.primary, height = 8 }) => (
  <View style={[s.progressTrack, { height }]}>  
    <View
      style={[
        s.progressFill,
        { width: `${Math.min(ratio * 100, 100)}%`, backgroundColor: color, height },
      ]}
    />
  </View>
);

const ComparisonBar = ({ original, modified, label }) => {
  const max = Math.max(original, modified, 1);
  return (
    <View style={{ marginBottom: Spacing.sm }}>
      <Text style={s.miniLabel}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
        <View style={{ flex: 1 }}>
          <ProgressBar ratio={original / max} color={Colors.textMuted} />
        </View>
        <Text style={[s.miniValue, { width: 50 }]}>{original}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginTop: 3 }}>
        <View style={{ flex: 1 }}>
          <ProgressBar ratio={modified / max} color={Colors.profit} />
        </View>
        <Text style={[s.miniValue, { width: 50, color: Colors.profit }]}>{modified}</Text>
      </View>
    </View>
  );
};

// ─── Setup Form ────────────────────────────────────────────

const LoanSetupForm = ({ onSubmit }) => {
  const [principal, setPrincipal] = useState('5000000');
  const [rate, setRate] = useState('8.5');
  const [tenureYears, setTenureYears] = useState('20');
  const [emiPaid, setEmiPaid] = useState('0');
  const [startDate, setStartDate] = useState(
    new Date().toISOString().slice(0, 7) // YYYY-MM
  );

  const handleSubmit = () => {
    const p = parseFloat(principal.replace(/,/g, ''));
    const r = parseFloat(rate);
    const t = parseInt(tenureYears, 10);
    const paid = parseInt(emiPaid, 10) || 0;

    if (!p || p <= 0 || !r || r <= 0 || !t || t <= 0) {
      Alert.alert('Invalid Input', 'Please fill all fields with valid numbers.');
      return;
    }
    if (paid >= t * 12) {
      Alert.alert('Invalid', 'EMIs paid cannot be more than total tenure.');
      return;
    }

    onSubmit({
      principal: p,
      rate: r,
      tenure: t * 12,
      emiPaid: paid,
      startDate: startDate + '-01',
    });
  };

  const fields = [
    { label: 'Loan Amount (₹)', value: principal, set: setPrincipal, kb: 'numeric', ph: '50,00,000' },
    { label: 'Interest Rate (% p.a.)', value: rate, set: setRate, kb: 'decimal-pad', ph: '8.5' },
    { label: 'Loan Tenure (years)', value: tenureYears, set: setTenureYears, kb: 'number-pad', ph: '20' },
    { label: 'EMIs Already Paid', value: emiPaid, set: setEmiPaid, kb: 'number-pad', ph: '0' },
    { label: 'Start Date (YYYY-MM)', value: startDate, set: setStartDate, kb: 'default', ph: '2024-01' },
  ];

  return (
    <View style={s.card}>
      <SectionHeader icon="🏠" title="Setup Home Loan" />
      <Text style={s.setupSubtext}>
        Enter your loan details to get a full breakdown and prepayment insights.
      </Text>
      {fields.map((f) => (
        <View key={f.label} style={s.fieldWrap}>
          <Text style={s.fieldLabel}>{f.label}</Text>
          <TextInput
            style={s.input}
            value={f.value}
            onChangeText={f.set}
            keyboardType={f.kb}
            placeholder={f.ph}
            placeholderTextColor={Colors.textMuted}
          />
        </View>
      ))}
      <TouchableOpacity style={s.btnPrimary} onPress={handleSubmit} activeOpacity={0.8}>
        <Text style={s.btnPrimaryText}>Calculate 📊</Text>
      </TouchableOpacity>
    </View>
  );
};

// ─── Main Screen ───────────────────────────────────────────

export default function LoanScreen() {
  const { state, dispatch } = useApp();
  const loan = state.loan;

  // Simulator state
  const [extraMonthly, setExtraMonthly] = useState('0');
  const [lumpSum, setLumpSum] = useState('0');
  const [lumpSumMonth, setLumpSumMonth] = useState('12');
  const [showAllAmort, setShowAllAmort] = useState(false);
  const [activeScenario, setActiveScenario] = useState('combined'); // 'monthly' | 'lumpsum' | 'combined'

  const handleSetLoan = useCallback(
    (data) => dispatch({ type: 'SET_LOAN', payload: data }),
    [dispatch]
  );

  const handleClearLoan = useCallback(() => {
    Alert.alert('Clear Loan', 'Remove all loan data?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: () => dispatch({ type: 'CLEAR_LOAN' }) },
    ]);
  }, [dispatch]);

  // ─── Core calculations ─────────────────────────────────

  const core = useMemo(() => {
    if (!loan) return null;
    const { principal, rate, tenure, emiPaid, startDate } = loan;
    const emi = calculateEMI(principal, rate, tenure);
    const full = generateAmortization(principal, rate, tenure);
    const totalInterest = full.totalInterest;
    const totalPayment = full.totalPaid;

    // Outstanding balance after emiPaid months
    let outstanding = principal;
    let principalPaidSoFar = 0;
    let interestPaidSoFar = 0;
    for (let i = 0; i < Math.min(emiPaid, full.schedule.length); i++) {
      const row = full.schedule[i];
      principalPaidSoFar += row.principal;
      interestPaidSoFar += row.interest;
      outstanding = row.balance;
    }

    const remainingMonths = tenure - emiPaid;
    const progressRatio = emiPaid / tenure;

    return {
      emi,
      principal,
      rate,
      tenure,
      emiPaid,
      startDate,
      totalInterest,
      totalPayment,
      outstanding,
      principalPaidSoFar,
      interestPaidSoFar,
      remainingMonths,
      progressRatio,
      fullSchedule: full.schedule,
    };
  }, [loan]);

  // ─── Prepayment simulation ────────────────────────────

  const sim = useMemo(() => {
    if (!core) return null;
    const { outstanding, rate, remainingMonths, startDate, emiPaid } = core;

    const extra = Math.max(0, parseInt(extraMonthly.replace(/,/g, ''), 10) || 0);
    const lump = Math.max(0, parseInt(lumpSum.replace(/,/g, ''), 10) || 0);
    const lumpMo = Math.max(1, parseInt(lumpSumMonth, 10) || 1);

    // Base: remaining loan without prepayment
    const base = generateAmortization(outstanding, rate, remainingMonths);

    // Scenario A: extra monthly only
    const scenA = generateAmortization(outstanding, rate, remainingMonths, extra);

    // Scenario B: lump sum only
    const prepayments = lump > 0 ? [{ month: lumpMo, amount: lump }] : [];
    const scenB = generateAmortization(outstanding, rate, remainingMonths, 0, prepayments);

    // Scenario C: combined
    const scenC = generateAmortization(outstanding, rate, remainingMonths, extra, prepayments);

    const completionBase = getCompletionDate(startDate, emiPaid + base.actualTenure);
    const completionC = getCompletionDate(startDate, emiPaid + scenC.actualTenure);

    return {
      base,
      scenA,
      scenB,
      scenC,
      extra,
      lump,
      lumpMo,
      completionBase,
      completionC,
    };
  }, [core, extraMonthly, lumpSum, lumpSumMonth]);

  // ─── Smart tips ───────────────────────────────────────

  const tips = useMemo(() => {
    if (!core || !sim) return [];
    const { outstanding, rate, remainingMonths, emi } = core;
    const result = [];

    // Tip 1: 10% EMI increase
    const tenPct = Math.round(emi * 0.1);
    const tenPctSim = generateAmortization(outstanding, rate, remainingMonths, tenPct);
    if (tenPctSim.monthsSaved > 0) {
      result.push(
        `⚡ Increasing EMI by just 10% (${formatCurrency(tenPct)}) saves ${yearsMonths(tenPctSim.monthsSaved)} and ${formatCurrency(sim.base.totalInterest - tenPctSim.totalInterest)} in interest.`
      );
    }

    // Tip 2: 1 EMI annual prepayment
    const annualPrepays = [];
    for (let m = 12; m < remainingMonths; m += 12) {
      annualPrepays.push({ month: m, amount: emi });
    }
    if (annualPrepays.length > 0) {
      const annSim = generateAmortization(outstanding, rate, remainingMonths, 0, annualPrepays);
      if (annSim.monthsSaved > 0) {
        result.push(
          `🎯 A prepayment of 1 EMI (${formatCurrency(emi)}) annually saves ${yearsMonths(annSim.monthsSaved)} and ${formatCurrency(sim.base.totalInterest - annSim.totalInterest)} in interest.`
        );
      }
    }

    // Tip 3: Double EMI every 6 months
    if (remainingMonths > 24) {
      const dblPrepays = [];
      for (let m = 6; m < remainingMonths; m += 6) {
        dblPrepays.push({ month: m, amount: emi });
      }
      const dblSim = generateAmortization(outstanding, rate, remainingMonths, 0, dblPrepays);
      if (dblSim.monthsSaved > 6) {
        result.push(
          `💰 Paying one extra EMI every 6 months could close your loan ${yearsMonths(dblSim.monthsSaved)} early!`
        );
      }
    }

    return result;
  }, [core, sim]);

  // ─── Amortization rows ───────────────────────────────

  const amortRows = useMemo(() => {
    if (!sim) return [];
    const active =
      activeScenario === 'monthly'
        ? sim.scenA
        : activeScenario === 'lumpsum'
        ? sim.scenB
        : sim.scenC;
    return active.schedule;
  }, [sim, activeScenario]);

  const displayRows = useMemo(() => {
    if (showAllAmort) return amortRows;
    if (amortRows.length <= 12) return amortRows;
    return [...amortRows.slice(0, 6), null, ...amortRows.slice(-4)];
  }, [amortRows, showAllAmort]);

  // ─── No loan → setup ─────────────────────────────────

  if (!loan) {
    return (
      <ScrollView style={s.container} contentContainerStyle={s.scrollContent}>
        <Text style={s.screenTitle}>🏠 Home Loan Tracker</Text>
        <LoanSetupForm onSubmit={handleSetLoan} />
      </ScrollView>
    );
  }

  if (!core || !sim) return null;

  const activeSim =
    activeScenario === 'monthly'
      ? sim.scenA
      : activeScenario === 'lumpsum'
      ? sim.scenB
      : sim.scenC;

  // ─── Render ───────────────────────────────────────────

  return (
    <ScrollView style={s.container} contentContainerStyle={s.scrollContent}>
      <Text style={s.screenTitle}>🏠 Home Loan Tracker</Text>

      {/* ── Hero Card ──────────────────────────── */}
      <View style={[s.card, s.heroCard]}>
        <Text style={s.heroLabel}>Monthly EMI</Text>
        <Text style={s.heroAmount}>{formatCurrency(core.emi)}</Text>

        <View style={s.divider} />

        <StatRow label="Original Loan" value={formatCurrency(core.principal)} />
        <StatRow label="Total Interest" value={formatCurrency(core.totalInterest)} color={Colors.loss} />
        <StatRow label="Total Payment" value={formatCurrency(core.totalPayment)} />
        <StatRow
          label="Outstanding Balance"
          value={formatCurrency(core.outstanding)}
          color={Colors.accent}
        />
      </View>

      {/* ── Progress ───────────────────────────── */}
      <View style={s.card}>
        <SectionHeader icon="📊" title="Loan Progress" />

        <View style={s.progressInfo}>
          <Text style={s.progressText}>
            {core.emiPaid} paid / {core.tenure} months
          </Text>
          <Text style={[s.progressText, { color: Colors.primary }]}>
            {core.remainingMonths} remaining
          </Text>
        </View>

        <ProgressBar ratio={core.progressRatio} />

        <Text style={s.progressPct}>
          {(core.progressRatio * 100).toFixed(1)}% complete
        </Text>

        {/* Principal vs Interest breakdown */}
        <Text style={[s.miniLabel, { marginTop: Spacing.lg }]}>
          Amount Paid Breakdown
        </Text>
        <View style={s.breakdownBar}>
          <View
            style={[
              s.breakdownSegment,
              {
                flex: core.principalPaidSoFar || 1,
                backgroundColor: Colors.primary,
                borderTopLeftRadius: 4,
                borderBottomLeftRadius: 4,
              },
            ]}
          />
          <View
            style={[
              s.breakdownSegment,
              {
                flex: core.interestPaidSoFar || 1,
                backgroundColor: Colors.loss,
                borderTopRightRadius: 4,
                borderBottomRightRadius: 4,
              },
            ]}
          />
        </View>
        <View style={s.breakdownLegend}>
          <View style={s.legendItem}>
            <View style={[s.legendDot, { backgroundColor: Colors.primary }]} />
            <Text style={s.legendText}>
              Principal: {formatCurrency(core.principalPaidSoFar, true)}
            </Text>
          </View>
          <View style={s.legendItem}>
            <View style={[s.legendDot, { backgroundColor: Colors.loss }]} />
            <Text style={s.legendText}>
              Interest: {formatCurrency(core.interestPaidSoFar, true)}
            </Text>
          </View>
        </View>
      </View>

      {/* ── Prepayment Simulator ───────────────── */}
      <View style={s.card}>
        <SectionHeader icon="✨" title="Prepayment Simulator" />

        {/* Scenario Tabs */}
        <View style={s.tabs}>
          {[
            { key: 'monthly', label: 'Extra EMI' },
            { key: 'lumpsum', label: 'Lump Sum' },
            { key: 'combined', label: 'Combined' },
          ].map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[s.tab, activeScenario === tab.key && s.tabActive]}
              onPress={() => setActiveScenario(tab.key)}
              activeOpacity={0.7}
            >
              <Text
                style={[s.tabText, activeScenario === tab.key && s.tabTextActive]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Inputs */}
        {(activeScenario === 'monthly' || activeScenario === 'combined') && (
          <View style={s.fieldWrap}>
            <Text style={s.fieldLabel}>Extra amount per month (₹)</Text>
            <TextInput
              style={s.input}
              value={extraMonthly}
              onChangeText={setExtraMonthly}
              keyboardType="number-pad"
              placeholder="5000"
              placeholderTextColor={Colors.textMuted}
            />
          </View>
        )}

        {(activeScenario === 'lumpsum' || activeScenario === 'combined') && (
          <>
            <View style={s.fieldWrap}>
              <Text style={s.fieldLabel}>Lump sum prepayment (₹)</Text>
              <TextInput
                style={s.input}
                value={lumpSum}
                onChangeText={setLumpSum}
                keyboardType="number-pad"
                placeholder="2,00,000"
                placeholderTextColor={Colors.textMuted}
              />
            </View>
            <View style={s.fieldWrap}>
              <Text style={s.fieldLabel}>Prepay at month #</Text>
              <TextInput
                style={s.input}
                value={lumpSumMonth}
                onChangeText={setLumpSumMonth}
                keyboardType="number-pad"
                placeholder="12"
                placeholderTextColor={Colors.textMuted}
              />
            </View>
          </>
        )}

        {/* Live Results */}
        <View style={[s.resultBox, { marginTop: Spacing.lg }]}>
          <Text style={s.resultTitle}>⏳ Live Impact</Text>

          {activeScenario !== 'lumpsum' && sim.extra > 0 && (
            <StatRow
              label="New EMI"
              value={formatCurrency(core.emi + sim.extra)}
              color={Colors.accent}
            />
          )}

          <StatRow
            label="Months Saved"
            value={`${sim.base.actualTenure - activeSim.actualTenure} months (${yearsMonths(sim.base.actualTenure - activeSim.actualTenure)})`}
            color={Colors.profit}
          />
          <StatRow
            label="Interest Saved"
            value={formatCurrency(sim.base.totalInterest - activeSim.totalInterest)}
            color={Colors.profit}
          />
          <StatRow
            label="New Tenure"
            value={yearsMonths(activeSim.actualTenure)}
          />
          <StatRow
            label="Completion"
            value={getCompletionDate(core.startDate, core.emiPaid + activeSim.actualTenure)}
          />
          <StatRow
            label="Total Interest (new)"
            value={formatCurrency(activeSim.totalInterest)}
          />
        </View>

        {/* Tenure Comparison */}
        <View style={{ marginTop: Spacing.lg }}>
          <ComparisonBar
            label="Tenure (months)"
            original={sim.base.actualTenure}
            modified={activeSim.actualTenure}
          />
        </View>
      </View>

      {/* ── Comparison Summary ─────────────────── */}
      <View style={s.card}>
        <SectionHeader icon="🎯" title="Comparison Summary" />

        <View style={s.compGrid}>
          <View style={s.compCol}>
            <Text style={s.compColHeader}>Without Prepay</Text>
            <Text style={s.compValue}>{yearsMonths(sim.base.actualTenure)}</Text>
            <Text style={s.compLabel}>Tenure</Text>
            <Text style={s.compValue}>{formatCurrency(sim.base.totalInterest, true)}</Text>
            <Text style={s.compLabel}>Total Interest</Text>
            <Text style={s.compValue}>{formatCurrency(sim.base.totalPaid, true)}</Text>
            <Text style={s.compLabel}>Total Paid</Text>
            <Text style={s.compValue}>{sim.completionBase}</Text>
            <Text style={s.compLabel}>Completion</Text>
          </View>

          <View style={s.compDivider} />

          <View style={s.compCol}>
            <Text style={[s.compColHeader, { color: Colors.profit }]}>With Prepay</Text>
            <Text style={[s.compValue, { color: Colors.profit }]}>
              {yearsMonths(activeSim.actualTenure)}
            </Text>
            <Text style={s.compLabel}>Tenure</Text>
            <Text style={[s.compValue, { color: Colors.profit }]}>
              {formatCurrency(activeSim.totalInterest, true)}
            </Text>
            <Text style={s.compLabel}>Total Interest</Text>
            <Text style={[s.compValue, { color: Colors.profit }]}>
              {formatCurrency(activeSim.totalPaid, true)}
            </Text>
            <Text style={s.compLabel}>Total Paid</Text>
            <Text style={[s.compValue, { color: Colors.profit }]}>
              {sim.completionC}
            </Text>
            <Text style={s.compLabel}>Completion</Text>
          </View>
        </View>

        {/* Savings banner */}
        {sim.base.totalInterest - activeSim.totalInterest > 0 && (
          <View style={s.savingsBanner}>
            <Text style={s.savingsText}>
              ✨ You save{' '}
              <Text style={{ fontWeight: '800' }}>
                {formatCurrency(sim.base.totalInterest - activeSim.totalInterest)}
              </Text>
              {' '}and finish{' '}
              <Text style={{ fontWeight: '800' }}>
                {yearsMonths(sim.base.actualTenure - activeSim.actualTenure)}
              </Text>
              {' '}early!
            </Text>
          </View>
        )}
      </View>

      {/* ── Amortization Table ─────────────────── */}
      <View style={s.card}>
        <SectionHeader icon="📊" title="Amortization Schedule" />

        {/* Header row */}
        <View style={s.tableRow}>
          <Text style={[s.tableCell, s.tableHeader, { flex: 0.5 }]}>#</Text>
          <Text style={[s.tableCell, s.tableHeader]}>EMI</Text>
          <Text style={[s.tableCell, s.tableHeader]}>Principal</Text>
          <Text style={[s.tableCell, s.tableHeader]}>Interest</Text>
          <Text style={[s.tableCell, s.tableHeader]}>Balance</Text>
        </View>

        {displayRows.map((row, idx) => {
          if (row === null) {
            return (
              <View key="ellipsis" style={s.ellipsisRow}>
                <Text style={s.ellipsisText}>• • •</Text>
              </View>
            );
          }
          const hasPrepay = row.prepayment > 0;
          return (
            <View
              key={row.month}
              style={[
                s.tableRow,
                idx % 2 === 0 && s.tableRowAlt,
                hasPrepay && s.tableRowHighlight,
              ]}
            >
              <Text style={[s.tableCell, { flex: 0.5 }]}>{row.month}</Text>
              <Text style={s.tableCell}>{formatCurrency(row.emi, true)}</Text>
              <Text style={s.tableCell}>
                {formatCurrency(row.principal + row.prepayment, true)}
              </Text>
              <Text style={s.tableCell}>{formatCurrency(row.interest, true)}</Text>
              <Text style={s.tableCell}>{formatCurrency(row.balance, true)}</Text>
            </View>
          );
        })}

        {amortRows.length > 12 && (
          <TouchableOpacity
            style={s.showAllBtn}
            onPress={() => setShowAllAmort((v) => !v)}
            activeOpacity={0.7}
          >
            <Text style={s.showAllText}>
              {showAllAmort ? 'Show Less' : `Show All ${amortRows.length} Months`}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* ── Smart Tips ─────────────────────────── */}
      {tips.length > 0 && (
        <View style={s.card}>
          <SectionHeader icon="💡" title="Smart Tips" />
          {tips.map((tip, i) => (
            <View key={i} style={s.tipRow}>
              <Text style={s.tipText}>{tip}</Text>
            </View>
          ))}
        </View>
      )}

      {/* ── Reset Button ──────────────────────── */}
      <TouchableOpacity style={s.btnDanger} onPress={handleClearLoan} activeOpacity={0.7}>
        <Text style={s.btnDangerText}>Reset Loan Data</Text>
      </TouchableOpacity>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

// ─── Styles ────────────────────────────────────────────────

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: 60,
  },
  screenTitle: {
    fontSize: FontSize.xxl,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: Spacing.lg,
  },

  // Cards
  card: {
    backgroundColor: Colors.bgCard,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.card,
  },
  heroCard: {
    borderColor: Colors.borderAccent,
    ...Shadow.glow(Colors.primary),
  },
  heroLabel: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: Spacing.xs,
  },
  heroAmount: {
    fontSize: FontSize.hero,
    fontWeight: '800',
    color: Colors.primary,
    marginBottom: Spacing.md,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.md,
  },

  // Sections
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  sectionIcon: {
    fontSize: FontSize.xl,
    marginRight: Spacing.sm,
  },
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.textPrimary,
  },

  // Stats
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.xs + 2,
  },
  statLabel: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  statValue: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.textPrimary,
  },

  // Progress
  progressInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  progressText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  progressTrack: {
    backgroundColor: Colors.bgElevated,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    borderRadius: 4,
  },
  progressPct: {
    fontSize: FontSize.sm,
    color: Colors.primary,
    fontWeight: '600',
    marginTop: Spacing.xs,
    textAlign: 'right',
  },

  // Breakdown
  breakdownBar: {
    flexDirection: 'row',
    height: 10,
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: Spacing.xs,
  },
  breakdownSegment: {
    height: 10,
  },
  breakdownLegend: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.sm,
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
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },

  // Mini labels
  miniLabel: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing.xs,
  },
  miniValue: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    textAlign: 'right',
  },

  // Form
  setupSubtext: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    marginBottom: Spacing.lg,
    lineHeight: 20,
  },
  fieldWrap: {
    marginBottom: Spacing.md,
  },
  fieldLabel: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  input: {
    backgroundColor: Colors.bgInput,
    borderRadius: BorderRadius.sm,
    padding: Spacing.md,
    fontSize: FontSize.lg,
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: Colors.border,
  },

  // Buttons
  btnPrimary: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.md + 2,
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  btnPrimaryText: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.textInverse,
  },
  btnDanger: {
    backgroundColor: 'transparent',
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.loss,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  btnDangerText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.loss,
  },

  // Tabs
  tabs: {
    flexDirection: 'row',
    backgroundColor: Colors.bgElevated,
    borderRadius: BorderRadius.sm,
    padding: 3,
    marginBottom: Spacing.lg,
  },
  tab: {
    flex: 1,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
    borderRadius: BorderRadius.sm - 2,
  },
  tabActive: {
    backgroundColor: Colors.primary,
  },
  tabText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  tabTextActive: {
    color: Colors.textInverse,
  },

  // Result box
  resultBox: {
    backgroundColor: Colors.bgCardAlt,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  resultTitle: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },

  // Comparison
  compGrid: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  compCol: {
    flex: 1,
    alignItems: 'center',
  },
  compDivider: {
    width: 1,
    backgroundColor: Colors.border,
    alignSelf: 'stretch',
    marginHorizontal: Spacing.md,
  },
  compColHeader: {
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing.md,
  },
  compValue: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: Spacing.sm,
  },
  compLabel: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    marginBottom: Spacing.xs,
  },

  // Savings
  savingsBanner: {
    backgroundColor: 'rgba(0, 229, 160, 0.1)',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginTop: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  savingsText: {
    fontSize: FontSize.md,
    color: Colors.profit,
    textAlign: 'center',
    lineHeight: 22,
  },

  // Table
  tableRow: {
    flexDirection: 'row',
    paddingVertical: Spacing.xs + 1,
    paddingHorizontal: Spacing.xs,
  },
  tableRowAlt: {
    backgroundColor: Colors.bgCardAlt,
    borderRadius: 4,
  },
  tableRowHighlight: {
    backgroundColor: 'rgba(0, 229, 160, 0.08)',
    borderLeftWidth: 2,
    borderLeftColor: Colors.profit,
  },
  tableCell: {
    flex: 1,
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    textAlign: 'right',
  },
  tableHeader: {
    fontWeight: '700',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    fontSize: 9,
    letterSpacing: 0.3,
  },
  ellipsisRow: {
    paddingVertical: Spacing.sm,
    alignItems: 'center',
  },
  ellipsisText: {
    color: Colors.textMuted,
    fontSize: FontSize.md,
    letterSpacing: 4,
  },
  showAllBtn: {
    paddingVertical: Spacing.sm,
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  showAllText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.primary,
  },

  // Tips
  tipRow: {
    backgroundColor: Colors.bgCardAlt,
    borderRadius: BorderRadius.sm,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderLeftWidth: 3,
    borderLeftColor: Colors.accent,
  },
  tipText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
});
