const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:4000/api";

export async function apiFetch(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    ...options
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.message || "Request failed");
  }

  return payload;
}

export function getOfficerToken() {
  return localStorage.getItem("safetip_officer_token");
}

export function setOfficerSession(token, officer) {
  localStorage.setItem("safetip_officer_token", token);
  localStorage.setItem("safetip_officer_profile", JSON.stringify(officer));
}

export function clearOfficerSession() {
  localStorage.removeItem("safetip_officer_token");
  localStorage.removeItem("safetip_officer_profile");
}

export function getOfficerProfile() {
  const raw = localStorage.getItem("safetip_officer_profile");
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function getCitizenToken() {
  return localStorage.getItem("safetip_citizen_token");
}

export function setCitizenToken(token) {
  localStorage.setItem("safetip_citizen_token", token);
}
