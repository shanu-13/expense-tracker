let expenses = [];
let filteredExpenses = [];
let displayedCount = 0;
const ITEMS_PER_PAGE = 20;
let currentUser = localStorage.getItem('currentUser');

// Simple localStorage functions
function saveUser(username, password) {
    let users = JSON.parse(localStorage.getItem('users') || '[]');
    if (users.find(u => u.username === username)) {
        throw new Error('Username already exists');
    }
    users.push({ username, password });
    localStorage.setItem('users', JSON.stringify(users));
}

function validateUser(username, password) {
    let users = JSON.parse(localStorage.getItem('users') || '[]');
    return users.find(u => u.username === username && u.password === password);
}

function saveExpenses() {
    if (currentUser) {
        localStorage.setItem(`expenses_${currentUser}`, JSON.stringify(expenses));
    }
}

function loadUserExpenses() {
    if (currentUser) {
        expenses = JSON.parse(localStorage.getItem(`expenses_${currentUser}`) || '[]');
    }
}

// Authentication
function showLogin() {
    document.getElementById('login-form').style.display = 'block';
    document.getElementById('register-form').style.display = 'none';
}

function showRegister() {
    document.getElementById('login-form').style.display = 'none';
    document.getElementById('register-form').style.display = 'block';
}

function register() {
    const username = document.getElementById('reg-username').value.trim();
    const password = document.getElementById('reg-password').value;
    
    if (!username || !password) {
        alert('Please fill in all fields');
        return;
    }
    
    try {
        saveUser(username, password);
        alert('Registration successful! Please login.');
        document.getElementById('reg-username').value = '';
        document.getElementById('reg-password').value = '';
        showLogin();
    } catch (error) {
        alert(error.message);
    }
}

function login() {
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    
    if (!username || !password) {
        alert('Please fill in all fields');
        return;
    }
    
    if (validateUser(username, password)) {
        currentUser = username;
        localStorage.setItem('currentUser', currentUser);
        document.getElementById('username').value = '';
        document.getElementById('password').value = '';
        showApp();
    } else {
        alert('Invalid username or password');
    }
}

function logout() {
    localStorage.removeItem('currentUser');
    currentUser = null;
    expenses = [];
    showAuth();
}

function showApp() {
    document.getElementById('auth-container').style.display = 'none';
    document.getElementById('app-container').style.display = 'block';
    loadUserExpenses();
    updateDisplay();
}

function showAuth() {
    document.getElementById('auth-container').style.display = 'block';
    document.getElementById('app-container').style.display = 'none';
}

// Expense Management
function addExpense() {
    const amount = parseFloat(document.getElementById('amount').value);
    const description = document.getElementById('description').value;
    const category = document.getElementById('category').value;
    
    if (!amount || !description) {
        alert('Please fill in amount and description');
        return;
    }
    
    const expense = {
        id: Date.now(),
        amount,
        description,
        category,
        date: new Date().toISOString().split('T')[0]
    };
    
    expenses.unshift(expense);
    saveExpenses();
    
    document.getElementById('amount').value = '';
    document.getElementById('description').value = '';
    
    updateDisplay();
}

function updateDisplay() {
    filteredExpenses = [...expenses];
    applyCurrentFilters();
    updateAnalytics();
    drawCharts();
    displayExpenses();
}

function updateAnalytics() {
    const totalTransactions = expenses.length;
    const totalAmount = expenses.reduce((sum, exp) => sum + exp.amount, 0);
    const currentMonth = new Date().toISOString().slice(0, 7);
    const thisMonthExpenses = expenses.filter(exp => exp.date.startsWith(currentMonth));
    const thisMonthTotal = thisMonthExpenses.reduce((sum, exp) => sum + exp.amount, 0);
    
    const months = [...new Set(expenses.map(exp => exp.date.slice(0, 7)))];
    const monthlyAvg = months.length > 0 ? totalAmount / months.length : 0;
    
    const categoryTotals = {};
    expenses.forEach(exp => {
        categoryTotals[exp.category] = (categoryTotals[exp.category] || 0) + exp.amount;
    });
    const topCategory = Object.keys(categoryTotals).reduce((a, b) => 
        categoryTotals[a] > categoryTotals[b] ? a : b, '-');
    
    document.getElementById('transaction-count').textContent = totalTransactions;
    document.getElementById('monthly-avg').textContent = `$${monthlyAvg.toFixed(0)}`;
    document.getElementById('top-category').textContent = topCategory;
    document.getElementById('current-month').textContent = `$${thisMonthTotal.toFixed(0)}`;
}

function displayExpenses() {
    const expensesList = document.getElementById('expenses');
    const loadMoreBtn = document.getElementById('load-more');
    
    if (displayedCount === 0) {
        expensesList.innerHTML = '';
    }
    
    const itemsToShow = filteredExpenses.slice(displayedCount, displayedCount + ITEMS_PER_PAGE);
    
    itemsToShow.forEach(expense => {
        const li = document.createElement('li');
        const date = new Date(expense.date).toLocaleDateString();
        li.innerHTML = `
            <div>
                <strong>${expense.description}</strong>
                <div style="font-size: 12px; color: #666;">${date}</div>
            </div>
            <div>
                <span class="category">${expense.category}</span>
                <strong style="margin-left: 10px;">$${expense.amount.toFixed(2)}</strong>
            </div>
        `;
        expensesList.appendChild(li);
    });
    
    displayedCount += itemsToShow.length;
    document.getElementById('filtered-count').textContent = filteredExpenses.length;
    
    loadMoreBtn.style.display = displayedCount < filteredExpenses.length ? 'block' : 'none';
}

function loadMoreExpenses() {
    displayExpenses();
}

function applyCurrentFilters() {
    const categoryFilter = document.getElementById('category-filter')?.value || 'all';
    const monthFilter = document.getElementById('month-filter')?.value || '';
    const searchTerm = document.getElementById('search')?.value.toLowerCase() || '';
    
    filteredExpenses = expenses.filter(expense => {
        const matchesCategory = categoryFilter === 'all' || expense.category === categoryFilter;
        const matchesMonth = !monthFilter || expense.date.startsWith(monthFilter);
        const matchesSearch = !searchTerm || 
            expense.description.toLowerCase().includes(searchTerm) ||
            expense.category.toLowerCase().includes(searchTerm);
        
        return matchesCategory && matchesMonth && matchesSearch;
    });
    
    sortExpenses();
}

function applyFilters() {
    displayedCount = 0;
    applyCurrentFilters();
    displayExpenses();
}

function clearFilters() {
    document.getElementById('category-filter').value = 'all';
    document.getElementById('month-filter').value = '';
    document.getElementById('search').value = '';
    displayedCount = 0;
    applyCurrentFilters();
    displayExpenses();
}

function searchExpenses() {
    displayedCount = 0;
    applyCurrentFilters();
    displayExpenses();
}

function sortExpenses() {
    const sortBy = document.getElementById('sort-by')?.value || 'date-desc';
    
    filteredExpenses.sort((a, b) => {
        switch (sortBy) {
            case 'date-asc':
                return new Date(a.date) - new Date(b.date);
            case 'date-desc':
                return new Date(b.date) - new Date(a.date);
            case 'amount-asc':
                return a.amount - b.amount;
            case 'amount-desc':
                return b.amount - a.amount;
            default:
                return new Date(b.date) - new Date(a.date);
        }
    });
    
    if (displayedCount > 0) {
        displayedCount = 0;
        displayExpenses();
    }
}

// Chart Visualizations
function drawCharts() {
    drawPieChart();
    drawTrendChart();
}

function drawPieChart() {
    const canvas = document.getElementById('pie-chart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    if (expenses.length === 0) return;
    
    const categoryTotals = {};
    expenses.forEach(expense => {
        categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + expense.amount;
    });
    
    const categories = Object.keys(categoryTotals);
    const total = Object.values(categoryTotals).reduce((a, b) => a + b, 0);
    const colors = ['#e74c3c', '#27ae60', '#f39c12', '#3498db', '#9b59b6'];
    
    let currentAngle = 0;
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = 70;
    
    categories.forEach((category, index) => {
        const sliceAngle = (categoryTotals[category] / total) * 2 * Math.PI;
        
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, currentAngle, currentAngle + sliceAngle);
        ctx.lineTo(centerX, centerY);
        ctx.fillStyle = colors[index % colors.length];
        ctx.fill();
        
        const labelAngle = currentAngle + sliceAngle / 2;
        const labelX = centerX + Math.cos(labelAngle) * (radius + 25);
        const labelY = centerY + Math.sin(labelAngle) * (radius + 25);
        
        ctx.fillStyle = '#2c3e50';
        ctx.font = '600 11px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(category, labelX, labelY);
        
        currentAngle += sliceAngle;
    });
}

function drawTrendChart() {
    const canvas = document.getElementById('trend-chart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    if (expenses.length === 0) return;
    
    const monthlyTotals = {};
    expenses.forEach(expense => {
        const month = expense.date.slice(0, 7);
        monthlyTotals[month] = (monthlyTotals[month] || 0) + expense.amount;
    });
    
    const months = Object.keys(monthlyTotals).sort();
    const values = months.map(month => monthlyTotals[month]);
    
    if (months.length < 2) return;
    
    const maxValue = Math.max(...values);
    const padding = 40;
    const chartWidth = canvas.width - 2 * padding;
    const chartHeight = canvas.height - 2 * padding;
    
    const gradient = ctx.createLinearGradient(0, padding, 0, padding + chartHeight);
    gradient.addColorStop(0, 'rgba(231, 76, 60, 0.1)');
    gradient.addColorStop(1, 'rgba(231, 76, 60, 0.01)');
    
    ctx.beginPath();
    ctx.moveTo(padding, padding + chartHeight);
    values.forEach((value, index) => {
        const x = padding + (index / (values.length - 1)) * chartWidth;
        const y = padding + chartHeight - (value / maxValue) * chartHeight;
        ctx.lineTo(x, y);
    });
    ctx.lineTo(padding + chartWidth, padding + chartHeight);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();
    
    ctx.strokeStyle = '#e74c3c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    
    values.forEach((value, index) => {
        const x = padding + (index / (values.length - 1)) * chartWidth;
        const y = padding + chartHeight - (value / maxValue) * chartHeight;
        
        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        
        ctx.fillStyle = '#e74c3c';
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, 2 * Math.PI);
        ctx.fill();
        
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, 2 * Math.PI);
        ctx.fill();
    });
    
    ctx.stroke();
    
    ctx.fillStyle = '#34495e';
    ctx.font = '600 10px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    
    months.forEach((month, index) => {
        const x = padding + (index / (months.length - 1)) * chartWidth;
        const shortMonth = new Date(month + '-01').toLocaleDateString('en', { month: 'short' });
        ctx.fillText(shortMonth, x, canvas.height - 10);
    });
}

// Initialize app
if (currentUser) {
    showApp();
} else {
    showAuth();
}