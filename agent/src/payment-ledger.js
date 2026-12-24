import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseAtomic } from "./money.js";

const DEFAULT_LEDGER_FILE = fileURLToPath(new URL("../data/payments.json", import.meta.url));

const RESERVING_STATES = new Set(["pending", "settled", "unknown"]);
const ALL_STATES = new Set(["pending", "settled", "failed", "unknown"]);
const OPEN_STATES = new Set(["pending", "unknown"]);

export class LedgerError extends Error {
  constructor(message) {
    super(message);
    this.name = "LedgerError";
  }
}

export class LedgerConflictError extends LedgerError {
  constructor(message) {
    super(message);
    this.name = "LedgerConflictError";
  }
}

export function getLedgerFile() {
  return process.env.PAYMENTS_FILE || DEFAULT_LEDGER_FILE;
}

export function outstandingAtomic(payments, agentId) {
  let total = 0n;
  for (const payment of Object.values(payments || {})) {
    if (String(payment.agentId) !== String(agentId)) continue;
    if (!RESERVING_STATES.has(payment.status)) continue;
    total += parseAtomic(payment.amountAtomic);
  }
  return total;
}

// One server process only: the locks below do not work across processes.
export class PaymentLedger {
  #file;
  #writeChain = Promise.resolve();
  #agentLocks = new Map();

  constructor({ file = getLedgerFile() } = {}) {
    this.#file = file;
  }

  async #read() {
    let raw;
    try {
      raw = await fs.readFile(this.#file, "utf8");
    } catch (err) {
      if (err && err.code === "ENOENT") return { version: 1, payments: {} };
      throw err;
    }

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new LedgerError("Payment ledger is not valid JSON; refusing to continue.");
    }

    const payments = parsed?.payments;
    if (!payments || typeof payments !== "object" || Array.isArray(payments)) {
      throw new LedgerError("Payment ledger has an invalid payments map; refusing to continue.");
    }

    for (const [id, entry] of Object.entries(payments)) {
      if (!entry || typeof entry !== "object" || !ALL_STATES.has(entry.status)) {
        throw new LedgerError(`Payment ledger entry ${id} is invalid; refusing to continue.`);
      }
      parseAtomic(entry.amountAtomic);
    }

    return { version: 1, payments };
  }

  async #write(data) {
    await fs.mkdir(path.dirname(this.#file), { recursive: true });
    const tmp = `${this.#file}.${process.pid}.tmp`;
    await fs.writeFile(tmp, `${JSON.stringify({ version: 1, payments: data.payments }, null, 2)}\n`, "utf8");
    await fs.rename(tmp, this.#file);
  }

  #mutate(update) {
    const run = async () => {
      const data = await this.#read();
      const result = await update(data.payments);
      await this.#write(data);
      return result;
    };
    const next = this.#writeChain.then(run, run);
    this.#writeChain = next.then(() => {}, () => {});
    return next;
  }

  withAgentLock(agentId, fn) {
    const key = String(agentId);
    const previous = this.#agentLocks.get(key) ?? Promise.resolve();
    const next = previous.then(fn, fn);
    this.#agentLocks.set(key, next.then(() => {}, () => {}));
    return next;
  }

  async list() {
    return (await this.#read()).payments;
  }

  async get(paymentId) {
    return (await this.list())[paymentId] ?? null;
  }

  async outstandingFor(agentId) {
    return outstandingAtomic(await this.list(), agentId);
  }

  async reserve({ paymentId, idempotencyKey, agentId, amountAtomic, resourceUrl }) {
    const amount = parseAtomic(amountAtomic);

    return this.#mutate((payments) => {
      if (payments[paymentId]) {
        throw new LedgerConflictError(`Payment ${paymentId} already exists.`);
      }
      if (idempotencyKey) {
        const used = Object.values(payments).find(
          (entry) => entry.idempotencyKey === idempotencyKey && RESERVING_STATES.has(entry.status)
        );
        if (used) {
          throw new LedgerConflictError(`Idempotency key already used by payment ${used.paymentId}.`);
        }
      }

      const now = new Date().toISOString();
      const entry = {
        paymentId,
        idempotencyKey: idempotencyKey ?? null,
        agentId: String(agentId),
        amountAtomic: amount.toString(),
        resourceUrl,
        status: "pending",
        createdAt: now,
        updatedAt: now,
      };
      payments[paymentId] = entry;
      return entry;
    });
  }

  #transition(paymentId, status, patch) {
    return this.#mutate((payments) => {
      const entry = payments[paymentId];
      if (!entry) throw new LedgerError(`Unknown payment ${paymentId}.`);
      if (!OPEN_STATES.has(entry.status)) {
        throw new LedgerConflictError(`Payment ${paymentId} is already ${entry.status}.`);
      }
      const updated = { ...entry, ...patch, status, updatedAt: new Date().toISOString() };
      payments[paymentId] = updated;
      return updated;
    });
  }

  async markSettled(paymentId, { transaction, settledAtomic } = {}) {
    return this.#transition(paymentId, "settled", {
      transaction: transaction ?? null,
      settledAtomic: settledAtomic === undefined ? null : parseAtomic(settledAtomic).toString(),
    });
  }

  async markFailed(paymentId, reason) {
    return this.#transition(paymentId, "failed", { reason: String(reason ?? "failed") });
  }

  async markUnknown(paymentId, reason) {
    return this.#transition(paymentId, "unknown", { reason: String(reason ?? "unknown") });
  }
}