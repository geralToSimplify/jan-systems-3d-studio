import { useEffect, useMemo, useState } from "react";
import { Box, CloudRain, CloudSnow, CloudFog, Sun, Layers3, Ruler, Settings2, RotateCcw, Eye, EyeOff, Download, Package, Menu, X } from "lucide-react";
import Scene from "./Scene";
import { products } from "./products";
import { buildBomCsv, downloadTextFile } from "./lib/bom";
import { defaultSettings, loadSettings, saveSettings, type StudioSettings } from "./lib/settings";
import type { Product } from "./types";

type Tab = StudioSettings["tab"];
type Weather = StudioSettings["weather"];

export default function App() {
  const [initialSettings] = useState(() => loadSettings(products));
  const [product, setProduct] = useState<Product>(() => products.find((item) => item.id === initialSettings.productId) ?? products[0]);
  const [tab, setTab] = useState<Tab>(initialSettings.tab);
  const [jaw, setJaw] = useState(initialSettings.jaw);
  const [exploded, setExploded] = useState(initialSettings.exploded);
  const [weather, setWeather] = useState<Weather>(initialSettings.weather);
  const [intensity, setIntensity] = useState(initialSettings.intensity);
  const [wind, setWind] = useState(initialSettings.wind);
  const [sun, setSun] = useState(initialSettings.sun);
  const [camera, setCamera] = useState(initialSettings.camera);
  const [selectedPart, setSelectedPart] = useState<string | null>(initialSettings.selectedPart);
  const [hidden, setHidden] = useState(initialSettings.hidden);
  const [mobileMenu, setMobileMenu] = useState(false);

  const selected = useMemo(() => product.components.find((component) => component.id === selectedPart), [product, selectedPart]);

  useEffect(() => {
    saveSettings({ productId: product.id, tab, jaw, exploded, weather, intensity, wind, sun, camera, selectedPart, hidden });
  }, [product, tab, jaw, exploded, weather, intensity, wind, sun, camera, selectedPart, hidden]);

  function changeProduct(next: Product) {
    setProduct(next);
    setSelectedPart(null);
    setJaw(defaultSettings.jaw);
    setExploded(defaultSettings.exploded);
    setCamera(defaultSettings.camera);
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
      ...product.specs.map((spec) => `${spec.label}: ${spec.value}`),
      "",
      "COMPONENTS",
      ...product.components.map((component) => `${component.name} | ${component.material} | ${component.description}`),
      "",
      "NOTICE: Conceptual visualization only. Not a manufacturing drawing or validated engineering specification.",
    ];
    downloadTextFile(`${product.id}-technical-summary.txt`, lines.join("\n"), "text/plain;charset=utf-8");
  }

  function exportBom() {
    downloadTextFile(`${product.id}-bom.csv`, buildBomCsv(product), "text/csv;charset=utf-8");
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <button className="mobile-menu icon-btn" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Menu">{mobileMenu ? <X /> : <Menu />}</button>
        <div className="brand"><div className="brand-mark">JAN</div><div><strong>JAN SYSTEMS</strong><span>3D PRODUCT STUDIO</span></div></div>
        <div className="top-center"><span className="live-dot" /> INTERACTIVE PRODUCT ENVIRONMENT</div>
        <div className="top-actions">
          <span className="version">MVP · V0.1</span>
          <button className="export-btn" onClick={exportBom}><Package size={15} /> Exportar BOM</button>
          <button className="export-btn" onClick={exportReport}><Download size={15} /> Exportar ficha</button>
        </div>
      </header>


      <section className="workspace">
        <aside className={`sidebar ${mobileMenu ? "open" : ""}`}>
          <div className="side-heading"><span>CATÁLOGO</span><span className="count">{products.length.toString().padStart(2, "0")}</span></div>
          <div className="product-list">
            {products.map((item) => (
              <button key={item.id} className={`product-item ${product.id === item.id ? "active" : ""}`} onClick={() => { changeProduct(item); setMobileMenu(false); }}>
                <span className="product-icon"><Box size={17} /></span>
                <span className="product-copy"><strong>{item.name}</strong><small>{item.family}</small></span>
                <span className="item-chevron">›</span>
              </button>
            ))}
          </div>
          <div className="side-bottom">
            <div className="side-heading">PLATAFORMA <span className="count">JAN</span></div>
            <div className="side-note">As configurações deste estúdio são guardadas neste navegador.</div>
            <div className="side-status"><span /> Motor 3D ativo</div>
          </div>
        </aside>
        <div className="viewer">
          <Scene key={product.id} product={product} jawOpening={jaw} exploded={exploded} weather={weather} intensity={intensity} wind={wind} sunElevation={sun} cameraPreset={camera} selectedPart={selectedPart} onSelectPart={setSelectedPart} />
          <div className="viewer-gradient" />
          <div className="product-heading">
            <div className="eyebrow">{product.family.toUpperCase()} / JAN SYSTEMS</div>
            <h1>{product.name}</h1><p>{product.subtitle}</p>
            <span className="demo-tag">{product.status === "DEMO" ? "CONCEPT MODEL · NOT FOR MANUFACTURE" : product.status}</span>
          </div>
          <div className="viewer-top-right">
            <button className="glass-btn" onClick={() => setCamera("hero")}><RotateCcw size={14} /> Reset view</button>
            <button className="glass-btn" onClick={() => setHidden(!hidden)}>{hidden ? <Eye size={14} /> : <EyeOff size={14} />} {hidden ? "Show controls" : "Hide controls"}</button>
          </div>
          {selected && <div className="part-callout"><span className="callout-kicker">COMPONENTE SELECIONADO</span><strong>{selected.name}</strong><small>{selected.material}</small><p>{selected.description}</p></div>}
          <div className="viewer-hint">DRAG · ORBIT &nbsp; / &nbsp; SCROLL · ZOOM &nbsp; / &nbsp; CLICK · INSPECT</div>

          {!hidden && <div className="control-dock">
            <div className="dock-tabs">
              <button className={tab === "mechanics" ? "selected" : ""} onClick={() => setTab("mechanics")}><Settings2 size={15} /> Mechanics</button>
              <button className={tab === "weather" ? "selected" : ""} onClick={() => setTab("weather")}><Sun size={15} /> Weather</button>
              <button className={tab === "technical" ? "selected" : ""} onClick={() => setTab("technical")}><Ruler size={15} /> Technical</button>
            </div>
            {tab === "mechanics" && <div className="dock-content">
              {product.kind === "vise" ? <>
                <div className="control-block jaw-control"><div className="control-label"><span>JAW OPENING</span><strong>{jaw.toFixed(1)} <small>mm</small></strong></div><input type="range" min="0" max="160" step="0.5" value={jaw} onChange={(event) => setJaw(Number(event.target.value))} /></div>
                <div className="control-block"><div className="control-label"><span>EXPLODED VIEW</span><strong>{Math.round(exploded * 100)}%</strong></div><input type="range" min="0" max="1" step="0.01" value={exploded} onChange={(event) => setExploded(Number(event.target.value))} /></div>
              </> : <div className="empty-mechanics"><Layers3 size={18} /> Este produto utiliza controlos de inspeção e configuração conceptual.</div>}
              <div className="camera-control"><span>CAMERA</span>{["hero", "front", "side", "top"].map((preset) => <button key={preset} className={camera === preset ? "camera-active" : ""} onClick={() => setCamera(preset)}>{preset.toUpperCase()}</button>)}</div>
            </div>}
            {tab === "weather" && <div className="dock-content weather-content">
              <div className="weather-presets">{([{ id: "clear", label: "Clear", icon: <Sun /> }, { id: "rain", label: "Rain", icon: <CloudRain /> }, { id: "snow", label: "Snow", icon: <CloudSnow /> }, { id: "fog", label: "Fog", icon: <CloudFog /> }] as const).map((preset) => <button key={preset.id} className={weather === preset.id ? "weather-active" : ""} onClick={() => setWeather(preset.id)}>{preset.icon}{preset.label}</button>)}</div>
              <div className="weather-sliders">
                <label>INTENSITY <input type="range" min="0" max="1" step="0.01" value={intensity} onChange={(event) => setIntensity(Number(event.target.value))} /></label>
                <label>WIND <input type="range" min="0" max="1" step="0.01" value={wind} onChange={(event) => setWind(Number(event.target.value))} /></label>
                <label>SUN ANGLE <input type="range" min="5" max="85" value={sun} onChange={(event) => setSun(Number(event.target.value))} /></label>
              </div>
            </div>}
            {tab === "technical" && <div className="dock-content technical-content">
              <div><span>MODEL</span><strong>{product.dimensions}</strong></div><div><span>MATERIAL</span><strong>{product.material}</strong></div><div><span>COMPONENTES</span><strong>{product.components.length}</strong></div>
              {product.specs.map((spec) => <div key={spec.label}><span>{spec.label}</span><strong>{spec.value}</strong></div>)}
            </div>}
          </div>}
        </div>

        <aside className="info-panel">
          <div className="panel-title"><div><span className="eyebrow">PRODUCT INSPECTOR</span><h2>Especificações</h2></div><Package size={18} /></div>
          <div className="spec-list">{product.specs.map((spec) => <div className="spec-row" key={spec.label}><span>{spec.label}</span><strong>{spec.value}</strong></div>)}</div>
          <div className="panel-section">
            <div className="section-title"><span>ÁRVORE DE COMPONENTES</span><span>{product.components.length}</span></div>
            {product.components.map((component) => <button key={component.id} className={`component-row ${selectedPart === component.id ? "component-selected" : ""}`} onClick={() => setSelectedPart(selectedPart === component.id ? null : component.id)}><span className="component-icon"><Box size={14} /></span><span><strong>{component.name}</strong><small>{component.material}</small></span></button>)}
          </div>
          <div className="panel-footer"><div className="notice-icon">i</div><p>Modelo conceptual para visualização. Dimensões, materiais, tolerâncias e cinemática devem ser confirmados com documentação de engenharia antes de qualquer utilização industrial.</p></div>
        </aside>
      </section>
      <footer className="statusbar"><span>JAN SYSTEMS 3D STUDIO</span><span>PROCEDURAL DEMO GEOMETRY</span><span>CONFIGURAÇÕES GUARDADAS LOCALMENTE</span></footer>
    </main>
  );
}
