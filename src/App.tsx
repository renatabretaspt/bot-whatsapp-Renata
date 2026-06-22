import React, { useState, useEffect } from "react";
import { 
  Settings, 
  RefreshCw, 
  Layers, 
  CheckCircle2, 
  XCircle, 
  Terminal, 
  Play, 
  Smartphone, 
  AlertTriangle, 
  ArrowDownRight, 
  ExternalLink,
  MessageSquare,
  Sparkles,
  HelpCircle,
  Database,
  Eye,
  Trash2,
  Calendar
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from "recharts";

interface Product {
  id: string;
  name: string;
  marketplace: string;
  current_price: number;
  previous_price?: number;
  discount_percentage: number;
  image?: string;
  link: string;
  rating?: number;
  sales_count?: number;
  collect_date: string;
  hash: string;
  status: "POSTED" | "FILTERED";
  whatsapp_sent: boolean;
  filter_reason?: string;
}

interface SettingsConfig {
  minDiscount: number;
  minRating: number;
  minSales: number;
  priceRangeMin: number;
  priceRangeMax: number;
  schedules: string[];
  evolutionApiUrl: string;
  evolutionApiKey: string;
  whatsappInstance: string;
  groupIds: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<"approved" | "filtered" | "tester">("approved");
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<SettingsConfig>({
    minDiscount: 40,
    minRating: 4.5,
    minSales: 100,
    priceRangeMin: 10,
    priceRangeMax: 5000,
    schedules: ["08:00", "12:00", "18:00", "22:00"],
    evolutionApiUrl: "",
    evolutionApiKey: "",
    whatsappInstance: "",
    groupIds: ""
  });
  const [logs, setLogs] = useState<string[]>([]);
  const [whatsappStatus, setWhatsappStatus] = useState({
    state: "DISCONNECTED",
    instanceName: "",
    qrcode: ""
  });
  
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [priceHistory, setPriceHistory] = useState<{ date: string; price: number }[]>([]);
  const [isScraping, setIsScraping] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [aiMessageTest, setAiMessageTest] = useState<string>("");
  const [isGeneratingAiMessage, setIsGeneratingAiMessage] = useState(false);
  const [aiSelectedProduct, setAiSelectedProduct] = useState<Product | null>(null);
  const [newScheduleHour, setNewScheduleHour] = useState("");

  // Fetch initial data
  useEffect(() => {
    fetchProducts();
    fetchSettings();
    fetchLogs();
    fetchWhatsAppStatus();

    // Poll logs and status occasionally
    const interval = setInterval(() => {
      fetchLogs();
      fetchWhatsAppStatus();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchProducts = async () => {
    try {
      const res = await fetch("/api/products");
      const data = await res.json();
      setProducts(data.products || []);
      if (data.products && data.products.length > 0 && !selectedProductId) {
        setSelectedProductId(data.products[0].id);
      }
    } catch (err) {
      console.error("Error fetching products:", err);
    }
  };

  const fetchSettings = async () => {
    try {
      const res = await fetch("/api/settings");
      const data = await res.json();
      setSettings(data);
    } catch (err) {
      console.error("Error fetching settings:", err);
    }
  };

  const fetchLogs = async () => {
    try {
      const res = await fetch("/api/logs");
      const data = await res.json();
      setLogs(data.logs || []);
    } catch (err) {
      console.error("Error fetching logs:", err);
    }
  };

  const fetchWhatsAppStatus = async () => {
    try {
      const res = await fetch("/api/whatsapp-status");
      const data = await res.json();
      setWhatsappStatus(data);
    } catch (err) {
      console.error("Error fetching WhatsApp status:", err);
    }
  };

  const toggleWhatsAppConnection = async () => {
    try {
      const res = await fetch("/api/whatsapp-status/toggle", { method: "POST" });
      const data = await res.json();
      setWhatsappStatus(data);
    } catch (err) {
      console.error("Error toggling WhatsApp status:", err);
    }
  };

  // Fetch price history of the selected product
  useEffect(() => {
    if (selectedProductId) {
      fetchPriceHistory(selectedProductId);
    }
  }, [selectedProductId]);

  const fetchPriceHistory = async (id: string) => {
    try {
      const res = await fetch(`/api/price-history/${id}`);
      const data = await res.json();
      setPriceHistory(data.history || []);
    } catch (err) {
      console.error("Error fetching history:", err);
    }
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSettings(true);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings)
      });
      if (res.ok) {
        fetchLogs();
      }
    } catch (err) {
      console.error("Error saving settings:", err);
    } finally {
      setIsSavingSettings(false);
    }
  };

  const runScrapersManual = async () => {
    setIsScraping(true);
    try {
      const res = await fetch("/api/run-scraper", { method: "POST" });
      if (res.ok) {
        await fetchProducts();
        await fetchLogs();
      }
    } catch (err) {
      console.error("Error running scraper:", err);
    } finally {
      setIsScraping(false);
    }
  };

  const testAiMessageDraft = async (product: Product) => {
    setAiSelectedProduct(product);
    setIsGeneratingAiMessage(true);
    setAiMessageTest("");
    try {
      const res = await fetch("/api/ai-generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product })
      });
      const data = await res.json();
      setAiMessageTest(data.message || "");
    } catch (err) {
      console.error("Error generating message:", err);
      setAiMessageTest("Falha ao responder com IA. Verifique se o GEMINI_API_KEY está correto.");
    } finally {
      setIsGeneratingAiMessage(false);
    }
  };

  const handleAddSchedule = () => {
    if (!newScheduleHour) return;
    if (settings.schedules.includes(newScheduleHour)) return;
    setSettings({
      ...settings,
      schedules: [...settings.schedules, newScheduleHour].sort()
    });
    setNewScheduleHour("");
  };

  const handleRemoveSchedule = (hour: string) => {
    setSettings({
      ...settings,
      schedules: settings.schedules.filter(s => s !== hour)
    });
  };

  const currentSelectedProduct = products.find(p => p.id === selectedProductId);
  const approvedProducts = products.filter(p => p.status === "POSTED");
  const filteredProducts = products.filter(p => p.status === "FILTERED");

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 font-sans flex flex-col antialiased">
      {/* Visual background overlay decoration */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-1/4 w-96 h-96 bg-emerald-600/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <header className="border-b border-neutral-900 bg-neutral-950/80 backdrop-blur sticky top-0 z-40 px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/15 rounded-lg border border-emerald-500/30 text-emerald-400">
              <Database className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded uppercase tracking-wider">
                  Modo Admin
                </span>
                <span className="text-xs text-neutral-400 opacity-80">
                  Uptime: 24h Disponível
                </span>
              </div>
              <h1 className="text-xl font-bold tracking-tight text-neutral-100 sm:text-2xl mt-0.5">
                Marketplace Offers &amp; WhatsApp Tracker
              </h1>
            </div>
          </div>
          
          <div className="flex items-center gap-3 self-end md:self-auto">
            <button
              onClick={runScrapersManual}
              disabled={isScraping}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium text-sm transition-all duration-200 border ${
                isScraping 
                  ? "bg-neutral-900 border-neutral-800 text-neutral-500 cursor-not-allowed" 
                  : "bg-emerald-500 hover:bg-emerald-600 border-emerald-400 text-neutral-950 shadow-md shadow-emerald-500/10 cursor-pointer"
              }`}
            >
              <RefreshCw className={`w-4 h-4 ${isScraping ? "animate-spin" : ""}`} />
              {isScraping ? "Rastreando Ofertas..." : "Varredura Manual"}
            </button>
          </div>
        </div>
      </header>

      {/* Main Grid Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 z-10">
        
        {/* Left Side: Connection Status and Filter Settings */}
        <div className="lg:col-span-4 flex flex-col gap-6">

          {/* WhatsApp Connection Instance Card */}
          <div className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-5 backdrop-blur-md">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-neutral-200 flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-emerald-400" />
                Status do WhatsApp
              </h2>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                whatsappStatus.state === "CONNECTED" 
                  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" 
                  : whatsappStatus.state === "QRCODE"
                  ? "bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-pulse"
                  : "bg-red-500/10 text-red-400 border border-red-500/20"
              }`}>
                {whatsappStatus.state === "CONNECTED" ? "● Conectado" : whatsappStatus.state === "QRCODE" ? "● Solicitando Pareamento" : "● Desconectado"}
              </span>
            </div>

            <p className="text-xs text-neutral-400 mb-4 leading-relaxed">
              Integração ativa via <strong className="text-neutral-300">Evolution API</strong> para postagem imediata de alertas estruturados em múltiplos grupos de promoção.
            </p>

            {whatsappStatus.state === "QRCODE" && whatsappStatus.qrcode && (
              <div className="flex flex-col items-center justify-center p-4 bg-white rounded-lg mb-4 text-neutral-900 border-2 border-amber-500">
                <div className="bg-neutral-100 p-2 rounded">
                  <div className="w-40 h-40 bg-neutral-200 flex items-center justify-center relative">
                    {/* Simulated elegant static QR matrix pattern */}
                    <div className="absolute inset-0 p-2 grid grid-cols-6 gap-1 opacity-80">
                      {Array.from({ length: 36 }).map((_, i) => (
                        <div key={i} className={`rounded-sm ${
                          (i % 5 === 0 || i < 6 || i % 6 === 0 || i > 30) ? "bg-black" : "bg-neutral-300"
                        }`} />
                      ))}
                    </div>
                    <span className="z-10 text-[9px] font-mono bg-white px-1.5 py-0.5 rounded border border-black shadow">
                      EVOLUTION QR
                    </span>
                  </div>
                </div>
                <span className="text-xs text-center font-semibold mt-2 text-neutral-700">
                  Escaneie com seu WhatsApp para Conectar
                </span>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <button
                onClick={toggleWhatsAppConnection}
                className={`w-full py-2 px-4 rounded-lg font-medium text-xs border transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer ${
                  whatsappStatus.state === "CONNECTED"
                    ? "bg-red-500/10 hover:bg-red-500/20 border-red-500/20 text-red-400"
                    : "bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/20 text-emerald-400"
                }`}
              >
                {whatsappStatus.state === "CONNECTED" ? "Desconectar Instância" : "Gerar QR-Code de Pareamento"}
              </button>
              
              <div className="text-[10px] text-neutral-500 bg-neutral-950/50 p-2 rounded border border-neutral-900/60 font-mono mt-1">
                Instância: {settings.whatsappInstance || "InstanciaAutomacaoPessoal"}
              </div>
            </div>
          </div>

          {/* Config Filter Settings Form */}
          <div className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-5 backdrop-blur-md">
            <h2 className="font-semibold text-neutral-200 flex items-center gap-2 mb-4">
              <Settings className="w-5 h-5 text-emerald-400" />
              Critérios de Filtro
            </h2>

            <form onSubmit={saveSettings} className="space-y-4">
              
              {/* Discount threshold */}
              <div>
                <div className="flex justify-between items-center text-xs text-neutral-400 mb-1">
                  <label htmlFor="minDiscount">Desconto Mínimo (%)</label>
                  <span className="font-semibold text-emerald-400">{settings.minDiscount}%</span>
                </div>
                <input
                  type="range"
                  id="minDiscount"
                  min="5"
                  max="90"
                  step="5"
                  value={settings.minDiscount}
                  onChange={(e) => setSettings({ ...settings, minDiscount: parseInt(e.target.value) })}
                  className="w-full accent-emerald-500 bg-neutral-850 h-1.5 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              {/* Min rating */}
              <div>
                <div className="flex justify-between items-center text-xs text-neutral-400 mb-1">
                  <label htmlFor="minRating">Avaliação Mínima (Estrelas)</label>
                  <span className="font-semibold text-emerald-400">{settings.minRating} ★</span>
                </div>
                <input
                  type="range"
                  id="minRating"
                  min="3.0"
                  max="5.0"
                  step="0.1"
                  value={settings.minRating}
                  onChange={(e) => setSettings({ ...settings, minRating: parseFloat(e.target.value) })}
                  className="w-full accent-emerald-500 bg-neutral-850 h-1.5 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              {/* Min sales count */}
              <div>
                <div className="flex justify-between items-center text-xs text-neutral-400 mb-1">
                  <label htmlFor="minSales">Vendas Mínimas (Qtd)</label>
                  <span className="font-semibold text-emerald-400">+{settings.minSales} un</span>
                </div>
                <input
                  type="range"
                  id="minSales"
                  min="10"
                  max="1000"
                  step="10"
                  value={settings.minSales}
                  onChange={(e) => setSettings({ ...settings, minSales: parseInt(e.target.value) })}
                  className="w-full accent-emerald-500 bg-neutral-850 h-1.5 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              {/* Agendador Schedules */}
              <div className="pt-2 border-t border-neutral-850/50">
                <span className="text-xs font-semibold text-neutral-300 block mb-2 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                  Horários de Varredura (APScheduler)
                </span>
                
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {settings.schedules.map((hour) => (
                    <span 
                      key={hour} 
                      className="text-[10px] bg-neutral-950/70 border border-neutral-800 text-neutral-300 px-2 py-1 rounded flex items-center gap-1"
                    >
                      {hour}
                      <button 
                        type="button" 
                        onClick={() => handleRemoveSchedule(hour)}
                        className="text-red-400 hover:text-red-300 ml-1 font-bold text-[9px] cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>

                <div className="flex gap-2">
                  <input
                    type="time"
                    value={newScheduleHour}
                    onChange={(e) => setNewScheduleHour(e.target.value)}
                    className="flex-1 bg-neutral-950 border border-neutral-800 rounded px-2 py-1 text-xs text-neutral-200 outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddSchedule}
                    className="px-3 py-1 bg-emerald-500 text-neutral-950 rounded text-xs font-semibold hover:bg-emerald-600 cursor-pointer"
                  >
                    Adicionar
                  </button>
                </div>
              </div>

              {/* Evolution groups target */}
              <div className="pt-2 border-t border-neutral-850/50 space-y-2">
                <div>
                  <label htmlFor="groupIds" className="block text-[11px] text-neutral-400 mb-1">IDs dos Grupos do WhatsApp</label>
                  <input
                    type="text"
                    id="groupIds"
                    value={settings.groupIds}
                    onChange={(e) => setSettings({ ...settings, groupIds: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded px-2.5 py-1.5 text-xs text-neutral-200 outline-none focus:border-emerald-500"
                    placeholder="IDs separados por vírgula"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSavingSettings}
                className="w-full bg-emerald-500 hover:bg-emerald-600 text-neutral-950 font-bold py-2 px-4 rounded-lg text-xs transition duration-200 shadow shadow-emerald-500/10 cursor-pointer text-center block"
              >
                {isSavingSettings ? "Salvando..." : "Salvar Configurações"}
              </button>
            </form>
          </div>

        </div>

        {/* Right Side: Tab panel and main logs tracker */}
        <div className="lg:col-span-8 flex flex-col gap-6">

          {/* Navigation Tabs */}
          <div className="flex border-b border-neutral-800">
            <button
              onClick={() => setActiveTab("approved")}
              className={`px-4 py-2.5 font-semibold text-sm border-b-2 transition-all duration-200 flex items-center gap-2 cursor-pointer ${
                activeTab === "approved"
                  ? "border-emerald-500 text-emerald-400"
                  : "border-transparent text-neutral-400 hover:text-neutral-200"
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              Aprovadas ({approvedProducts.length})
            </button>
            
            <button
              onClick={() => setActiveTab("filtered")}
              className={`px-4 py-2.5 font-semibold text-sm border-b-2 transition-all duration-200 flex items-center gap-2 cursor-pointer ${
                activeTab === "filtered"
                  ? "border-emerald-500 text-emerald-400"
                  : "border-transparent text-neutral-400 hover:text-neutral-200"
              }`}
            >
              <XCircle className="w-4 h-4" />
              Filtradas ({filteredProducts.length})
            </button>

            <button
              onClick={() => setActiveTab("tester")}
              className={`px-4 py-2.5 font-semibold text-sm border-b-2 transition-all duration-200 flex items-center gap-2 cursor-pointer ${
                activeTab === "tester"
                  ? "border-emerald-500 text-emerald-400"
                  : "border-transparent text-neutral-400 hover:text-neutral-200"
              }`}
            >
              <Sparkles className="w-4 h-4" />
              Copypost Inteligente (IA)
            </button>
          </div>

          <div className="flex-1">
            <AnimatePresence mode="wait">
              
              {/* Tab: Approved list */}
              {activeTab === "approved" && (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.15 }}
                  className="space-y-4"
                >
                  {approvedProducts.length === 0 ? (
                    <div className="text-center py-12 bg-neutral-900/20 border border-neutral-800 border-dashed rounded-xl">
                      <Layers className="w-10 h-10 text-neutral-600 mx-auto mb-3" />
                      <p className="text-neutral-400 text-sm">Nenhuma oferta aprovada nas configurações atuais.</p>
                      <button 
                        onClick={runScrapersManual}
                        className="text-emerald-400 hover:text-emerald-300 font-semibold text-xs mt-2 underline cursor-pointer"
                      >
                        Executar varredura manual de teste
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {approvedProducts.map((prod) => (
                        <div 
                          key={prod.id} 
                          onClick={() => setSelectedProductId(prod.id)}
                          className={`bg-neutral-900/40 border rounded-xl p-4 cursor-pointer transition-all duration-200 ${
                            selectedProductId === prod.id ? "border-emerald-500 ring-1 ring-emerald-500/20 bg-neutral-900/60" : "border-neutral-800 hover:border-neutral-700"
                          }`}
                        >
                          <div className="flex gap-3">
                            <div className="w-16 h-16 bg-neutral-950 rounded-lg overflow-hidden flex-shrink-0 flex items-center justify-center border border-neutral-850">
                              {prod.image ? (
                                <img src={prod.image} alt={prod.name} className="object-cover w-full h-full" referrerPolicy="no-referrer" />
                              ) : (
                                <HelpCircle className="w-8 h-8 text-neutral-700" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex justify-between items-start gap-1">
                                <span className="text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                                  {prod.marketplace}
                                </span>
                                <span className="text-[10px] font-mono text-neutral-500">
                                  Score: {prod.rating} ★
                                </span>
                              </div>
                              <h3 className="font-semibold text-xs text-neutral-200 mt-1.5 line-clamp-2 leading-relaxed">
                                {prod.name}
                              </h3>
                              <div className="flex items-center gap-2 mt-2">
                                <span className="text-xs font-semibold text-neutral-100">
                                  R$ {prod.current_price.toFixed(2)}
                                </span>
                                {prod.previous_price && (
                                  <span className="text-[10px] text-neutral-500 line-through">
                                    R$ {prod.previous_price.toFixed(2)}
                                  </span>
                                )}
                                <span className="text-[10px] bg-emerald-400 text-neutral-950 font-bold px-1 py-0.5 rounded">
                                  -{prod.discount_percentage}%
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="mt-3 pt-3 border-t border-neutral-850/50 flex items-center justify-between">
                            <span className="text-[10px] font-mono text-neutral-500">
                              Hash: {prod.hash.substring(0, 8)}...
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  testAiMessageDraft(prod);
                                }}
                                className="text-[10px] text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1 cursor-pointer bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/10"
                              >
                                <Sparkles className="w-3 h-3" /> Gerar Copy
                              </button>
                              <a 
                                href={prod.link} 
                                target="_blank" 
                                rel="noreferrer" 
                                className="text-[10px] text-neutral-400 hover:text-neutral-300 flex items-center gap-1 cursor-pointer"
                              >
                                Link <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}

              {/* Tab: Filtered/Rejected */}
              {activeTab === "filtered" && (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.15 }}
                  className="space-y-3"
                >
                  {filteredProducts.length === 0 ? (
                    <div className="text-center py-12 bg-neutral-900/20 border border-neutral-800 border-dashed rounded-xl">
                      <XCircle className="w-10 h-10 text-neutral-600 mx-auto mb-3" />
                      <p className="text-neutral-400 text-sm">Nenhum produto foi filtrado ou rejeitado até o momento.</p>
                    </div>
                  ) : (
                    <div className="bg-neutral-900/30 border border-neutral-800 rounded-xl divide-y divide-neutral-850 overflow-hidden">
                      {filteredProducts.map((prod) => (
                        <div key={prod.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-neutral-900/10 hover:bg-neutral-900/20">
                          <div className="flex gap-3">
                            <div className="w-12 h-12 bg-neutral-950 rounded overflow-hidden flex-shrink-0 flex items-center justify-center border border-neutral-850">
                              {prod.image ? (
                                <img src={prod.image} alt={prod.name} className="object-cover w-full h-full" referrerPolicy="no-referrer" />
                              ) : (
                                <HelpCircle className="w-6 h-6 text-neutral-700" />
                              )}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-[9px] font-semibold bg-neutral-800 text-neutral-400 px-1.5 py-0.5 rounded">
                                  {prod.marketplace}
                                </span>
                                <span className="text-[10px] text-neutral-500">
                                  R$ {prod.current_price.toFixed(2)} (-{prod.discount_percentage}%)
                                </span>
                              </div>
                              <h4 className="font-medium text-xs text-neutral-300 mt-1 block max-w-lg line-clamp-1">
                                {prod.name}
                              </h4>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 self-start md:self-auto bg-neutral-950/60 p-2 rounded-lg border border-neutral-850">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                            <span className="text-[10px] text-amber-300 leading-normal max-w-xs block">
                              Recusado: {prod.filter_reason || "Falha nos parâmetros"}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}

              {/* Tab: Intelligent message generator tool and playground */}
              {activeTab === "tester" && (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.15 }}
                  className="bg-neutral-900/40 border border-neutral-800 rounded-xl p-5 space-y-4"
                >
                  <div className="flex items-center gap-2 pb-3 border-b border-neutral-800">
                    <Sparkles className="w-5 h-5 text-emerald-400" />
                    <div>
                      <h3 className="font-semibold text-neutral-200 text-sm">Playground Copywriting IA</h3>
                      <p className="text-[10px] text-neutral-400">Verifique em tempo real a redação de promoções formuladas pela Inteligência Artificial.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-neutral-400 mb-2 font-medium">Selecione um Produto Aprovado</label>
                      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                        {approvedProducts.map((prod) => (
                          <div 
                            key={prod.id}
                            onClick={() => testAiMessageDraft(prod)}
                            className={`p-2.5 rounded-lg border text-left cursor-pointer transition-all duration-200 ${
                              aiSelectedProduct?.id === prod.id 
                                ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-300" 
                                : "bg-neutral-950 border-neutral-850 hover:border-neutral-700 text-neutral-300"
                            }`}
                          >
                            <div className="flex justify-between items-center text-[9px] mb-1">
                              <span className="font-bold uppercase text-neutral-500">{prod.marketplace}</span>
                              <span className="text-emerald-400 font-semibold">{prod.discount_percentage}% OFF</span>
                            </div>
                            <span className="text-[11px] font-medium block truncate leading-tight">{prod.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col">
                      <span className="block text-xs text-neutral-400 mb-2 font-medium flex items-center justify-between">
                        Redação Formatada para Envio Whatsapp
                        {isGeneratingAiMessage && (
                          <span className="text-[10px] text-emerald-400 animate-pulse flex items-center gap-1">
                            <RefreshCw className="w-3 h-3 animate-spin" /> Formulando...
                          </span>
                        )}
                      </span>
                      
                      <div className="flex-1 bg-neutral-950 border border-neutral-850 rounded-lg p-3 text-xs font-mono whitespace-pre-wrap max-h-56 overflow-y-auto leading-relaxed text-neutral-300">
                        {aiMessageTest ? aiMessageTest : (
                          <span className="text-neutral-500 italic block text-center pt-10">
                            Selecione um produto ao lado para simular o copywriting do assistente OpenAI / Gemini.
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

            </AnimatePresence>
          </div>

          {/* Interactive Chart Section */}
          {selectedProductId && priceHistory.length > 0 && currentSelectedProduct && (
            <div className="bg-neutral-900/30 border border-neutral-800 rounded-xl p-5 mb-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <span className="text-[9px] font-mono tracking-widest uppercase text-emerald-400 font-bold">Módulo Anti-Fraude</span>
                  <h3 className="font-semibold text-neutral-200 text-sm">Gráfico de Histórico de Preços</h3>
                  <p className="text-[10px] text-neutral-400 line-clamp-1">{currentSelectedProduct.name}</p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono font-bold block text-neutral-200">R$ {currentSelectedProduct.current_price.toFixed(2)}</span>
                  <span className="text-[9px] text-emerald-400 bg-emerald-500/10 px-1 py-0.5 rounded border border-emerald-500/15">is_real_discount() = Ativo</span>
                </div>
              </div>

              {/* Chart using recharts */}
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={priceHistory}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
                    <XAxis dataKey="date" stroke="#737373" fontSize={9} />
                    <YAxis stroke="#737373" fontSize={9} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#171717', borderColor: '#404040', color: '#f5f5f5' }}
                      labelStyle={{ fontSize: 10, fontWeight: 'bold' }}
                      itemStyle={{ color: '#10b981', fontSize: 11 }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="price" 
                      stroke="#10b981" 
                      strokeWidth={2}
                      dot={{ r: 3 }}
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Live system logs panel */}
          <div className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-5 backdrop-blur-md">
            <h3 className="font-semibold text-neutral-200 flex items-center justify-between mb-3 text-sm">
              <span className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-emerald-400" />
                Registros Operacionais (Logs)
              </span>
              <button 
                onClick={fetchLogs}
                className="text-neutral-500 hover:text-neutral-300 text-[10px] flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-2.5 h-2.5" /> Atualizar Logs
              </button>
            </h3>

            <div className="bg-neutral-950 border border-neutral-850/60 rounded-lg p-3 h-40 overflow-y-auto font-mono text-[9px] text-neutral-400 space-y-1.5 scrollbar-thin scrollbar-thumb-neutral-800">
              {logs.length === 0 ? (
                <span className="text-neutral-650 italic block text-center pt-10">Processando primeiras mensagens do sistema...</span>
              ) : (
                logs.map((log, idx) => {
                  let badgeColor = "text-neutral-500";
                  if (log.includes("[ERROR]")) badgeColor = "text-red-400 bg-red-400/5 px-1 py-0.5 rounded";
                  if (log.includes("[WARN]")) badgeColor = "text-amber-400 bg-amber-400/5 px-1 py-0.5 rounded";
                  if (log.includes("[SETTINGS]")) badgeColor = "text-emerald-400";
                  if (log.includes("[SCRAPER]")) badgeColor = "text-sky-400";
                  
                  return (
                    <div key={idx} className="leading-snug break-all border-b border-neutral-850/20 pb-1">
                      <span className={badgeColor}>{log}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </div>

      </main>

      {/* Persistent footer */}
      <footer className="border-t border-neutral-900 py-6 px-6 mt-12 bg-neutral-950 text-neutral-500 text-center text-xs">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <p>© 2026 Automação Pessoal de Varredura S/A. Uso individual exclusivo.</p>
          <div className="flex gap-4">
            <span className="text-neutral-400">Stack: Python 3.12 • SQLite • Pytest • Evolution API</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
