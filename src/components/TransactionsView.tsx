import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  addDaysISO,
  formatINR,
  formatShortDate,
  getLocalTodayISO,
} from '../calc';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  Transaction,
  TransactionCategory,
  TransactionType,
} from '../types';
import { Modal } from './Modal';
import { TransactionForm } from './TransactionForm';

interface TransactionsViewProps {
  transactions: Transaction[];
  onAdd: (data: {
    date: string;
    type: TransactionType;
    category: TransactionCategory;
    amountPaise: number;
    note: string;
  }) => void;
  onUpdate: (
    id: string,
    data: {
      date: string;
      type: TransactionType;
      category: TransactionCategory;
      amountPaise: number;
      note: string;
    }
  ) => void;
  onRequestDelete: (tx: Transaction) => void;
}

type DatePreset = 'all' | '7d' | '30d' | 'custom';
type TypeFilter = 'all' | 'in' | 'out';

export function TransactionsView({
  transactions,
  onAdd,
  onUpdate,
  onRequestDelete,
}: TransactionsViewProps) {
  const todayISO = getLocalTodayISO();
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [mobileModalOpen, setMobileModalOpen] = useState(false);

  const allCategories = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES];

  const filteredTransactions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const min7d = addDaysISO(todayISO, -6);
    const min30d = addDaysISO(todayISO, -29);

    return transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) {
        return false;
      }
      if (categoryFilter !== 'all' && tx.category !== categoryFilter) {
        return false;
      }
      if (datePreset === '7d' && tx.date < min7d) {
        return false;
      }
      if (datePreset === '30d' && tx.date < min30d) {
        return false;
      }
      if (datePreset === 'custom') {
        if (customFrom && tx.date < customFrom) return false;
        if (customTo && tx.date > customTo) return false;
      }
      if (query) {
        const matchNote = tx.note.toLowerCase().includes(query);
        const matchCategory = tx.category.toLowerCase().includes(query);
        if (!matchNote && !matchCategory) {
          return false;
        }
      }
      return true;
    });
  }, [
    transactions,
    searchQuery,
    typeFilter,
    categoryFilter,
    datePreset,
    customFrom,
    customTo,
    todayISO,
  ]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    typeFilter !== 'all' ||
    categoryFilter !== 'all' ||
    datePreset !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setTypeFilter('all');
    setCategoryFilter('all');
    setDatePreset('all');
    setCustomFrom('');
    setCustomTo('');
  };

  const handleEditClick = (tx: Transaction) => {
    setEditingTx(tx);
    if (window.innerWidth < 1024) {
      setMobileModalOpen(true);
    }
  };

  const handleMobileAddClick = () => {
    setEditingTx(null);
    setMobileModalOpen(true);
  };

  const handleDesktopFormSubmit = (data: {
    date: string;
    type: TransactionType;
    category: TransactionCategory;
    amountPaise: number;
    note: string;
  }) => {
    if (editingTx) {
      onUpdate(editingTx.id, data);
      setEditingTx(null);
    } else {
      onAdd(data);
    }
  };

  const handleMobileFormSubmit = (data: {
    date: string;
    type: TransactionType;
    category: TransactionCategory;
    amountPaise: number;
    note: string;
  }) => {
    if (editingTx) {
      onUpdate(editingTx.id, data);
      setEditingTx(null);
    } else {
      onAdd(data);
    }
    setMobileModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Mobile-only primary Add trigger */}
      <div className="flex items-center justify-between gap-3 lg:hidden">
        <p className="font-mono text-xs uppercase tracking-wider text-[var(--muted)] tabular-nums">
          {filteredTransactions.length} of {transactions.length} entries
        </p>
        <button
          type="button"
          onClick={handleMobileAddClick}
          className="btn-primary-ledger inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold whitespace-nowrap"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Entry</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Desktop Inline Add / Edit Form */}
        <section
          aria-label={editingTx ? 'Edit transaction' : 'Add transaction'}
          className="ledger-card hidden rounded-xl rounded-tl-3xl p-6 lg:sticky lg:top-6 lg:col-span-5 lg:block"
        >
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-[var(--line)] pb-3">
            <div>
              <h2 className="font-serif text-xl text-[var(--navy)]">
                {editingTx ? 'Edit Transaction' : 'Log Transaction'}
              </h2>
              <p className="text-xs text-[var(--muted)]">
                {editingTx
                  ? 'Update details below and save changes'
                  : 'Every entry updates your ledger immediately'}
              </p>
            </div>
            {editingTx && (
              <button
                type="button"
                onClick={() => setEditingTx(null)}
                className="min-h-[44px] rounded-lg border border-[var(--navy)] px-3 py-1.5 text-xs font-semibold text-[var(--navy)] hover:bg-[var(--navy)]/5"
              >
                Cancel edit
              </button>
            )}
          </div>

          <TransactionForm
            editingTransaction={editingTx}
            onSubmit={handleDesktopFormSubmit}
            onCancel={editingTx ? () => setEditingTx(null) : undefined}
          />
        </section>

        {/* Ledger & Filters */}
        <section
          aria-label="Transaction history"
          className="ledger-card rounded-lg p-4 sm:p-6 lg:col-span-7"
        >
          <div className="space-y-4 border-b border-[var(--line)] pb-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif text-xl text-[var(--navy)]">
                  Transaction Ledger
                </h2>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)] tabular-nums">
                  Showing {filteredTransactions.length} of {transactions.length}{' '}
                  entries · Newest first
                </p>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--navy)] px-3.5 py-2 text-xs font-semibold text-[var(--navy)] hover:bg-[var(--navy)]/5 whitespace-nowrap"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset filters</span>
                </button>
              )}
            </div>

            {/* Search */}
            <div>
              <label htmlFor="tx-search" className="sr-only">
                Search transactions by note or category
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--muted)]"
                  aria-hidden="true"
                />
                <input
                  id="tx-search"
                  type="search"
                  placeholder="Search notes or categories..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="min-h-[44px] w-full rounded-lg border border-[var(--line)] bg-[var(--cream)] py-2.5 pr-3.5 pl-10 text-sm text-[var(--navy)] placeholder:text-[var(--muted)]/70 focus:ring-2 focus:ring-[var(--blue)] focus:ring-offset-2 focus:ring-offset-[var(--cream-surface)] focus:outline-none"
                />
              </div>
            </div>

            {/* Filter controls row */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div
                className="grid grid-cols-3 gap-1 rounded-lg border border-[var(--line)] bg-[var(--cream)] p-1"
                role="group"
                aria-label="Filter by transaction type"
              >
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'in', label: 'In' },
                    { id: 'out', label: 'Out' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTypeFilter(item.id)}
                    aria-pressed={typeFilter === item.id}
                    className={`min-h-[38px] rounded-md px-2 text-xs font-bold transition-colors whitespace-nowrap ${
                      typeFilter === item.id
                        ? 'bg-[var(--blue)] text-[var(--cream)]'
                        : 'text-[var(--muted)] hover:text-[var(--navy)]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div>
                <label htmlFor="tx-category-filter" className="sr-only">
                  Filter by category
                </label>
                <select
                  id="tx-category-filter"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="min-h-[44px] w-full rounded-lg border border-[var(--line)] bg-[var(--cream)] px-3 py-2 text-xs font-semibold text-[var(--navy)] focus:ring-2 focus:ring-[var(--blue)] focus:ring-offset-2 focus:ring-offset-[var(--cream-surface)] focus:outline-none"
                >
                  <option value="all" className="bg-[var(--cream-surface)]">
                    All Categories
                  </option>
                  {allCategories.map((cat) => (
                    <option
                      key={cat}
                      value={cat}
                      className="bg-[var(--cream-surface)]"
                    >
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Date range presets */}
            <div className="space-y-3">
              <div
                className="flex flex-wrap gap-1.5"
                role="group"
                aria-label="Filter by date range"
              >
                {(
                  [
                    { id: 'all', label: 'All dates' },
                    { id: '7d', label: 'Last 7 days' },
                    { id: '30d', label: 'Last 30 days' },
                    { id: 'custom', label: 'Custom range' },
                  ] as const
                ).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setDatePreset(preset.id)}
                    aria-pressed={datePreset === preset.id}
                    className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      datePreset === preset.id
                        ? 'border-[var(--blue)] bg-[var(--surface-tint-blue)] text-[var(--blue)]'
                        : 'border-[var(--line)] bg-[var(--cream)] text-[var(--muted)] hover:text-[var(--navy)]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {datePreset === 'custom' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="filter-date-from"
                      className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]"
                    >
                      From
                    </label>
                    <input
                      id="filter-date-from"
                      type="date"
                      value={customFrom}
                      max={todayISO}
                      onChange={(e) => setCustomFrom(e.target.value)}
                      className="min-h-[44px] w-full rounded-lg border border-[var(--line)] bg-[var(--cream)] px-3 py-2 font-mono text-xs text-[var(--navy)]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="filter-date-to"
                      className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]"
                    >
                      To
                    </label>
                    <input
                      id="filter-date-to"
                      type="date"
                      value={customTo}
                      max={todayISO}
                      onChange={(e) => setCustomTo(e.target.value)}
                      className="min-h-[44px] w-full rounded-lg border border-[var(--line)] bg-[var(--cream)] px-3 py-2 font-mono text-xs text-[var(--navy)]"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Transaction List */}
          {filteredTransactions.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-[var(--muted)]">
                {transactions.length === 0
                  ? 'No transactions recorded yet.'
                  : 'No transactions match your current filters.'}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-3 min-h-[44px] rounded-lg border border-[var(--navy)] px-4 py-2 text-xs font-bold text-[var(--navy)] hover:bg-[var(--navy)]/5"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {filteredTransactions.map((tx) => {
                const isIncome = tx.type === 'in';
                const isEditingThis = editingTx?.id === tx.id;
                return (
                  <li
                    key={tx.id}
                    className={`flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center ${
                      isEditingThis
                        ? '-mx-2 rounded-lg bg-[var(--surface-tint-blue)] px-2'
                        : ''
                    }`}
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div
                        className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${
                          isIncome
                            ? 'border-[var(--income)]/40 bg-[var(--surface-tint-income)] text-[var(--income)]'
                            : 'border-[var(--expense)]/40 bg-[var(--surface-tint-expense)] text-[var(--expense)]'
                        }`}
                        title={isIncome ? 'Money In' : 'Money Out'}
                      >
                        {isIncome ? (
                          <ArrowUp className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <ArrowDown className="h-4 w-4" aria-hidden="true" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="break-words text-sm font-semibold text-[var(--navy)]">
                          {tx.note || tx.category}
                        </p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[var(--muted)]">
                          <span>{isIncome ? 'Money In' : 'Money Out'}</span>
                          <span aria-hidden="true">·</span>
                          <span>{tx.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {formatShortDate(tx.date)}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end sm:gap-3">
                      <p
                        className={`font-mono text-sm font-bold tabular-nums sm:text-base ${
                          isIncome
                            ? 'text-[var(--income)]'
                            : 'text-[var(--expense)]'
                        }`}
                      >
                        {isIncome
                          ? `+${formatINR(tx.amountPaise)}`
                          : `−${formatINR(tx.amountPaise)}`}
                      </p>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleEditClick(tx)}
                          aria-label={`Edit ${tx.category} transaction from ${formatShortDate(tx.date)}`}
                          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-transparent text-[var(--muted)] transition-colors hover:border-[var(--blue)]/35 hover:bg-[var(--surface-tint-blue)] hover:text-[var(--blue)]"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestDelete(tx)}
                          aria-label={`Delete ${tx.category} transaction from ${formatShortDate(tx.date)}`}
                          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-transparent text-[var(--muted)] transition-colors hover:border-[var(--expense)]/40 hover:bg-[var(--surface-tint-expense)] hover:text-[var(--expense)]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Mobile Add / Edit Modal */}
      <Modal
        open={mobileModalOpen}
        onClose={() => {
          setMobileModalOpen(false);
          setEditingTx(null);
        }}
        title={editingTx ? 'Edit Transaction' : 'New Transaction'}
        subtitle="Changes update your balance and charts immediately."
      >
        <TransactionForm
          editingTransaction={editingTx}
          onSubmit={handleMobileFormSubmit}
          onCancel={() => {
            setMobileModalOpen(false);
            setEditingTx(null);
          }}
        />
      </Modal>
    </div>
  );
}
