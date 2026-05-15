import React, { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, 
  Printer, 
  Clock, 
  Download, 
  Copy, 
  RefreshCcw, 
  Trash2, 
  Settings, 
  ChevronRight, 
  AlertCircle,
  Layout,
  Palette,
  Type as TypeIcon,
  Image as ImageIcon,
  Check,
  Smartphone,
  Monitor,
  Globe
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { generatePrintPrompt, PromptParams } from './geminiService';

// Constants
const moods = ['Elegan', 'Modern', 'Futuristik', 'Minimalis', 'Premium', 'Ceria', 'Soft Pastel', 'Corporate', 'Luxury', 'Vintage', 'Dark Mode', 'Colorful', 'Monochrome', 'Naturalistic'];
const designStyles = ['Modern Flat', 'Realistic Photography', '3D Render', 'Cinematic', 'Minimalist', 'Futuristic', 'Corporate Clean', 'Luxury Premium', 'Retro Vintage', 'Cyberpunk', 'Japanese Style', 'Watercolor', 'Geometric', 'Brutalist'];
const formats = ['Prompt Singkat', 'Prompt Detail', 'Prompt Profesional', 'Prompt Midjourney', 'Prompt Stable Diffusion'];
const templates = [
  { label: '🔥 Promo Diskon', desc: 'Sale & diskon besar', type: 'Banner', headline: 'PROMO BESAR-BESARAN', sub: 'Diskon hingga 70% untuk semua produk', moods: ['Ceria'], color: '#e53935', colorTxt: 'Merah Cerah', accent: '#ffeb3b', accentTxt: 'Kuning', visual: 'Produk-produk dengan tag diskon warna-warni berserakan, latar belakang cerah meriah', designStyles: ['Modern Flat'], layout: 'Center Focus', industry: 'UMKM Umum', notes: 'Desain harus terasa meriah dan menarik perhatian. Teks harus mudah dibaca dari jarak jauh.' },
  { label: '🎉 Grand Opening', desc: 'Pembukaan toko baru', type: 'Spanduk', headline: 'GRAND OPENING', sub: 'Hadir untuk melayani Anda dengan sepenuh hati', moods: ['Premium'], color: '#1a237e', colorTxt: 'Navy Blue', accent: '#ffc107', accentTxt: 'Gold', visual: 'Pita merah yang dipotong dengan gunting emas, latar bangunan modern dengan balon dan dekorasi', designStyles: ['Cinematic'], layout: 'Dynamic Diagonal', industry: 'UMKM Umum', notes: 'Terkesan mewah dan elegan. Gunakan elemen pita dan confetti.' },
  { label: '☕ Menu Cafe', desc: 'Poster menu kafe', type: 'Poster', headline: 'MENU ANDALAN KAMI', sub: 'Nikmati cita rasa terbaik dari biji kopi pilihan', moods: ['Elegan'], color: '#3e2723', colorTxt: 'Cokelat Espresso', accent: '#ffcc80', accentTxt: 'Krem Hangat', visual: 'Secangkir kopi latte art yang sempurna dengan uap tipis, di atas meja kayu dengan pencahayaan hangat dan blur background kafe', designStyles: ['Realistic Photography'], layout: 'Center Focus', industry: 'Kuliner & F&B', notes: 'Atmosfer hangat dan mengundang. Fokus pada tekstur kopi dan aroma yang tergambar visual.' },
  { label: '👗 Fashion Sale', desc: 'Sale fashion & clothing', type: 'X-Banner', headline: 'END OF SEASON SALE', sub: 'Up to 50% off — Dapatkan koleksi terbaikmu', moods: ['Modern'], color: '#ffffff', colorTxt: 'Putih Bersih', accent: '#000000', accentTxt: 'Hitam Elegan', visual: 'Model fashion berpose elegan dengan pakaian monokrom minimalis, pencahayaan studio profesional', designStyles: ['Minimalist'], layout: 'Left Focus', industry: 'Fashion & Retail', notes: 'Kesan clean, modern, high fashion. Banyak white space. Font tipis dan elegan.' },
  { label: '🏢 Event Gala', desc: 'Malam penghargaan / gala', type: 'Backdrop', headline: 'GALA DINNER AWARDS 2025', sub: 'Merayakan pencapaian terbaik bersama', moods: ['Luxury'], color: '#0d0d1a', colorTxt: 'Hitam Elegan', accent: '#d4af37', accentTxt: 'Gold Premium', visual: 'Panggung mewah dengan lampu spotlight gemerlap, ornamen bintang emas, dan dekorasi bunga putih', designStyles: ['Cinematic'], layout: 'Full Background', industry: 'Hiburan & Event', notes: 'Nuansa sangat mewah, formal, dan prestisius. Bintang dan efek cahaya emas.' },
];

export default function App() {
  // State
  const [params, setParams] = useState<PromptParams>({
    customer: '',
    industry: '',
    type: '',
    w: '',
    h: '',
    unit: 'cm',
    orientation: 'Portrait',
    printTarget: 'Outdoor',
    mainColor: '#1a237e',
    accentColor: '#ffc107',
    tertiaryColor: '',
    moods: [],
    colorIntensity: '3',
    headline: '',
    subheadline: '',
    extraText: '',
    fontStyle: '',
    fontName: '',
    textHierarchy: 'Headline Dominan',
    visual: '',
    designStyles: [],
    layout: '',
    lighting: 'Natural Light',
    detailLevel: '3',
    format: 'Prompt Profesional',
    lang: '🇮🇩 Indonesia',
    ratio: '9:16',
    quality: 'High Quality',
    notes: '',
    includeNeg: true
  });

  const [loading, setLoading] = useState(false);
  const [output, setOutput] = useState({ positive: '', negative: '' });
  const [history, setHistory] = useState<{ positive: string; type: string; format: string; time: string }[]>([]);
  const [activeTab, setActiveTab] = useState<'positive' | 'negative'>('positive');
  const [toast, setToast] = useState<string | null>(null);

  // Refs
  const historyRef = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);

  // Handlers
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const updateParam = (key: keyof PromptParams, value: any) => {
    setParams(prev => ({ ...prev, [key]: value }));
  };

  const toggleListParam = (key: 'moods' | 'designStyles', value: string) => {
    setParams(prev => {
      const list = prev[key] as string[];
      if (list.includes(value)) {
        return { ...prev, [key]: list.filter(i => i !== value) };
      }
      return { ...prev, [key]: [...list, value] };
    });
  };

  const applyTemplate = (tpl: any) => {
    setParams(prev => ({
      ...prev,
      type: tpl.type || prev.type,
      headline: tpl.headline || prev.headline,
      subheadline: tpl.sub || prev.subheadline,
      visual: tpl.visual || prev.visual,
      layout: tpl.layout || prev.layout,
      industry: tpl.industry || prev.industry,
      notes: tpl.notes || prev.notes,
      mainColor: tpl.color || prev.mainColor,
      accentColor: tpl.accent || prev.accentColor,
      moods: tpl.moods || prev.moods,
      designStyles: tpl.designStyles || prev.designStyles
    }));
    showToast('✅ Template diterapkan!');
  };

  const handleGenerate = async () => {
    if (!params.type || !params.headline) {
      showToast('⚠️ Mohon isi Jenis Media dan Headline!');
      return;
    }
    setLoading(true);
    try {
      const result = await generatePrintPrompt(params);
      setOutput(result);
      const newHistoryItem = {
        positive: result.positive,
        type: params.type,
        format: params.format,
        time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
      };
      setHistory(prev => [newHistoryItem, ...prev].slice(0, 10));
      showToast('✨ Prompt berhasil digenerate!');
    } catch (error) {
      showToast('❌ Gagal generate prompt. Coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    showToast(`✅ ${label} disalin!`);
  };

  const downloadTXT = () => {
    if (!output.positive) return;
    const content = `PrintPrompt AI — Hasil Generate\n${'='.repeat(40)}\n\nPOSITIVE PROMPT:\n${output.positive}\n\n${output.negative ? 'NEGATIVE PROMPT:\n' + output.negative + '\n\n' : ''}${'='.repeat(40)}\nDigenerate: ${new Date().toLocaleString('id-ID')}`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `printprompt-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('⬇️ File TXT diunduh!');
  };

  const scrollTo = (ref: React.RefObject<HTMLDivElement>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col selection:bg-accent/30">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-bg/90 backdrop-blur-xl border-b border-border h-14 px-4 md:px-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent to-accent2 flex items-center justify-center shadow-lg shadow-accent/20">
            <Printer className="w-5 h-5 text-white" />
          </div>
          <span className="text-lg font-black tracking-tight text-text">PrintPrompt <span className="text-accent2">AI</span></span>
          <span className="text-[10px] font-bold bg-accent-bg text-accent2 px-1.5 py-0.5 rounded border border-accent/30 ml-1">BETA</span>
        </div>
        
        <div className="hidden md:flex items-center gap-2">
          <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="px-3 py-1.5 rounded-lg text-xs font-semibold text-accent2 bg-accent-bg">Generator</button>
          <button onClick={() => scrollTo(historyRef)} className="px-3 py-1.5 rounded-lg text-xs font-semibold text-text2 hover:text-text hover:bg-bg3 transition-colors">History</button>
          <button onClick={() => scrollTo(exportRef)} className="px-3 py-1.5 rounded-lg text-xs font-semibold text-text2 hover:text-text hover:bg-bg3 transition-colors">Export</button>
        </div>

        <button 
          onClick={handleGenerate}
          disabled={loading}
          className="bg-accent hover:bg-accent2 text-white px-4 py-2 rounded-xl text-xs font-bold transition-all transform active:scale-95 disabled:opacity-50 shadow-lg shadow-accent/20 flex items-center gap-2"
        >
          {loading ? <div className="spinner w-3 h-3 border-white/30 border-t-white" /> : <Sparkles className="w-3.5 h-3.5" />}
          Generate
        </button>
      </nav>

      <main className="max-w-7xl mx-auto w-full p-4 md:p-8 flex flex-col gap-8">
        {/* Hero Section */}
        <div className="text-center max-w-2xl mx-auto mb-4">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent-bg border border-accent/30 text-accent2 text-[10px] font-bold uppercase tracking-widest mb-4"
          >
            <Sparkles className="w-3 h-3" /> Powered by Gemini 3 Flash
          </motion.div>
          <h1 className="text-4xl md:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-text via-text to-accent2 mb-4 tracking-tighter leading-[1.1]">
            Generator Prompt Desain Cetak Profesional
          </h1>
          <p className="text-text2 text-sm leading-relaxed mb-6 font-medium">
            Buat instruksi AI yang presisi untuk kebutuhan marketing fisik Anda. 
            Siap digunakan pada Midjourney, DALL·E, Leonardo, dan Canva.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {['Midjourney', 'DALL·E', 'Canva AI', 'Stable Diffusion'].map(tool => (
              <span key={tool} className="px-3 py-1 rounded-full bg-bg3 border border-border text-text3 text-[10px] font-bold uppercase tracking-wider">{tool}</span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-8">
          {/* Main Form (Left) */}
          <div className="flex flex-col gap-6">
            
            {/* Quick Templates */}
            <SectionCard icon={Sparkles} title="Template Cepat" subtitle="5 presets" color="#7c6ef8">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {templates.map(tpl => (
                  <button 
                    key={tpl.label} 
                    onClick={() => applyTemplate(tpl)}
                    className="flex flex-col text-left p-3 rounded-xl bg-bg3 border border-border hover:border-accent hover:bg-accent-bg transition-all group"
                  >
                    <span className="text-xs font-bold text-text mb-1 group-hover:text-accent2">{tpl.label}</span>
                    <span className="text-[10px] text-text3 line-clamp-1">{tpl.desc}</span>
                  </button>
                ))}
              </div>
            </SectionCard>

            {/* Core Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <SectionCard icon={Smartphone} title="Customer & Jenis" color="#0e2b1e">
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-text3 uppercase">Nama Brand / Kafe*</label>
                    <input 
                      type="text" 
                      value={params.customer} 
                      onChange={e => updateParam('customer', e.target.value)}
                      placeholder="e.g. Kafe Nusantara, Toko Maju" 
                      className="bg-bg3 border border-border rounded-xl px-4 py-2.5 text-sm outline-none focus:border-accent transition-colors"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-text3 uppercase">Industri</label>
                    <select 
                      value={params.industry} 
                      onChange={e => updateParam('industry', e.target.value)}
                      className="bg-bg3 border border-border rounded-xl px-4 py-2.5 text-sm outline-none focus:border-accent"
                    >
                      <option value="">Pilih Industri</option>
                      {['Kuliner', 'Fashion', 'Retail', 'Teknologi', 'Properti', 'Kesehatan', 'Pendidikan'].map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-text3 uppercase">Jenis Media*</label>
                    <select 
                      value={params.type} 
                      onChange={e => updateParam('type', e.target.value)}
                      className="bg-bg3 border border-border rounded-xl px-4 py-2.5 text-sm outline-none focus:border-accent font-bold text-accent2"
                    >
                      <option value="">Pilih Media</option>
                      {['Banner', 'Roll Banner', 'Baliho', 'Spanduk', 'Poster', 'Brosur', 'Backdrop'].map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  </div>
                </div>
              </SectionCard>

              <SectionCard icon={Layout} title="Dimensi & Target" color="#2a1010">
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-text3 uppercase">Ukuran</label>
                    <div className="flex gap-2">
                      <input type="number" placeholder="W" value={params.w} onChange={e => updateParam('w', e.target.value)} className="w-full bg-bg3 border border-border rounded-xl px-3 py-2 text-sm outline-none focus:border-accent" />
                      <input type="number" placeholder="H" value={params.h} onChange={e => updateParam('h', e.target.value)} className="w-full bg-bg3 border border-border rounded-xl px-3 py-2 text-sm outline-none focus:border-accent" />
                      <select value={params.unit} onChange={e => updateParam('unit', e.target.value)} className="bg-bg3 border border-border rounded-xl px-2 py-2 text-sm outline-none">
                        <option>cm</option><option>meter</option><option>inch</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-text3 uppercase">Orientasi</label>
                    <PillGroup items={['Portrait', 'Landscape', 'Square']} selected={params.orientation} onToggle={v => updateParam('orientation', v)} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-text3 uppercase">Pencetakan</label>
                    <PillGroup items={['Outdoor', 'Indoor', 'Digital']} selected={params.printTarget} onToggle={v => updateParam('printTarget', v)} />
                  </div>
                </div>
              </SectionCard>
            </div>

            {/* Style & Mood */}
            <SectionCard icon={Palette} title="Aestetik & Mood" color="#2a1a10">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="flex flex-col gap-5">
                  <div className="flex flex-col gap-3">
                    <label className="text-[10px] font-bold text-text3 uppercase">Warna Utama & Aksen</label>
                    <div className="flex gap-2">
                       <input type="color" value={params.mainColor} onChange={e => updateParam('mainColor', e.target.value)} className="w-12 h-12 rounded-xl bg-bg3 p-1 border border-border cursor-pointer" />
                       <input type="color" value={params.accentColor} onChange={e => updateParam('accentColor', e.target.value)} className="w-12 h-12 rounded-xl bg-bg3 p-1 border border-border cursor-pointer" />
                       <input type="text" value={params.tertiaryColor} onChange={e => updateParam('tertiaryColor', e.target.value)} placeholder="Warna lainnya..." className="flex-1 bg-bg3 border border-border rounded-xl px-4 py-2.5 text-sm outline-none" />
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] font-bold text-text3 uppercase">Intensitas Warna</label>
                      <span className="text-[10px] font-bold text-accent2">{params.colorIntensity}/5</span>
                    </div>
                    <input type="range" min="1" max="5" value={params.colorIntensity} onChange={e => updateParam('colorIntensity', e.target.value)} className="w-full h-1.5 bg-bg4 rounded-full appearance-none accent-accent" />
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-[10px] font-bold text-text3 uppercase mb-1">Pilih Mood (Multi)</label>
                  <PillGroup items={moods} selected={params.moods} onToggle={v => toggleListParam('moods', v)} multi />
                </div>
               </div>
            </SectionCard>

            {/* Typography */}
            <SectionCard icon={TypeIcon} title="Tipografi & Konten" color="#0e2b1e">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-text3 uppercase">Headline Utama*</label>
                    <textarea 
                      value={params.headline}
                      onChange={e => updateParam('headline', e.target.value)}
                      rows={2} 
                      className="bg-bg3 border border-border rounded-xl px-4 py-2.5 text-sm outline-none focus:border-accent resize-none font-bold"
                      placeholder="e.g. DISKON BESAR AKHIR TAHUN"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-text3 uppercase">Subheadline</label>
                    <textarea 
                      value={params.subheadline}
                      onChange={e => updateParam('subheadline', e.target.value)}
                      rows={2} 
                      className="bg-bg3 border border-border rounded-xl px-4 py-2.5 text-sm outline-none focus:border-accent resize-none text-text2"
                      placeholder="Dapatkan produk terbaik kami..."
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-text3 uppercase">Gaya Font</label>
                    <select 
                      value={params.fontStyle} 
                      onChange={e => updateParam('fontStyle', e.target.value)}
                      className="bg-bg3 border border-border rounded-xl px-4 py-2.5 text-sm outline-none"
                    >
                      <option value="">Pilih Gaya Font</option>
                      {['Bold Sans Serif', 'Elegant Serif', 'Modern Clean', 'Calligraphy', 'Display Heavy'].map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-text3 uppercase">Hierarki Teks</label>
                    <PillGroup items={['Headline Dominan', 'Seimbang', 'Minimalis']} selected={params.textHierarchy} onToggle={v => updateParam('textHierarchy', v)} />
                  </div>
                </div>
              </div>
            </SectionCard>

             {/* Visual Composition */}
             <SectionCard icon={ImageIcon} title="Visual & Komposisi" color="#2a1a10">
               <div className="flex flex-col gap-5">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-text3 uppercase">Deskripsi Visual</label>
                    <textarea 
                      value={params.visual}
                      onChange={e => updateParam('visual', e.target.value)}
                      rows={3} 
                      className="bg-bg3 border border-border rounded-xl px-4 py-2.5 text-sm outline-none focus:border-accent resize-none"
                      placeholder="Deskripsikan elemen visual utama (misal: secangkir kopi mengepul, model memakai baju modis...)"
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="flex flex-col gap-4">
                      <label className="text-[10px] font-bold text-text3 uppercase">Gaya Desain</label>
                      <PillGroup items={designStyles} selected={params.designStyles} onToggle={v => toggleListParam('designStyles', v)} multi />
                    </div>
                    <div className="flex flex-col gap-4">
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] font-bold text-text3 uppercase">Komposisi Layout</label>
                        <select 
                          value={params.layout}
                          onChange={e => updateParam('layout', e.target.value)}
                          className="bg-bg3 border border-border rounded-xl px-4 py-2.5 text-sm outline-none"
                        >
                          <option value="">Pilih Layout</option>
                          {['Center Focus', 'Split Left', 'Split Right', 'Full Background', 'Rule of Thirds'].map(opt => <option key={opt} value={opt}>{opt}</option>)}
                        </select>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] font-bold text-text3 uppercase">Pencahayaan</label>
                        <PillGroup items={['Natural Light', 'Studio Light', 'Dramatic', 'Neon Glow']} selected={params.lighting} onToggle={v => updateParam('lighting', v)} />
                      </div>
                    </div>
                  </div>
               </div>
            </SectionCard>

            {/* AI Config */}
            <SectionCard icon={Settings} title="Konfigurasi AI Output" color="#1e1a3a">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-text3 uppercase">Format Hasil</label>
                    <select value={params.format} onChange={e => updateParam('format', e.target.value)} className="bg-bg3 border border-border rounded-xl px-4 py-2.5 text-sm font-bold text-accent2">
                      {formats.map(f => <option key={f}>{f}</option>)}
                    </select>
                </div>
                <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-text3 uppercase">Bahasa</label>
                    <PillGroup items={['🇮🇩 Indonesia', '🇬🇧 English']} selected={params.lang} onToggle={v => updateParam('lang', v)} />
                </div>
                <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-text3 uppercase">Aspek Rasio AI</label>
                    <PillGroup items={['1:1', '4:5', '9:16', '16:9']} selected={params.ratio} onToggle={v => updateParam('ratio', v)} />
                </div>
              </div>
              <div className="flex items-center gap-3 mt-2 bg-bg3/50 p-3 rounded-xl border border-border/50">
                <input 
                  type="checkbox" 
                  id="includeNeg" 
                  checked={params.includeNeg} 
                  onChange={e => updateParam('includeNeg', e.target.checked)} 
                  className="w-4 h-4 rounded accent-accent"
                />
                <label htmlFor="includeNeg" className="text-xs font-bold text-text2 cursor-pointer">Generate Negative Prompt Secara Otomatis</label>
                <div className="ml-auto text-[10px] text-accent2 bg-accent-bg px-2 py-0.5 rounded border border-accent/20">Highly Recommended</div>
              </div>
            </SectionCard>

            {/* CTA Generate */}
            <div className="mt-4">
              <button 
                onClick={handleGenerate}
                disabled={loading}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-accent to-accent2 text-white font-black text-lg tracking-tight shadow-xl shadow-accent/20 hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-3 disabled:opacity-50"
              >
                {loading ? <div className="spinner border-white/30 border-t-white" /> : <Sparkles className="w-6 h-6" />}
                GENERATE PRINT PROMPT
              </button>
              <p className="text-center text-[10px] text-text3 mt-3 font-bold uppercase tracking-widest">Didukung oleh Gemini 3 Pro Vision Model</p>
            </div>
          </div>

          {/* Side Panel (Right) */}
          <div className="flex flex-col gap-6 lg:sticky lg:top-24 h-fit">
            
            {/* Stats Row */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-bg2 border border-border p-4 rounded-2xl text-center">
                <div className="text-2xl font-black text-accent2">{output.positive.length}</div>
                <div className="text-[10px] font-bold text-text3 uppercase mt-1">Karakter</div>
              </div>
              <div className="bg-bg2 border border-border p-4 rounded-2xl text-center">
                <div className="text-2xl font-black text-gold">{history.length}</div>
                <div className="text-[10px] font-bold text-text3 uppercase mt-1">History</div>
              </div>
            </div>

            {/* Output Display */}
            <div className="bg-bg2 border border-border rounded-2xl overflow-hidden shadow-lg border-accent/20">
              <div className="flex border-b border-border bg-bg3">
                <button 
                  onClick={() => setActiveTab('positive')}
                  className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition-all ${activeTab === 'positive' ? 'text-accent2 border-b-2 border-accent bg-accent-bg' : 'text-text3'}`}
                >
                  Positive
                </button>
                <button 
                  onClick={() => setActiveTab('negative')}
                  className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition-all ${activeTab === 'negative' ? 'text-red border-b-2 border-red bg-red-bg/20' : 'text-text3'}`}
                >
                  Negative
                </button>
              </div>

              <div className="p-4">
                <div className="flex items-center gap-2 mb-4">
                  <h4 className="text-[10px] font-black text-text uppercase tracking-[2px]">AI Output Result</h4>
                  <div className="flex gap-1 ml-auto">
                    <button onClick={() => copyToClipboard(activeTab === 'positive' ? output.positive : output.negative, 'Prompt')} className="p-1.5 rounded-lg bg-bg3 text-text2 hover:text-text border border-border"><Copy className="w-3.5 h-3.5" /></button>
                    <button onClick={downloadTXT} className="p-1.5 rounded-lg bg-bg3 text-text2 hover:text-text border border-border"><Download className="w-3.5 h-3.5" /></button>
                    <button onClick={handleGenerate} className="p-1.5 rounded-lg bg-bg3 text-text2 hover:text-text border border-border"><RefreshCcw className="w-3.5 h-3.5" /></button>
                  </div>
                </div>

                <div className="bg-bg/50 rounded-xl p-4 min-h-[300px] max-h-[450px] overflow-y-auto border border-border/40">
                  {loading ? (
                    <div className="flex flex-col items-center justify-center p-8 h-full gap-4 text-center">
                       <div className="spinner w-8 h-8 border-accent/20 border-t-accent" />
                       <div className="flex flex-col gap-1">
                          <span className="text-xs font-bold text-text animate-pulse">Menghasilkan Prompt...</span>
                          <span className="text-[10px] text-text3 font-medium italic">Menganalisis komposisi visual anda</span>
                       </div>
                    </div>
                  ) : activeTab === 'positive' ? (
                    output.positive ? (
                      <p className="text-sm leading-relaxed text-text font-medium whitespace-pre-wrap">{output.positive}</p>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full text-center text-text3 gap-3 opacity-60">
                        <Sparkles className="w-8 h-8" />
                        <p className="text-[11px] font-medium italic px-6 leading-relaxed">
                          Hasil prompt berkualitas tinggi akan muncul di sini. Silakan isi form dan tekan Generate.
                        </p>
                      </div>
                    )
                  ) : (
                    output.negative ? (
                      <p className="text-sm leading-relaxed text-red/80 font-medium whitespace-pre-wrap italic">{output.negative}</p>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full text-center text-text3 gap-3 opacity-60">
                        <AlertCircle className="w-8 h-8" />
                        <p className="text-[11px] font-medium italic px-6 leading-relaxed">
                          Tidak ada negative prompt. Aktifkan opsi generate negatif di form untuk hasil lebih bersih.
                        </p>
                      </div>
                    )
                  )}
                </div>

                <div className="mt-4 pt-4 border-t border-border flex items-center justify-between">
                  {/* Progress Bar for length hint */}
                  <div className="flex-1 mr-4">
                    <div className="h-1 bg-bg4 rounded-full overflow-hidden">
                      <div className="h-full bg-accent transition-all duration-500" style={{ width: `${Math.min((output.positive?.length || 0) / 10, 100)}%` }}></div>
                    </div>
                  </div>
                  <span className="text-[10px] font-black text-text3 uppercase">Ready to Use</span>
                </div>
              </div>
              
              {/* Export Rail */}
              <div ref={exportRef} className="bg-bg3 p-3 border-t border-border grid grid-cols-2 gap-2">
                <button 
                  onClick={() => copyToClipboard(output.positive + ' --ar ' + params.ratio + ' --v 6', 'Format Midjourney')}
                  className="flex items-center justify-center gap-2 py-2 rounded-lg bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 text-[10px] font-bold hover:bg-indigo-500/20 transition-all uppercase"
                >
                  Midjourney
                </button>
                <button 
                  onClick={() => copyToClipboard(output.positive, 'Format Leonardo')}
                  className="flex items-center justify-center gap-2 py-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-500 text-[10px] font-bold hover:bg-amber-500/20 transition-all uppercase"
                >
                  Leonardo AI
                </button>
                <button 
                  onClick={() => window.open('https://www.canva.com/ai-image-generator/', '_blank')}
                  className="flex items-center justify-center gap-2 py-2 rounded-lg bg-sky-500/10 border border-sky-500/30 text-sky-400 text-[10px] font-bold hover:bg-sky-500/20 transition-all uppercase"
                >
                  Canva Tools
                </button>
                <button 
                  onClick={downloadTXT}
                  className="flex items-center justify-center gap-2 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold hover:bg-emerald-500/20 transition-all uppercase"
                >
                  Export TXT
                </button>
              </div>
            </div>

            {/* History Card */}
            <div ref={historyRef} className="bg-bg2 border border-border rounded-2xl overflow-hidden shadow-sm">
              <div className="px-4 py-3 bg-bg3 border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-text3" />
                  <h3 className="text-[10px] font-black text-text uppercase tracking-widest">Recent History</h3>
                </div>
                {history.length > 0 && <button onClick={() => setHistory([])} className="text-text3 hover:text-red p-1"><Trash2 className="w-3 h-3" /></button>}
              </div>
              <div className="max-h-[300px] overflow-y-auto">
                {history.length === 0 ? (
                  <div className="p-8 text-center text-text3 text-[11px] font-medium italic opacity-60">History kosong...</div>
                ) : (
                  history.map((h, i) => (
                    <button 
                      key={i} 
                      onClick={() => setOutput({ positive: h.positive, negative: '' })}
                      className="w-full p-3 border-b border-border last:border-0 text-left hover:bg-bg3 transition-colors group flex flex-col gap-1"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] bg-accent-bg text-accent2 px-1 rounded font-bold uppercase tracking-tighter">{h.type}</span>
                        <span className="text-[9px] text-text3 font-medium uppercase">{h.time}</span>
                        <ChevronRight className="w-3 h-3 text-text3 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                      <p className="text-[11px] text-text2 line-clamp-2 leading-relaxed">{h.positive}</p>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-border py-8 px-4 text-center bg-bg2">
        <div className="flex items-center justify-center gap-2 mb-4">
          <div className="w-6 h-6 rounded bg-accent/20 flex items-center justify-center">
             <Printer className="w-3 h-3 text-accent" />
          </div>
          <span className="text-xs font-black tracking-tight text-text">PrintPrompt AI</span>
        </div>
        <p className="text-text3 text-[10px] font-bold uppercase tracking-widest mb-2">Build for physical creators around the world</p>
        <p className="text-text3 text-[9px] opacity-70">Power by DeepMind Gemini AI & Vite</p>
      </footer>

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div 
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[100]"
          >
            <div className="bg-bg3 border border-green text-green px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-2 backdrop-blur-md">
              <Check className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-wider">{toast}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Helper Components (Defined outside to prevent re-mounting on every render)
const PillGroup = ({ items, selected, onToggle, multi = false }: { items: string[], selected: string | string[], onToggle: (val: string) => void, multi?: boolean }) => (
  <div className="flex flex-wrap gap-2">
    {items.map(item => {
      const isActive = multi ? (selected as string[]).includes(item) : selected === item;
      return (
        <button
          key={item}
          onClick={() => onToggle(item)}
          className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all duration-200 ${
            isActive 
              ? 'bg-accent-bg border-accent text-accent2 shadow-sm' 
              : 'bg-bg3 border-border text-text2 hover:border-border2 hover:text-text'
          }`}
        >
          {item}
        </button>
      );
    })}
  </div>
);

const SectionCard = ({ icon: Icon, title, subtitle, color, children, headerAction }: any) => (
  <div className="bg-bg2 border border-border rounded-2xl overflow-hidden shadow-sm">
    <div className="px-4 py-3 bg-bg3 border-b border-border flex items-center gap-3">
      <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ backgroundColor: color }}>
        <Icon className="w-4 h-4 text-white" />
      </div>
      <h3 className="text-xs font-bold text-text uppercase tracking-wider">{title}</h3>
      {subtitle && <span className="ml-auto text-[10px] bg-bg4 px-2 py-0.5 rounded text-text3 font-semibold">{subtitle}</span>}
      {headerAction}
    </div>
    <div className="p-4 flex flex-col gap-4">
      {children}
    </div>
  </div>
);

