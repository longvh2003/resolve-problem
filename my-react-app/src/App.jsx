import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import './App.css'

const PRICES_URL = 'https://interview.switcheo.com/prices.json'

async function fetchPrices() {
  const { data } = await axios.get(PRICES_URL)
  const map = {}
  for (const entry of data) {
    const existing = map[entry.currency]
    if (!existing || new Date(entry.date) > new Date(existing.date)) {
      map[entry.currency] = entry
    }
  }
  return Object.values(map).sort((a, b) => a.currency.localeCompare(b.currency))
}

function SwapForm({ tokens }) {
  const [fromToken, setFromToken] = useState(tokens[0])
  const [toToken, setToToken]     = useState(tokens[1])
  const [fromAmount, setFromAmount] = useState('')
  const [toAmount, setToAmount]     = useState('')
  const [confirmed, setConfirmed]   = useState(false)
  const [swapping, setSwapping]     = useState(false)

  useEffect(() => {
    setFromToken(t => tokens.find(x => x.currency === t.currency) ?? tokens[0])
    setToToken(t => tokens.find(x => x.currency === t.currency) ?? tokens[1])
  }, [tokens])

  const calcTo = (val, from, to) =>
    val && !isNaN(val) ? (parseFloat(val) * (from.price / to.price)).toFixed(6) : ''

  const handleFromAmount = (e) => {
    const val = e.target.value
    setFromAmount(val)
    setToAmount(calcTo(val, fromToken, toToken))
    setConfirmed(false)
  }

  const handleToAmount = (e) => {
    const val = e.target.value
    setToAmount(val)
    setFromAmount(calcTo(val, toToken, fromToken))
    setConfirmed(false)
  }

  const handleFromToken = (e) => {
    const token = tokens.find(t => t.currency === e.target.value)
    setFromToken(token)
    setToAmount(calcTo(fromAmount, token, toToken))
    setConfirmed(false)
  }

  const handleToToken = (e) => {
    const token = tokens.find(t => t.currency === e.target.value)
    setToToken(token)
    setToAmount(calcTo(fromAmount, fromToken, token))
    setConfirmed(false)
  }

  const handleFlip = () => {
    setSwapping(true)
    setTimeout(() => setSwapping(false), 300)
    setFromToken(toToken)
    setToToken(fromToken)
    setFromAmount(toAmount)
    setToAmount(fromAmount)
    setConfirmed(false)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (fromAmount && toAmount) setConfirmed(true)
  }

  const rate    = fromToken.price / toToken.price
  const canSwap = !!(fromAmount && toAmount && parseFloat(fromAmount) > 0)

  return (
    <form onSubmit={handleSubmit} className="swap-form">
      <div className="swap-card">
        <label className="swap-label">Amount to send</label>
        <div className="swap-row">
          <input
            id="input-amount"
            type="number"
            min="0"
            step="any"
            placeholder="0.00"
            value={fromAmount}
            onChange={handleFromAmount}
            className="amount-input"
          />
          <select value={fromToken.currency} onChange={handleFromToken} className="currency-select">
            {tokens.filter(t => t.currency !== toToken.currency).map(t => (
              <option key={t.currency} value={t.currency}>{t.currency}</option>
            ))}
          </select>
        </div>
      </div>

      <button
        type="button"
        onClick={handleFlip}
        className="flip-btn"
        style={{ transform: swapping ? 'rotate(180deg)' : 'rotate(0deg)' }}
        title="Flip currencies"
        aria-label="Swap direction"
      >
        ⇅
      </button>

      <div className="swap-card">
        <label className="swap-label">Amount to receive</label>
        <div className="swap-row">
          <input
            id="output-amount"
            type="number"
            min="0"
            step="any"
            placeholder="0.00"
            value={toAmount}
            onChange={handleToAmount}
            className="amount-input"
          />
          <select value={toToken.currency} onChange={handleToToken} className="currency-select">
            {tokens.filter(t => t.currency !== fromToken.currency).map(t => (
              <option key={t.currency} value={t.currency}>{t.currency}</option>
            ))}
          </select>
        </div>
      </div>

      {canSwap && (
        <div className="rate-bar">
          1 {fromToken.currency} ≈ {rate < 0.0001 ? rate.toExponential(4) : rate.toFixed(6)} {toToken.currency}
        </div>
      )}

      <button type="submit" className="confirm-btn" disabled={!canSwap}>
        CONFIRM SWAP
      </button>

      {confirmed && (
        <div className="swap-success">
          ✓ Swapped {fromAmount} {fromToken.currency} → {toAmount} {toToken.currency}
        </div>
      )}
    </form>
  )
}

function App() {
  const { data: tokens, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['prices'],
    queryFn: fetchPrices,
    staleTime: 60_000,
  })

  return (
    <section id="center">
      <h1>Swap</h1>

      {isLoading && (
        <div className="status-box">
          <span className="spinner">↻</span> Fetching prices…
        </div>
      )}

      {isError && (
        <div className="status-box error-box">
          <p style={{ margin: 0 }}>Failed to load prices: {error.message}</p>
          <button onClick={() => refetch()} className="retry-btn">Retry</button>
        </div>
      )}

      {tokens && <SwapForm tokens={tokens} />}
    </section>
  )
}

export default App
