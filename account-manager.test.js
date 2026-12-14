import { test } from "node:test";
import assert from "node:assert";
import AccountManager from "./account-manager.js";

test("should create a new account", () => {
  const manager = new AccountManager();

  const account = manager.createAccount(
    "Test User",
    "12345678",
    "Savings"
  );

  assert.strictEqual(account.accountHolder, "Test User");
  assert.strictEqual(account.accountNumber, "12345678");
  assert.strictEqual(account.accountType, "Savings");
});

test("should prevent duplicate account numbers", () => {
  const manager = new AccountManager();

  manager.createAccount("User One", "12345678");

  assert.throws(
    () => manager.createAccount("User Two", "12345678"),
    /Account number already exists/
  );
});

test("should find an account by account number", () => {
  const manager = new AccountManager();

  manager.createAccount("Test User", "12345678");

  const account = manager.findAccount("12345678");

  assert.strictEqual(account.accountHolder, "Test User");
});

test("should return null for an unknown account", () => {
  const manager = new AccountManager();

  assert.strictEqual(manager.findAccount("99999999"), undefined);
});

test("should activate the first created account", () => {
  const manager = new AccountManager();

  manager.createAccount("Test User", "12345678");

  assert.strictEqual(
    manager.getActiveAccount().accountNumber,
    "12345678"
  );
});

test("should switch between accounts", () => {
  const manager = new AccountManager();

  manager.createAccount("User One", "12345678");
  manager.createAccount("User Two", "87654321");

  manager.switchAccount("87654321");

  assert.strictEqual(
    manager.getActiveAccount().accountNumber,
    "87654321"
  );
});

test("should reject switching to an unknown account", () => {
  const manager = new AccountManager();

  assert.throws(
    () => manager.switchAccount("99999999"),
    /Account not found/
  );
});

test("should return all accounts", () => {
  const manager = new AccountManager();

  manager.createAccount("User One", "12345678");
  manager.createAccount("User Two", "87654321");

  assert.strictEqual(manager.getAllAccounts().length, 2);
});