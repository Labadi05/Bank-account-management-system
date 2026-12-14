import BankAccount from "./bank-account.js";

class AccountManager {
  constructor() {
    this.accounts = [];
    this.activeAccountNumber = null;
  }

  createAccount(accountHolder, accountNumber, accountType = "Savings") {
    const existingAccount = this.findAccount(accountNumber);

    if (existingAccount) {
      throw new Error("Account number already exists.");
    }

    const account = new BankAccount(
      accountHolder,
      accountNumber,
      accountType
    );

    this.accounts.push(account);

    if (this.activeAccountNumber === null) {
      this.activeAccountNumber = accountNumber;
    }

    return account;
  }

  findAccount(accountNumber) {
    return this.accounts.find(
      (account) => account.accountNumber === accountNumber
    );
  }

  getActiveAccount() {
    return this.findAccount(this.activeAccountNumber);
  }

  switchAccount(accountNumber) {
    const account = this.findAccount(accountNumber);

    if (!account) {
      throw new Error("Account not found.");
    }

    this.activeAccountNumber = accountNumber;

    return account;
  }

  getAllAccounts() {
    return [...this.accounts];
  }
}

export default AccountManager;