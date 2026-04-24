const App = {
  formatCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency', currency: 'INR',
      minimumFractionDigits: 0, maximumFractionDigits: 2
    }).format(Math.abs(amount));
  },

  formatDate(isoString) {
    const d = new Date(isoString);
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  },

  formatTime(isoString) {
    const d = new Date(isoString);
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  },

  categoryIcons: {
    food: '🍔', transport: '🚌', entertainment: '🎮', shopping: '🛍️',
    health: '💊', education: '📚', bills: '⚡', other: '📦',
    salary: '💰', freelance: '💻', gift: '🎁', bonus: '🏆',
    savings: '🏦', investment: '📈'
  },

  getCategoryIcon(category) {
    return this.categoryIcons[category] || '💳';
  },

  toast(message, type = 'success') {
    const icons = { success: '✅', error: '❌', info: 'ℹ️' };
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<span class="toast-icon">${icons[type]}</span><span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('hide');
      setTimeout(() => toast.remove(), 350);
    }, 3000);
  },

  animateCount(el, target, duration = 800, prefix = '₹') {
    const start = 0;
    const startTime = performance.now();
    const update = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3);
      const value = Math.floor(ease * target);
      el.textContent = prefix + value.toLocaleString('en-IN');
      if (progress < 1) requestAnimationFrame(update);
    };
    requestAnimationFrame(update);
  },

  setActiveNav() {
    const path = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav-links a').forEach(a => {
      a.classList.toggle('active', a.getAttribute('href') === path ||
        (path === '' && a.getAttribute('href') === 'index.html'));
    });
  }
};

document.addEventListener('DOMContentLoaded', () => App.setActiveNav());