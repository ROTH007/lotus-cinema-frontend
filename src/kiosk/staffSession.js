// The kiosk staff unlock, kept in this tab's sessionStorage only (never localStorage).
const TOKEN_KEY = "kioskStaffToken";
const EXPIRY_KEY = "kioskStaffExpiry";

export const staffUnlocked = () => !!sessionStorage.getItem(TOKEN_KEY) && Number(sessionStorage.getItem(EXPIRY_KEY)) > Date.now();

// sent with each agent call; the backend refuses to scan or print without it
export const staffToken = () => (staffUnlocked() ? sessionStorage.getItem(TOKEN_KEY) : null);

export const saveStaff = (token, expiresInSeconds) => {
  sessionStorage.setItem(TOKEN_KEY, token);
  sessionStorage.setItem(EXPIRY_KEY, String(Date.now() + expiresInSeconds * 1000));
};

export const lockStaff = () => {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(EXPIRY_KEY);
};
