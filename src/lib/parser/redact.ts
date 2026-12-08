const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

// Matches phone numbers like +91 98765 43210, (555) 123-4567, +1-800-555-0199, 9876543210
// while avoiding 4-digit year ranges like 2022 - 2026.
const PHONE_REGEX =
  /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?\d{3,4}[\s.-]?\d{3,4}|\b\d{5}[\s.-]\d{5}\b|\b\d{3}[\s.-]\d{3}[\s.-]\d{4}\b|\b[6-9]\d{9}\b)/g;

/**
 * Redacts email addresses and phone numbers from resume text before saving.
 */
export function redactContactInfo(text: string): string {
  return text
    .replace(EMAIL_REGEX, "[REDACTED_EMAIL]")
    .replace(PHONE_REGEX, "[REDACTED_PHONE]");
}
