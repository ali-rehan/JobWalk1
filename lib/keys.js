export function normalizePhone(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  if (String(value).trim().startsWith("+")) return `+${digits}`;
  return `+${digits}`;
}

export function normalizeEmail(value) {
  return String(value || "").trim().toLowerCase();
}

export function personKeysFromEmail(email) {
  const key = `Data::Company::Resource::Person::ContractorCheckIn::${email}`;
  return { pk1: key, sk1: key };
}

export function accountPersonPk(email) {
  return `Account::Data::Company::Resource::Person::ContractorCheckIn::${normalizeEmail(email)}`;
}

export function phoneGsiKeys(mobile) {
  const key = `phone::ContractorCheckIn::${mobile}`;
  return { gsi1Pk2: key };
}

export function otpKeys(channel, identifier) {
  const pk1 = `OTP::ContractorCheckIn::${channel}::${identifier}`;
  return { pk1, sk1: pk1 };
}

export function projectOwnerGsi(email) {
  return `projects::ContractorCheckIn::${email}`;
}

function legacyPersonFields(item) {
  return {
    name: String(item.field1 ?? item.Activefield1 ?? "").trim(),
    email: normalizeEmail(item.email),
    mobile: normalizePhone(item.mobile),
    companyName: String(item.CompanyName ?? item.companyName ?? "").trim(),
    companyAddress: String(
      item.Address ?? item.Location?.address ?? "",
    ).trim(),
    type: item.CustomerType ?? "ContractorCheckIn",
  };
}

function dataFromItem(item) {
  if (typeof item.dataJSON === "string") {
    try {
      const parsed = JSON.parse(item.dataJSON);
      if (parsed && typeof parsed === "object") return parsed;
    } catch {
      /* fall through to legacy fields */
    }
  }

  if (
    item.dataJSON &&
    typeof item.dataJSON === "object" &&
    !Array.isArray(item.dataJSON)
  ) {
    const nested = item.dataJSON;
    return {
      ...legacyPersonFields(item),
      ...nested,
      email: normalizeEmail(nested.email ?? item.email),
      mobile: normalizePhone(nested.mobile ?? item.mobile),
      name: String(
        nested.name ?? item.field1 ?? item.Activefield1 ?? "",
      ).trim(),
    };
  }

  return legacyPersonFields(item);
}

export function parseData(item) {
  if (!item) return null;
  return { ...item, data: dataFromItem(item) };
}
