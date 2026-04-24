const Storage = {
  /* ── RECORDS ── */
  getRecords() {
    return JSON.parse(localStorage.getItem('pma_records') || '[]');
  },
  addRecord(entry) {
    const records = this.getRecords();
    records.unshift({ ...entry, id: Date.now(), date: new Date().toISOString() });
    localStorage.setItem('pma_records', JSON.stringify(records));
    return records[0];
  },
  deleteRecord(id) {
    const records = this.getRecords().filter(r => r.id !== id);
    localStorage.setItem('pma_records', JSON.stringify(records));
  },
  getBalance() {
    return this.getRecords().reduce((sum, r) =>
      r.type === 'expense' ? sum - r.amount : sum + r.amount, 0);
  },
  getTotalIncome() {
    return this.getRecords().filter(r => r.type === 'income').reduce((s, r) => s + r.amount, 0);
  },
  getTotalExpenses() {
    return this.getRecords().filter(r => r.type === 'expense').reduce((s, r) => s + r.amount, 0);
  },
  getTotalSavings() {
    return this.getRecords().filter(r => r.type === 'saving').reduce((s, r) => s + r.amount, 0);
  },
  getSavings() {
    return this.getRecords().filter(r => r.type === 'saving');
  },
  getCategoryBreakdown() {
    const breakdown = {};
    this.getRecords().filter(r => r.type === 'expense').forEach(r => {
      breakdown[r.category] = (breakdown[r.category] || 0) + r.amount;
    });
    return breakdown;
  },

  /* ── MONTHLY HELPERS ── */
  getRecordsForMonth(year, month) {
    return this.getRecords().filter(r => {
      const d = new Date(r.date);
      return d.getFullYear() === year && d.getMonth() === month;
    });
  },
  getMonthlyIncome(year, month) {
    return this.getRecordsForMonth(year, month)
      .filter(r => r.type === 'income').reduce((s, r) => s + r.amount, 0);
  },
  getMonthlyExpenses(year, month) {
    return this.getRecordsForMonth(year, month)
      .filter(r => r.type === 'expense').reduce((s, r) => s + r.amount, 0);
  },
  getMonthlySavings(year, month) {
    return this.getRecordsForMonth(year, month)
      .filter(r => r.type === 'saving').reduce((s, r) => s + r.amount, 0);
  },
  getLast6MonthsData() {
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const y = d.getFullYear(), m = d.getMonth();
      months.push({
        label: d.toLocaleDateString('en-IN', { month: 'short' }),
        income: this.getMonthlyIncome(y, m),
        expense: this.getMonthlyExpenses(y, m),
        saving: this.getMonthlySavings(y, m)
      });
    }
    return months;
  },
  getMonthlyCategoryBreakdown(year, month) {
    const breakdown = {};
    this.getRecordsForMonth(year, month)
      .filter(r => r.type === 'expense')
      .forEach(r => { breakdown[r.category] = (breakdown[r.category] || 0) + r.amount; });
    return breakdown;
  },

  /* ── BUDGETS ── */
  getBudgets() {
    return JSON.parse(localStorage.getItem('pma_budgets') || '{}');
  },
  setBudget(category, amount) {
    const budgets = this.getBudgets();
    if (!amount || amount <= 0) { delete budgets[category]; }
    else { budgets[category] = amount; }
    localStorage.setItem('pma_budgets', JSON.stringify(budgets));
  },
  getBudgetStatus() {
    const budgets = this.getBudgets();
    const now = new Date();
    const spent = this.getMonthlyCategoryBreakdown(now.getFullYear(), now.getMonth());
    const status = {};
    Object.entries(budgets).forEach(([cat, limit]) => {
      const used = spent[cat] || 0;
      const pct = Math.min(Math.round((used / limit) * 100), 100);
      status[cat] = { limit, used, pct,
        level: pct >= 100 ? 'exceeded' : pct >= 80 ? 'warning' : pct >= 50 ? 'moderate' : 'good' };
    });
    return status;
  },
  checkBudgetAlert(category, addAmount) {
    const budgets = this.getBudgets();
    if (!budgets[category]) return null;
    const now = new Date();
    const spent = this.getMonthlyCategoryBreakdown(now.getFullYear(), now.getMonth());
    const currentSpent = spent[category] || 0;
    const newTotal = currentSpent + addAmount;
    const limit = budgets[category];
    const pct = Math.round((newTotal / limit) * 100);
    if (pct >= 100) return { type: 'exceeded', pct, limit, newTotal };
    if (pct >= 80) return { type: 'warning', pct, limit, newTotal };
    return null;
  },

  /* ── RECURRING TRANSACTIONS ── */
  getRecurring() {
    return JSON.parse(localStorage.getItem('pma_recurring') || '[]');
  },
  addRecurring(entry) {
    const list = this.getRecurring();
    list.push({ ...entry, id: Date.now(), createdAt: new Date().toISOString(), lastRun: null });
    localStorage.setItem('pma_recurring', JSON.stringify(list));
  },
  deleteRecurring(id) {
    const list = this.getRecurring().filter(r => r.id !== id);
    localStorage.setItem('pma_recurring', JSON.stringify(list));
  },
  processRecurring() {
    const list = this.getRecurring();
    const now = new Date();
    const logged = [];
    list.forEach(r => {
      const shouldRun = this._shouldRunRecurring(r, now);
      if (shouldRun) {
        this.addRecord({ type: r.type, amount: r.amount, description: r.description + ' (Auto)', category: r.category, note: 'Recurring' });
        r.lastRun = now.toISOString();
        logged.push(r);
      }
    });
    if (logged.length) localStorage.setItem('pma_recurring', JSON.stringify(list));
    return logged;
  },
  _shouldRunRecurring(r, now) {
    if (!r.lastRun) {
      // First time: run if today matches the scheduled day
      const scheduledDay = r.dayOfMonth || 1;
      return now.getDate() === scheduledDay;
    }
    const last = new Date(r.lastRun);
    const diffDays = Math.floor((now - last) / (1000 * 60 * 60 * 24));
    if (r.frequency === 'daily') return diffDays >= 1;
    if (r.frequency === 'weekly') return diffDays >= 7;
    if (r.frequency === 'monthly') {
      const sameMonth = last.getMonth() === now.getMonth() && last.getFullYear() === now.getFullYear();
      return !sameMonth && now.getDate() >= (r.dayOfMonth || 1);
    }
    return false;
  }
};