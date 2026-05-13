import React, { useState, useEffect, useRef } from 'react';
import { 
  TrendingUp, TrendingDown, Activity, ShieldCheck, Bell, History, 
  Settings, Play, Square, Bot, LineChart, Target, AlertTriangle, ChevronRight
} from 'lucide-react';
import { 
  LineChart as ReChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area 
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { io } from 'socket.io-client';
import { OrderType, StrategyType, Trade } from './types.ts';

// Mock data para el gráfico inicial
const initialData = Array.from({ length: 40 }, (_, i) => ({
  time: i,
  price: 1.0850 + Math.random() * 0.002
}));

export default function App() {
  const [balance, setBalance] = useState(1000.00);
  const [botActive, setBotActive] = useState(false);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [priceData, setPriceData] = useState(initialData);
  const [activeStrategy, setActiveStrategy] = useState(StrategyType.TREND);
  const socketRef = useRef<any>(null);

  useEffect(() => {
    socketRef.current = io();

    socketRef.current.on('market_tick', (data: { price: number }) => {
      setPriceData(prev => [...prev.slice(-39), { time: Date.now(), price: data.price }]);
    });

    socketRef.current.on('new_trade', (trade: Trade) => {
      setTrades(prev => [trade, ...prev].slice(0, 50));
    });

    socketRef.current.on('trade_resolved', (data: Trade & { balance: number }) => {
      setBalance(data.balance);
      setTrades(prev => prev.map(t => t.id === data.id ? data : t));
    });

    return () => socketRef.current.disconnect();
  }, []);

  const toggleBot = async () => {
    const nextState = !botActive;
    setBotActive(nextState);
    await fetch('/api/toggle', { method: 'POST' });
  };

  const winRate = trades.filter(t => t.status !== 'PENDING').length > 0 
    ? (trades.filter(t => t.status === 'WIN').length / trades.filter(t => t.status !== 'PENDING').length * 100).toFixed(1)
    : "0.0";

  return (
    <div className="min-h-screen bg-[#0a0b0d] text-gray-100 font-sans selection:bg-blue-500/30">
      {/* Top Navbar */}
      <nav className="border-b border-gray-800 bg-[#0f1115]/80 backdrop-blur-md sticky top-0 z-50 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600 rounded-lg shadow-lg shadow-blue-500/20">
            <Bot className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-tight">AlphaBot <span className="text-blue-500">OS</span></h1>
            <p className="text-[10px] text-gray-500 font-mono uppercase tracking-widest">Quantum Trading Engine</p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex flex-col items-end">
            <span className="text-xs text-gray-500 font-medium">REAL ACCOUNT</span>
            <span className="text-xl font-mono font-bold text-green-400">
              ${balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
          <button 
            onClick={toggleBot}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-full font-semibold transition-all duration-300 ${
              botActive 
              ? 'bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500 hover:text-white' 
              : 'bg-blue-600 text-white shadow-lg shadow-blue-600/30 hover:scale-105'
            }`}
          >
            {botActive ? <Square className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
            {botActive ? 'STOP BOT' : 'START AUTO-TRADING'}
          </button>
        </div>
      </nav>

      <main className="p-6 max-w-[1600px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Analysis & Charts */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          
          {/* Stats Bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard label="Win Rate" value={`${winRate}%`} icon={<Target className="text-purple-400" />} trend="+2.4%" />
            <StatCard label="Live Signals" value="Active" icon={<Activity className="text-blue-400" />} color="text-blue-400" />
            <StatCard label="Risk Level" value="Low (2%)" icon={<ShieldCheck className="text-green-400" />} />
            <StatCard label="Avg. Payout" value="84%" icon={<TrendingUp className="text-yellow-400" />} />
          </div>

          {/* Main Chart */}
          <div className="bg-[#0f1115] border border-gray-800 rounded-2xl p-6 h-[450px] relative overflow-hidden">
            <div className="absolute top-6 left-6 z-10 flex items-center gap-4">
               <div className="flex items-center gap-2 bg-black/40 backdrop-blur px-3 py-1.5 rounded-lg border border-gray-800">
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  <span className="text-xs font-mono font-bold">EUR/USD (OTC)</span>
               </div>
               <div className="text-xl font-mono font-bold">{priceData[priceData.length - 1]?.price.toFixed(5)}</div>
            </div>
            
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={priceData}>
                <defs>
                  <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                <XAxis dataKey="time" hide />
                <YAxis domain={['auto', 'auto']} hide />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#111827', border: '1px solid #374151', borderRadius: '8px' }}
                  itemStyle={{ color: '#3b82f6' }}
                />
                <Area type="monotone" dataKey="price" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorPrice)" isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Configuration & Controls */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-[#0f1115] border border-gray-800 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold flex items-center gap-2 text-sm uppercase tracking-wider">
                  <Settings className="w-4 h-4 text-gray-400" />
                  Strategy Settings
                </h3>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="text-[10px] text-gray-500 uppercase tracking-widest block mb-2 font-bold">Active Logic</label>
                  <select 
                    value={activeStrategy}
                    onChange={(e) => setActiveStrategy(e.target.value as StrategyType)}
                    className="w-full bg-gray-900 border border-gray-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    {Object.values(StrategyType).map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <InputGroup label="Stop Loss (%)" placeholder="5.0" />
                  <InputGroup label="Take Profit (%)" placeholder="10.0" />
                </div>
              </div>
            </div>

            <div className="bg-[#0f1115] border border-gray-800 rounded-2xl p-6">
              <h3 className="font-bold flex items-center gap-2 mb-6 text-sm uppercase tracking-wider">
                <AlertTriangle className="w-4 h-4 text-yellow-400" />
                Safety Filters
              </h3>
              <div className="space-y-3">
                <ToggleItem label="Anti-Martingala Mode" active={true} description="Prevents exponential losses" />
                <ToggleItem label="AI Filter (80% Acc)" active={false} description="Filters low probability entries" />
                <ToggleItem label="News Auto-Pause" active={true} description="Detection via Economic Calendar" />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Order History & Logs */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          
          {/* History Panel */}
          <div className="bg-[#0f1115] border border-gray-800 rounded-2xl h-[600px] flex flex-col overflow-hidden">
            <div className="p-4 border-b border-gray-800 flex items-center justify-between">
              <h3 className="font-bold flex items-center gap-2 text-sm uppercase tracking-wider">
                <History className="w-4 h-4 text-gray-400" />
                Live Trades
              </h3>
              <span className="text-[10px] bg-gray-800 px-2 py-0.5 rounded text-gray-400 font-mono">STREAMING</span>
            </div>
            
            <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-3">
              <AnimatePresence initial={false}>
                {trades.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-gray-600 opacity-20 py-20">
                    <Activity className="w-12 h-12 mb-2 animate-pulse" />
                    <p className="text-sm font-medium">Waiting for signals...</p>
                  </div>
                ) : (
                  trades.map(trade => (
                    <motion.div 
                      key={trade.id}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`p-3 rounded-xl border ${
                        trade.status === 'WIN' ? 'bg-green-500/5 border-green-500/20' : 
                        trade.status === 'LOSS' ? 'bg-red-500/5 border-red-500/20' : 
                        'bg-blue-500/5 border-blue-500/20'
                      } flex items-center justify-between group transition-all duration-300 hover:scale-[1.02]`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${trade.type === 'CALL' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
                          {trade.type === 'CALL' ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                        </div>
                        <div>
                          <p className="text-xs font-bold leading-none mb-1">{trade.asset}</p>
                          <p className="text-[10px] text-gray-500 font-mono uppercase tracking-tighter">
                            {trade.type} • {new Date(trade.timestamp).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                          </p>
                        </div>
                      </div>
                      <div className="text-right flex flex-col items-end">
                        <span className={`text-xs font-mono font-bold ${
                          trade.status === 'WIN' ? 'text-green-400' : 
                          trade.status === 'LOSS' ? 'text-red-400' : 
                          'text-blue-400'
                        }`}>
                          {trade.status === 'WIN' ? `+$${(trade.amount * 0.85).toFixed(2)}` : 
                           trade.status === 'LOSS' ? `-$${trade.amount.toFixed(2)}` : 
                           'RUNNING...'}
                        </span>
                      </div>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
            
            <button className="p-4 text-xs font-bold text-gray-500 hover:text-blue-400 border-t border-gray-800 flex items-center justify-center gap-2 group transition-colors">
              DETAILED PERFORMANCE REPORT
              <ChevronRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>

          {/* Social Section */}
          <div className="bg-[#0f1115] border border-gray-800 rounded-2xl p-4">
             <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold flex items-center gap-2 text-[10px] uppercase tracking-widest text-gray-500">
                  <Activity className="w-4 h-4 text-blue-400" />
                  Social Trading
                </h3>
             </div>
             <div className="space-y-4">
                <div className="flex items-center justify-between text-xs">
                   <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-blue-500/20" />
                      <span className="font-bold">TradeMatrix_AI</span>
                   </div>
                   <div className="text-green-400 font-bold">84% WR</div>
                   <button className="px-2 py-1 bg-blue-600 rounded text-[10px] font-bold">COPY</button>
                </div>
                <div className="flex items-center justify-between text-xs">
                   <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-purple-500/20" />
                      <span className="font-bold">QuantScalp</span>
                   </div>
                   <div className="text-green-400 font-bold">79% WR</div>
                   <button className="px-2 py-1 bg-blue-600 rounded text-[10px] font-bold">COPY</button>
                </div>
             </div>
          </div>
        </div>
      </main>

      {/* Notifications Footer */}
      <footer className="fixed bottom-0 left-0 right-0 border-t border-gray-800 bg-[#0a0b0d]/80 backdrop-blur px-6 py-2 flex items-center justify-between">
         <div className="flex items-center gap-4 text-[10px] font-bold text-gray-500">
            <span className="flex items-center gap-1.5"><div className="w-1.5 h-1.5 rounded-full bg-green-500" /> IQ OPTION API: CONNECTED</span>
            <span className="flex items-center gap-1.5"><div className="w-1.5 h-1.5 rounded-full bg-green-500" /> MT5 SYNC: ACTIVE</span>
            <span className="flex items-center gap-1.5"><div className="w-1.5 h-1.5 rounded-full bg-blue-500" /> LATENCY: 24ms</span>
         </div>
      </footer>
    </div>
  );
}

function StatCard({ label, value, icon, trend, color = "" }: any) {
  return (
    <div className="bg-[#0f1115] border border-gray-800 p-4 rounded-2xl flex items-center justify-between group hover:border-gray-700 transition-colors">
      <div className="flex items-center gap-3">
        <div className="p-2.5 bg-gray-900 rounded-xl">
          {React.cloneElement(icon, { size: 18 })}
        </div>
        <div>
          <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-0.5">{label}</p>
          <p className={`text-lg font-mono font-bold ${color || 'text-white'}`}>{value}</p>
        </div>
      </div>
      {trend && <span className="text-[10px] text-green-400 font-mono font-bold bg-green-400/10 px-1.5 py-0.5 rounded leading-none">{trend}</span>}
    </div>
  );
}

function InputGroup({ label, placeholder }: any) {
  return (
    <div className="flex-1">
      <label className="text-[10px] text-gray-500 uppercase tracking-widest block mb-2 font-bold">{label}</label>
      <input 
        type="number" 
        placeholder={placeholder}
        className="w-full bg-gray-900 border border-gray-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
      />
    </div>
  );
}

function ToggleItem({ label, active, description }: any) {
  const [isActive, setIsActive] = useState(active);
  return (
    <div className="flex items-center justify-between p-3 bg-black/20 rounded-xl border border-transparent hover:border-gray-800 transition-colors">
      <div>
        <p className="text-xs font-bold leading-none mb-1">{label}</p>
        <p className="text-[10px] text-gray-500 italic">{description}</p>
      </div>
      <button 
        onClick={() => setIsActive(!isActive)}
        className={`w-10 h-5 rounded-full p-1 transition-colors ${isActive ? 'bg-blue-600' : 'bg-gray-800'}`}
      >
        <div className={`w-3 h-3 bg-white rounded-full transition-transform ${isActive ? 'translate-x-5' : 'translate-x-0'}`} />
      </button>
    </div>
  );
}

