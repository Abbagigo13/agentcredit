import fs from "node:fs";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";

const envFile = fileURLToPath(new URL("../.env", import.meta.url));
let text = fs.existsSync(envFile) ? fs.readFileSync(envFile, "utf8") : "";

const read = (name) =>
  text.match(new RegExp(`^${name}[ \\t]*=[ \\t]*(.*)$`, "m"))?.[1].trim() || "";

// Adds a value only if the name is missing or empty.
function setIfEmpty(name, value) {
  if (read(name)) return;
  const emptyLine = new RegExp(`^${name}[ \\t]*=[ \\t]*\\r?$`, "m");
  if (emptyLine.test(text)) {
    text = text.replace(emptyLine, `${name}=${value}`);
  } else {
    if (text && !text.endsWith("\n")) text += "\n";
    text += `${name}=${value}\n`;
  }
}

setIfEmpty("PAYER_PRIVATE_KEY", generatePrivateKey());

if (!read("MERCHANT_ADDRESS")) {
  const merchantKey = generatePrivateKey();
  setIfEmpty("MERCHANT_PRIVATE_KEY", merchantKey);
  setIfEmpty("MERCHANT_ADDRESS", privateKeyToAccount(read("MERCHANT_PRIVATE_KEY")).address);
}

setIfEmpty("PURCHASE_API_TOKEN", randomBytes(32).toString("hex"));

fs.writeFileSync(envFile, text, "utf8");

console.log("Payer address:   ", privateKeyToAccount(read("PAYER_PRIVATE_KEY")).address);
console.log("Merchant address:", read("MERCHANT_ADDRESS"));