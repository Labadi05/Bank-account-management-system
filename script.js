import BankAccount from "./bank-account.js";

const myAccount = new BankAccount(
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

    // Restore saved account profile information.
if (
  typeof data.accountHolder === "string" &&
  typeof data.accountNumber === "string" &&
  ["Savings", "Checking"].includes(data.accountType) &&
  Number.isFinite(Date.parse(data.dateCreated))
) {
  myAccount.accountHolder = data.accountHolder;
  myAccount.accountNumber = data.accountNumber;
  myAccount.accountType = data.accountType;
  myAccount.dateCreated = new Date(data.dateCreated);
}

    if (
      !Array.isArray(data.transactions) ||
      !data.transactions.every(isValidTransaction) ||
      new Set(data.transactions.map((transaction) => transaction.id)).size !==
        data.transactions.length
    ) {
      console.error("Saved account data contains invalid transactions.");
      return;
    }

    // Restore transactions and convert saved dates back into Date objects.
    myAccount.transactions = data.transactions.map((transaction) => ({
      ...transaction,
      date: new Date(transaction.date),
    }));

    // Recalculate and validate the restored balance.
    let restoredBalanceCents = 0;

    for (const transaction of myAccount.transactions) {
      if (transaction.type === "deposit") {
        restoredBalanceCents += transaction.amountCents;
      } else {
        restoredBalanceCents -= transaction.amountCents;
      }

      if (
        !Number.isSafeInteger(restoredBalanceCents) ||
        restoredBalanceCents < 0
      ) {
        console.error("Saved account data contains an invalid balance.");
        myAccount.transactions = [];
        myAccount.balanceCents = 0;
        myAccount.nextTransactionId = 1;
        return;
      }
    }

    myAccount.balanceCents = restoredBalanceCents;

    // Continue assigning unique transaction IDs.
    const highestId = myAccount.transactions.reduce(
      (highest, transaction) => Math.max(highest, transaction.id),
      0,
    );

    if (!Number.isSafeInteger(highestId + 1)) {
      console.error("Cannot safely generate the next transaction ID.");
      myAccount.transactions = [];
      myAccount.balanceCents = 0;
      myAccount.nextTransactionId = 1;
      return;
    }

    myAccount.nextTransactionId = highestId + 1;
  } catch (error) {
    console.error("Could not load saved account data:", error);
  }
}

function saveAccountData() {
  const accountData = {
    accountHolder: myAccount.accountHolder,
    accountNumber: myAccount.accountNumber,
    accountType: myAccount.accountType,
    dateCreated: myAccount.dateCreated,
    transactions: myAccount.transactions,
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

// Display the account and transaction history.
function render() {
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
