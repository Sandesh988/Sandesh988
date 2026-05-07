import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext'
import { AccountProvider } from './context/AccountContext'
import { TransactionProvider } from './context/TransactionContext'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <AccountProvider>
        <TransactionProvider>
          <App />
        </TransactionProvider>
      </AccountProvider>
    </AuthProvider>
  </StrictMode>
)