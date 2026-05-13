/**
 * Tipos globales para el sistema de trading
 */

export enum OrderType {
  CALL = 'CALL',
  PUT = 'PUT'
}

export enum StrategyType {
  TREND = 'Trend Following',
  REVERSION = 'RSI Reversion',
  BREAKOUT = 'Price Breakout',
  SCALPER = 'IA Scalper'
}

export interface Trade {
  id: string;
  asset: string;
  type: OrderType;
  amount: number;
  entryPrice: number;
  exitPrice?: number;
  timestamp: number;
  expiry: number; // en ms
  status: 'PENDING' | 'WIN' | 'LOSS' | 'CANCELLED';
  payout: number;
}

export interface TradingStats {
  balance: number;
  winRate: number;
  totalTrades: number;
  profit: number;
  drawdown: number;
}

export interface BotConfig {
  activeStrategy: StrategyType;
  minPayout: number;
  maxRiskPerTrade: number; // Porcentaje
  stopLoss: number;
  takeProfit: number;
  maxActiveTrades: number;
}
