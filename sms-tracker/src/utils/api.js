// ── API Layer ────────────────────────────────────────────────────────────────
// All backend communication lives here.
// Components never call fetch() directly.

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

// ── Generic request wrapper ───────────────────────────────────────────────────
async function request(path, options = {}) {
  try {
    const response = await fetch(`${BASE_URL}${path}`, options)
    const data     = await response.json()

    if (!response.ok) {
      throw new Error(data.message || `Request failed: ${response.status}`)
    }

    return data
  } catch (error) {
    throw new Error(error.message || 'Network error. Is the backend running?')
  }
}

// ── Auth headers helper ───────────────────────────────────────────────────────
function authHeaders(token) {
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

// ── Auth ──────────────────────────────────────────────────────────────────────
export async function loginUser({ emailOrPhone, password }) {
  return request('/auth/login', {
    method:  'POST',
    headers: authHeaders(),
    body:    JSON.stringify({ emailOrPhone, password }),
  })
}

export async function registerUser({ name, email, phone, password }) {
  return request('/auth/register', {
    method:  'POST',
    headers: authHeaders(),
    body:    JSON.stringify({ name, email, phone, password }),
  })
}

export async function getMe(token) {
  return request('/auth/me', {
    headers: authHeaders(token),
  })
}

// ── Accounts ──────────────────────────────────────────────────────────────────
export async function fetchAccounts(token) {
  return request('/accounts', {
    headers: authHeaders(token),
  })
}

export async function createAccount({ bankName, accountNumber, balance }, token) {
  return request('/accounts', {
    method:  'POST',
    headers: authHeaders(token),
    body:    JSON.stringify({ bankName, accountNumber, balance }),
  })
}

export async function deleteAccount(accountId, token) {
  return request(`/accounts/${accountId}`, {
    method:  'DELETE',
    headers: authHeaders(token),
  })
}

// ── Transactions ──────────────────────────────────────────────────────────────
export async function fetchTransactions(accountId, token, filters = {}) {
  const params = new URLSearchParams({ accountId, ...filters })
  return request(`/transactions?${params}`, {
    headers: authHeaders(token),
  })
}

export async function postTransactions(transactions, token) {
  return request('/transactions', {
    method:  'POST',
    headers: authHeaders(token),
    body:    JSON.stringify({ transactions }),
  })
}

export async function deleteTransaction(id, token) {
  return request(`/transactions/${id}`, {
    method:  'DELETE',
    headers: authHeaders(token),
  })
}

export async function fetchSummary(accountId, days, token) {
  return request(`/transactions/summary?accountId=${accountId}&days=${days}`, {
    headers: authHeaders(token),
  })
}