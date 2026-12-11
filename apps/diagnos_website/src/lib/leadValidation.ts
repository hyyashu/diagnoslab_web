/* Shared by the site-wide enquiry form and the paid landing page form, so
   both accept exactly the same input. */

export const NAME_MIN_LENGTH = 2;
export const NAME_MAX_LENGTH = 100;
export const PHONE_LENGTH = 10;

export function validateName(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return "Name is required.";
  if (trimmed.length < NAME_MIN_LENGTH)
    return `Name must be at least ${NAME_MIN_LENGTH} characters.`;
  if (trimmed.length > NAME_MAX_LENGTH)
    return `Name must be at most ${NAME_MAX_LENGTH} characters.`;
  if (!/^[\p{L}\p{M}\s.'-]+$/u.test(trimmed))
    return "Name can only contain letters and valid characters.";
  return null;
}

/* The 10-digit mobile number in what people actually type or autofill:
   spaces, dashes and brackets go, and so does a +91, 91, 0 or 0091 in front
   ("098765 43210", "+91 98765 43210" and "91-98765-43210" all become
   "9876543210"). Without this, a typed 0 or +91 used up the 10 digits the
   field kept and the number was rejected, or worse, saved with its last
   two digits cut off. */
export function normalizePhone(value: string): string {
  let digits = value.replace(/\D/g, "").replace(/^0+/, "");
  if (digits.length > PHONE_LENGTH && digits.startsWith("91")) digits = digits.slice(2).replace(/^0+/, "");
  return digits;
}

export function sanitizeName(value: string): string {
  return value.replace(/[^\p{L}\p{M}\s.'-]/gu, "");
}

export function validatePhone(phone: string): string | null {
  const digits = normalizePhone(phone);
  if (!digits) return "Phone number is required.";
  if (digits.length !== PHONE_LENGTH)
    return "Enter a valid 10-digit phone number.";
  if (!/^[6-9]\d{9}$/.test(digits))
    return "Enter a valid Indian mobile number.";
  return null;
}
