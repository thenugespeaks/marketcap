// Finnhub's free plan has no index quotes (^GSPC etc.), so the index bar
// shows the ETFs that track each index.
export const INDEX_TICKERS = [
  { symbol: "SPY", name: "S&P 500 (SPY)" },
  { symbol: "DIA", name: "Dow Jones (DIA)" },
  { symbol: "QQQ", name: "Nasdaq 100 (QQQ)" },
  { symbol: "IWM", name: "Russell 2000 (IWM)" },
];

export const TRENDING_TICKERS = ["AAPL", "MSFT", "GOOGL", "AMZN", "NVDA", "TSLA", "META", "NFLX"];

export const MOVER_TICKERS = [
  ...TRENDING_TICKERS,
  "AMD", "INTC", "CRM", "ADBE", "PYPL", "UBER", "SHOP", "PLTR",
];

// Display names for the fixed lists above, so the home page doesn't spend
// an extra API call per ticker just to look up a company name.
export const KNOWN_NAMES: Record<string, string> = {
  AAPL: "Apple Inc.",
  MSFT: "Microsoft Corporation",
  GOOGL: "Alphabet Inc.",
  AMZN: "Amazon.com, Inc.",
  NVDA: "NVIDIA Corporation",
  TSLA: "Tesla, Inc.",
  META: "Meta Platforms, Inc.",
  NFLX: "Netflix, Inc.",
  AMD: "Advanced Micro Devices, Inc.",
  INTC: "Intel Corporation",
  CRM: "Salesforce, Inc.",
  ADBE: "Adobe Inc.",
  PYPL: "PayPal Holdings, Inc.",
  UBER: "Uber Technologies, Inc.",
  SHOP: "Shopify Inc.",
  PLTR: "Palantir Technologies Inc.",
  SPY: "SPDR S&P 500 ETF",
  DIA: "SPDR Dow Jones Industrial Average ETF",
  QQQ: "Invesco QQQ Trust",
  IWM: "iShares Russell 2000 ETF",
};
