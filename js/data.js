/* Coin list. id = CoinGecko id, fee = simulated network fee in the coin itself. */
'use strict';
const COINS = [
  ['BTC', 'Bitcoin', 'bitcoin', '#F7931A', 'Bitcoin', 0.00002, 2009],
  ['ETH', 'Ethereum', 'ethereum', '#7A8CF5', 'Ethereum', 0.0004, 2015],
  ['SOL', 'Solana', 'solana', '#4FE3A1', 'Solana', 0.00002, 2020],
  ['XRP', 'XRP', 'ripple', '#8FA3B8', 'XRP Ledger', 0.00002, 2012],
  ['DOGE', 'Dogecoin', 'dogecoin', '#D0AE3C', 'Dogecoin', 0.2, 2013],
  ['BNB', 'BNB', 'binancecoin', '#F3BA2F', 'BNB Smart Chain', 0.0001, 2017],
  ['USDT', 'Tether', 'tether', '#2FB28A', 'Ethereum', 0.6, 2014],
  ['USDC', 'USD Coin', 'usd-coin', '#4C8FE8', 'Ethereum', 0.6, 2018],
  ['ADA', 'Cardano', 'cardano', '#4C86D9', 'Cardano', 0.17, 2017],
  ['TRX', 'TRON', 'tron', '#F0354F', 'TRON', 1.1, 2018],
  ['AVAX', 'Avalanche', 'avalanche-2', '#E84142', 'Avalanche C-Chain', 0.0005, 2020],
  ['LINK', 'Chainlink', 'chainlink', '#4A78E8', 'Ethereum', 0.04, 2017],
  ['LTC', 'Litecoin', 'litecoin', '#BFBBBB', 'Litecoin', 0.0001, 2011],
  ['DOT', 'Polkadot', 'polkadot', '#E6197F', 'Polkadot', 0.015, 2020],
  ['BCH', 'Bitcoin Cash', 'bitcoin-cash', '#8DC351', 'Bitcoin Cash', 0.00001, 2017],
  ['XLM', 'Stellar', 'stellar', '#9BB3C9', 'Stellar', 0.00001, 2014],
  ['UNI', 'Uniswap', 'uniswap', '#FF3D93', 'Ethereum', 0.06, 2020],
  ['ATOM', 'Cosmos', 'cosmos', '#8A90B8', 'Cosmos Hub', 0.005, 2019],
  ['XMR', 'Monero', 'monero', '#FF7A1A', 'Monero', 0.0001, 2014],
  ['ALGO', 'Algorand', 'algorand', '#A9B0C4', 'Algorand', 0.001, 2019]
].map(([sym, name, id, color, network, fee, since]) =>
  ({ sym, name, id, color, network, fee, since, logo: 'coins/' + sym.toLowerCase() + '.svg' }));
const COIN = Object.fromEntries(COINS.map(c => [c.sym, c]));

const SPEEDS = {
  slow: { label: 'Economy', mult: 0.6, eta: 'about 30 min' },
  normal: { label: 'Standard', mult: 1, eta: 'about 10 min' },
  fast: { label: 'Priority', mult: 2.2, eta: 'about 1 min' }
};
const SPREAD = 0.005; // simulated exchange fee
