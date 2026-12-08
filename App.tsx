import { useMemo, useState } from "react";
import { Box, CloudRain, CloudSnow, CloudFog, Sun, Layers3, Ruler, FileText, Settings2, RotateCcw, Eye, EyeOff, Download, Package, ChevronDown, Menu, X } from "lucide-react";
import Scene from "./Scene";
import { products } from "./products";
import type { Product } from "./types";

type Tab = "mechanics" | "weather" | "technical";
type Weather = "clear" | "rain" | "snow" | "fog";

export default function App() {
  const [product, setProduct] = useState<Product>(products[0]);
  const [tab, setTab] = useState<Tab>("mechanics");
  const [jaw, setJaw] = useState(80);
  const [exploded, setExploded] = useState(0);
  const [weather, setWeather] = useState<Weather>("clear");
  const [intensity, setIntensity] = useState(0.55);
  const [wind, setWind] = useState(0.25);
  const [sun, setSun] = useState(42);
  const [camera, setCamera] = useState("hero");
  const [selectedPart, setSelectedPart] = useState<string | null>(null);
  const [hidden, setHidden] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);

  const selected = useMemo(() => product.components.find(c => c.id === selectedPart), [product, selectedPart]);

  function changeProduct(p: Product) {
    setProduct(p); setSelectedPart(null); setJaw(80); setExploded(0); setCamera("hero");
  }

  function exportReport() {
    const lines = [
      "JAN SYSTEMS — TECHNICAL PRODUCT SUMMARY",
      `${product.name} | ${product.subtitle}`,
      `Status: ${product.status}`,
      `Dimensions: ${product.dimensions}`,
      `Material: ${product.material}`,
      "",
      "SPECIFICATIONS",
      ...product.specs.map(s => `${s.label}: ${s.value}`),
      "",
      "COMPONENTS",
      ...product.components.map(c => `${c.name} | ${c.material} | ${c.description}`),
      "",
      "NOTICE: Conceptual visualization only. Not a manufacturing drawing or validated engineering specification."
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `${product.id}-technical-summary.txt`; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <button className="mobile-menu icon-btn" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Menu">{mobileMenu ? <X/> : <Menu/>}</button>
        <div className="brand">
          <div className="brand-mark">JAN</div>
          <div><strong>JAN SYSTEMS</strong><span>3D PRODUCT STUDIO</span></div>
        </div>
        <div className="top-center"><span className="live-dot"/> INTERACTIVE PRODUCT ENVIRONMENT</div>
        <div className="top-actions">
          <span className="version">MVP · V0.1</span>
          <button className="export-btn" onClick={exportReport}><Download size={15}/> Exportar ficha</button>
        </div>
      </header>

      <aside className={`sidebar ${mobileMenu ? "open" : ""}`}>
        <div className="side-heading"><span>CATÁLOGO</span><span className="count">{products.length.toString().padStart(2,"0")}</span></div>
        <div className="product-list">
          {products.map(p => (
            <button key={p.id} className={`product-item ${product.id === p.id ? "active" : ""}`} onClick={() => {changeProduct(p);setMobileMenu(false);}}>
              <span className="product-icon"><Box size={17}/></span>
              <span className="product-copy"><strong>{p.name}</strong><small>{p.family}</small></span>
              <span className="item-chevron">›</span>
            </button>
          ))}
        </div>
        <div className="side-bottom">
          <div className="side-heading">PLATAFORMA <span className="count">JAN</span></div>
          <div className="side-note">Biblioteca preparada para produtos procedurais e modelos CAD convertidos para GLB.</div>
          <div className="side-status"><span/> Motor 3D ativo</div>
        </div>
      </aside>

      <section className="workspace">
        <div className="viewer">
          <Scene key={product.id} product={product} jawOpening={jaw} exploded={exploded} weather={weather} intensity={intensity} wind={wind} sunElevation={sun} cameraPreset={camera} selectedPart={selectedPart} onSelectPart={setSelectedPart}/>
          <div className="viewer-gradient"/>
          <div className="product-heading">
            <div className="eyebrow">{product.family.toUpperCase()} / JAN SYSTEMS</div>
            <h1>{product.name}</h1>
            <p>{product.subtitle}</p>
            <span className="demo-tag">{product.status === "DEMO" ? "CONCEPT MODEL · NOT FOR MANUFACTURE" : product.status}</span>
          </div>
          <div className="viewer-top-right">
            <button className="glass-btn" onClick={() => setCamera("hero")}><RotateCcw size={14}/> Reset view</button>
            <button className="glass-btn" onClick={() => setHidden(!hidden)}>{hidden ? <Eye size={14}/> : <EyeOff size={14}/>} {hidden ? "Show controls" : "Hide controls"}</button>
          </div>
          {selected && <div className="part-callout"><span className="callout-kicker">COMPONENTE SELECIONADO</span><strong>{selected.name}</strong><small>{selected.material}</small><p>{selected.description}</p></div>}
          <div className="viewer-hint">DRAG · ORBIT &nbsp; / &nbsp; SCROLL · ZOOM &nbsp; / &nbsp; CLICK · INSPECT</div>

          {!hidden && <div className="control-dock">
            <div className="dock-tabs">
              <button className={tab === "mechanics" ? "selected" : ""} onClick={() => setTab("mechanics")}><Settings2 size={15}/> Mechanics</button>
              <button className={tab === "weather" ? "selected" : ""} onClick={() => setTab("weather")}><Sun size={15}/> Weather</button>
              <button className={tab === "technical" ? "selected" : ""} onClick={() => setTab("technical")}><Ruler size={15}/> Technical</button>
            </div>
            {tab === "mechanics" && <div className="dock-content">
              {product.kind === "vise" ? <>
                <div className="control-block jaw-control"><div className="control-label"><span>JAW OPENING</span><strong>{jaw.toFixed(1)} <small>mm</small></strong></div><input type="range" min="0" max="160" value={jaw} onChange={e => setJaw(Number(e.target.value))}/><div className="range-ends"><span>0 mm</span><span>160 mm</span></div></div>
                <div className="control-block"><div className="control-label"><span>EXPLODED VIEW</span><strong>{Math.round(exploded*100)}%</strong></div><input type="range" min="0" max="1" step="0.01" value={exploded} onChange={e => setExploded(Number(e.target.value))}/></div>
              </> : <div className="empty-mechanics"><Layers3 size={18}/> Este produto utiliza controlos de inspeção e configuração. A cinemática específica será adicionada após validação do modelo.</div>}
              <div className="camera-control"><span>CAMERA</span>{["hero","front","side","top"].map(c=><button key={c} className={camera===c?"camera-active":""} onClick={()=>setCamera(c)}>{c.toUpperCase()}</button>)}</div>
            </div>}
            {tab === "weather" && <div className="dock-content weather-content">
              <div className="weather-presets">
                {([{id:"clear",label:"Clear",icon:<Sun/>},{id:"rain",label:"Rain",icon:<CloudRain/>},{id:"snow",label:"Snow",icon:<CloudSnow/>},{id:"fog",label:"Fog",icon:<CloudFog/>}] as const).map(w=><button key={w.id} className={weather===w.id?"weather-active":""} onClick={()=>setWeather(w.id)}>{w.icon}<span>{w.label}</span></button>)}
              </div>
              <div className="weather-sliders">
                <label>INTENSITY <input type="range" min="0" max="1" step="0.01" value={intensity} onChange={e=>setIntensity(Number(e.target.value))}/></label>
                <label>WIND <input type="range" min="0" max="1" step="0.01" value={wind} onChange={e=>setWind(Number(e.target.value))}/></label>
                <label>SUN ANGLE <input type="range" min="5" max="85" value={sun} onChange={e=>setSun(Number(e.target.value))}/></label>
              </div>
            </div>}
            {tab === "technical" && <div className="dock-content technical-content">
              <div><span>MODEL</span><strong>{product.dimensions}</strong></div><div><span>MATERIAL</span><strong>{product.material}</strong></div><div><span>COMPONENTES</span><strong>{product.components.length} itens</strong></div>
            </div>}
          </div>}
        </div>
        <aside className="info-panel">
          <div className="panel-title"><div><span className="eyebrow">PRODUCT INSPECTOR</span><h2>Especificações</h2></div><Package size={18}/></div>
          <div className="spec-list">{product.specs.map(s=><div className="spec-row" key={s.label}><span>{s.label}</span><strong>{s.value}</strong></div>)}</div>
          <div className="panel-section">
            <div className="section-title"><span>ÁRVORE DE COMPONENTES</span><span>{product.components.length}</span></div>
            {product.components.map(c=><button key={c.id} className={`component-row ${selectedPart===c.id?"component-selected":""}`} onClick={()=>setSelectedPart(selectedPart===c.id?null:c.id)}><span className="component-dot"/><span><strong>{c.name}</strong><small>{c.material}</small></span><ChevronDown size={14}/></button>)}
          </div>
          <div className="panel-footer">
            <div className="notice-icon">i</div>
            <p>Modelo conceptual para visualização. Dimensões, materiais, tolerâncias e cinemática devem ser confirmados com documentação de engenharia antes de qualquer utilização industrial.</p>
          </div>
        </aside>
      </section>
      <footer className="statusbar"><span>JAN SYSTEMS 3D STUDIO</span><span>PROCEDURAL DEMO GEOMETRY</span><span>CAD / STEP IMPORT: PREPARED FOR NEXT PHASE</span></footer>
    </main>
  );
}
