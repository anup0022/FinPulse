import React, { createContext, useContext, useReducer, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@finpulse_data';

const initialState = {
  investments: [],
  cards: [],
  expenses: [],
  loan: null,
  profile: {
    name: '',
    monthlyIncome: 0,
  },
  loaded: false,
};

const AppContext = createContext();

const reducer = (state, action) => {
  switch (action.type) {
    case 'LOAD_DATA':
      return { ...state, ...action.payload, loaded: true };

    case 'SET_PROFILE':
      return { ...state, profile: { ...state.profile, ...action.payload } };

    // Investments
    case 'ADD_INVESTMENT':
      return { ...state, investments: [...state.investments, action.payload] };
    case 'UPDATE_INVESTMENT':
      return {
        ...state,
        investments: state.investments.map((inv) =>
          inv.id === action.payload.id ? { ...inv, ...action.payload } : inv
        ),
      };
    case 'DELETE_INVESTMENT':
      return {
        ...state,
        investments: state.investments.filter((inv) => inv.id !== action.payload),
      };

    // Credit Cards
    case 'ADD_CARD':
      return { ...state, cards: [...state.cards, action.payload] };
    case 'UPDATE_CARD':
      return {
        ...state,
        cards: state.cards.map((c) =>
          c.id === action.payload.id ? { ...c, ...action.payload } : c
        ),
      };
    case 'DELETE_CARD':
      return {
        ...state,
        cards: state.cards.filter((c) => c.id !== action.payload),
      };

    // Expenses
    case 'ADD_EXPENSE':
      return { ...state, expenses: [action.payload, ...state.expenses] };
    case 'DELETE_EXPENSE':
      return {
        ...state,
        expenses: state.expenses.filter((e) => e.id !== action.payload),
      };

    // Loan
    case 'SET_LOAN':
      return { ...state, loan: action.payload };
    case 'UPDATE_LOAN':
      return { ...state, loan: { ...state.loan, ...action.payload } };
    case 'CLEAR_LOAN':
      return { ...state, loan: null };

    default:
      return state;
  }
};

export const AppProvider = ({ children }) => {
  const [state, dispatch] = useReducer(reducer, initialState);

  // Load data on mount
  useEffect(() => {
    loadData();
  }, []);

  // Persist on every state change (after initial load)
  useEffect(() => {
    if (state.loaded) {
      persistData(state);
    }
  }, [state]);

  const loadData = async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        dispatch({ type: 'LOAD_DATA', payload: data });
      } else {
        dispatch({ type: 'LOAD_DATA', payload: {} });
      }
    } catch (e) {
      console.warn('Failed to load data:', e);
      dispatch({ type: 'LOAD_DATA', payload: {} });
    }
  };

  const persistData = async (data) => {
    try {
      const { loaded, ...toSave } = data;
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    } catch (e) {
      console.warn('Failed to persist data:', e);
    }
  };

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};
