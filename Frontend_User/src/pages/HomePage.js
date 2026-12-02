import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiArchive, FiArrowRight, FiCheck, FiCreditCard, FiExternalLink, FiFileText,
  FiLayers, FiPackage, FiSearch, FiShoppingBag, FiSliders, FiSmartphone,
} from 'react-icons/fi';
import { useLanguage } from '../i18n';
import LanguageSwitcher from '../components/LanguageSwitcher';
import ThemeToggle from '../components/ThemeToggle';
import {
  fullUrl, getMarketplaceProducts, getPlatformStats, getShopDirectory, trackOrderStatus,
} from '../api';

const SLATE = '#0F172A';
const EMERALD = '#10B981';

function BrandMark({ light = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
        <FiShoppingBag className="w-5 h-5" />
      </div>
      <span className="font-extrabold text-xl tracking-tight">
        <span style={{ color: light ? '#FFFFFF' : SLATE }}>Commerce</span>
        <span style={{ color: EMERALD }}>Hub</span>
      </span>
    </div>
  );
}

function OfferCountdown() {
  const [end] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59).getTime();
  });
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    const tick = () => setSecs(Math.max(0, Math.floor((end - Date.now()) / 1000)));
    tick();
    const iv = setInterval(tick, 1000);
    return () => clearInterval(iv);
  }, [end]);
  const pad = (x) => String(x).padStart(2, '0');
  const d = Math.floor(secs / 86400);
  const h = Math.floor((secs % 86400) / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  return <span className="font-mono font-bold tracking-wider">{d}d {pad(h)}:{pad(m)}:{pad(s)}</span>;
}

export default function HomePage() {
  const { t, lang } = useLanguage();

  const [liveStats, setLiveStats] = useState(null);
  const [directoryShops, setDirectoryShops] = useState([]);
  const [directoryQuery, setDirectoryQuery] = useState('');
  const [directoryLoaded, setDirectoryLoaded] = useState(false);
  const [directoryOffline, setDirectoryOffline] = useState(false);

  const [marketProducts, setMarketProducts] = useState([]);
  const [marketQuery, setMarketQuery] = useState('');
  const [marketSort, setMarketSort] = useState('newest');
  const [marketLoaded, setMarketLoaded] = useState(false);
  const [marketOffline, setMarketOffline] = useState(false);

  const [orderCode, setOrderCode] = useState('');
  const [orderResult, setOrderResult] = useState(null);
  const [orderError, setOrderError] = useState('');
  const [trackingOrder, setTrackingOrder] = useState(false);

  useEffect(() => {
    let active = true;
    getPlatformStats()
      .then((data) => { if (active) setLiveStats(data); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      getShopDirectory({ q: directoryQuery, limit: 6 })
        .then((data) => {
          if (!active) return;
          setDirectoryShops(data?.items || []);
          setDirectoryOffline(false);
          setDirectoryLoaded(true);
        })
        .catch(() => {
          if (!active) return;
          setDirectoryOffline(true);
          setDirectoryLoaded(true);
        });
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [directoryQuery]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      getMarketplaceProducts({ q: marketQuery, sort: marketSort, limit: 8 })
        .then((data) => {
          if (!active) return;
          setMarketProducts(data?.items || []);
          setMarketOffline(false);
          setMarketLoaded(true);
        })
        .catch(() => {
          if (!active) return;
          setMarketOffline(true);
          setMarketLoaded(true);
        });
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [marketQuery, marketSort]);

  const handleTrackOrder = async (e) => {
    e.preventDefault();
    const code = orderCode.trim();
    if (!code) return;
    setTrackingOrder(true);
    setOrderError('');
    setOrderResult(null);
    try {
      const data = await trackOrderStatus(code);
      setOrderResult(data);
    } catch (err) {
      setOrderError(err?.response?.data?.detail || 'Order not found or API offline.');
    } finally {
      setTrackingOrder(false);
    }
  };

  const features = [
    { icon: <FiLayers className="w-6 h-6" />, title: t('featureMultiShop'), desc: t('featureMultiShopDesc') },
    { icon: <FiSliders className="w-6 h-6" />, title: t('featureCustom'), desc: t('featureCustomDesc') },
    { icon: <FiCreditCard className="w-6 h-6" />, title: t('featureAbapay'), desc: t('featureAbapayDesc') },
    { icon: <FiFileText className="w-6 h-6" />, title: t('featureReceipts'), desc: t('featureReceiptsDesc') },
    { icon: <FiArchive className="w-6 h-6" />, title: t('featureBackup'), desc: t('featureBackupDesc') },
    { icon: <FiPackage className="w-6 h-6" />, title: 'Unified Marketplace & Tracking', desc: 'Cross-shop catalog search and instant public order status lookup.' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900" style={{ fontFamily: "'Inter', system-ui, sans-serif" }}>
      {/* Header */}
      <header className="bg-white/95 backdrop-blur sticky top-0 z-40 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2"><BrandMark /></Link>
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-600">
            <a href="#marketplace" className="hover:text-emerald-600 transition">Marketplace</a>
            <a href="#directory" className="hover:text-emerald-600 transition">Shops</a>
            <a href="#features" className="hover:text-emerald-600 transition">{t('featuresLabel')}</a>
            <a href="#pricing" className="hover:text-emerald-600 transition">{t('pricingLabel')}</a>
          </nav>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <LanguageSwitcher />
            <Link to="/demo" className="hidden sm:inline-flex text-sm font-semibold text-slate-700 hover:text-emerald-600 transition">
              {t('browseDemo')}
            </Link>
            <Link
              to="/create-shop"
              className="inline-flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-bold px-4 py-2.5 rounded-xl shadow-md shadow-emerald-500/20 transition"
            >
              {t('startYourShop')} <FiArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero + Order Tracker */}
      <section className="relative overflow-hidden bg-slate-900 text-white">
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(circle at 15% 25%, #10B981 0, transparent 40%), radial-gradient(circle at 85% 75%, #38BDF8 0, transparent 35%)' }}
        />
        <div className="max-w-7xl mx-auto px-4 py-14 md:py-20 grid lg:grid-cols-12 gap-12 items-center relative">
          <div className="lg:col-span-7 text-center lg:text-left">
            <span className="inline-flex items-center gap-2 bg-emerald-500/15 border border-emerald-400/30 rounded-full px-4 py-1.5 text-xs font-semibold text-emerald-300 uppercase tracking-wider">
              Multi-Vendor Marketplace & Storefront Suite
            </span>
            <h1 className="mt-5 text-4xl md:text-5xl font-extrabold leading-tight">
              Launch storefronts, search every catalog, and track orders in one place.
            </h1>
            <p className="mt-4 max-w-2xl mx-auto lg:mx-0 text-base md:text-lg text-slate-300 leading-relaxed">
              A multi-tenant commerce hub where independent shops run custom storefronts, accept KHQR payments, generate bilingual invoices, and share one unified product marketplace.
            </p>

            <div className="mt-7 flex flex-wrap justify-center lg:justify-start gap-3">
              <a
                href="#marketplace"
                className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-emerald-500/25 transition"
              >
                Explore Marketplace <FiArrowRight className="w-4 h-4" />
              </a>
              <Link
                to="/demo"
                className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/15 text-white px-6 py-3 rounded-xl font-semibold transition"
              >
                <FiSmartphone className="w-4 h-4" /> Open Demo Store
              </Link>
            </div>

            {/* Order Status Lookup */}
            <div className="mt-8 bg-slate-800/80 border border-slate-700 rounded-2xl p-4 max-w-xl mx-auto lg:mx-0 text-left">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300 mb-2">Quick Order Status Tracker</p>
              <form onSubmit={handleTrackOrder} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={orderCode}
                  onChange={(e) => setOrderCode(e.target.value)}
                  placeholder="Enter order number (e.g. ORD-1-...)"
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder-slate-400 focus:border-emerald-400"
                />
                <button
                  type="submit"
                  disabled={trackingOrder}
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-bold transition disabled:opacity-60"
                >
                  {trackingOrder ? 'Checking...' : 'Track'}
                </button>
              </form>
              {orderError && <p className="mt-2 text-xs text-rose-300">{orderError}</p>}
              {orderResult && (
                <div className="mt-3 p-3 rounded-xl bg-slate-900/90 border border-emerald-500/30 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-bold text-white">{orderResult.order_number}</span>
                    <span className="text-slate-400"> · {orderResult.shop_name}</span>
                    <div className="text-slate-300 mt-0.5">
                      Order: <span className="text-emerald-300 font-semibold">{orderResult.order_status}</span> · Payment:{' '}
                      <span className="text-emerald-300 font-semibold">{orderResult.payment_status}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-white">{orderResult.total} {orderResult.currency}</span>
                    {orderResult.shop_username && (
                      <div>
                        <Link to={`/${orderResult.shop_username}`} className="text-emerald-400 hover:underline">
                          Visit @{orderResult.shop_username}
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Live Demo Phone Preview */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="phone-frame shadow-2xl" style={{ width: 295, height: 600 }}>
              <iframe src={`${window.location.origin}/demo`} title="CommerceHub demo" className="w-full h-full rounded-[38px] bg-white" />
            </div>
          </div>
        </div>

        {/* Live Platform Metrics */}
        <div className="border-t border-slate-800 bg-slate-950/40">
          <div className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div>
              <p className="text-2xl md:text-3xl font-extrabold text-emerald-400">{liveStats ? liveStats.active_shops : '1+'}</p>
              <p className="text-xs text-slate-400 mt-1">Active Storefronts</p>
            </div>
            <div>
              <p className="text-2xl md:text-3xl font-extrabold text-emerald-400">{liveStats ? liveStats.products : '20+'}</p>
              <p className="text-xs text-slate-400 mt-1">Listed Products</p>
            </div>
            <div>
              <p className="text-2xl md:text-3xl font-extrabold text-emerald-400">{liveStats ? liveStats.categories : '5+'}</p>
              <p className="text-xs text-slate-400 mt-1">Categories</p>
            </div>
            <div>
              <p className="text-2xl md:text-3xl font-extrabold text-emerald-400">{liveStats ? liveStats.orders : '24/7'}</p>
              <p className="text-xs text-slate-400 mt-1">{liveStats ? 'Processed Orders' : 'Platform Ready'}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Cross-Store Marketplace Feed */}
      <section id="marketplace" className="py-16 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-600">Unified Catalog</span>
              <h2 className="mt-1.5 text-2xl md:text-3xl font-extrabold text-slate-900">Marketplace Products</h2>
              <p className="mt-1 text-sm text-slate-500">Search and compare active products across every storefront.</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 w-full md:w-auto">
              <div className="relative flex-1 md:w-72">
                <FiSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={marketQuery}
                  onChange={(e) => setMarketQuery(e.target.value)}
                  placeholder="Search products across shops..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-800 focus:bg-white focus:border-emerald-500"
                />
              </div>
              <select
                value={marketSort}
                onChange={(e) => setMarketSort(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-700 focus:border-emerald-500"
              >
                <option value="newest">Newest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {marketProducts.map((item) => {
              const displayPrice = item.sale_price !== null && item.sale_price !== undefined ? item.sale_price : item.price;
              const thumb = Array.isArray(item.images) && item.images.length > 0 ? fullUrl(item.images[0]) : '';
              return (
                <Link
                  key={item.id}
                  to={`/${item.shop_username}/product/${item.id}`}
                  className="group bg-slate-50 rounded-2xl border border-slate-200/80 overflow-hidden hover:border-emerald-500/50 hover:shadow-lg transition flex flex-col"
                >
                  <div className="aspect-[4/3] bg-slate-200 overflow-hidden">
                    {thumb ? (
                      <img src={thumb} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        <FiPackage className="w-8 h-8" />
                      </div>
                    )}
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-[11px] font-semibold text-emerald-600">@{item.shop_username}</p>
                      <h3 className="mt-0.5 font-bold text-slate-900 group-hover:text-emerald-600 transition line-clamp-1">{item.name}</h3>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-extrabold text-slate-900">{displayPrice} {item.currency}</span>
                        {item.sale_price !== null && item.sale_price !== undefined && item.sale_price < item.price && (
                          <span className="text-xs text-slate-400 line-through">{item.price}</span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-500">Stock: {item.quantity}</span>
                    </div>
                  </div>
                </Link>
              );
            })}

            {marketLoaded && marketProducts.length === 0 && (
              <div className="col-span-full bg-slate-50 rounded-2xl p-8 border border-dashed border-slate-300 text-center">
                <p className="text-sm text-slate-600">
                  {marketOffline
                    ? 'Start Backend_API on port 8000 to browse live marketplace products.'
                    : 'No products matched your search.'}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Storefront Directory */}
      <section id="directory" className="py-16 bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-600">Storefront Directory</span>
              <h2 className="mt-1.5 text-2xl md:text-3xl font-extrabold text-slate-900">Active Shops</h2>
              <p className="mt-1 text-sm text-slate-500">Open any merchant storefront directly by name or handle.</p>
            </div>
            <div className="relative w-full md:w-80">
              <FiSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={directoryQuery}
                onChange={(e) => setDirectoryQuery(e.target.value)}
                placeholder="Filter shops by name or @handle..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {directoryShops.map((shop) => (
              <Link
                key={shop.id}
                to={`/${shop.username}`}
                className="group bg-white rounded-2xl p-5 border border-slate-200 hover:border-emerald-500/60 hover:shadow-lg transition flex flex-col justify-between"
              >
                <div className="flex items-start gap-3.5">
                  {shop.logo ? (
                    <img src={fullUrl(shop.logo)} alt={shop.shop_name} className="w-12 h-12 rounded-xl object-cover border border-slate-100 shrink-0" />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-slate-900 text-white font-bold flex items-center justify-center shrink-0">
                      {(shop.shop_name || shop.username || 'S')[0].toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-900 group-hover:text-emerald-600 transition truncate">{shop.shop_name}</h3>
                    <p className="text-xs text-slate-400">@{shop.username} · {shop.currency}</p>
                    {shop.bio && <p className="mt-1.5 text-sm text-slate-600 line-clamp-2">{shop.bio}</p>}
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>{shop.product_count} products · {shop.category_count} categories</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                    Open <FiExternalLink className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}

            {directoryLoaded && directoryShops.length === 0 && (
              <div className="col-span-full bg-white rounded-2xl p-8 border border-dashed border-slate-300 text-center">
                <p className="text-sm text-slate-600">
                  {directoryOffline
                    ? 'Start Backend_API on port 8000 to load live storefronts, or preview /demo.'
                    : 'No storefronts matched your filter.'}
                </p>
                <Link to="/demo" className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-slate-900">
                  Open /demo storefront <FiArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section id="features" className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="max-w-2xl mx-auto text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-600">{t('featuresLabel')}</span>
            <h2 className="mt-2 text-2xl md:text-3xl font-extrabold text-slate-900">Built for Multi-Tenant Commerce</h2>
          </div>
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f) => (
              <div key={f.title} className="bg-slate-50 rounded-2xl p-6 border border-slate-200/70 hover:shadow-md transition">
                <div className="w-11 h-11 rounded-xl bg-emerald-500/15 text-emerald-600 flex items-center justify-center mb-4">{f.icon}</div>
                <h3 className="font-bold text-slate-900">{f.title}</h3>
                <p className="text-sm text-slate-600 mt-1">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Plans */}
      <section id="pricing" className="py-16 bg-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="max-w-2xl mx-auto text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">{t('pricingLabel')}</span>
            <h2 className="mt-2 text-2xl md:text-3xl font-extrabold">{t('pricingTitle')}</h2>
            <p className="mt-2 text-slate-300 text-sm">{t('pricingSubtitle')}</p>
          </div>
          <div className="mt-6 max-w-lg mx-auto rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-semibold bg-slate-800 border border-slate-700 text-emerald-300">
            <span>{t('free7Days')} · {t('free7DaysDesc')}</span>
            <span>{t('offerEndsIn')}: <OfferCountdown /></span>
          </div>
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {[
              { name: t('planStarter'), price: t('planStarterPrice'), period: t('planStarterPeriod'), feat: t('planStarterFeat'), highlight: false, free: true },
              { name: t('planGrowth'), price: t('planGrowthPrice'), period: t('planGrowthPeriod'), feat: t('planGrowthFeat'), highlight: false },
              { name: t('planPremium'), price: t('planPremiumPrice'), period: t('planPremiumPeriod'), feat: t('planPremiumFeat'), highlight: true, tag: t('popularTag') },
            ].map((p) => (
              <div
                key={p.name}
                className={`relative rounded-2xl p-7 flex flex-col ${p.highlight ? 'bg-emerald-500 text-white shadow-2xl ring-4 ring-emerald-400/25' : 'bg-slate-800 text-white border border-slate-700'}`}
              >
                {p.tag && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-white text-emerald-700 text-xs font-extrabold px-3 py-1 rounded-full shadow">
                    {p.tag}
                  </span>
                )}
                <h3 className={`font-bold text-lg ${p.highlight ? 'text-white' : 'text-emerald-400'}`}>{p.name}</h3>
                <div className="mt-3 flex items-end gap-1">
                  <span className="text-4xl font-extrabold">{p.price}</span>
                  <span className={`text-sm pb-1 ${p.highlight ? 'text-emerald-50' : 'text-slate-400'}`}>{p.period}</span>
                </div>
                <ul className="mt-6 space-y-2.5 text-sm flex-1">
                  {p.feat.map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <FiCheck className={`w-4 h-4 shrink-0 ${p.highlight ? 'text-white' : 'text-emerald-400'}`} /> {f}
                    </li>
                  ))}
                </ul>
                <Link
                  to="/create-shop"
                  className={`mt-6 block text-center py-3 rounded-xl font-bold transition ${p.highlight ? 'bg-white text-emerald-700 hover:bg-emerald-50' : 'bg-emerald-500 text-white hover:bg-emerald-600'}`}
                >
                  {p.free ? t('openShopFree') : t('openShop')} <FiArrowRight className="inline w-4 h-4" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-950 text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <BrandMark light />
            <p className="mt-3 text-xs text-slate-400 max-w-md">
              Multi-tenant e-commerce & marketplace platform with FastAPI, React, Flutter, and Telegram integrations.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-sm">
            <a href="#marketplace" className="hover:text-emerald-400 transition">Marketplace</a>
            <a href="#directory" className="hover:text-emerald-400 transition">Shops</a>
            <Link to="/create-shop" className="hover:text-emerald-400 transition">{t('startYourShop')}</Link>
            <Link to="/demo" className="hover:text-emerald-400 transition">Demo Store</Link>
            <LanguageSwitcher dark />
          </div>
        </div>
        <div className="border-t border-slate-900">
          <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <span>CommerceHub · {lang === 'kh' ? 'ខ្មែរ' : 'English'}</span>
            <span>{new Date().getFullYear()} Portfolio Showcase</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
