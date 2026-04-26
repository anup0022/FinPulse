import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
  FlatList,
  StyleSheet,
  Alert,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { Colors, Spacing, BorderRadius, FontSize, Shadow } from '../theme/colors';
import { formatCurrency, formatShortDate } from '../utils/formatters';
import {
  CARD_DATABASE,
  CARD_NAMES,
  getAllActiveDeals,
  EXPENSE_CATEGORIES,
} from '../data/cardDeals';

const CATEGORY_EMOJI = {
  food: '🍔',
  shopping: '🛒',
  travel: '✈️',
  bills: '📄',
  entertainment: '🎬',
  health: '💊',
  fuel: '⛽',
  groceries: '🥬',
  emi: '🔄',
  other: '📌',
};

const BANK_GRADIENTS = {
  HDFC: ['#0B1E4D', '#163A7A'],
  SBI: ['#0A1628', '#1B2D4F'],
  ICICI: ['#4A0A0A', '#7A1616'],
  Axis: ['#3B0A1E', '#6B1238'],
  Amex: ['#3D2E0A', '#6B5216'],
  'AU Small Finance': ['#1A0A3D', '#2E1666'],
};

const NETWORK_LABEL = {
  visa: 'VISA',
  mastercard: 'MC',
  amex: 'AMEX',
  rupay: 'RUPAY',
};

const DEAL_CATEGORIES = ['All', 'Shopping', 'Food', 'Travel', 'Entertainment'];

export default function CardsScreen() {
  const { state, dispatch } = useApp();
  const [activeTab, setActiveTab] = useState('cards');
  const [expandedCardId, setExpandedCardId] = useState(null);
  const [expenseFormCardId, setExpenseFormCardId] = useState(null);
  const [showAddCardModal, setShowAddCardModal] = useState(false);
  const [dealFilter, setDealFilter] = useState('All');

  // Expense form state
  const [expAmount, setExpAmount] = useState('');
  const [expCategory, setExpCategory] = useState('food');
  const [expNote, setExpNote] = useState('');

  // Add card form state
  const [newCardName, setNewCardName] = useState('');
  const [newCardLast4, setNewCardLast4] = useState('');
  const [newCardLimit, setNewCardLimit] = useState('');
  const [newCardDueDate, setNewCardDueDate] = useState('');
  const [newCardOutstanding, setNewCardOutstanding] = useState('');
  const [showCardSuggestions, setShowCardSuggestions] = useState(false);

  const cards = state.cards || [];
  const expenses = state.expenses || [];

  const userCardNames = useMemo(() => cards.map((c) => c.name), [cards]);

  const allDeals = useMemo(
    () => getAllActiveDeals(userCardNames),
    [userCardNames]
  );

  const filteredDeals = useMemo(() => {
    if (dealFilter === 'All') return allDeals;
    return allDeals.filter(
      (d) => d.category === dealFilter.toLowerCase()
    );
  }, [allDeals, dealFilter]);

  const cardSuggestions = useMemo(() => {
    if (!newCardName.trim()) return [];
    return CARD_NAMES.filter((n) =>
      n.toLowerCase().includes(newCardName.toLowerCase())
    );
  }, [newCardName]);

  // Helpers
  const getCardExpenses = (cardId) =>
    expenses.filter((e) => e.cardId === cardId);

  const getUtilization = (card) => {
    if (!card.creditLimit) return 0;
    return (card.currentSpend / card.creditLimit) * 100;
  };

  const getUtilizationColor = (pct) => {
    if (pct < 30) return Colors.profit;
    if (pct <= 75) return Colors.warning;
    return Colors.loss;
  };

  const getDueDateInfo = (card) => {
    if (!card.dueDate) return { text: '---', days: null };
    const now = new Date();
    const due = new Date(now.getFullYear(), now.getMonth(), card.dueDate);
    if (due < now) due.setMonth(due.getMonth() + 1);
    const diff = Math.ceil((due - now) / (1000 * 60 * 60 * 24));
    return { text: `${due.getDate()} ${due.toLocaleString('en-IN', { month: 'short' })}`, days: diff };
  };

  const getBankColors = (bank) =>
    BANK_GRADIENTS[bank] || ['#1A1A2E', '#2D2D44'];

  // Actions
  const handleAddExpense = (card) => {
    const amount = parseFloat(expAmount);
    if (!amount || amount <= 0) {
      Alert.alert('Error', 'Enter a valid amount');
      return;
    }
    dispatch({
      type: 'ADD_EXPENSE',
      payload: {
        id: Date.now().toString(),
        cardId: card.id,
        amount,
        category: expCategory,
        note: expNote,
        date: new Date().toISOString(),
      },
    });
    dispatch({
      type: 'UPDATE_CARD',
      payload: { id: card.id, currentSpend: (card.currentSpend || 0) + amount },
    });
    setExpAmount('');
    setExpNote('');
    setExpCategory('food');
    setExpenseFormCardId(null);
  };

  const handleDeleteExpense = (expense) => {
    Alert.alert('Delete Expense', `Remove ${formatCurrency(expense.amount)}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          dispatch({ type: 'DELETE_EXPENSE', payload: expense.id });
          const card = cards.find((c) => c.id === expense.cardId);
          if (card) {
            dispatch({
              type: 'UPDATE_CARD',
              payload: {
                id: card.id,
                currentSpend: Math.max(0, (card.currentSpend || 0) - expense.amount),
              },
            });
          }
        },
      },
    ]);
  };

  const handleAddCard = () => {
    if (!newCardName.trim()) {
      Alert.alert('Error', 'Enter card name');
      return;
    }
    if (newCardLast4.length !== 4 || isNaN(newCardLast4)) {
      Alert.alert('Error', 'Enter valid last 4 digits');
      return;
    }
    const limit = parseFloat(newCardLimit);
    if (!limit || limit <= 0) {
      Alert.alert('Error', 'Enter valid credit limit');
      return;
    }
    const dueDay = parseInt(newCardDueDate);
    if (!dueDay || dueDay < 1 || dueDay > 31) {
      Alert.alert('Error', 'Enter valid due date (1-31)');
      return;
    }

    const dbEntry = CARD_DATABASE[newCardName];
    const bank = dbEntry?.bank || 'Other';
    const network = dbEntry?.network || 'visa';
    const outstanding = parseFloat(newCardOutstanding) || 0;

    dispatch({
      type: 'ADD_CARD',
      payload: {
        id: Date.now().toString(),
        name: newCardName,
        bank,
        network,
        last4: newCardLast4,
        creditLimit: limit,
        dueDate: dueDay,
        currentSpend: outstanding,
      },
    });

    setNewCardName('');
    setNewCardLast4('');
    setNewCardLimit('');
    setNewCardDueDate('');
    setNewCardOutstanding('');
    setShowAddCardModal(false);
  };

  const handleDeleteCard = (card) => {
    Alert.alert('Delete Card', `Remove ${card.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => dispatch({ type: 'DELETE_CARD', payload: card.id }),
      },
    ]);
  };

  // Card comparison logic
  const cardComparisons = useMemo(() => {
    if (cards.length < 2) return [];
    const comparisons = [];
    const categoryBest = {};

    cards.forEach((card) => {
      const dbEntry = CARD_DATABASE[card.name];
      if (!dbEntry) return;
      (dbEntry.bestFor || []).forEach((cat) => {
        if (!categoryBest[cat] || Math.random() > 0.5) {
          categoryBest[cat] = card.name;
        }
      });
    });

    Object.entries(categoryBest).forEach(([cat, cardName]) => {
      comparisons.push({ category: cat, cardName });
    });

    return comparisons.slice(0, 5);
  }, [cards]);

  // ==================== RENDER HELPERS ====================

  const renderCreditCard = (card) => {
    const colors = getBankColors(card.bank);
    const util = getUtilization(card);
    const utilColor = getUtilizationColor(util);
    const dueInfo = getDueDateInfo(card);
    const available = (card.creditLimit || 0) - (card.currentSpend || 0);
    const isExpanded = expandedCardId === card.id;
    const cardExpenses = getCardExpenses(card.id);
    const showExpForm = expenseFormCardId === card.id;

    return (
      <View key={card.id} style={s.cardWrapper}>
        {/* Visual Credit Card */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => setExpandedCardId(isExpanded ? null : card.id)}
          onLongPress={() => handleDeleteCard(card)}
        >
          <View style={[s.creditCard, { backgroundColor: colors[0] }]}>
            <View style={s.cardTopRow}>
              <View>
                <Text style={s.cardBank}>{card.bank}</Text>
                <Text style={s.cardName}>{card.name}</Text>
              </View>
              <TouchableOpacity
                style={s.addExpBtn}
                onPress={() =>
                  setExpenseFormCardId(showExpForm ? null : card.id)
                }
              >
                <Text style={s.addExpBtnText}>{showExpForm ? '✕' : '+'}</Text>
              </TouchableOpacity>
            </View>
            <Text style={s.cardNumber}>
              •••• •••• •••• {card.last4 || '0000'}
            </Text>
            <View style={s.cardBottomRow}>
              <Text style={s.cardLabel}>CREDIT CARD</Text>
              <Text style={s.networkLogo}>
                {NETWORK_LABEL[card.network] || 'VISA'}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Card Stats */}
        <View style={s.cardStats}>
          <View style={s.statRow}>
            <Text style={s.statLabel}>Credit Limit</Text>
            <Text style={s.statValue}>{formatCurrency(card.creditLimit)}</Text>
          </View>
          <View style={s.statRow}>
            <Text style={s.statLabel}>Current Spend</Text>
            <Text style={[s.statValue, { color: Colors.loss }]}>
              {formatCurrency(card.currentSpend)}
            </Text>
          </View>
          <View style={s.statRow}>
            <Text style={s.statLabel}>Available</Text>
            <Text style={[s.statValue, { color: Colors.profit }]}>
              {formatCurrency(Math.max(0, available))}
            </Text>
          </View>

          {/* Utilization bar */}
          <View style={s.utilRow}>
            <Text style={s.statLabel}>
              Utilization {util.toFixed(1)}%
            </Text>
            <View style={s.utilBarBg}>
              <View
                style={[
                  s.utilBarFill,
                  {
                    width: `${Math.min(100, util)}%`,
                    backgroundColor: utilColor,
                  },
                ]}
              />
            </View>
          </View>

          {/* Due date */}
          <View style={s.statRow}>
            <Text style={s.statLabel}>Due Date</Text>
            <View style={s.dueRow}>
              <Text style={s.statValue}>{dueInfo.text}</Text>
              {dueInfo.days !== null && (
                <View
                  style={[
                    s.dueBadge,
                    {
                      backgroundColor:
                        dueInfo.days <= 5
                          ? Colors.loss
                          : dueInfo.days <= 10
                          ? Colors.warning
                          : Colors.primaryDim,
                    },
                  ]}
                >
                  <Text style={s.dueBadgeText}>{dueInfo.days}d</Text>
                </View>
              )}
            </View>
          </View>

          <View style={s.statRow}>
            <Text style={s.statLabel}>Bill Amount</Text>
            <Text style={[s.statValue, { color: Colors.accent }]}>
              {formatCurrency(card.currentSpend)}
            </Text>
          </View>
        </View>

        {/* Quick Expense Form */}
        {showExpForm && (
          <View style={s.expForm}>
            <Text style={s.expFormTitle}>Quick Add Expense</Text>
            <TextInput
              style={s.input}
              placeholder="Amount"
              placeholderTextColor={Colors.textMuted}
              keyboardType="numeric"
              value={expAmount}
              onChangeText={setExpAmount}
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={s.catScroll}
            >
              {EXPENSE_CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat.key}
                  style={[
                    s.catPill,
                    expCategory === cat.key && s.catPillActive,
                  ]}
                  onPress={() => setExpCategory(cat.key)}
                >
                  <Text style={s.catPillText}>
                    {CATEGORY_EMOJI[cat.key]} {cat.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TextInput
              style={s.input}
              placeholder="Note (optional)"
              placeholderTextColor={Colors.textMuted}
              value={expNote}
              onChangeText={setExpNote}
            />
            <TouchableOpacity
              style={s.submitBtn}
              onPress={() => handleAddExpense(card)}
            >
              <Text style={s.submitBtnText}>Add Expense</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Expanded expense history */}
        {isExpanded && (
          <View style={s.expHistory}>
            <Text style={s.expHistoryTitle}>Recent Expenses</Text>
            {cardExpenses.length === 0 ? (
              <Text style={s.emptyText}>No expenses yet</Text>
            ) : (
              cardExpenses.slice(0, 20).map((exp) => (
                <View key={exp.id} style={s.expItem}>
                  <Text style={s.expEmoji}>
                    {CATEGORY_EMOJI[exp.category] || '📌'}
                  </Text>
                  <View style={s.expInfo}>
                    <Text style={s.expNote}>
                      {exp.note || exp.category}
                    </Text>
                    <Text style={s.expDate}>
                      {formatShortDate(exp.date)}
                    </Text>
                  </View>
                  <Text style={s.expAmt}>
                    {formatCurrency(exp.amount)}
                  </Text>
                  <TouchableOpacity
                    onPress={() => handleDeleteExpense(exp)}
                    style={s.expDel}
                  >
                    <Text style={s.expDelText}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        )}
      </View>
    );
  };

  // ==================== TAB CONTENT ====================

  const renderMyCards = () => (
    <ScrollView style={s.tabContent} showsVerticalScrollIndicator={false}>
      {cards.length === 0 ? (
        <View style={s.emptyState}>
          <Text style={s.emptyIcon}>💳</Text>
          <Text style={s.emptyTitle}>No Cards Added</Text>
          <Text style={s.emptySubtitle}>
            Add your credit cards to track spends and discover deals
          </Text>
        </View>
      ) : (
        cards.map(renderCreditCard)
      )}
      <TouchableOpacity
        style={s.addCardBtn}
        onPress={() => setShowAddCardModal(true)}
      >
        <Text style={s.addCardBtnText}>+ Add New Card</Text>
      </TouchableOpacity>
      <View style={{ height: 40 }} />
    </ScrollView>
  );

  const renderDeals = () => (
    <ScrollView style={s.tabContent} showsVerticalScrollIndicator={false}>
      {cards.length === 0 ? (
        <View style={s.emptyState}>
          <Text style={s.emptyIcon}>🏷️</Text>
          <Text style={s.emptyTitle}>Add Cards First</Text>
          <Text style={s.emptySubtitle}>
            Add your credit cards in "My Cards" to see personalized deals
          </Text>
        </View>
      ) : (
        <>
          {/* Filter pills */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={s.filterRow}
          >
            {DEAL_CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[
                  s.filterPill,
                  dealFilter === cat && s.filterPillActive,
                ]}
                onPress={() => setDealFilter(cat)}
              >
                <Text
                  style={[
                    s.filterPillText,
                    dealFilter === cat && s.filterPillTextActive,
                  ]}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Active Deals */}
          <Text style={s.sectionTitle}>Active Deals ({filteredDeals.length})</Text>
          {filteredDeals.length === 0 ? (
            <Text style={s.emptyText}>No deals in this category</Text>
          ) : (
            filteredDeals.map((deal) => (
              <View key={deal.id} style={s.dealCard}>
                <View style={s.dealHeader}>
                  <Text style={s.dealMerchant}>{deal.merchant}</Text>
                  {deal.exclusive && (
                    <View style={s.exclusiveBadge}>
                      <Text style={s.exclusiveBadgeText}>EXCLUSIVE</Text>
                    </View>
                  )}
                </View>
                <View style={s.dealCardBadge}>
                  <Text style={s.dealCardBadgeText}>{deal.cardName}</Text>
                </View>
                <Text style={s.dealOffer}>{deal.offer}</Text>
                {deal.minSpend > 0 && (
                  <Text style={s.dealMin}>
                    Min spend: {formatCurrency(deal.minSpend)}
                  </Text>
                )}
                <Text style={s.dealValid}>
                  Valid till: {formatShortDate(deal.validTill)}
                </Text>
              </View>
            ))
          )}

          {/* Smart Recommendations / Tips */}
          <Text style={[s.sectionTitle, { marginTop: Spacing.xl }]}>
            Pro Tips
          </Text>
          {cards.map((card) => {
            const dbEntry = CARD_DATABASE[card.name];
            if (!dbEntry?.tips?.length) return null;
            return (
              <View key={card.id} style={s.tipCard}>
                <Text style={s.tipCardTitle}>{card.name}</Text>
                {dbEntry.tips.map((tip, i) => (
                  <View key={i} style={s.tipRow}>
                    <Text style={s.tipBullet}>💡</Text>
                    <Text style={s.tipText}>{tip}</Text>
                  </View>
                ))}
              </View>
            );
          })}

          {/* Card Comparison */}
          {cardComparisons.length > 0 && (
            <>
              <Text style={[s.sectionTitle, { marginTop: Spacing.xl }]}>
                Smart Card Usage
              </Text>
              <View style={s.comparisonCard}>
                {cardComparisons.map((comp, i) => (
                  <Text key={i} style={s.compText}>
                    Use <Text style={s.compBold}>{comp.cardName}</Text> for{' '}
                    <Text style={s.compBold}>{comp.category}</Text>
                  </Text>
                ))}
              </View>
            </>
          )}
        </>
      )}
      <View style={{ height: 40 }} />
    </ScrollView>
  );

  // ==================== MAIN RENDER ====================

  return (
    <View style={s.container}>
      {/* Header */}
      <Text style={s.header}>Credit Cards</Text>

      {/* Tab Switcher */}
      <View style={s.tabBar}>
        <TouchableOpacity
          style={[s.tab, activeTab === 'cards' && s.tabActive]}
          onPress={() => setActiveTab('cards')}
        >
          <Text
            style={[s.tabText, activeTab === 'cards' && s.tabTextActive]}
          >
            My Cards
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.tab, activeTab === 'deals' && s.tabActive]}
          onPress={() => setActiveTab('deals')}
        >
          <Text
            style={[s.tabText, activeTab === 'deals' && s.tabTextActive]}
          >
            Deals & Offers
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'cards' ? renderMyCards() : renderDeals()}

      {/* Add Card Modal */}
      <Modal
        visible={showAddCardModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowAddCardModal(false)}
      >
        <View style={s.modalOverlay}>
          <View style={s.modalContent}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Add New Card</Text>
              <TouchableOpacity onPress={() => setShowAddCardModal(false)}>
                <Text style={s.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={s.inputLabel}>Card Name</Text>
              <TextInput
                style={s.input}
                placeholder="e.g. HDFC Regalia"
                placeholderTextColor={Colors.textMuted}
                value={newCardName}
                onChangeText={(t) => {
                  setNewCardName(t);
                  setShowCardSuggestions(true);
                }}
              />
              {showCardSuggestions && cardSuggestions.length > 0 && (
                <View style={s.suggestions}>
                  {cardSuggestions.map((name) => (
                    <TouchableOpacity
                      key={name}
                      style={s.suggestionItem}
                      onPress={() => {
                        setNewCardName(name);
                        setShowCardSuggestions(false);
                      }}
                    >
                      <Text style={s.suggestionText}>{name}</Text>
                      <Text style={s.suggestionSub}>
                        {CARD_DATABASE[name]?.bank} ·{' '}
                        {NETWORK_LABEL[CARD_DATABASE[name]?.network]}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              <Text style={s.inputLabel}>Last 4 Digits</Text>
              <TextInput
                style={s.input}
                placeholder="1234"
                placeholderTextColor={Colors.textMuted}
                keyboardType="numeric"
                maxLength={4}
                value={newCardLast4}
                onChangeText={setNewCardLast4}
              />

              <Text style={s.inputLabel}>Credit Limit</Text>
              <TextInput
                style={s.input}
                placeholder="e.g. 300000"
                placeholderTextColor={Colors.textMuted}
                keyboardType="numeric"
                value={newCardLimit}
                onChangeText={setNewCardLimit}
              />

              <Text style={s.inputLabel}>Bill Due Date (day 1-31)</Text>
              <TextInput
                style={s.input}
                placeholder="e.g. 15"
                placeholderTextColor={Colors.textMuted}
                keyboardType="numeric"
                maxLength={2}
                value={newCardDueDate}
                onChangeText={setNewCardDueDate}
              />

              <Text style={s.inputLabel}>Current Outstanding</Text>
              <TextInput
                style={s.input}
                placeholder="0"
                placeholderTextColor={Colors.textMuted}
                keyboardType="numeric"
                value={newCardOutstanding}
                onChangeText={setNewCardOutstanding}
              />

              {CARD_DATABASE[newCardName] && (
                <View style={s.autoFillInfo}>
                  <Text style={s.autoFillText}>
                    ✓ Auto-detected: {CARD_DATABASE[newCardName].bank} ·{' '}
                    {NETWORK_LABEL[CARD_DATABASE[newCardName].network]} ·{' '}
                    Fee: {formatCurrency(CARD_DATABASE[newCardName].annualFee)}
                  </Text>
                </View>
              )}

              <TouchableOpacity style={s.submitBtn} onPress={handleAddCard}>
                <Text style={s.submitBtnText}>Add Card</Text>
              </TouchableOpacity>
              <View style={{ height: 30 }} />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  header: {
    fontSize: FontSize.xxxl,
    fontWeight: '700',
    color: Colors.textPrimary,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xxl,
    paddingBottom: Spacing.md,
  },

  // Tabs
  tabBar: {
    flexDirection: 'row',
    marginHorizontal: Spacing.xl,
    backgroundColor: Colors.bgCard,
    borderRadius: BorderRadius.md,
    padding: Spacing.xs,
    marginBottom: Spacing.md,
  },
  tab: {
    flex: 1,
    paddingVertical: Spacing.sm + 2,
    alignItems: 'center',
    borderRadius: BorderRadius.sm,
  },
  tabActive: {
    backgroundColor: Colors.primaryGlowStrong,
  },
  tabText: {
    fontSize: FontSize.md,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  tabTextActive: {
    color: Colors.primary,
  },

  tabContent: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
  },

  // Credit Card Visual
  cardWrapper: {
    marginBottom: Spacing.xl,
  },
  creditCard: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
    minHeight: 180,
    justifyContent: 'space-between',
    ...Shadow.card,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardBank: {
    fontSize: FontSize.xs,
    color: 'rgba(255,255,255,0.6)',
    fontWeight: '600',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  cardName: {
    fontSize: FontSize.lg,
    color: '#fff',
    fontWeight: '700',
    marginTop: 2,
  },
  addExpBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addExpBtnText: {
    color: '#fff',
    fontSize: FontSize.xl,
    fontWeight: '600',
  },
  cardNumber: {
    fontSize: FontSize.xl,
    color: 'rgba(255,255,255,0.85)',
    letterSpacing: 3,
    marginVertical: Spacing.lg,
    fontWeight: '500',
  },
  cardBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardLabel: {
    fontSize: FontSize.xs,
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: 1,
  },
  networkLogo: {
    fontSize: FontSize.lg,
    color: '#fff',
    fontWeight: '800',
    letterSpacing: 2,
  },

  // Card Stats
  cardStats: {
    backgroundColor: Colors.bgCard,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginTop: -Spacing.sm,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.xs + 1,
  },
  statLabel: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  statValue: {
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  utilRow: {
    paddingVertical: Spacing.sm,
  },
  utilBarBg: {
    height: 6,
    backgroundColor: Colors.bgElevated,
    borderRadius: 3,
    marginTop: Spacing.xs,
    overflow: 'hidden',
  },
  utilBarFill: {
    height: 6,
    borderRadius: 3,
  },
  dueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  dueBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  dueBadgeText: {
    fontSize: FontSize.xs,
    color: '#fff',
    fontWeight: '700',
  },

  // Expense Form
  expForm: {
    backgroundColor: Colors.bgCardAlt,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginTop: Spacing.sm,
  },
  expFormTitle: {
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    fontWeight: '700',
    marginBottom: Spacing.md,
  },
  input: {
    backgroundColor: Colors.bgInput,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    color: Colors.textPrimary,
    fontSize: FontSize.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  catScroll: {
    marginBottom: Spacing.sm,
  },
  catPill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.bgElevated,
    borderRadius: BorderRadius.full,
    marginRight: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  catPillActive: {
    backgroundColor: Colors.primaryGlowStrong,
    borderColor: Colors.primary,
  },
  catPillText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  submitBtn: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.sm,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  submitBtnText: {
    color: Colors.textInverse,
    fontSize: FontSize.md,
    fontWeight: '700',
  },

  // Expense History
  expHistory: {
    backgroundColor: Colors.bgCardAlt,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginTop: Spacing.sm,
  },
  expHistoryTitle: {
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    fontWeight: '700',
    marginBottom: Spacing.md,
  },
  expItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  expEmoji: {
    fontSize: 18,
    width: 28,
  },
  expInfo: {
    flex: 1,
    marginLeft: Spacing.xs,
  },
  expNote: {
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
  },
  expDate: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    marginTop: 1,
  },
  expAmt: {
    fontSize: FontSize.md,
    color: Colors.loss,
    fontWeight: '600',
    marginRight: Spacing.sm,
  },
  expDel: {
    padding: Spacing.xs,
  },
  expDelText: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
  },

  // Empty State
  emptyState: {
    alignItems: 'center',
    paddingVertical: Spacing.xxxl * 2,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: Spacing.lg,
  },
  emptyTitle: {
    fontSize: FontSize.xl,
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  emptySubtitle: {
    fontSize: FontSize.md,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.xl,
  },
  emptyText: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingVertical: Spacing.lg,
  },

  // Add Card Button
  addCardBtn: {
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderStyle: 'dashed',
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.lg,
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  addCardBtnText: {
    color: Colors.primary,
    fontSize: FontSize.md,
    fontWeight: '700',
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.bgModal,
    borderTopLeftRadius: BorderRadius.xxl,
    borderTopRightRadius: BorderRadius.xxl,
    padding: Spacing.xl,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  modalTitle: {
    fontSize: FontSize.xxl,
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  modalClose: {
    fontSize: FontSize.xxl,
    color: Colors.textMuted,
    padding: Spacing.sm,
  },
  inputLabel: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
    marginTop: Spacing.sm,
  },
  suggestions: {
    backgroundColor: Colors.bgElevated,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  suggestionItem: {
    padding: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  suggestionText: {
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  suggestionSub: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    marginTop: 2,
  },
  autoFillInfo: {
    backgroundColor: Colors.primaryGlow,
    borderRadius: BorderRadius.sm,
    padding: Spacing.md,
    marginTop: Spacing.md,
  },
  autoFillText: {
    fontSize: FontSize.sm,
    color: Colors.primary,
  },

  // Deals
  filterRow: {
    marginBottom: Spacing.lg,
  },
  filterPill: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.bgCard,
    borderRadius: BorderRadius.full,
    marginRight: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterPillActive: {
    backgroundColor: Colors.primaryGlowStrong,
    borderColor: Colors.primary,
  },
  filterPillText: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  filterPillTextActive: {
    color: Colors.primary,
  },
  sectionTitle: {
    fontSize: FontSize.lg,
    color: Colors.textPrimary,
    fontWeight: '700',
    marginBottom: Spacing.md,
  },
  dealCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dealHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  dealMerchant: {
    fontSize: FontSize.lg,
    color: Colors.textPrimary,
    fontWeight: '700',
    flex: 1,
  },
  exclusiveBadge: {
    backgroundColor: Colors.accentGlow,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.accent,
  },
  exclusiveBadgeText: {
    fontSize: FontSize.xs,
    color: Colors.accent,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  dealCardBadge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.bgElevated,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.sm,
  },
  dealCardBadgeText: {
    fontSize: FontSize.xs,
    color: Colors.info,
    fontWeight: '600',
  },
  dealOffer: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: Spacing.xs,
  },
  dealMin: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
  },
  dealValid: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    marginTop: Spacing.xs,
  },

  // Tips
  tipCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tipCardTitle: {
    fontSize: FontSize.md,
    color: Colors.primary,
    fontWeight: '700',
    marginBottom: Spacing.sm,
  },
  tipRow: {
    flexDirection: 'row',
    marginBottom: Spacing.sm,
  },
  tipBullet: {
    fontSize: 14,
    marginRight: Spacing.sm,
  },
  tipText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    flex: 1,
    lineHeight: 18,
  },

  // Comparison
  comparisonCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  compText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
    lineHeight: 18,
  },
  compBold: {
    color: Colors.primary,
    fontWeight: '700',
  },
});
