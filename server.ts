import express from "express";
import path from "path";
import { createServer } from "http";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: { origin: "*" }
  });

  const PORT = 3000;

  // --- Lógica del Motor de Trading (Backend) ---
  let balance = 1000;
  let activeTrades: any[] = [];
  let botEnabled = false;
  let lastPrice = 1.0850;

  // Simulación de Ticks y Estrategias
  setInterval(() => {
    // Generar precio con caminata aleatoria (Random Walk)
    const volatility = 0.0001;
    lastPrice += (Math.random() - 0.5) * volatility;
    io.emit("market_tick", { price: lastPrice });

    if (!botEnabled) return;

    // Lógica de Estrategia Simplificada (Ej: RSI Cruce)
    // En un sistema real, aquí llamaríamos a un módulo de IA o TA-Lib
    if (Math.random() > 0.97 && activeTrades.length < 3) {
      const type = Math.random() > 0.5 ? "CALL" : "PUT";
      const trade = {
        id: Math.random().toString(36).substr(2, 9),
        asset: "EUR/USD",
        type: type,
        amount: 50,
        entryPrice: lastPrice,
        timestamp: Date.now(),
        expiry: 15000, // 15 segundos para demo visual
        status: 'PENDING',
        payout: 85
      };
      
      activeTrades.push(trade);
      io.emit("new_trade", trade);

      // Resolución de la operación
      setTimeout(() => {
        const index = activeTrades.findIndex(t => t.id === trade.id);
        if (index !== -1) {
          const currentPrice = lastPrice;
          const isWin = trade.type === "CALL" 
            ? currentPrice > trade.entryPrice 
            : currentPrice < trade.entryPrice;

          activeTrades[index].status = isWin ? 'WIN' : 'LOSS';
          activeTrades[index].exitPrice = currentPrice;
          
          const pnl = isWin ? (trade.amount * 0.85) : -trade.amount;
          balance += pnl;
          
          io.emit("trade_resolved", { ...activeTrades[index], balance });
          activeTrades.splice(index, 1);
        }
      }, 15000);
    }
  }, 1000);

  // API Routes
  app.get("/api/status", (req, res) => {
    res.json({ balance, botEnabled, activeTradesCount: activeTrades.length });
  });

  app.post("/api/toggle", (req, res) => {
    botEnabled = !botEnabled;
    res.json({ botEnabled });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`[AlphaBot Server] Running on http://localhost:${PORT}`);
  });
}

startServer();
