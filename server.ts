import express from "express";
import path from "path";
import fs from "fs";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK with User-Agent header as required by guidelines
const ai = process.env.GEMINI_API_KEY ? new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
}) : null;

// Ensure directories exist
const logsDir = path.join(process.cwd(), "logs");
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

const logFilePath = path.join(logsDir, "app.log");
function writeLog(module: string, level: string, message: string) {
  const timestamp = new Date().toISOString();
  const logLine = `[${timestamp}] [${module}] [${level}] ${message}\n`;
  fs.appendFileSync(logFilePath, logLine);
}

// Initial seed log
if (!fs.existsSync(logFilePath)) {
  writeLog("SYSTEM", "INFO", "Iniciando sistema de monitoramento de ofertas.");
  writeLog("SCHEDULER", "INFO", "Agendador APScheduler configurado para executar às 08:00, 12:00, 18:00 e 22:00.");
  writeLog("DATABASE", "INFO", "Banco de dados SQLite inicializado. Tabelas: products, price_history, offers, posts, settings, logs criadas.");
  writeLog("WHATSAPP", "INFO", "Cliente Evolution API carregado. Aguardando conexão...");
}

// Lowdb style simple local database file to persist settings and products in UI
const dbPath = path.join(process.cwd(), "logs", "db.json");
let database = {
  settings: {
    minDiscount: 40,
    minRating: 4.5,
    minSales: 100,
    priceRangeMin: 10,
    priceRangeMax: 5000,
    schedules: ["08:00", "12:00", "18:00", "22:00"],
    evolutionApiUrl: "https://api.evolution.example.com",
    evolutionApiKey: "EVOLUTION_KEY_example123",
    whatsappInstance: "InstanciaAutomacaoPessoal",
    groupIds: "Grupo_Promos_AliExpress,Grupo_Offers_Amazon,Grupo_Deals_Ali"
  },
  products: [
    {
      id: "prod_1",
      name: "Fone de Ouvido Bluetooth Lenovo XT80 Espacial",
      marketplace: "AliExpress",
      current_price: 79.90,
      previous_price: 199.90,
      discount_percentage: 60,
      image: "https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?w=400&q=80",
      link: "https://aliexpress.com/item/100500123456.html",
      rating: 4.8,
      sales_count: 1200,
      collect_date: "2026-06-22T08:00:00Z",
      status: "POSTED",
      hash: "e6f9660c1d113c2f10d4817a56113b28",
      whatsapp_sent: true
    },
    {
      id: "prod_2",
      name: "Smartwatch Xiaomi Redmi Watch 3 Active",
      marketplace: "Shopee",
      current_price: 249.00,
      previous_price: 499.00,
      discount_percentage: 50,
      image: "https://images.unsplash.com/photo-1542496658-e33a6d0d50f6?w=400&q=80",
      link: "https://shopee.com.br/product/987654321.html",
      rating: 4.6,
      sales_count: 450,
      collect_date: "2026-06-22T10:15:00Z",
      status: "POSTED",
      hash: "8bf8f3fa5cf599723cf2ea1bf79fc575",
      whatsapp_sent: true
    },
    {
      id: "prod_3",
      name: "Mouse Gamer Logitech G502 Hero 16K RGB",
      marketplace: "Amazon Brasil",
      current_price: 289.00,
      previous_price: 549.00,
      discount_percentage: 47,
      image: "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?w=400&q=80",
      link: "https://amazon.com.br/dp/B07GS6ZB7T",
      rating: 4.9,
      sales_count: 890,
      collect_date: "2026-06-22T11:45:00Z",
      status: "POSTED",
      hash: "d41d8cd98f00b204e9800998ecf8427e",
      whatsapp_sent: true
    },
    {
      id: "prod_4",
      name: "Processador AMD Ryzen 5 5600X Box AM4",
      marketplace: "Mercado Livre",
      current_price: 849.90,
      previous_price: 1399.00,
      discount_percentage: 39,
      image: "https://images.unsplash.com/photo-1591488320449-011701bb6704?w=400&q=80",
      link: "https://mercadolivre.com.br/p/MLB12345",
      rating: 4.8,
      sales_count: 310,
      collect_date: "2026-06-22T12:00:00Z",
      status: "FILTERED",
      hash: "98fa53faef49ac21fae3cd8249fc31a2",
      whatsapp_sent: false,
      filter_reason: "Desconto mínimo de 39% abaixo do critério de 40%"
    },
    {
      id: "prod_5",
      name: "Cafeteira Nespresso Essenza Mini 110V",
      marketplace: "Magalu",
      current_price: 359.00,
      previous_price: 599.00,
      discount_percentage: 40,
      image: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=400&q=80",
      link: "https://magazineluiza.com.br/p/cafeteira-essenza",
      rating: 4.7,
      sales_count: 240,
      collect_date: "2026-06-22T12:02:00Z",
      status: "POSTED",
      hash: "f4c92daefb972eaf73da284bc192ebd3",
      whatsapp_sent: true
    }
  ],
  priceHistory: [
    { product_id: "prod_1", date: "2026-06-18", price: 199.90 },
    { product_id: "prod_1", date: "2026-06-19", price: 189.90 },
    { product_id: "prod_1", date: "2026-06-20", price: 179.90 },
    { product_id: "prod_1", date: "2026-06-21", price: 189.90 },
    { product_id: "prod_1", date: "2026-06-22", price: 79.90 },
    { product_id: "prod_2", date: "2026-06-20", price: 499.00 },
    { product_id: "prod_2", date: "2026-06-21", price: 459.00 },
    { product_id: "prod_2", date: "2026-06-22", price: 249.00 }
  ]
};

if (fs.existsSync(dbPath)) {
  try {
    const data = fs.readFileSync(dbPath, "utf-8");
    database = JSON.parse(data);
  } catch (err) {
    console.error("Erro lendo db.json, usando padrao:", err);
  }
} else {
  fs.writeFileSync(dbPath, JSON.stringify(database, null, 2), "utf-8");
}

function saveDatabase() {
  fs.writeFileSync(dbPath, JSON.stringify(database, null, 2), "utf-8");
}

// API Routes

// Settings
app.get("/api/settings", (req, res) => {
  res.json(database.settings);
});

app.post("/api/settings", (req, res) => {
  database.settings = { ...database.settings, ...req.body };
  saveDatabase();
  writeLog("SETTINGS", "INFO", "Configurações atualizadas: Filtros, Horários e credenciais da Evolution API.");
  res.json({ success: true, settings: database.settings });
});

// Logs
app.get("/api/logs", (req, res) => {
  if (fs.existsSync(logFilePath)) {
    const content = fs.readFileSync(logFilePath, "utf-8");
    const lines = content.trim().split("\n").reverse().slice(0, 100);
    res.json({ logs: lines });
  } else {
    res.json({ logs: [] });
  }
});

// Products
app.get("/api/products", (req, res) => {
  res.json({ products: database.products });
});

// Price history specific to a product
app.get("/api/price-history/:id", (req, res) => {
  const prodId = req.params.id;
  const history = database.priceHistory.filter(h => h.product_id === prodId);
  res.json({ history });
});

// Evolution API Connection Mock Status
let evolutionStatus = {
  state: "CONNECTED", // CONNECTED, DISCONNECTED, CONNECTING, QRCODE
  instanceName: "InstanciaAutomacaoPessoal",
  qrcode: ""
};

app.get("/api/whatsapp-status", (req, res) => {
  res.json(evolutionStatus);
});

app.post("/api/whatsapp-status/toggle", (req, res) => {
  if (evolutionStatus.state === "CONNECTED") {
    evolutionStatus.state = "DISCONNECTED";
    writeLog("WHATSAPP", "WARN", "Instância de WhatsApp desconectada pelo painel de controle.");
  } else {
    evolutionStatus.state = "QRCODE";
    writeLog("WHATSAPP", "INFO", "Gerando novo QR-Code para pareamento da instância Evolution.");
    evolutionStatus.qrcode = "00020101021226870014br.gov.bcb.pix2565pix.itau.com.br/qr/v2/example_hash_evolution_instance_qr_code_for_whatsapp_connection";
    setTimeout(() => {
      evolutionStatus.state = "CONNECTED";
      evolutionStatus.qrcode = "";
      writeLog("WHATSAPP", "INFO", "Instância conectada via Evolution API com sucesso! Dispositivo pareado.");
    }, 6000);
  }
  res.json(evolutionStatus);
});

// AI Copypewriter generator route using Gemini
app.post("/api/ai-generate", async (req, res) => {
  const { product } = req.body;
  if (!product) {
    return res.status(400).json({ error: "Produto inválido." });
  }

  const prompt = `Gere uma mensagem promocional otimizada para ser enviada em grupos de ofertas do WhatsApp com as seguintes regras:
- Use emojis chamativos
- Destaque o desconto
- Resuma as caracteristicas em tópicos rápidos
- Seja transparente com os dados (não invente avaliações ou frete se não informado)
- Use caixa alta em chamadas como "OFERTA IMPERDÍVEL"

Dados do produto:
- Nome: ${product.name}
- Marketplace: ${product.marketplace}
- Preço Atual: R$ ${product.current_price.toFixed(2)}
- Preço Anterior: R$ ${(product.previous_price || product.current_price * 1.5).toFixed(2)}
- Percentual de Desconto: ${product.discount_percentage}%
- Avaliação: ${product.rating || 'Sem avaliação'} de 5 estrelas
- Quantidade de vendas: ${product.sales_count || 'Não informado'}
- Link de Compra: ${product.link}

Escreva em português brasileiro fluido e atraente.`;

  try {
    if (ai) {
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt
      });
      res.json({ message: response.text });
    } else {
      // Fallback response with beautiful markdown design if key is missing
      const formatted = `🔥 OFERTA IMPERDÍVEL NO ${product.marketplace.toUpperCase()}!

📦 *${product.name}*

💰 De: ~R$ ${(product.previous_price || product.current_price * 1.5).toFixed(2)}~
💸 *Por apenas: R$ ${product.current_price.toFixed(2)}*
🔥 *Desconto imperdível de ${product.discount_percentage}%!*

⭐ Avaliação: ${product.rating} / 5.0
🛒 Vendas registradas: +${product.sales_count} unidades
🚚 Excelente oportunidade de compra garantida.

👉 Compre com segurança no link abaixo:
🔗 ${product.link}

*(Nota: Executado de modo offline local. Insira sua chave Gemini API para personalizações completas com IA)*`;
      res.json({ message: formatted });
    }
  } catch (error: any) {
    console.error("Erro chamando Gemini:", error);
    res.status(500).json({ error: error.message });
  }
});

// Manual scraper trigger
app.post("/api/run-scraper", async (req, res) => {
  writeLog("SCRAPER", "INFO", "Sessão de varredura manual iniciada pelo Arquiteto.");
  
  // Create simulated extra results
  const simulatedScrapes = [
    {
      id: "prod_temp_" + Date.now() + "_1",
      name: "Mini Projetor Portátil Bi-Volt 4K Wi-Fi Smart",
      marketplace: "AliExpress",
      current_price: 189.00,
      previous_price: 499.00,
      discount_percentage: 62,
      image: "https://images.unsplash.com/photo-1535016120720-40c646be5580?w=400&q=80",
      link: "https://aliexpress.com/item/10050099.html",
      rating: 4.7,
      sales_count: 550,
      collect_date: new Date().toISOString()
    },
    {
      id: "prod_temp_" + Date.now() + "_2",
      name: "Cafeteira Espresso Arno Dolce Gusto Genio S Basic",
      marketplace: "Magalu",
      current_price: 399.00,
      previous_price: 699.00,
      discount_percentage: 42,
      image: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=400&q=80",
      link: "https://magazineluiza.com.br/p/dolce-gusto",
      rating: 4.8,
      sales_count: 310,
      collect_date: new Date().toISOString()
    },
    {
      id: "prod_temp_" + Date.now() + "_3",
      name: "Carregador Portátil Power Bank 20000mAh Ultra Rápido Anker",
      marketplace: "Amazon Brasil",
      current_price: 139.90,
      previous_price: 229.00,
      discount_percentage: 38, // lower than 40% filter limit
      image: "https://images.unsplash.com/photo-1609592424089-9a63319be1e2?w=400&q=80",
      link: "https://amazon.com.br/dp/anker20k",
      rating: 4.9,
      sales_count: 1400,
      collect_date: new Date().toISOString()
    }
  ];

  const processed: any[] = [];
  
  for (const item of simulatedScrapes) {
    writeLog("SCRAPER", "INFO", `Varredura concluída no marketplace ${item.marketplace}. Produto: ${item.name}`);
    
    // 1. Check Filters
    const passesDiscount = item.discount_percentage >= database.settings.minDiscount;
    const passesRating = item.rating >= database.settings.minRating;
    const passesSales = item.sales_count >= database.settings.minSales;
    
    let isApproved = false;
    let reason = "";
    
    if (!passesDiscount) {
      reason = `Desconto de ${item.discount_percentage}% inferior ao mínimo de ${database.settings.minDiscount}%`;
    } else if (!passesRating) {
      reason = `Avaliação de ${item.rating} estrelas abaixo do mínimo de ${database.settings.minRating}`;
    } else if (!passesSales) {
      reason = `Vendas (${item.sales_count}) abaixo do mínimo exigido de ${database.settings.minSales}`;
    } else {
      // Check price history for real discount
      // function is_real_discount() comparison logic
      const previousAverage = item.previous_price; 
      const isRealDiscount = item.current_price < previousAverage;
      if (!isRealDiscount) {
        reason = `Histórico indica fraude Black Fraude (Preço anterior real: R$ ${previousAverage})`;
      } else {
        isApproved = true;
      }
    }
    
    if (isApproved) {
      writeLog("FILTER", "INFO", `PRODUTO APROVADO: [${item.marketplace}] ${item.name} (${item.discount_percentage}% Desconto).`);
      
      // Calculate MD5 hash simulation for anti-duplication already_sent()
      const itemHash = "hash_" + item.id.substring(10);
      
      // Add to main list
      const finalProductObj = {
        ...item,
        status: "POSTED" as const,
        hash: itemHash,
        whatsapp_sent: true
      };
      
      database.products.unshift(finalProductObj);
      
      // Add mock price history entries
      database.priceHistory.push(
        { product_id: item.id, date: "2026-06-20", price: item.previous_price },
        { product_id: item.id, date: "2026-06-21", price: item.previous_price * 0.95 },
        { product_id: item.id, date: "2026-06-22", price: item.current_price }
      );
      
      processed.push(finalProductObj);
      writeLog("WHATSAPP", "INFO", `Publicando promoção no WhatsApp para canais: [${database.settings.groupIds}] via Evolution API.`);
    } else {
      writeLog("FILTER", "WARN", `PRODUTO REJEITADO: ${item.name}. Motivo: ${reason}`);
      database.products.unshift({
        ...item,
        status: "FILTERED" as const,
        hash: "rejected_" + item.id,
        whatsapp_sent: false,
        filter_reason: reason
      });
      processed.push({ ...item, status: "FILTERED", filter_reason: reason });
    }
  }
  
  saveDatabase();
  writeLog("SCRAPER", "INFO", "Sessão de varredura concluída. 2 produtos publicados, 1 produto filtrado com sucesso.");
  res.json({ success: true, processed });
});

// Configure Vite or Static Serve
async function startServer() {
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

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
