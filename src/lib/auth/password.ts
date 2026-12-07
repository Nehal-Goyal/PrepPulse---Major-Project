import commonPasswords from "../../../data/common-passwords.json";

const COMMON_PASSWORD_SET = new Set(
  (commonPasswords as string[]).map((p) => p.toLowerCase())
);

export type PasswordStrengthLabel = "Weak" | "Fair" | "Good" | "Strong";

export interface PasswordRuleResults {
  minLength: boolean;
  maxLength: boolean;
  uppercase: boolean;
  lowercase: boolean;
  number: boolean;
  special: boolean;
  noSpaces: boolean;
  noPersonalInfo: boolean;
  notCommon: boolean;
}

export interface PasswordValidationResult {
  rules: PasswordRuleResults;
  isValid: boolean;
  strength: PasswordStrengthLabel;
  metCount: number;
  totalCount: number;
  errors: string[];
}

export interface PasswordContext {
  email?: string;
  name?: string;
}

function extractEmailLocalPart(email?: string): string {
  if (!email) return "";
  const atIndex = email.indexOf("@");
  const local = (atIndex >= 0 ? email.slice(0, atIndex) : email).trim().toLowerCase();
  return local.length >= 3 ? local : "";
}

function extractFirstName(name?: string): string {
  if (!name) return "";
  const first = name.trim().split(/\s+/)[0]?.toLowerCase() ?? "";
  return first.length >= 3 ? first : "";
}

/**
 * Pure password validation and strength calculation shared by client and server.
 */
export function validatePassword(
  password: string,
  context: PasswordContext = {}
): PasswordValidationResult {
  const minLength = password.length >= 8;
  const maxLength = password.length <= 64;
  const uppercase = /[A-Z]/.test(password);
  const lowercase = /[a-z]/.test(password);
  const number = /[0-9]/.test(password);
  const special = /[^A-Za-z0-9\s]/.test(password);
  const noSpaces = !/\s/.test(password);

  const lowerPassword = password.toLowerCase();
  const emailPart = extractEmailLocalPart(context.email);
  const firstName = extractFirstName(context.name);

  const containsEmailPart = emailPart.length > 0 && lowerPassword.includes(emailPart);
  const containsFirstName = firstName.length > 0 && lowerPassword.includes(firstName);
  const noPersonalInfo = !containsEmailPart && !containsFirstName;

  const notCommon =
    password.length > 0 && !COMMON_PASSWORD_SET.has(lowerPassword);

  const rules: PasswordRuleResults = {
    minLength,
    maxLength,
    uppercase,
    lowercase,
    number,
    special,
    noSpaces,
    noPersonalInfo,
    notCommon,
  };

  const errors: string[] = [];
  if (!minLength) errors.push("Password must be at least 8 characters.");
  if (!maxLength) errors.push("Password must be 64 characters or fewer.");
  if (!uppercase) errors.push("Include at least one uppercase letter.");
  if (!lowercase) errors.push("Include at least one lowercase letter.");
  if (!number) errors.push("Include at least one number.");
  if (!special) errors.push("Include at least one special character.");
  if (!noSpaces) errors.push("Password cannot contain spaces.");
  if (!noPersonalInfo) {
    errors.push("Password must not contain your email name or first name.");
  }
  if (!notCommon && password.length > 0) {
    errors.push("Password is too common. Choose a less predictable one.");
  }

  const checklistValues = [
    minLength,
    maxLength,
    uppercase,
    lowercase,
    number,
    special,
    noSpaces,
    noPersonalInfo,
    notCommon,
  ];
  const metCount = checklistValues.filter(Boolean).length;
  const totalCount = checklistValues.length;
  const isValid = metCount === totalCount;

  let strength: PasswordStrengthLabel = "Weak";
  if (password.length === 0) {
    strength = "Weak";
  } else if (isValid && password.length >= 12) {
    strength = "Strong";
  } else if (isValid || (metCount >= 7 && minLength)) {
    strength = "Good";
  } else if (metCount >= 5 && minLength) {
    strength = "Fair";
  }

  return {
    rules,
    isValid,
    strength,
    metCount,
    totalCount,
    errors,
  };
}
