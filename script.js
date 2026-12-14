import BankAccount from "./bank-account.js";
import AccountManager from "./account-manager.js";

const accountManager = new AccountManager();

let myAccount = accountManager.createAccount(
  "Demo User",
  "10000001",
  "Savings"
);
// Display account profile information.
document.getElementById("accountHolder").textContent =
  myAccount.accountHolder;

document.getElementById("accountNumber").textContent =
  myAccount.accountNumber;

document.getElementById("accountType").textContent =
  myAccount.accountType;

document.getElementById("dateCreated").textContent =
  myAccount.dateCreated.toLocaleDateString();

const STORAGE_KEY = "bankAccountData";

function isValidTransaction(transaction) {
  return (
    transaction !== null &&
    typeof transaction === "object" &&
    Number.isSafeInteger(transaction.id) &&
    transaction.id > 0 &&
    ["deposit", "withdraw"].includes(transaction.type) &&
    Number.isSafeInteger(transaction.amountCents) &&
    transaction.amountCents > 0 &&
    Number.isFinite(Date.parse(transaction.date))
  );
}


function loadAccountData() {
  const savedData = localStorage.getItem(STORAGE_KEY);

  if (!savedData) {
    return;
  }

  try {
    const data = JSON.parse(savedData);

    // Migrate existing single-account data to the new format.
if (!Array.isArray(data.accounts) && data.accountNumber) {
  data.accounts = [data];
  data.activeAccountNumber = data.accountNumber;
}

    if (!Array.isArray(data.accounts)) {
      console.error("Saved account data is invalid.");
      return;
    }

    const restoredAccounts = [];
    const accountNumbers = new Set();

    for (const savedAccount of data.accounts) {
      if (
        typeof savedAccount.accountHolder !== "string" ||
        savedAccount.accountHolder.trim() === "" ||
        typeof savedAccount.accountNumber !== "string" ||
        !/^\d{8}$/.test(savedAccount.accountNumber) ||
        !["Savings", "Checking"].includes(savedAccount.accountType) ||
        !Number.isFinite(Date.parse(savedAccount.dateCreated)) ||
        !Array.isArray(savedAccount.transactions) ||
        !savedAccount.transactions.every(isValidTransaction) ||
        new Set(savedAccount.transactions.map((t) => t.id)).size !==
          savedAccount.transactions.length ||
        accountNumbers.has(savedAccount.accountNumber)
      ) {
        console.error("Invalid or duplicate saved account.");
        return;
      }

      const account = new BankAccount(
        savedAccount.accountHolder,
        savedAccount.accountNumber,
        savedAccount.accountType
      );

      account.dateCreated = new Date(savedAccount.dateCreated);

      account.transactions = savedAccount.transactions.map(
        (transaction) => ({
          ...transaction,
          date: new Date(transaction.date),
        })
      );

      let balanceCents = 0;

      for (const transaction of account.transactions) {
        if (transaction.type === "deposit") {
          balanceCents += transaction.amountCents;
        } else {
          balanceCents -= transaction.amountCents;
        }

        if (
          !Number.isSafeInteger(balanceCents) ||
          balanceCents < 0
        ) {
          console.error("Invalid saved account balance.");
          return;
        }
      }

      const highestId = account.transactions.reduce(
        (highest, transaction) => Math.max(highest, transaction.id),
        0
      );

      if (!Number.isSafeInteger(highestId + 1)) {
        console.error("Invalid transaction ID sequence.");
        return;
      }

      account.balanceCents = balanceCents;
      account.nextTransactionId = highestId + 1;

      restoredAccounts.push(account);
      accountNumbers.add(savedAccount.accountNumber);
    }

    if (
      restoredAccounts.length === 0 ||
      !restoredAccounts.some(
        (account) =>
          account.accountNumber === data.activeAccountNumber
      )
    ) {
      console.error("Saved active account is invalid.");
      return;
    }

    accountManager.accounts = restoredAccounts;
    accountManager.activeAccountNumber = data.activeAccountNumber;

    myAccount = accountManager.getActiveAccount();
  } catch (error) {
    console.error("Could not load saved account data:", error);
  }
}


function saveAccountData() {
  const accountData = {
    accounts: accountManager.getAllAccounts().map((account) => ({
      accountHolder: account.accountHolder,
      accountNumber: account.accountNumber,
      accountType: account.accountType,
      dateCreated: account.dateCreated,
      transactions: account.transactions,
    })),
    activeAccountNumber: accountManager.activeAccountNumber,
  };

  localStorage.setItem(STORAGE_KEY, JSON.stringify(accountData));
}
// Format cents as a dollar amount.
const fmtCents = (cents) => `$${(cents / 100).toFixed(2)}`;

// Format transaction dates.
const fmtDate = (date) =>
  date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

// Connect JavaScript to the HTML elements.
const balanceEl = document.getElementById("balanceAmount");
const ledgerBody = document.getElementById("ledgerBody");
const emptyState = document.getElementById("emptyState");
const countsEl = document.getElementById("counts");
const statusEl = document.getElementById("statusMsg");
const depositTotalEl = document.getElementById("depositTotal");
const withdrawTotalEl = document.getElementById("withdrawTotal");
const exportCsvBtn = document.getElementById("exportCsvBtn");

const transactionFilter = document.getElementById("transactionFilter");
const amountSearch = document.getElementById("amountSearch");
const sortTransactions = document.getElementById("sortTransactions");
// Connect account profile editing elements.
const editProfileBtn = document.getElementById("editProfileBtn");
const editProfileForm = document.getElementById("editProfileForm");
const editAccountHolder = document.getElementById("editAccountHolder");
const editAccountType = document.getElementById("editAccountType");
const saveProfileBtn = document.getElementById("saveProfileBtn");
const cancelProfileBtn = document.getElementById("cancelProfileBtn");

// Multiple account management elements.
const accountSelector = document.getElementById("accountSelector");
const showCreateAccountBtn = document.getElementById("showCreateAccountBtn");
const createAccountForm = document.getElementById("createAccountForm");
const newAccountHolder = document.getElementById("newAccountHolder");
const newAccountNumber = document.getElementById("newAccountNumber");
const newAccountType = document.getElementById("newAccountType");
const createAccountBtn = document.getElementById("createAccountBtn");
const cancelCreateAccountBtn = document.getElementById("cancelCreateAccountBtn");

// Display all accounts in the account selector.
function renderAccountSelector() {
  accountSelector.innerHTML = "";

  accountManager.getAllAccounts().forEach((account) => {
    const option = document.createElement("option");

    option.value = account.accountNumber;
    option.textContent =
      `${account.accountHolder} - ${account.accountType} (${account.accountNumber})`;

    accountSelector.appendChild(option);
  });

  accountSelector.value = accountManager.activeAccountNumber;
}

// Open the create account form.
showCreateAccountBtn.addEventListener("click", () => {
  createAccountForm.hidden = false;
});

// Cancel account creation.
cancelCreateAccountBtn.addEventListener("click", () => {
  createAccountForm.hidden = true;
});

// Create a new account.
createAccountBtn.addEventListener("click", () => {
  try {
    const account = accountManager.createAccount(
      newAccountHolder.value.trim(),
      newAccountNumber.value.trim(),
      newAccountType.value
    );

myAccount = accountManager.switchAccount(account.accountNumber);
    renderAccountSelector();
saveAccountData();
render();
    createAccountForm.hidden = true;

    newAccountHolder.value = "";
    newAccountNumber.value = "";
    newAccountType.value = "Savings";

    showStatus("Account created successfully.", "success");
  } catch (error) {
    showStatus(error.message, "error");
  }
});

// Switch between accounts.
accountSelector.addEventListener("change", () => {
  try {
    myAccount = accountManager.switchAccount(accountSelector.value);

    saveAccountData();
    render();
  } catch (error) {
    showStatus(error.message, "error");
  }
});

// Display the account and transaction history.
function render() {

  // Update the active account profile.
document.getElementById("accountHolder").textContent =
  myAccount.accountHolder;

document.getElementById("accountNumber").textContent =
  myAccount.accountNumber;

document.getElementById("accountType").textContent =
  myAccount.accountType;

document.getElementById("dateCreated").textContent =
  myAccount.dateCreated.toLocaleDateString();
  balanceEl.textContent = fmtCents(myAccount.balanceCents);

  // Clear the old table rows before drawing them again.
  ledgerBody.innerHTML = "";

  // Read the current filter selections.
  const selectedType = transactionFilter.value;
  const searchAmount = amountSearch.value.trim();

  // Convert the search amount into cents.
  const searchCents =
    searchAmount === "" ? null : Math.round(Number(searchAmount) * 100);

  // Calculate the running balance using the complete history.
  let runningBalanceCents = 0;

  const transactionsWithBalances = myAccount.transactions.map(
    (transaction, index) => {
      runningBalanceCents +=
        transaction.type === "deposit"
          ? transaction.amountCents
          : -transaction.amountCents;

      return {
        transaction,
        index,
        runningBalanceCents,
      };
    },
  );

  // Apply the selected filters.
  const filteredTransactions = transactionsWithBalances.filter(
    ({ transaction }) => {
      const matchesType =
        selectedType === "all" || transaction.type === selectedType;

      const matchesAmount =
        searchCents === null || transaction.amountCents === searchCents;

      return matchesType && matchesAmount;
    },
  );

  // Sort the filtered transactions.
  const sortOrder = sortTransactions.value;

  filteredTransactions.sort((a, b) => {
    switch (sortOrder) {
      case "oldest":
        return a.index - b.index;

      case "highest":
        return b.transaction.amountCents - a.transaction.amountCents;

      case "lowest":
        return a.transaction.amountCents - b.transaction.amountCents;

      case "newest":
      default:
        return b.index - a.index;
    }
  });

  // Display the filtered transactions.
  filteredTransactions.forEach(
    ({ transaction, index, runningBalanceCents }) => {
      const tr = document.createElement("tr");

      tr.innerHTML = `
        <td>${String(index + 1).padStart(2, "0")}</td>
        <td>${fmtDate(transaction.date)}</td>
        <td>
          <span class="tag ${transaction.type}">
            ${transaction.type}
          </span>
        </td>
        <td class="num">
          ${transaction.type === "deposit" ? "+" : "−"}${fmtCents(transaction.amountCents)}
        </td>
        <td class="num">${fmtCents(runningBalanceCents)}</td>
        <td>
          <button
            class="btn-delete"
            data-id="${transaction.id}"
            type="button"
         >
            Delete
          </button>
         </td>
      `;

      ledgerBody.appendChild(tr);
    },
  );

  // Update the number of visible transactions.
  const transactionCount = filteredTransactions.length;

  countsEl.textContent = `${transactionCount} ${
    transactionCount === 1 ? "entry" : "entries"
  }`;

  // Show an appropriate empty-state message.
  emptyState.style.display = transactionCount === 0 ? "block" : "none";

  if (myAccount.transactions.length === 0) {
    emptyState.textContent =
      "No entries yet — make a deposit to open the ledger.";
  } else {
    emptyState.textContent = "No transactions match your filters.";
  }

  // Calculate totals using the complete transaction history.
  const depositTotalCents = myAccount.transactions
    .filter((transaction) => transaction.type === "deposit")
    .reduce((total, transaction) => {
      return total + transaction.amountCents;
    }, 0);

  const withdrawalTotalCents = myAccount.transactions
    .filter((transaction) => transaction.type === "withdraw")
    .reduce((total, transaction) => {
      return total + transaction.amountCents;
    }, 0);

  // Display deposit and withdrawal totals.
  depositTotalEl.textContent = depositTotalCents
    ? `Deposits: ${fmtCents(depositTotalCents)}`
    : "Deposits: —";

  withdrawTotalEl.textContent = withdrawalTotalCents
    ? `Withdrawals: ${fmtCents(withdrawalTotalCents)}`
    : "Withdrawals: —";
}


// Display success and error messages.
function showStatus(message, kind) {
  statusEl.textContent = message;
  statusEl.className = "status" + (kind ? ` ${kind}` : "");
}

// Open the account profile editing form.
editProfileBtn.addEventListener("click", () => {
  editAccountHolder.value = myAccount.accountHolder;
  editAccountType.value = myAccount.accountType;

  editProfileForm.hidden = false;
});

// Cancel profile editing.
cancelProfileBtn.addEventListener("click", () => {
  editProfileForm.hidden = true;
});

// Save updated account profile information.
saveProfileBtn.addEventListener("click", () => {
  const newAccountHolder = editAccountHolder.value.trim();
  const newAccountType = editAccountType.value;

  if (newAccountHolder === "") {
    showStatus("Account holder name is required.", "error");
    return;
  }

  if (!["Savings", "Checking"].includes(newAccountType)) {
    showStatus("Please select a valid account type.", "error");
    return;
  }

  myAccount.accountHolder = newAccountHolder;
  myAccount.accountType = newAccountType;

  document.getElementById("accountHolder").textContent =
    myAccount.accountHolder;

  document.getElementById("accountType").textContent =
    myAccount.accountType;

  saveAccountData();

  editProfileForm.hidden = true;

  showStatus("Account profile updated successfully.", "success");
});


// Handle deposits and withdrawals.
function handleTransaction(type) {
  const input = document.getElementById(
    type === "deposit" ? "depositInput" : "withdrawInput",
  );

  const amount = input.value.trim() === "" ? NaN : Number(input.value);

  if (!Number.isFinite(amount)) {
    showStatus(`Enter an amount to ${type}.`, "error");
    return;
  }

  const result =
    type === "deposit" ? myAccount.deposit(amount) : myAccount.withdraw(amount);

  const success = result.startsWith("Successfully");

  showStatus(result, success ? "success" : "error");

  if (success) {
    input.value = "";
  }

  if (success) {
    saveAccountData();
  }

  render();
}

// Deposit button.
document.getElementById("depositBtn").addEventListener("click", () => {
  handleTransaction("deposit");
});

// Withdrawal button.
document.getElementById("withdrawBtn").addEventListener("click", () => {
  handleTransaction("withdraw");
});

exportCsvBtn.addEventListener("click", exportTransactionsToCSV);

// Allow Enter to submit a deposit or withdrawal.
[
  document.getElementById("depositInput"),
  document.getElementById("withdrawInput"),
].forEach((input) => {
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();

      const buttonId =
        input.id === "depositInput" ? "depositBtn" : "withdrawBtn";

      document.getElementById(buttonId).click();
    }
  });
});

// Handle transaction deletion.
ledgerBody.addEventListener("click", (event) => {
  const deleteButton = event.target.closest(".btn-delete");

  if (!deleteButton) {
    return;
  }

  const transactionId = Number(deleteButton.dataset.id);

  const confirmed = confirm(
    "Are you sure you want to delete this transaction?",
  );

  if (!confirmed) {
    return;
  }

  const result = myAccount.deleteTransaction(transactionId);

  const success = result === "Transaction deleted successfully.";

  showStatus(result, success ? "success" : "error");

  if (success) {
    saveAccountData();
  }

  render();
});

// Update the ledger when the transaction type changes.
transactionFilter.addEventListener("change", render);

// Update the ledger while searching by amount.
amountSearch.addEventListener("input", render);

sortTransactions.addEventListener("change", render);
// Display the initial account state.
// Restore saved account data when the application starts.
// Restore saved account data when the application starts.
loadAccountData();

// Display all available accounts.
renderAccountSelector();

// Display the restored account profile.
document.getElementById("accountHolder").textContent =
  myAccount.accountHolder;

document.getElementById("accountNumber").textContent =
  myAccount.accountNumber;

document.getElementById("accountType").textContent =
  myAccount.accountType;

document.getElementById("dateCreated").textContent =
  myAccount.dateCreated.toLocaleDateString();

// Display the restored account and transaction history.
render();

function exportTransactionsToCSV() {
  const transactions = myAccount.transactions;

  if (transactions.length === 0) {
    showStatus("There are no transactions to export.", "error");
    return;
  }

  const headers = ["ID", "Date", "Type", "Amount", "Balance"];

  let runningBalanceCents = 0;

  const rows = transactions.map((transaction) => {
    if (transaction.type === "deposit") {
      runningBalanceCents += transaction.amountCents;
    } else {
      runningBalanceCents -= transaction.amountCents;
    }

    return [
      transaction.id,
      transaction.date.toLocaleString(),
      transaction.type,
      (transaction.amountCents / 100).toFixed(2),
      (runningBalanceCents / 100).toFixed(2),
    ];
  });

  const csvContent = [headers, ...rows]
    .map((row) =>
      row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","),
    )
    .join("\n");

  const blob = new Blob([csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "bank-transactions.csv";
  link.click();

  URL.revokeObjectURL(url);

  showStatus("Transactions exported successfully.", "success");
}
