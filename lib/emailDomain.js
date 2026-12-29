import { createHash } from "crypto";

const FREEMAIL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "msn.com",
  "yahoo.com",
  "yahoo.co.uk",
  "icloud.com",
  "me.com",
  "mac.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
  "zoho.com",
  "mail.com",
  "gmx.com",
  "yandex.com",
]);

export function normalizeZipCode(value) {
  const digits = String(value || "").replace(/\D/g, "");
  return digits;
}

export function emailDomainForCompany(email) {
  const normalized = String(email || "").trim().toLowerCase();
  const at = normalized.lastIndexOf("@");
  if (at < 0) return "";
  const domain = normalized.slice(at + 1).trim();
  if (!domain) return "";
  if (FREEMAIL_DOMAINS.has(domain)) {
    return createHash("sha256").update(normalized).digest("hex").slice(0, 32);
  }
  return domain;
}

export function companyIdFromZipAndDomain(zipCode, domainSegment) {
  const zip = normalizeZipCode(zipCode);
  const segment = String(domainSegment || "").trim();
  if (!zip || !segment) return "";
  return `Data::Company::${zip}::${segment}`;
}