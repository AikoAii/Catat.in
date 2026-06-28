/**
 * ========================================================
 * Expense Tracker App - main.js
 * ========================================================
 * Tulis seluruh kode JavaScript kamu di sini.
 */

const STORAGE_KEY = 'expense-tracker-transactions';
const TRANSACTION_UPDATED_EVENT = 'transaction:updated';

const TRANSACTION_TYPE = Object.freeze({
  INCOME: 'income',
  EXPENSE: 'expense',
});

/**
 * @typedef {'income' | 'expense'} TransactionType
 */

/**
 * @typedef {Object} Transaction
 * @property {number} id - ID unik transaksi.
 * @property {string} title - Judul atau keterangan transaksi.
 * @property {number} amount - Nominal transaksi dalam Rupiah.
 * @property {string} date - Tanggal transaksi dalam format YYYY-MM-DD.
 * @property {TransactionType} type - Jenis transaksi.
 */

/**
 * @typedef {Omit<Transaction, 'id'>} TransactionInput
 */

/** @type {Transaction[]} */
let transactions = [];

/** @type {number | null} */
let editingTransactionId = null;

/** @type {string} */
let searchKeyword = '';

/**
 * Menghasilkan ID unik berdasarkan waktu saat ini.
 *
 * @returns {number} ID transaksi.
 */
const generateId = () => +new Date();

const transactionForm = document.querySelector('#transactionForm');
const titleInput = document.querySelector('#transactionFormTitleInput');
const amountInput = document.querySelector('#transactionFormAmountInput');
const dateInput = document.querySelector('#transactionFormDateInput');
const typeSelect = document.querySelector('#transactionFormTypeSelect');
const submitButton = document.querySelector('[data-testid="transactionFormSubmitButton"]');

const searchForm = document.querySelector('#searchTransactionForm');
const searchInput = document.querySelector('#searchTransactionFormTitleInput');

const incomeList = document.querySelector('#incomeList');
const expenseList = document.querySelector('#expenseList');

const balanceAmount = document.querySelector('.tracker-summary__balance-amount');
const incomeAmount = document.querySelector('.tracker-summary__stat-amount--income');
const expenseAmount = document.querySelector('.tracker-summary__stat-amount--expense');

const currencyFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

/**
 * Mengubah angka menjadi format mata uang Rupiah.
 *
 * @param {number} amount - Nominal yang akan diformat.
 * @returns {string} Nominal dalam format Rupiah.
 */
const formatCurrency = (amount) => {
  return currencyFormatter.format(amount);
};

/**
 * Mengubah tipe transaksi menjadi label Bahasa Indonesia.
 *
 * @param {TransactionType} type - Tipe transaksi.
 * @returns {string} Label tipe transaksi.
 */
const getTypeLabel = (type) => {
  return type === TRANSACTION_TYPE.INCOME ? 'Pemasukan' : 'Pengeluaran';
};

/**
 * Mengambil daftar transaksi yang sesuai dengan kata kunci pencarian.
 *
 * @returns {Transaction[]} Daftar transaksi yang perlu ditampilkan.
 */
const getVisibleTransactions = () => {
  const keyword = searchKeyword.trim().toLowerCase();

  if (!keyword) {
    return transactions;
  }

  return transactions.filter((transaction) => {
    return transaction.title.toLowerCase().includes(keyword);
  });
};

/**
 * Menyimpan seluruh transaksi ke localStorage.
 *
 * @returns {void}
 */
const saveTransactions = () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
};

/**
 * Memuat transaksi dari localStorage dan memvalidasi bentuk datanya.
 *
 * @returns {void}
 */
const loadTransactions = () => {
  const savedTransactions = localStorage.getItem(STORAGE_KEY);

  if (!savedTransactions) {
    transactions = [];
    return;
  }

  try {
    const parsedTransactions = JSON.parse(savedTransactions);

    if (!Array.isArray(parsedTransactions)) {
      transactions = [];
      return;
    }

    transactions = parsedTransactions.filter((transaction) => {
      return (
        transaction &&
        typeof transaction.id !== 'undefined' &&
        typeof transaction.title === 'string' &&
        typeof transaction.amount === 'number' &&
        typeof transaction.date === 'string' &&
        Object.values(TRANSACTION_TYPE).includes(transaction.type)
      );
    });
  } catch {
    transactions = [];
  }
};

/**
 * Mengirim custom event sebagai tanda bahwa data transaksi berubah.
 *
 * @returns {void}
 */
const notifyTransactionUpdated = () => {
  document.dispatchEvent(
    new Event(TRANSACTION_UPDATED_EVENT)
  );
};

/**
 * Mengosongkan kontainer daftar pemasukan dan pengeluaran.
 *
 * @returns {void}
 */
const clearTransactionLists = () => {
  incomeList.replaceChildren();
  expenseList.replaceChildren();
};

/**
 * Membuat elemen teks dengan atribut data-testid.
 *
 * @param {keyof HTMLElementTagNameMap} tagName - Nama tag HTML yang dibuat.
 * @param {string} testId - Nilai atribut data-testid.
 * @param {string} textContent - Isi teks elemen.
 * @param {string} [className] - Class CSS opsional.
 * @returns {HTMLElement} Elemen teks.
 */
const createTextElement = (tagName, testId, textContent, className) => {
  const element = document.createElement(tagName);
  element.setAttribute('data-testid', testId);
  element.textContent = textContent;

  if (className) {
    element.className = className;
  }

  return element;
};

/**
 * Membuat tombol aksi pada kartu transaksi.
 *
 * @param {string} label - Teks tombol.
 * @param {string} testId - Nilai atribut data-testid.
 * @param {EventListener} onClick - Fungsi yang dijalankan saat tombol diklik.
 * @returns {HTMLButtonElement} Elemen tombol.
 */
const createActionButton = (label, onClick, testId = null) => {
  const button = document.createElement('button');

  button.type = 'button';
  button.className = 'tracker-transaction-item__btn';
  button.textContent = label;

  if (testId) {
    button.setAttribute('data-testid', testId);
  }

  button.addEventListener('click', onClick);

  return button;
};

/**
 * Menghapus transaksi berdasarkan ID.
 *
 * @param {number} id - ID transaksi yang akan dihapus.
 * @returns {void}
 */
const deleteTransaction = (id) => {
  transactions = transactions.filter((transaction) => transaction.id !== id);
  saveTransactions();
  notifyTransactionUpdated();
};

/**
 * Mengaktifkan mode edit dan mengisi form dengan data transaksi.
 *
 * @param {number} id - ID transaksi yang akan diedit.
 * @returns {void}
 */
const editTransaction = (id) => {
  const transaction = transactions.find((item) => item.id === id);

  if (!transaction) {
    return;
  }

  editingTransactionId = id;
  titleInput.value = transaction.title;
  amountInput.value = transaction.amount;
  dateInput.value = transaction.date;
  typeSelect.value = transaction.type;
  submitButton.textContent = 'Perbarui';
  titleInput.focus();
};

/**
 * Memindahkan transaksi dari pemasukan ke pengeluaran, atau sebaliknya.
 *
 * @param {number} id - ID transaksi yang tipenya akan diubah.
 * @returns {void}
 */
const toggleTransactionType = (id) => {
  const transaction = transactions.find((transaction) => transaction.id === id);

  if (!transaction) {
    return;
  }

  transaction.type =
    transaction.type === TRANSACTION_TYPE.INCOME
      ? TRANSACTION_TYPE.EXPENSE
      : TRANSACTION_TYPE.INCOME;

  saveTransactions();
  notifyTransactionUpdated();
};

/**
 * Membuat kartu transaksi lengkap dengan teks dan tombol aksinya.
 *
 * @param {Transaction} transaction - Data transaksi.
 * @returns {HTMLDivElement} Elemen kartu transaksi.
 */
const createTransactionItem = (transaction) => {
  const item = document.createElement('div');
  item.setAttribute('data-testid', 'transactionItem');
  item.className = 'tracker-transaction-item';

  const icon = document.createElement('div');
  icon.className = `tracker-transaction-item__icon tracker-transaction-item__icon--${transaction.type}`;
  icon.textContent = transaction.type === TRANSACTION_TYPE.INCOME ? '+' : '-';

  const detail = document.createElement('div');
  detail.className = 'tracker-transaction-item__detail';

  const title = createTextElement(
    'h3',
    'transactionItemTitle',
    transaction.title,
    'tracker-transaction-item__title',
  );
  const date = createTextElement(
    'p',
    'transactionItemDate',
    `Tanggal: ${transaction.date}`,
    'tracker-transaction-item__date',
  );
  const type = createTextElement(
    'p',
    'transactionItemType',
    `Tipe: ${getTypeLabel(transaction.type)}`,
    'tracker-transaction-item__date',
  );

  detail.append(title, date, type);

  const right = document.createElement('div');
  right.className = 'tracker-transaction-item__right';

  const amount = createTextElement(
    'p',
    'transactionItemAmount',
    `Nominal: ${formatCurrency(transaction.amount)}`,
    `tracker-transaction-item__amount tracker-transaction-item__amount--${transaction.type}`,
  );

  const actions = document.createElement('div');
  actions.className = 'tracker-transaction-item__actions';

  const editTypeButton = createActionButton(
    'Ubah Tipe',
    () => {
      toggleTransactionType(transaction.id);
    },
    'transactionItemEditTypeButton'
  );
  const editButton = createActionButton(
    'Edit',
    () => {
      editTransaction(transaction.id);
    }
  );
  const deleteButton = createActionButton(
    'Hapus',
    () => {
      deleteTransaction(transaction.id);
    },
    'transactionItemDeleteButton'
  );

  actions.append(editTypeButton, editButton, deleteButton);
  right.append(amount, actions);
  item.append(icon, detail, right);

  return item;
};

/**
 * Menampilkan transaksi ke daftar pemasukan atau pengeluaran.
 *
 * @returns {void}
 */
const renderTransactions = () => {
  clearTransactionLists();

  getVisibleTransactions().forEach((transaction) => {
    const item = createTransactionItem(transaction);

    if (transaction.type === TRANSACTION_TYPE.INCOME) {
      incomeList.append(item);
    } else {
      expenseList.append(item);
    }
  });
};

/**
 * Menghitung dan menampilkan total pemasukan, pengeluaran, dan saldo.
 *
 * @returns {void}
 */
const updateDashboard = () => {
  const totalIncome = transactions
    .filter((transaction) => transaction.type === TRANSACTION_TYPE.INCOME)
    .reduce((total, transaction) => total + transaction.amount, 0);

  const totalExpense = transactions
    .filter((transaction) => transaction.type === TRANSACTION_TYPE.EXPENSE)
    .reduce((total, transaction) => total + transaction.amount, 0);

  incomeAmount.textContent = formatCurrency(totalIncome);
  expenseAmount.textContent = formatCurrency(totalExpense);
  balanceAmount.textContent = formatCurrency(totalIncome - totalExpense);
};

/**
 * Mengembalikan form ke mode tambah transaksi.
 *
 * @returns {void}
 */
const resetForm = () => {
  transactionForm.reset();
  editingTransactionId = null;
  submitButton.textContent = 'Simpan';

  titleInput.focus();
};

/**
 * Membaca data transaksi dari input form.
 *
 * @returns {TransactionInput} Data transaksi tanpa ID.
 */
const getTransactionFromForm = () => {
  return {
    title: titleInput.value.trim(),
    amount: Number(amountInput.value),
    date: dateInput.value,
    type: typeSelect.value,
  };
};

/**
 * Memvalidasi data transaksi sebelum disimpan.
 *
 * @param {TransactionInput} transaction - Data transaksi dari form.
 * @returns {boolean} Bernilai true jika data valid.
 */
const validateTransaction = (transaction) => {
  if (!transaction.title) {
    alert('Judul transaksi tidak boleh kosong.');
    return false;
  }

  if (Number.isNaN(transaction.amount) || transaction.amount < 1) {
    alert('Nominal transaksi minimal 1 Rupiah.');
    return false;
  }

  if (!transaction.date) {
    alert('Tanggal transaksi wajib diisi.');
    return false;
  }

  return true;
};

transactionForm.addEventListener('submit', (event) => {
  event.preventDefault();

  const transactionData = getTransactionFromForm();

  if (!validateTransaction(transactionData)) {
    return;
  }

  if (editingTransactionId !== null) {
    transactions = transactions.map((transaction) => {
      if (transaction.id !== editingTransactionId) {
        return transaction;
      }

      return {
        ...transaction,
        ...transactionData,
      };
    });
  } else {
    transactions.push({
      id: generateId(),
      ...transactionData,
    });
  }

  saveTransactions();
  resetForm();
  notifyTransactionUpdated();
});

searchForm.addEventListener('submit', (event) => {
  event.preventDefault();
  searchKeyword = searchInput.value;
  renderTransactions();
});

searchInput.addEventListener('input', (event) => {
  searchKeyword = event.target.value;
  renderTransactions();
});

document.addEventListener(TRANSACTION_UPDATED_EVENT, () => {
  renderTransactions();
  updateDashboard();
});

loadTransactions();
notifyTransactionUpdated();
