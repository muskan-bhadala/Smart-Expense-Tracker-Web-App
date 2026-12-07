import { useEffect, useMemo, useState } from "react";
import { Wallet, LayoutDashboard, ArrowLeftRight, PiggyBank, ChartNoAxesCombined, Upload, Repeat2, LogOut, Plus, Trash2, Search, Menu, X, TrendingUp, TrendingDown, IndianRupee, Sparkles, FileImage, RefreshCw } from "lucide-react";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";

const API = import.meta.env.VITE_API_URL || "http://localhost:3001";
const money = (n, currency="INR") => new Intl.NumberFormat("en-IN", { style:"currency", currency, maximumFractionDigits:0 }).format(Number(n||0));
const today = () => new Date().toISOString().slice(0,10);
const nav = [
  ["Dashboard",LayoutDashboard],["Transactions",ArrowLeftRight],["Budgets",PiggyBank],
  ["Reports",ChartNoAxesCombined],["Import",Upload],["Recurring",Repeat2]
];

export default function App() {
  const [token,setToken] = useState(localStorage.getItem("expense_token") || "");
  const [user,setUser] = useState(null);
  const [page,setPage] = useState("Dashboard");
  const [mobileOpen,setMobileOpen] = useState(false);
  const [toast,setToast] = useState("");
  const [refresh,setRefresh] = useState(0);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const api = async (path, options={}) => {
    const headers = { ...(options.body instanceof FormData ? {} : {"Content-Type":"application/json"}), ...(token ? {Authorization:`Bearer ${token}`} : {}), ...(options.headers||{}) };
    const response = await fetch(API+path,{...options,headers});
    const data = await response.json().catch(()=>({}));
    if (!response.ok) throw new Error(data.error || "Something went wrong.");
    return data;
  };
  const notify = message => { setToast(message); setTimeout(()=>setToast(""),3200); };
  const logout = () => { localStorage.removeItem("expense_token"); setToken(""); setUser(null); };
  useEffect(()=>{ if(token) api("/auth/me").then(setUser).catch(logout); },[token]);
  const reload = () => setRefresh(v=>v+1);

  if (!token || !user) return <Auth onAuth={(t,u)=>{localStorage.setItem("expense_token",t);setToken(t);setUser(u);}} api={api} />;

  return <div className="min-h-screen flex">
    {mobileOpen && <div className="fixed inset-0 bg-slate-900/30 z-30 lg:hidden" onClick={()=>setMobileOpen(false)} />}
    <aside className={`${mobileOpen?"translate-x-0":"-translate-x-full"} lg:translate-x-0 fixed lg:static z-40 inset-y-0 left-0 w-64 bg-white border-r border-slate-200 p-5 flex flex-col transition-transform`}>
      <div className="flex items-center gap-3 px-2 py-3 mb-8"><div className="w-10 h-10 rounded-xl bg-teal-700 text-white grid place-items-center"><Wallet size={22}/></div><div><div className="font-extrabold text-slate-800">SpendWise</div><div className="text-xs text-slate-400">Personal finance</div></div><button className="ml-auto lg:hidden" onClick={()=>setMobileOpen(false)}><X/></button></div>
      <div className="text-[10px] tracking-[.18em] text-slate-400 font-bold px-3 mb-3">WORKSPACE</div>
      <nav className="space-y-1">{nav.map(([label,Icon])=><button key={label} onClick={()=>{setPage(label);setMobileOpen(false);}} className={`nav-item ${page===label?"active":""}`}><Icon size={18}/>{label}</button>)}</nav>
      <div className="mt-auto card p-4 bg-teal-50 border-teal-100"><div className="text-xs font-bold text-teal-800 mb-1">SMART MONEY TIP</div><p className="text-xs leading-5 text-teal-700">Track small daily expenses. They can make a big difference to your monthly savings.</p></div>
      <div className="flex items-center gap-3 mt-5 pt-4 border-t"><div className="w-9 h-9 rounded-full bg-teal-100 text-teal-800 grid place-items-center font-bold">{(user.name||user.email)[0].toUpperCase()}</div><div className="min-w-0 flex-1"><div className="text-sm font-bold truncate">{user.name||"User"}</div><div className="text-xs text-slate-400 truncate">{user.email}</div></div><button title="Sign out" onClick={logout} className="text-slate-400 hover:text-red-600"><LogOut size={18}/></button></div>
    </aside>
    <main className="flex-1 min-w-0">
      <header className="h-[76px] bg-white border-b border-slate-200 flex items-center justify-between px-5 md:px-9 sticky top-0 z-20">
        <div className="flex items-center gap-3"><button className="lg:hidden text-slate-500" onClick={()=>setMobileOpen(true)}><Menu/></button><div><div className="font-bold text-slate-800">{page}</div><div className="text-xs text-slate-400">Manage your money with clarity</div></div></div>
        <div className="flex items-center gap-2 text-sm text-slate-500"><span className="hidden sm:inline">Base currency</span><span className="px-3 py-2 rounded-lg bg-slate-100 font-bold text-slate-700">{user.currency}</span></div>
      </header>
      <div className="p-4 md:p-8 max-w-[1500px] mx-auto">
        {page==="Dashboard" && <Dashboard api={api} refresh={refresh} currency={user.currency} setPage={setPage}/>}
        {page==="Transactions" && <Transactions api={api} refresh={refresh} currency={user.currency} notify={notify}/>}
        {page==="Budgets" && <Budgets api={api} refresh={refresh} currency={user.currency} notify={notify}/>}
        {page==="Reports" && <Reports api={api} refresh={refresh} currency={user.currency}/>}
        {page==="Import" && <Import api={api} notify={notify} reload={reload}/>}
        {page==="Recurring" && <Recurring api={api} refresh={refresh} currency={user.currency} notify={notify}/>}
      </div>
    </main>
    {toast && <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-xl text-sm">{toast}</div>}
  </div>;
}

function Auth({onAuth,api}) {
  const [mode,setMode]=useState("login"),[name,setName]=useState(""),[email,setEmail]=useState("demo@example.com"),[password,setPassword]=useState("Demo@123"),[currency,setCurrency]=useState("INR"),[error,setError]=useState(""),[busy,setBusy]=useState(false);
  async function submit(e){e.preventDefault();setBusy(true);setError("");try{const data=await api(mode==="login"?"/auth/login":"/auth/register",{method:"POST",body:JSON.stringify(mode==="login"?{email,password}:{name,email,password,currency})});onAuth(data.token,data.user);}catch(err){setError(err.message);}finally{setBusy(false);}}
  return <div className="min-h-screen w-full flex bg-[#f4f8f8]">
    <div className="hidden lg:flex flex-1 bg-gradient-to-br from-teal-800 to-emerald-600 text-white p-16 flex-col justify-between"><div className="flex items-center gap-3 text-xl font-extrabold"><Wallet/> SpendWise</div><div className="max-w-xl"><div className="text-teal-100 font-semibold mb-4">YOUR MONEY, MADE SIMPLE</div><h1 className="text-5xl font-black leading-tight">A clearer view of every rupee.</h1><p className="text-teal-50 mt-6 text-lg leading-8">Track spending, build budgets and make confident decisions with one simple dashboard.</p><div className="grid grid-cols-3 gap-4 mt-12">{[["Track","Every expense"],["Plan","Your budget"],["Grow","Your savings"]].map(x=><div className="border border-white/20 rounded-xl p-4" key={x[0]}><div className="font-bold">{x[0]}</div><div className="text-sm text-teal-100">{x[1]}</div></div>)}</div></div><div className="text-xs text-teal-100">Smart Expense Tracker · Portfolio Demo</div></div>
    <div className="flex-1 flex items-center justify-center p-6"><form onSubmit={submit} className="w-full max-w-md card p-8 md:p-10 shadow-soft"><div className="w-12 h-12 bg-teal-50 text-teal-700 rounded-xl grid place-items-center mb-6"><Wallet/></div><h2 className="text-2xl font-extrabold text-slate-800">{mode==="login"?"Welcome back":"Create your account"}</h2><p className="text-slate-500 text-sm mt-2 mb-7">{mode==="login"?"Sign in to view your personal finance dashboard.":"Start tracking your money in a few simple steps."}</p>
      {mode==="register" && <label className="block text-sm font-semibold mb-4">Full name<input className="input mt-2" value={name} onChange={e=>setName(e.target.value)} required placeholder="Your name"/></label>}
      <label className="block text-sm font-semibold mb-4">Email address<input className="input mt-2" type="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label>
      <label className="block text-sm font-semibold mb-4">Password<input className="input mt-2" type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={6}/></label>
      {mode==="register" && <label className="block text-sm font-semibold mb-4">Base currency<select className="input mt-2" value={currency} onChange={e=>setCurrency(e.target.value)}><option>INR</option><option>USD</option></select></label>}
      {error && <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg mb-4">{error}</div>}
      <button disabled={busy} className="btn w-full py-3">{busy?"Please wait...":mode==="login"?"Sign in":"Create account"}</button>
      <button type="button" onClick={()=>{setMode(mode==="login"?"register":"login");setError("");}} className="w-full text-sm text-teal-700 font-semibold mt-5">{mode==="login"?"New here? Create an account":"Already registered? Sign in"}</button>
      {mode==="login" && <p className="text-center text-xs text-slate-400 mt-5">Demo: demo@example.com · Demo@123</p>}
    </form></div>
  </div>;
}

function useLoad(api,path,refresh) {
  const [data,setData]=useState(null),[error,setError]=useState("");
  useEffect(()=>{let active=true;api(path).then(d=>{if(active){setData(d);setError("");}}).catch(e=>active&&setError(e.message));return()=>{active=false;};},[path,refresh]);
  return {data,error};
}
function Stat({title,value,sub,icon:Icon,tone="teal"}) {
  const styles={teal:"bg-teal-50 text-teal-700",green:"bg-emerald-50 text-emerald-700",red:"bg-rose-50 text-rose-700",blue:"bg-blue-50 text-blue-700"};
  return <div className="card p-5"><div className="flex justify-between items-start"><div className="text-sm text-slate-500 font-medium">{title}</div><div className={`w-10 h-10 rounded-xl grid place-items-center ${styles[tone]}`}><Icon size={19}/></div></div><div className="text-2xl font-extrabold text-slate-800 mt-4">{value}</div><div className="text-xs text-slate-400 mt-1">{sub}</div></div>;
}
function Dashboard({api,refresh,currency,setPage}) {
  const {data:summary}=useLoad(api,"/reports/summary",refresh),{data:txns}=useLoad(api,"/transactions?page=1&size=6",refresh),{data:budgets}=useLoad(api,"/budgets",refresh);
  const s=summary||{monthIncome:0,monthSpend:0,net:0,categoryBreakdown:[]};
  return <div className="space-y-6"><div className="flex flex-wrap justify-between items-end gap-3"><div><h1 className="text-2xl font-extrabold">Good to see you 👋</h1><p className="text-slate-500 mt-1 text-sm">Here is your financial snapshot for this month.</p></div><button className="btn" onClick={()=>setPage("Transactions")}><Plus size={17}/> Add transaction</button></div>
    <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4"><Stat title="Total income" value={money(s.monthIncome,currency)} sub="This month" icon={TrendingUp} tone="green"/><Stat title="Total expenses" value={money(s.monthSpend,currency)} sub="This month" icon={TrendingDown} tone="red"/><Stat title="Net savings" value={money(s.net,currency)} sub="Income minus expenses" icon={PiggyBank} tone="teal"/><Stat title="Transactions" value={txns?.total||0} sub="Recorded transactions" icon={ArrowLeftRight} tone="blue"/></div>
    <div className="grid xl:grid-cols-5 gap-5"><section className="card p-5 xl:col-span-3"><div className="flex justify-between items-center mb-5"><div><h3 className="font-bold">Spending by category</h3><p className="text-xs text-slate-400 mt-1">Current month</p></div><button className="text-sm text-teal-700 font-semibold" onClick={()=>setPage("Reports")}>View report</button></div>{s.categoryBreakdown?.length?<div className="h-64"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={s.categoryBreakdown} dataKey="value" nameKey="name" innerRadius={58} outerRadius={95} paddingAngle={3}>{s.categoryBreakdown.map((_,i)=><Cell key={i} fill={["#0f766e","#38b2ac","#60a5fa","#f59e0b","#a78bfa","#fb7185","#94a3b8"][i%7]}/>)}</Pie><Tooltip formatter={v=>money(v,currency)}/></PieChart></ResponsiveContainer></div>:<Empty text="No expenses this month yet. Add a transaction to see your chart."/>}</section>
      <section className="card p-5 xl:col-span-2"><div className="flex justify-between mb-5"><h3 className="font-bold">Budget overview</h3><button className="text-sm text-teal-700 font-semibold" onClick={()=>setPage("Budgets")}>Manage</button></div>{budgets?.length?budgets.slice(0,4).map(b=><div key={b.id} className="mb-5"><div className="flex justify-between text-sm mb-2"><span className="font-semibold">{b.category?.name||"Overall budget"}</span><span className="text-slate-500">{money(b.spent,currency)} / {money(b.amount,currency)}</span></div><div className="h-2 bg-slate-100 rounded-full overflow-hidden"><div className={`h-full rounded-full ${b.progress>=90?"bg-rose-500":"bg-teal-600"}`} style={{width:`${b.progress}%`}}/></div></div>):<Empty text="No budgets created yet."/>}</section></div>
    <section className="card p-5"><div className="flex justify-between items-center mb-4"><h3 className="font-bold">Recent transactions</h3><button className="text-sm text-teal-700 font-semibold" onClick={()=>setPage("Transactions")}>See all</button></div><TxnTable items={txns?.items||[]} currency={currency}/></section>
  </div>;
}
function Empty({text}) { return <div className="h-40 flex flex-col items-center justify-center text-center text-slate-400"><Wallet size={25} className="mb-3 opacity-40"/><p className="text-sm">{text}</p></div>; }
function TxnTable({items,currency,onDelete}) {
  if(!items.length)return <Empty text="No transactions found. Add one to get started."/>;
  return <div className="overflow-x-auto"><table className="w-full text-sm min-w-[600px]"><thead><tr className="text-left text-xs text-slate-400 border-b"><th className="pb-3 font-semibold">DESCRIPTION</th><th className="pb-3 font-semibold">CATEGORY</th><th className="pb-3 font-semibold">DATE</th><th className="pb-3 font-semibold text-right">AMOUNT</th>{onDelete&&<th/>}</tr></thead><tbody>{items.map(t=><tr key={t.id} className="border-b last:border-0"><td className="py-4"><div className="font-semibold text-slate-700">{t.description||"Untitled transaction"}</div><div className="text-xs text-slate-400 capitalize">{t.source||"manual"} entry</div></td><td className="py-4"><span className="px-2.5 py-1 bg-slate-100 rounded-full text-xs">{t.category?.name||"Uncategorized"}</span></td><td className="py-4 text-slate-500">{new Date(t.date).toLocaleDateString("en-IN")}</td><td className={`py-4 text-right font-bold ${t.type==="INCOME"?"text-emerald-600":"text-slate-700"}`}>{t.type==="INCOME"?"+":"−"}{money(t.amount,t.currency||currency)}</td>{onDelete&&<td className="py-4 text-right"><button onClick={()=>onDelete(t.id)} className="text-slate-300 hover:text-red-600"><Trash2 size={16}/></button></td>}</tr>)}</tbody></table></div>;
}
function Transactions({api,refresh,currency,notify}) {
  const [items,setItems]=useState([]),[categories,setCategories]=useState([]),[search,setSearch]=useState(""),[typeFilter,setTypeFilter]=useState(""),[show,setShow]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
  const [form,setForm]=useState({amount:"",currency,type:"EXPENSE",date:today(),description:"",categoryId:""});
  async function load(){try{const q=new URLSearchParams({page:"1",size:"100",search,...(typeFilter?{type:typeFilter}:{})});const [t,c]=await Promise.all([api("/transactions?"+q),api("/categories")]);setItems(t.items);setCategories(c);}catch(e){setError(e.message);}}
  useEffect(()=>{load();},[refresh,typeFilter]);
  const filtered=items.filter(x=>(x.description||"").toLowerCase().includes(search.toLowerCase()));
  async function save(e){e.preventDefault();setBusy(true);setError("");try{await api("/transactions",{method:"POST",body:JSON.stringify({...form,amount:Number(form.amount),categoryId:form.categoryId||null})});setForm({...form,amount:"",description:"",categoryId:""});setShow(false);notify("Transaction added successfully.");load();}catch(e){setError(e.message);}finally{setBusy(false);}}
  async function remove(id){if(!confirm("Delete this transaction?"))return;try{await api("/transactions/"+id,{method:"DELETE"});notify("Transaction deleted.");load();}catch(e){setError(e.message);}}
  return <div className="space-y-5"><div className="flex flex-wrap justify-between items-center gap-3"><div><h2 className="text-xl font-extrabold">All transactions</h2><p className="text-sm text-slate-500 mt-1">Review and manage your income and expenses.</p></div><button className="btn" onClick={()=>setShow(!show)}><Plus size={17}/> Add transaction</button></div>
    {show&&<form onSubmit={save} className="card p-5 grid md:grid-cols-3 gap-4"><label className="text-sm font-semibold">Amount<input className="input mt-2" type="number" min="0.01" step="0.01" required value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})}/></label><label className="text-sm font-semibold">Type<select className="input mt-2" value={form.type} onChange={e=>setForm({...form,type:e.target.value,categoryId:""})}><option value="EXPENSE">Expense</option><option value="INCOME">Income</option></select></label><label className="text-sm font-semibold">Currency<select className="input mt-2" value={form.currency} onChange={e=>setForm({...form,currency:e.target.value})}><option>INR</option><option>USD</option></select></label><label className="text-sm font-semibold">Description<input className="input mt-2" required value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="e.g. Grocery shopping"/></label><label className="text-sm font-semibold">Date<input className="input mt-2" type="date" required value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/></label><label className="text-sm font-semibold">Category<select className="input mt-2" value={form.categoryId} onChange={e=>setForm({...form,categoryId:e.target.value})}><option value="">Auto suggest</option>{categories.filter(c=>c.type===form.type).map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select></label><div className="md:col-span-3 flex items-center gap-3"><button disabled={busy} className="btn">{busy?"Saving...":"Save transaction"}</button><button type="button" className="btn btn-light" onClick={()=>setShow(false)}>Cancel</button><span className="text-xs text-slate-400">Leave category as Auto suggest to use keyword rules.</span></div></form>}
    {error&&<p className="text-sm text-red-600">{error}</p>}
    <div className="card p-4 flex flex-wrap gap-3"><div className="relative flex-1 min-w-[200px]"><Search size={17} className="absolute left-3 top-3 text-slate-400"/><input className="input pl-10" placeholder="Search description..." value={search} onChange={e=>setSearch(e.target.value)}/></div><select className="input w-auto min-w-36" value={typeFilter} onChange={e=>setTypeFilter(e.target.value)}><option value="">All types</option><option value="INCOME">Income</option><option value="EXPENSE">Expenses</option></select></div>
    <section className="card p-5"><TxnTable items={filtered} currency={currency} onDelete={remove}/></section>
  </div>;
}
function Budgets({api,refresh,currency,notify}) {
  const {data:budgets,error}=useLoad(api,"/budgets",refresh),{data:categories}=useLoad(api,"/categories",refresh);
  const [form,setForm]=useState({amount:"",period:"monthly",currency,categoryId:"",startOn:today()}),[show,setShow]=useState(false),[message,setMessage]=useState("");
  async function save(e){e.preventDefault();try{await api("/budgets",{method:"POST",body:JSON.stringify({...form,amount:Number(form.amount),categoryId:form.categoryId||null})});setShow(false);setForm({...form,amount:"",categoryId:""});notify("Budget created.");window.dispatchEvent(new Event("budget-created"));}catch(e){setMessage(e.message);}}
  const [localRefresh,setLocalRefresh]=useState(0);
  useEffect(()=>{const fn=()=>setLocalRefresh(x=>x+1);window.addEventListener("budget-created",fn);return()=>window.removeEventListener("budget-created",fn);},[]);
  const loaded=useLoad(api,"/budgets",refresh+localRefresh).data;
  return <div className="space-y-5"><div className="flex justify-between items-center"><div><h2 className="text-xl font-extrabold">Your budgets</h2><p className="text-sm text-slate-500 mt-1">Set spending limits and stay on track.</p></div><button className="btn" onClick={()=>setShow(!show)}><Plus size={17}/> Create budget</button></div>
    {show&&<form onSubmit={save} className="card p-5 grid md:grid-cols-4 gap-4"><label className="text-sm font-semibold">Budget amount<input className="input mt-2" type="number" min="1" required value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})}/></label><label className="text-sm font-semibold">Period<select className="input mt-2" value={form.period} onChange={e=>setForm({...form,period:e.target.value})}><option value="monthly">Monthly</option><option value="weekly">Weekly</option></select></label><label className="text-sm font-semibold">Category<select className="input mt-2" value={form.categoryId} onChange={e=>setForm({...form,categoryId:e.target.value})}><option value="">All expenses</option>{(categories||[]).filter(c=>c.type==="EXPENSE").map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label className="text-sm font-semibold">Currency<select className="input mt-2" value={form.currency} onChange={e=>setForm({...form,currency:e.target.value})}><option>INR</option><option>USD</option></select></label><div className="md:col-span-4 flex gap-3"><button className="btn">Save budget</button><button type="button" className="btn btn-light" onClick={()=>setShow(false)}>Cancel</button></div>{message&&<p className="text-red-600 text-sm">{message}</p>}</form>}
    {error&&<p className="text-red-600 text-sm">{error}</p>}
    {loaded?.length?<div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">{loaded.map(b=><div className="card p-5" key={b.id}><div className="flex justify-between"><div><div className="font-bold">{b.category?.name||"Overall budget"}</div><div className="text-xs text-slate-400 capitalize mt-1">{b.period} limit</div></div><div className="text-xs font-bold px-2 py-1 rounded-full bg-teal-50 text-teal-700">{b.progress}%</div></div><div className="text-2xl font-extrabold mt-6">{money(b.spent,currency)}</div><div className="text-xs text-slate-400">of {money(b.amount,currency)} budget</div><div className="h-2.5 bg-slate-100 rounded-full mt-4 overflow-hidden"><div className={`h-full ${b.progress>=90?"bg-rose-500":"bg-teal-600"}`} style={{width:`${b.progress}%`}}/></div><div className="text-xs text-slate-400 mt-3">{b.amount-b.spent>0?money(b.amount-b.spent,currency)+" remaining":"Budget limit reached"}</div></div>)}</div>:<div className="card"><Empty text="Create your first budget to start monitoring spending."/></div>}
  </div>;
}
function Reports({api,refresh,currency}) {
  const {data:s}=useLoad(api,"/reports/summary",refresh);
  return <div className="space-y-5"><div><h2 className="text-xl font-extrabold">Monthly reports</h2><p className="text-sm text-slate-500 mt-1">Understand where your money comes from and where it goes.</p></div>
    <div className="grid md:grid-cols-3 gap-4"><Stat title="Income" value={money(s?.monthIncome,currency)} sub="This month" icon={TrendingUp} tone="green"/><Stat title="Expenses" value={money(s?.monthSpend,currency)} sub="This month" icon={TrendingDown} tone="red"/><Stat title="Net cashflow" value={money(s?.net,currency)} sub="Income less expenses" icon={Wallet}/></div>
    <div className="grid xl:grid-cols-2 gap-5"><section className="card p-5"><h3 className="font-bold mb-1">Expense categories</h3><p className="text-xs text-slate-400 mb-4">Current month breakdown</p>{s?.categoryBreakdown?.length?<div className="h-72"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={s.categoryBreakdown} dataKey="value" nameKey="name" outerRadius={100} label>{s.categoryBreakdown.map((_,i)=><Cell key={i} fill={["#0f766e","#38b2ac","#60a5fa","#f59e0b","#a78bfa","#fb7185"][i%6]}/>)}</Pie><Tooltip formatter={v=>money(v,currency)}/></PieChart></ResponsiveContainer></div>:<Empty text="No data to chart yet."/>}</section>
      <section className="card p-5"><h3 className="font-bold mb-1">Cashflow activity</h3><p className="text-xs text-slate-400 mb-4">Daily income and expenses this month</p>{s?.cashflow?.length?<div className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={s.cashflow}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="date" tick={{fontSize:11}}/><YAxis tick={{fontSize:11}}/><Tooltip formatter={v=>money(v,currency)}/><Bar dataKey="income" fill="#0f766e" radius={[4,4,0,0]}/><Bar dataKey="expense" fill="#fb7185" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer></div>:<Empty text="No activity to chart yet."/>}</section></div>
  </div>;
}
function Import({api,notify,reload}) {
  const [file,setFile]=useState(null),[busy,setBusy]=useState(false),[result,setResult]=useState(""),[ocr,setOcr]=useState(null);
  async function importCsv(e){e.preventDefault();if(!file)return;setBusy(true);setResult("");try{const data=new FormData();data.append("file",file);const r=await api("/import/csv",{method:"POST",body:data});setResult(`${r.imported} transactions imported · ${r.skipped} skipped`);notify("CSV import completed.");reload();}catch(e){setResult(e.message);}finally{setBusy(false);}}
  async function runOcr(e){const image=e.target.files?.[0];if(!image)return;const data=new FormData();data.append("image",image);try{const r=await api("/import/ocr",{method:"POST",body:data});setOcr(r);}catch(e){setResult(e.message);}}
  return <div className="space-y-5"><div><h2 className="text-xl font-extrabold">Import transactions</h2><p className="text-sm text-slate-500 mt-1">Bring in bank exports and try the receipt demo.</p></div>
    <div className="grid xl:grid-cols-2 gap-5"><form onSubmit={importCsv} className="card p-6"><div className="w-11 h-11 bg-teal-50 text-teal-700 rounded-xl grid place-items-center mb-4"><Upload/></div><h3 className="font-bold text-lg">Import bank statement (CSV)</h3><p className="text-sm text-slate-500 mt-2 mb-5">Upload a CSV containing date, description, amount, type and currency columns.</p><input className="input" type="file" accept=".csv,text/csv" onChange={e=>setFile(e.target.files?.[0]||null)}/><button className="btn mt-4" disabled={!file||busy}>{busy?"Importing...":"Import CSV"}</button>{result&&<p className="text-sm text-teal-700 mt-4">{result}</p>}<div className="mt-6 p-4 bg-slate-50 rounded-xl text-xs text-slate-500 leading-6"><b>Expected columns</b><br/>date, description, amount, type, currency<br/>Example: 2026-12-01, Swiggy order, 320, EXPENSE, INR</div></form>
      <div className="card p-6"><div className="w-11 h-11 bg-amber-50 text-amber-700 rounded-xl grid place-items-center mb-4"><FileImage/></div><h3 className="font-bold text-lg">Receipt OCR demo</h3><p className="text-sm text-slate-500 mt-2 mb-5">Upload a receipt image to test the OCR demonstration endpoint. It returns sample text and does not perform real OCR.</p><input className="input" type="file" accept="image/*" onChange={runOcr}/>{ocr&&<div className="mt-5 p-4 rounded-xl bg-amber-50 text-sm"><div className="font-bold text-amber-900 mb-2">Sample extraction</div>{ocr.lines.map((line,i)=><div key={i} className="text-amber-800">{line}</div>)}<div className="text-xs text-amber-700 mt-3">{ocr.message}</div></div>}</div></div>
  </div>;
}
function Recurring({api,refresh,currency,notify}) {
  const {data:rules}=useLoad(api,"/recurring",refresh),{data:categories}=useLoad(api,"/categories",refresh);
  const [show,setShow]=useState(false),[form,setForm]=useState({amount:"",currency,type:"EXPENSE",description:"",categoryId:"",nextRun:today(),pattern:"monthly:1"}),[message,setMessage]=useState("");
  async function save(e){e.preventDefault();try{await api("/recurring",{method:"POST",body:JSON.stringify({...form,amount:Number(form.amount),categoryId:form.categoryId||null})});setShow(false);notify("Recurring rule saved.");window.location.reload();}catch(e){setMessage(e.message);}}
  async function run(){try{const r=await api("/recurring/run-due",{method:"POST"});notify(`${r.created} due recurring transaction(s) created.`);window.location.reload();}catch(e){setMessage(e.message);}}
  return <div className="space-y-5"><div className="flex flex-wrap justify-between items-center gap-3"><div><h2 className="text-xl font-extrabold">Recurring transactions</h2><p className="text-sm text-slate-500 mt-1">Set up regular income or expenses.</p></div><div className="flex gap-2"><button className="btn btn-light" onClick={run}><RefreshCw size={16}/> Run due rules</button><button className="btn" onClick={()=>setShow(!show)}><Plus size={17}/> Add rule</button></div></div>
    {show&&<form onSubmit={save} className="card p-5 grid md:grid-cols-3 gap-4"><label className="text-sm font-semibold">Amount<input className="input mt-2" type="number" min="1" required value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})}/></label><label className="text-sm font-semibold">Type<select className="input mt-2" value={form.type} onChange={e=>setForm({...form,type:e.target.value})}><option value="EXPENSE">Expense</option><option value="INCOME">Income</option></select></label><label className="text-sm font-semibold">Currency<select className="input mt-2" value={form.currency} onChange={e=>setForm({...form,currency:e.target.value})}><option>INR</option><option>USD</option></select></label><label className="text-sm font-semibold">Description<input className="input mt-2" value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="e.g. Monthly rent"/></label><label className="text-sm font-semibold">First due date<input className="input mt-2" type="date" required value={form.nextRun} onChange={e=>setForm({...form,nextRun:e.target.value})}/></label><label className="text-sm font-semibold">Frequency<select className="input mt-2" value={form.pattern} onChange={e=>setForm({...form,pattern:e.target.value})}><option value="monthly:1">Monthly</option><option value="weekly:1">Weekly</option></select></label><label className="text-sm font-semibold">Category<select className="input mt-2" value={form.categoryId} onChange={e=>setForm({...form,categoryId:e.target.value})}><option value="">Auto / none</option>{(categories||[]).filter(c=>c.type===form.type).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><div className="md:col-span-3 flex gap-3"><button className="btn">Save rule</button><button type="button" className="btn btn-light" onClick={()=>setShow(false)}>Cancel</button></div>{message&&<p className="text-sm text-red-600">{message}</p>}</form>}
    <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">{rules?.map(r=><div className="card p-5" key={r.id}><div className="flex justify-between"><div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 grid place-items-center"><Repeat2/></div><span className="text-xs rounded-full bg-emerald-50 text-emerald-700 px-2 py-1 h-fit">Active</span></div><div className="font-bold mt-4">{r.description||"Recurring transaction"}</div><div className="text-2xl font-extrabold mt-2">{money(r.amount,r.currency)}</div><div className="text-xs text-slate-400 mt-2 capitalize">{r.pattern.startsWith("weekly")?"Weekly":"Monthly"} · Next run {new Date(r.nextRun).toLocaleDateString("en-IN")}</div></div>)}</div>
    {!rules?.length&&<div className="card"><Empty text="No recurring rules yet. Add rent, subscriptions or regular income."/></div>}
  </div>;
}
