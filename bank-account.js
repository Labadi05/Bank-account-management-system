
export default class BankAccount {
 constructor(accountHolder, accountNumber, accountType = "Savings") {
  // Store account profile information.
  this.accountHolder = accountHolder;
  this.accountNumber = accountNumber;
  this.accountType = accountType;
  this.dateCreated = new Date();
  this.validateAccountDetails();

  // Store money in cents to avoid floating-point errors.
  this.balanceCents = 0;
  this.transactions = [];
  this.nextTransactionId = 1;
}


validateAccountDetails() {
  if (
    typeof this.accountHolder !== "string" ||
    this.accountHolder.trim() === ""
  ) {
    throw new Error("Account holder name is required.");
  }

  if (
    typeof this.accountNumber !== "string" ||
    !/^\d{8}$/.test(this.accountNumber)
  ) {
    throw new Error("Account number must contain exactly 8 digits.");
  }

  if (!["Savings", "Checking"].includes(this.accountType)) {
    throw new Error("Account type must be Savings or Checking.");
  }
}


  // Convert cents into a dollar amount for the interface.
  get balance() {
    return this.balanceCents / 100;
  }

  // Validate and convert a dollar amount into cents.
  convertToCents(amount) {
    if (
      typeof amount !== "number" ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      return null;
    }

    const cents = Math.round(amount * 100);

    // Reject amounts with more than two decimal places.
    if (
      cents > Number.MAX_SAFE_INTEGER ||
      Math.abs(amount * 100 - cents) > 0.000001
    ) {
      return null;
    }

    return cents;
  }

  deposit(amount) {
    const cents = this.convertToCents(amount);

    if (cents === null) {
      return "Enter a valid deposit amount with up to two decimal places.";
    }

    if (!Number.isSafeInteger(this.balanceCents + cents)) {
      return "Deposit exceeds the maximum supported account balance.";
    }

     this.balanceCents += cents;

    this.transactions.push({
      id: this.nextTransactionId++,
      type: "deposit",
      amountCents: cents,
      amount: cents / 100,
      date: new Date()
    });

    return `Successfully deposited $${(cents / 100).toFixed(2)}. New balance: $${this.balance.toFixed(2)}`;
  }

  withdraw(amount) {
    const cents = this.convertToCents(amount);

    if (cents === null) {
      return "Enter a valid withdrawal amount with up to two decimal places.";
    }

    if (cents > this.balanceCents) {
      return "Insufficient balance.";
    }

    this.balanceCents -= cents;

    this.transactions.push({
      id: this.nextTransactionId++,
      type: "withdraw",
      amountCents: cents,
      amount: cents / 100,
      date: new Date()
    });

    return `Successfully withdrew $${(cents / 100).toFixed(2)}. New balance: $${this.balance.toFixed(2)}`;
  }

  checkBalance() {
    return `Current balance: $${this.balance.toFixed(2)}`;
  }

  listAllDeposits() {
    const deposits = this.transactions
      .filter(transaction => transaction.type === "deposit")
      .map(transaction => transaction.amount);

    return `Deposits: ${deposits.join(", ")}`;
  }

  listAllWithdrawals() {
    const withdrawals = this.transactions
      .filter(transaction => transaction.type === "withdraw")
      .map(transaction => transaction.amount);

    return `Withdrawals: ${withdrawals.join(", ")}`;
  }

  listAllTransactions() {
    return this.transactions
      .map(transaction =>
        `${transaction.type}: $${transaction.amount.toFixed(2)} on ${transaction.date.toLocaleString()}`
      )
      .join(" | ");
  }
deleteTransaction(transactionId) {
  const transactionIndex = this.transactions.findIndex(
    transaction => transaction.id === transactionId
  );

  if (transactionIndex === -1) {
    return "Transaction not found.";
  }

  // Remove the selected transaction.
  this.transactions.splice(transactionIndex, 1);

  // Recalculate the account balance from the remaining history.
  this.balanceCents = this.transactions.reduce(
    (balance, transaction) => {
      return transaction.type === "deposit"
        ? balance + transaction.amountCents
        : balance - transaction.amountCents;
    },
    0
  );

  return "Transaction deleted successfully.";
}
}
