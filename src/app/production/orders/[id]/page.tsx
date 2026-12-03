'use client';

import React, { useMemo, useState, useCallback, useRef, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { 
  ArrowRight, 
  ArrowLeft, 
  ChevronRight, 
  Target, 
  CheckCircle2, 
  Hash,
  ShoppingBag,
  Info,
  Loader2,
  Plus,
  ShieldCheck,
  Calendar,
  Activity,
  Edit2,
  BarChart3,
  ClipboardList,
  Type,
  User,
  Eye,
  Download,
  FileInput,
  FileOutput,
  HandCoins,
  Tag,
  Search,
  Filter,
  Check,
  SortAsc,
  SortDesc,
  ArrowUpDown,
  Package,
  Box,
  FileText,
  RefreshCcw,
  Receipt,
  Layers,
  Wallet,
  Coins,
  FileDown,
  Zap,
  Briefcase,
  Truck,
  Calculator,
  Award
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/components/LanguageProvider';
import { useFirestore, useDoc, useCollection } from '@/firebase';
import { doc, collection, query, where, updateDoc, serverTimestamp } from 'firebase/firestore';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from '@/hooks/use-toast';
import { toPng } from 'html-to-image';
import { VoucherTemplate } from '@/components/production/VoucherTemplate';
import { useProduction } from '../../ProductionContext';

export default function OrderDetailsDashboard() {
  const params = useParams();
  const id = params.id;
  const router = useRouter();
  const { lang, t, dir } = useTranslation();
  const db = useFirestore();
  const tabsContainerRef = useRef<HTMLDivElement>(null);

  const [activeTab, setActiveTab] = useState<string>('info');
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [viewingVoucher, setViewingVoucher] = useState<any | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [marginPercent, setMarginPercent] = useState<string>("0");

  const { permissions, isAdmin } = useProduction();
  const canEdit = isAdmin || permissions.orders?.edit;

  const [stageSearch, setStageSearch] = useState('');
  const [stageTypeFilter, setStageTypeFilter] = useState<'all' | 'material_issue' | 'production_receipt' | 'wage_payment' | 'material_return' | 'overhead_cost'>('all');
  const [stageSortOrder, setStageSortOrder] = useState<'asc' | 'desc'>('desc');

  const [matSearch, setMatSearch] = useState('');
  const [matSortBy, setMatSortBy] = useState<'date' | 'nameAr' | 'total' | 'workerName'>('date');
  const [matSortOrder, setMatSortOrder] = useState<'asc' | 'desc'>('desc');

  const [wageSearch, setWageSearch] = useState('');
  const [wageSortBy, setWageSortBy] = useState<'date' | 'fullName' | 'amount' | 'qtyAccepted' | 'voucherNumber'>('date');
  const [wageSortOrder, setWageSortOrder] = useState<'asc' | 'desc'>('desc');

  const [costSearch, setCostSearch] = useState('');
  const [costSortBy, setSortByState] = useState<'date' | 'description' | 'amount' | 'recipient'>('date');
  const [costSortOrder, setSortOrderVal] = useState<'asc' | 'desc'>('desc');

  const settingsRef = useMemo(() => !db ? null : doc(db, 'settings', 'global'), [db]);
  const { data: savedSettings } = useDoc<any>(settingsRef);
  const systemCurrency = savedSettings?.baseCurrency || 'YER';

  const isRtl = lang === 'ar';

  const costCategories: Record<string, { label: string; icon: any }> = {
    'electricity': { label: isRtl ? 'كهرباء' : 'Electricity', icon: <Zap className="w-3.5 h-3.5" /> },
    'internet': { label: isRtl ? 'انترنت' : 'Internet', icon: <Hash className="w-3.5 h-3.5" /> },
    'maintenance': { label: isRtl ? 'صيانة' : 'Maintenance', icon: <Briefcase className="w-3.5 h-3.5" /> },
    'spare_parts': { label: isRtl ? 'قطع غيار' : 'Spare Parts', icon: <Tag className="w-3.5 h-3.5" /> },
    'rent': { label: isRtl ? 'إيجار' : 'Rent', icon: <Briefcase className="w-3.5 h-3.5" /> },
    'communications': { label: isRtl ? 'اتصالات' : 'Telecom', icon: <Hash className="w-3.5 h-3.5" /> },
    'transport': { label: isRtl ? 'نقل' : 'Transport', icon: <Briefcase className="w-3.5 h-3.5" /> },
    'marketing': { label: isRtl ? 'تسويق' : 'Marketing', icon: <Tag className="w-3.5 h-3.5" /> },
    'design': { label: isRtl ? 'تصميم' : 'Design', icon: <Briefcase className="w-3.5 h-3.5" /> },
    'photography': { label: isRtl ? 'تصوير' : 'Photography', icon: <Tag className="w-3.5 h-3.5" /> },
    'training': { label: isRtl ? 'تدريب' : 'Training', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
    'services': { label: isRtl ? 'خدمات' : 'Services', icon: <Briefcase className="w-3.5 h-3.5" /> },
    'incentives': { label: isRtl ? 'حوافز' : 'Incentives', icon: <Award className="w-3.5 h-3.5" /> },
    'other': { label: isRtl ? 'أخرى' : 'Other', icon: <Receipt className="w-3.5 h-3.5" /> },
  };

  useEffect(() => {
    const el = tabsContainerRef.current;
    if (el) {
      const onWheel = (e: WheelEvent) => {
        if (e.deltaY === 0) return;
        e.preventDefault();
        el.scrollTo({
          left: el.scrollLeft + (dir === 'rtl' ? -e.deltaY : e.deltaY) * 1.5,
          behavior: 'auto'
        });
      };
      el.addEventListener('wheel', onWheel, { passive: false });
      return () => el.removeEventListener('wheel', onWheel);
    }
  }, [dir]);

  const orderRef = useMemo(() => !db ? null : doc(db, 'productionOrders', id as string), [db, id]);
  const vouchersQuery = useMemo(() => !db ? null : query(collection(db, 'vouchers'), where('orderId', '==', id)), [db, id]);
  const deptsQuery = useMemo(() => !db ? null : query(collection(db, 'departments'), where('status', '!=', 'deleted')), [db]);
  const workersQuery = useMemo(() => !db ? null : collection(db, 'workers'), [db]);
  const productsQuery = useMemo(() => !db ? null : collection(db, 'products'), [db]);
  const allOrdersQuery = useMemo(() => !db ? null : collection(db, 'productionOrders'), [db]);

  const { data: order, loading: orderLoading } = useDoc<any>(orderRef);
  const { data: rawVouchers, loading: vouchersLoading } = useCollection<any>(vouchersQuery);
  const { data: departments, loading: deptsLoading } = useCollection<any>(deptsQuery);
  const { data: workers } = useCollection<any>(workersQuery);
  const { data: products } = useCollection<any>(productsQuery);
  const { data: allOrders } = useCollection<any>(allOrdersQuery);

  const [editFormData, setEditFormData] = useState({
    title: '',
    productId: '',
    targetQty: 0,
    priority: 'normal',
    notes: ''
  });

  const handleOpenEdit = () => {
    if (!order || !canEdit) return;
    setEditFormData({
      title: order.title || '',
      productId: order.productId || '',
      targetQty: order.targetQty || 0,
      priority: order.priority || 'normal',
      notes: order.notes || ''
    });
    setIsEditDialogOpen(true);
  };

  const handleUpdateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db || !order || isSubmitting || !canEdit) return;

    setIsSubmitting(true);
    try {
      await updateDoc(doc(db, 'productionOrders', order.id), {
        ...editFormData,
        targetQty: Number(editFormData.targetQty),
        updatedAt: serverTimestamp()
      });
      toast({ title: isRtl ? "تم تحديث البيانات بنجاح" : "Order Updated Successfully" });
      setIsEditDialogOpen(false);
    } catch (error) {
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const vouchers = useMemo(() => {
    if (!rawVouchers) return [];
    return [...rawVouchers].sort((a, b) => {
      const dateA = new Date(a.date || 0).getTime();
      const dateB = new Date(b.date || 0).getTime();
      return dateB - dateA;
    });
  }, [rawVouchers]);

  const totalMaterialsCost = useMemo(() => {
    let total = 0;
    vouchers
      .filter(v => v.type === 'material_issue' && v.status !== 'deleted')
      .forEach(v => {
        v.items?.forEach((item: any) => {
          total += Number(item.qty || 0) * Number(item.price || 0);
        });
      });
    return total;
  }, [vouchers]);

  const totalWagesCost = useMemo(() => {
    return vouchers
      .filter(v => v.type === 'production_receipt' && v.status !== 'deleted')
      .reduce((sum, v) => sum + (Number(v.wageAmount) || 0), 0);
  }, [vouchers]);

  const totalOtherCosts = useMemo(() => {
    return vouchers
      .filter(v => v.type === 'overhead_cost' && v.status !== 'deleted')
      .reduce((sum, v) => sum + (Number(v.totalAmount) || 0), 0);
  }, [vouchers]);

  const grandTotalCost = totalMaterialsCost + totalWagesCost + totalOtherCosts;

  const finalStage = useMemo(() => {
     if (!departments || departments.length === 0) return null;
     return [...departments].sort((a, b) => (a.code || '').localeCompare(b.code || '')).pop();
  }, [departments]);

  const finalCompletedQty = useMemo(() => {
    if (!vouchers) return 0;
    const stageCompletion = vouchers
      .filter(v => v.type === 'production_receipt' && v.currentStageId === finalStage?.id && v.status !== 'deleted')
      .reduce((sum, v) => sum + (v.qtyAccepted || 0), 0);
    const transferredCompletion = vouchers
      .filter(v => v.type === 'production_receipt' && v.isTransferred && v.status !== 'deleted' && v.currentStageId !== finalStage?.id)
      .reduce((sum, v) => sum + (v.qtyAccepted || 0), 0);
    return stageCompletion + transferredCompletion;
  }, [vouchers, finalStage]);

  const avgCostPerPiece = useMemo(() => {
    return finalCompletedQty > 0 ? (grandTotalCost / finalCompletedQty) : 0;
  }, [grandTotalCost, finalCompletedQty]);

  const proposedSellingPrice = useMemo(() => {
    const margin = Number(marginPercent) / 100;
    return avgCostPerPiece * (1 + margin);
  }, [avgCostPerPiece, marginPercent]);

  const filteredMaterialsDetailed = useMemo(() => {
    let list: any[] = [];
    vouchers
      .filter(v => v.type === 'material_issue' && v.status !== 'deleted')
      .forEach(v => {
        const worker = workers?.find(w => w.id === v.workerId);
        v.items?.forEach((item: any) => {
          list.push({
            date: v.date,
            voucherNumber: v.voucherNumber,
            workerName: worker?.fullName || '---',
            nameAr: item.nameAr,
            qty: Number(item.qty || 0),
            unit: item.unit,
            price: Number(item.price || 0),
            currency: v.currency || systemCurrency,
            total: Number(item.qty || 0) * Number(item.price || 0)
          });
        });
      });

    if (matSearch) {
      const s = matSearch.toLowerCase();
      list = list.filter(m => 
        m.nameAr?.toLowerCase().includes(s) || 
        m.voucherNumber?.toLowerCase().includes(s) ||
        m.workerName?.toLowerCase().includes(s)
      );
    }

    return list.sort((a, b) => {
      let valA = a[matSortBy] ?? '';
      let valB = b[matSortBy] ?? '';
      if (matSortBy === 'date') return matSortOrder === 'asc' ? new Date(valA).getTime() - new Date(valB).getTime() : new Date(valB).getTime() - new Date(valA).getTime();
      if (matSortBy === 'total') return matSortOrder === 'asc' ? Number(valA) - Number(valB) : Number(valB) - Number(valA);
      return matSortOrder === 'asc' ? String(valA).localeCompare(String(valB), 'ar') : String(valB).localeCompare(String(valA), 'ar');
    });
  }, [vouchers, workers, systemCurrency, matSearch, matSortBy, matSortOrder]);

  const filteredWagesDetailed = useMemo(() => {
    let list = vouchers
      .filter(v => v.type === 'production_receipt' && v.status !== 'deleted')
      .map(v => {
        const worker = workers?.find(w => w.id === v.workerId);
        return { ...v, fullName: worker?.fullName || '---' };
      });

    if (wageSearch) {
      const s = wageSearch.toLowerCase();
      list = list.filter(v => v.fullName.toLowerCase().includes(s) || v.voucherNumber?.toLowerCase().includes(s));
    }

    return list.sort((a, b) => {
      let valA = a[wageSortBy === 'amount' ? 'wageAmount' : wageSortBy] ?? '';
      let valB = b[wageSortBy === 'amount' ? 'wageAmount' : wageSortBy] ?? '';
      if (wageSortBy === 'date') return wageSortOrder === 'asc' ? new Date(valA).getTime() - new Date(valB).getTime() : new Date(valB).getTime() - new Date(valA).getTime();
      if (wageSortBy === 'amount' || wageSortBy === 'qtyAccepted') return wageSortOrder === 'asc' ? Number(valA) - Number(valB) : Number(valB) - Number(valA);
      return wageSortOrder === 'asc' ? String(valA).localeCompare(String(valB), 'ar') : String(valB).localeCompare(String(valA), 'ar');
    });
  }, [vouchers, workers, wageSearch, wageSortBy, wageSortOrder]);

  const filteredCostsDetailed = useMemo(() => {
    let list = vouchers.filter(v => v.type === 'overhead_cost' && v.status !== 'deleted');

    if (costSearch) {
      const s = costSearch.toLowerCase();
      list = list.filter(v => 
        v.description?.toLowerCase().includes(s) || 
        v.voucherNumber?.toLowerCase().includes(s) ||
        v.recipient?.toLowerCase().includes(s)
      );
    }

    return list.sort((a, b) => {
      let valA = a[costSortBy === 'amount' ? 'totalAmount' : costSortBy] ?? '';
      let valB = b[costSortBy === 'amount' ? 'totalAmount' : costSortBy] ?? '';
      if (costSortBy === 'date') return costSortOrder === 'asc' ? new Date(valA).getTime() - new Date(valB).getTime() : new Date(valB).getTime() - new Date(valA).getTime();
      if (costSortBy === 'amount') return costSortOrder === 'asc' ? Number(valA) - Number(valB) : Number(valB) - Number(valA);
      return costSortOrder === 'asc' ? String(valA).localeCompare(String(valB), 'ar') : String(valB).localeCompare(String(valA), 'ar');
    });
  }, [vouchers, costSearch, costSortBy, costSortOrder]);

  const product = useMemo(() => products?.find(p => p.id === order?.productId), [products, order]);

  const progressValue = useMemo(() => {
    if (!order || !order.targetQty) return 0;
    return Math.round((finalCompletedQty / order.targetQty) * 100);
  }, [finalCompletedQty, order]);

  const filteredStageVouchers = useMemo(() => {
    const specialTabs = ['info', 'summary', 'materials_summary', 'wages_summary', 'costs_summary'];
    if (!vouchers || specialTabs.includes(activeTab)) return [];
    
    let list = vouchers.filter(v => {
      if (v.status === 'deleted') return false;
      const worker = workers?.find(w => w.id === v.workerId);
      const supervisor = workers?.find(w => w.id === v.supervisorId);
      const isDirectStageMatch = v.currentStageId === activeTab;
      const isWorkerInStage = worker?.departmentId === activeTab;
      const isSupervisorInStage = supervisor?.departmentId === activeTab;
      const matchesStage = isDirectStageMatch || isWorkerInStage || isSupervisorInStage;
      if (!matchesStage) return false;
      if (stageTypeFilter !== 'all' && v.type !== stageTypeFilter) return false;
      if (stageSearch) {
        const s = stageSearch.toLowerCase();
        const workerName = worker?.fullName?.toLowerCase() || '';
        const voucherNo = v.voucherNumber?.toLowerCase() || '';
        const desc = v.description?.toLowerCase() || '';
        return voucherNo.includes(s) || workerName.includes(s) || desc.includes(s);
      }
      return true;
    });

    return list.sort((a, b) => {
      const timeA = new Date(a.date || 0).getTime();
      const timeB = new Date(b.date || 0).getTime();
      return stageSortOrder === 'asc' ? timeA - timeB : timeB - timeA;
    });
  }, [vouchers, activeTab, workers, stageSearch, stageTypeFilter, stageSortOrder]);

  const handleDownloadImage = async () => {
    const element = document.getElementById('printable-voucher');
    if (!element || !viewingVoucher) return;
    setIsDownloading(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 1000));
      const dataUrl = await toPng(element, { backgroundColor: '#ffffff', pixelRatio: 2, cacheBust: true, fontEmbedCSS: '' });
      const link = document.createElement('a');
      link.download = `${viewingVoucher.type}-${viewingVoucher.voucherNumber}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) { console.error(err); } finally { setIsDownloading(false); }
  };

  function SummaryStatCard({ label, value, currency, icon, color, bgColor }: any) {
    const isPcs = currency === (isRtl ? 'قطعة' : 'Pcs');
    const formattedValue = typeof value === 'number' 
      ? value.toLocaleString('en-US', isPcs ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 }) 
      : value;

    let part1 = formattedValue;
    let part2 = "";
    if (typeof value === 'number' && !isPcs && String(formattedValue).includes('.')) {
      const parts = String(formattedValue).split('.');
      part1 = parts[0];
      part2 = "." + parts[1];
    }

    return (
      <div className={cn("p-4 rounded-xl border shadow-sm transition-all hover:shadow-md", bgColor, "dark:bg-slate-800 dark:border-slate-700/50", isRtl ? 'text-right border-slate-200/50' : 'text-left border-slate-200/50')} dir={isRtl ? 'rtl' : 'ltr'}>
         <div className={cn("flex items-center gap-2 mb-2")}>
            <div className={cn("p-1.5 rounded-lg bg-white/80 dark:bg-slate-900/80 shadow-sm", color)}>
               {icon}
            </div>
            <span className={cn("text-[9px] font-black uppercase tracking-widest opacity-70", color)}>{label}</span>
         </div>
         <div className="flex items-baseline gap-1.5 overflow-hidden">
            <span className={cn("text-lg font-black tabular-nums leading-none truncate", color)}>
              {part1}
              {part2 && <span className="text-[0.7em] opacity-80">{part2}</span>}
            </span>
            <span className="text-[9px] font-bold text-slate-500 dark:text-slate-400 uppercase shrink-0">{currency}</span>
         </div>
      </div>
    );
  }

  function InfoItem({ label, value, icon, color = "text-slate-900 dark:text-slate-100" }: { label: string, value: string | number, icon: any, color?: string }) {
    return (
      <div className={cn("flex flex-col gap-1.5", isRtl ? 'text-right' : 'text-left')}>
        <div className={cn("flex items-center gap-2 opacity-50")}>
          {icon}
          <span className="text-[9px] font-black uppercase tracking-widest">{label}</span>
        </div>
        <div className={cn("text-sm font-black", color)}>
          {value || '---'}
        </div>
      </div>
    );
  }

  if (orderLoading || deptsLoading) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-4 bg-[#f8fafc] dark:bg-slate-950">
        <Loader2 className="w-10 h-10 animate-spin text-emerald-600" />
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'جاري فتح السجل الفني...' : 'Opening Master Ledger...'}</p>
      </div>
    );
  }

  if (!order) return null;

  return (
    <div className="flex flex-col h-full bg-[#f1f5f9] dark:bg-slate-950 overflow-hidden transition-colors duration-300" dir={dir}>
      
      <div className="flex-none bg-slate-900 dark:bg-slate-950 z-30 shadow-2xl border-b border-white/10 w-full">
        <div className="flex items-center h-14 gap-0 px-2 overflow-hidden">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => router.back()} 
            className="h-11 w-11 shrink-0 text-white/30 hover:text-white hover:bg-white/5 transition-all rounded-xl mx-1"
          >
            {isRtl ? <ArrowRight className="w-5 h-5" /> : <ArrowLeft className="w-5 h-5" />}
          </Button>
          <div className="h-6 w-px bg-white/10 shrink-0 mx-2" />
          
          <div 
            ref={tabsContainerRef}
            className="flex-1 flex items-center h-full gap-0 overflow-x-auto scroll-smooth pe-4 min-w-0 scrollbar-thin scrollbar-thumb-emerald-600/50 scrollbar-track-transparent hover:scrollbar-thumb-emerald-500 no-scrollbar"
            style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(16, 185, 129, 0.5) transparent' }}
          >
            <button 
              onClick={() => setActiveTab('info')} 
              className={cn(
                "flex items-center gap-2 px-5 h-full transition-all font-black text-[10px] uppercase tracking-wider shrink-0 whitespace-nowrap", 
                activeTab === 'info' ? "bg-emerald-600 text-white shadow-[inset_0_-3px_0_white]" : "text-white/40 hover:text-white/70"
              )}
            >
              <Info className="w-3.5 h-3.5" />{isRtl ? 'معلومات الدفعة' : 'Batch Info'}
            </button>
            
            <div className="h-4 w-px bg-white/5 shrink-0" />
            
            {departments?.map((dept, idx) => (
              <button 
                key={dept.id} 
                onClick={() => setActiveTab(dept.id)} 
                className={cn(
                  "flex items-center gap-2 px-5 h-full transition-all text-[10px] font-black uppercase tracking-wider shrink-0 whitespace-nowrap", 
                  activeTab === dept.id ? "bg-emerald-600 text-white shadow-[inset_0_-3px_0_white]" : "text-white/40 hover:text-white/70"
                )}
              >
                <span className={cn(
                  "w-4 h-4 rounded flex items-center justify-center text-[8px] font-black border", 
                  activeTab === dept.id ? "bg-emerald-500 border-white/20" : "bg-white/5 border-white/10"
                )}>{idx + 1}</span>
                <span>{dept.nameAr}</span>
              </button>
            ))}
            
            <div className="h-4 w-px bg-white/5 shrink-0" />
            
            <button 
              onClick={() => setActiveTab('materials_summary')} 
              className={cn(
                "flex items-center gap-2 px-5 h-full transition-all font-black text-[10px] uppercase tracking-wider shrink-0 whitespace-nowrap", 
                activeTab === 'materials_summary' ? "bg-amber-600 text-white shadow-[inset_0_-3px_0_white]" : "text-white/40 hover:text-white/70"
              )}
            >
              <Layers className="w-3.5 h-3.5" />{isRtl ? 'المواد الخام' : 'Materials'}
            </button>
            
            <button 
              onClick={() => setActiveTab('wages_summary')} 
              className={cn(
                "flex items-center gap-2 px-5 h-full transition-all font-black text-[10px] uppercase tracking-wider shrink-0 whitespace-nowrap", 
                activeTab === 'wages_summary' ? "bg-purple-600 text-white shadow-[inset_0_-3px_0_white]" : "text-white/40 hover:text-white/70"
              )}
            >
              <Wallet className="w-3.5 h-3.5" />{isRtl ? 'الأجور' : 'Wages'}
            </button>
            
            <button 
              onClick={() => setActiveTab('costs_summary')} 
              className={cn(
                "flex items-center gap-2 px-5 h-full transition-all font-black text-[10px] uppercase tracking-wider shrink-0 whitespace-nowrap", 
                activeTab === 'costs_summary' ? "bg-rose-600 text-white shadow-[inset_0_-3px_0_white]" : "text-white/40 hover:text-white/70"
              )}
            >
              <Receipt className="w-3.5 h-3.5" />{isRtl ? 'التكاليف' : 'Costs'}
            </button>
            
            <div className="h-4 w-px bg-white/5 shrink-0" />
            
            <button 
              onClick={() => setActiveTab('summary')} 
              className={cn(
                "flex items-center gap-2 px-5 h-full transition-all font-black text-[10px] uppercase tracking-wider shrink-0 whitespace-nowrap", 
                activeTab === 'summary' ? "bg-blue-600 text-white shadow-[inset_0_-3px_0_white]" : "text-white/40 hover:text-white/70"
              )}
            >
              <BarChart3 className="w-3.5 h-3.5" />{isRtl ? 'الملخص الإحصائي' : 'Analytics'}
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-0 flex flex-col p-4 no-scrollbar">
        <div className="flex-1 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col">
          
          {activeTab === 'info' && (
            <ScrollArea className="flex-1 animate-in fade-in duration-300">
               <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between" dir={dir}>
                  <h3 className={cn("text-xs font-black text-slate-900 dark:text-slate-100 uppercase tracking-widest flex items-center gap-2")}>
                    <ClipboardList className="w-4 h-4 text-emerald-600" />
                    {isRtl ? 'سجل المواصفات الفنية المعتمد' : 'MASTER LEDGER'}
                  </h3>
                  {canEdit && (
                    <Button variant="outline" size="sm" onClick={handleOpenEdit} className="h-8 px-4 rounded-lg font-black text-[10px] gap-2 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 transition-all shadow-sm">
                      <Edit2 className="w-3.5 h-3.5 text-emerald-600" />
                      {isRtl ? 'تعديل البيانات' : 'EDIT SPECS'}
                    </Button>
                  )}
               </div>

               <div className="p-6 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900" dir={dir}>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3" dir={dir}>
                    <SummaryStatCard label={isRtl ? 'إجمالي المواد' : 'MAT. COST'} value={totalMaterialsCost} currency={systemCurrency} icon={<Layers className="w-4 h-4" />} color="text-amber-700 dark:text-amber-500" bgColor="bg-amber-500/10" />
                    <SummaryStatCard label={isRtl ? 'إجمالي الأجور' : 'WAGES'} value={totalWagesCost} currency={systemCurrency} icon={<Wallet className="w-4 h-4" />} color="text-purple-700 dark:text-purple-500" bgColor="bg-purple-500/10" />
                    <SummaryStatCard label={isRtl ? 'تكاليف أخرى' : 'OVERHEAD'} value={totalOtherCosts} currency={systemCurrency} icon={<Receipt className="w-4 h-4" />} color="text-rose-700 dark:text-rose-500" bgColor="bg-rose-500/10" />
                    <SummaryStatCard label={isRtl ? 'الإجمالي الكلي' : 'TOTAL COST'} value={grandTotalCost} currency={systemCurrency} icon={<Coins className="w-4 h-4" />} color="text-emerald-800 dark:text-emerald-400" bgColor="bg-emerald-600/10" />
                    <SummaryStatCard label={isRtl ? 'قطع منجزة' : 'FINISHED'} value={finalCompletedQty} currency={isRtl ? 'قطعة' : 'Pcs'} icon={<CheckCircle2 className="w-4 h-4" />} color="text-blue-700 dark:text-blue-400" bgColor="bg-blue-500/10" />
                    <SummaryStatCard label={isRtl ? 'تكلفة القطعة' : 'COST/PCS'} value={avgCostPerPiece} currency={systemCurrency} icon={<Calculator className="w-4 h-4" />} color="text-rose-600 dark:text-rose-400" bgColor="bg-rose-600/5" />
                  </div>

                  <div className="mt-4 p-4 bg-emerald-50/30 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-900/20 rounded-xl flex flex-col md:flex-row items-center justify-between gap-4">
                     <div className="flex items-center gap-3">
                        <div className="p-2 bg-emerald-600 text-white rounded-lg shadow-md">
                           <Coins className="w-5 h-5" />
                        </div>
                        <div className="text-right rtl:text-right ltr:text-left">
                           <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">{isRtl ? 'توقعات سعر البيع' : 'PROPOSED SELLING PRICE'}</p>
                           <h4 className="text-sm font-black text-slate-900 dark:text-slate-100">{isRtl ? 'السعر المقترح مع هامش الربح' : 'Proposed price with margin'}</h4>
                        </div>
                     </div>
                     
                     <div className="flex items-center gap-6">
                        <div className="flex flex-col gap-1.5">
                           <Label className="text-[9px] font-black text-slate-400 uppercase">{isRtl ? 'نسبة الهامش' : 'MARGIN %'}</Label>
                           <Select value={marginPercent} onValueChange={setMarginPercent}>
                              <SelectTrigger className="h-9 w-28 bg-white dark:bg-slate-900 font-bold text-xs">
                                 <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                 <SelectItem value="0">0%</SelectItem>
                                 <SelectItem value="5">5%</SelectItem>
                                 <SelectItem value="10">10%</SelectItem>
                                 <SelectItem value="15">15%</SelectItem>
                                 <SelectItem value="25">25%</SelectItem>
                                 <SelectItem value="30">30%</SelectItem>
                              </SelectContent>
                           </Select>
                        </div>
                        
                        <div className="flex flex-col gap-1 text-right">
                           <Label className="text-[9px] font-black text-emerald-600 uppercase">{isRtl ? 'سعر البيع المقترح' : 'PROPOSED PRICE'}</Label>
                           <div className="flex items-baseline gap-1">
                              <span className="text-2xl font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
                                 {proposedSellingPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </span>
                              <span className="text-[10px] font-bold text-slate-400 uppercase">{systemCurrency}</span>
                           </div>
                        </div>
                     </div>
                  </div>
               </div>

               <div className="p-8 bg-white dark:bg-slate-900 space-y-10" dir={dir}>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-y-10 gap-x-12" dir={dir}>
                    <div className="space-y-8">
                      <InfoItem label={isRtl ? 'رقم السجل الموحد' : 'REFERENCE'} value={order.orderNumber} icon={<Hash className="w-4 h-4 text-slate-400 dark:text-slate-600" />} />
                      <InfoItem label={isRtl ? 'تاريخ البدء' : 'LAUNCH DATE'} value={order.startDate} icon={<Calendar className="w-4 h-4 text-slate-400 dark:text-slate-600" />} />
                      <InfoItem label={isRtl ? 'عنوان الدفعة' : 'BATCH TITLE'} value={order.title} icon={<Type className="w-4 h-4 text-slate-400 dark:text-slate-600" />} />
                    </div>
                    
                    <div className="space-y-8">
                      <InfoItem label={isRtl ? 'المنتج المستهدف' : 'TARGET PRODUCT'} value={product?.nameAr} icon={<ShoppingBag className="w-4 h-4 text-slate-400 dark:text-slate-600" />} />
                      <InfoItem label={isRtl ? 'الكمية المستهدفة' : 'TARGET QTY'} value={`${order.targetQty} ${isRtl ? 'قطعة' : 'Pcs'}`} icon={<Target className="w-4 h-4 text-slate-400 dark:text-slate-600" />} />
                      <InfoItem label={isRtl ? 'الكمية المنجزة (النهائية)' : 'COMPLETED'} value={`${finalCompletedQty} ${isRtl ? 'قطعة' : 'Pcs'}`} icon={<CheckCircle2 className="w-4 h-4 text-emerald-500" />} color="text-emerald-700 dark:text-emerald-400" />
                    </div>

                    <div className="space-y-8">
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center gap-2 opacity-50">
                          <Package className="w-4 h-4 text-slate-400" />
                          <span className="text-[9px] font-black uppercase tracking-widest">{isRtl ? 'قيد العمل (WIP)' : 'WIP'}</span>
                        </div>
                        <div className="text-sm font-black text-blue-600 dark:text-blue-400">
                          {Math.max(0, order.targetQty - finalCompletedQty)} {isRtl ? 'قطعة' : 'Pcs'}
                        </div>
                      </div>
                      <InfoItem label={isRtl ? 'الأولوية' : 'PRIORITY'} value={order.priority} icon={<ShieldCheck className="w-4 h-4 text-slate-400 dark:text-slate-600" />} />
                      <InfoItem label={isRtl ? 'الحالة' : 'STATUS'} value={order.status} icon={<Tag className="w-4 h-4 text-slate-400 dark:text-slate-600" />} />
                    </div>
                  </div>

                  <div className="pt-8 border-t border-slate-100 dark:border-slate-800">
                     <div className={cn("flex items-center justify-between mb-3")}>
                        <div className="flex items-center gap-2">
                           <div className="p-1.5 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 rounded"><Activity className="w-4 h-4" /></div>
                           <span className="font-black text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-widest">{isRtl ? 'مستوى التقدم الإجمالي' : 'PROGRESS'}</span>
                        </div>
                        <span className="text-sm font-black text-emerald-700 dark:text-emerald-400 tabular-nums">{progressValue}%</span>
                     </div>
                     <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden shadow-inner relative">
                        <div 
                          className={cn("h-full bg-emerald-500 transition-all duration-1000 ease-out absolute", isRtl ? "right-0" : "left-0")} 
                          style={{ width: `${progressValue}%` }} 
                        />
                     </div>
                  </div>
               </div>
            </ScrollArea>
          )}

          {activeTab === 'materials_summary' && (
            <div className="flex-1 flex-col flex animate-in fade-in duration-300 overflow-hidden" dir={dir}>
               <div className={cn("p-4 bg-amber-50 dark:bg-amber-900/20 border-b border-amber-100 dark:border-amber-900/30 flex items-center justify-between")}>
                  <h3 className={cn("text-xs font-black text-amber-900 dark:text-amber-400 uppercase tracking-widest flex items-center gap-2")}>
                    <Layers className="w-4 h-4" /> 
                    {isRtl ? 'سجل تفصيلي للمواد الخام وقيمتها' : 'DETAILED MATERIALS COSTING'}
                  </h3>
                  <Badge className="bg-amber-600 text-white font-black tabular-nums">{totalMaterialsCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {systemCurrency}</Badge>
               </div>

               <div className="p-2 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 shadow-sm">
                  <div className="relative flex-1">
                    <Search className={cn("absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-300 dark:text-slate-600", isRtl ? "right-3" : "left-3")} />
                    <Input value={matSearch} onChange={(e) => setMatSearch(e.target.value)} placeholder={isRtl ? 'بحث في سجل المواد أو الموظف...' : 'Search materials or worker...'} className={cn("h-9 bg-white dark:bg-slate-900 text-xs font-bold border-slate-200 dark:border-slate-700", isRtl ? "pr-9 pl-3" : "pl-9 pr-3")} />
                  </div>
                  <div className="flex items-center gap-1.5 px-1.5 border-x border-slate-200 dark:border-slate-700">
                    <Button variant="ghost" size="sm" onClick={() => {
                        const headers = ['Date', 'Voucher', 'Personnel', 'Material', 'Qty', 'Unit', 'Price', 'Total', 'Currency'];
                        const rows = filteredMaterialsDetailed.map(m => [m.date, m.voucherNumber, m.workerName, m.nameAr, m.qty, m.unit, m.price, m.total.toFixed(2), m.currency]);
                        const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
                        const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
                        const url = URL.createObjectURL(blob);
                        const link = document.createElement('a');
                        link.href = url; link.setAttribute('download', `MaterialsLog_${order.orderNumber}.csv`);
                        document.body.appendChild(link); link.click(); document.body.removeChild(link);
                        toast({ title: isRtl ? "تم تحميل ملف CSV" : "CSV Downloaded" });
                      }} className="h-9 px-3 text-[10px] font-black gap-2 text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 border border-transparent">
                      <FileDown className="w-3.5 h-3.5 text-emerald-600" />{isRtl ? 'تصدير' : 'Export'}
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-9 px-3 text-[10px] font-black gap-2 text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800">
                          <Filter className="w-3.5 h-3.5" />{isRtl ? 'تصفية وترتيب' : 'Filter & Sort'}
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align={isRtl ? 'start' : 'end'} className="w-64 rounded-xl shadow-xl border-slate-200 dark:border-slate-800 dark:bg-slate-900">
                        <DropdownMenuLabel className="text-[10px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-widest">{isRtl ? 'التسلسل الزمني' : 'CHRONOLOGY'}</DropdownMenuLabel>
                        <DropdownMenuItem onClick={() => { setMatSortBy('date'); setMatSortOrder(matSortOrder === 'asc' ? 'desc' : 'asc'); }} className="text-xs font-bold flex justify-between cursor-pointer py-2.5 dark:text-slate-300">
                           {isRtl ? 'ترتيب حسب التاريخ' : 'Sort by Date'}
                           {matSortBy === 'date' && (matSortOrder === 'asc' ? <SortAsc className="w-3.5 h-3.5 text-emerald-600" /> : <SortDesc className="w-3.5 h-3.5 text-emerald-600" />)}
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => { setMatSortBy('total'); setMatSortOrder(matSortOrder === 'asc' ? 'desc' : 'asc'); }} className="text-xs font-bold flex justify-between cursor-pointer py-2.5 dark:text-slate-300">
                           {isRtl ? 'ترتيب حسب القيمة' : 'Sort by Total'}
                           {matSortBy === 'total' && (matSortOrder === 'asc' ? <SortAsc className="w-3.5 h-3.5 text-emerald-600" /> : <SortDesc className="w-3.5 h-3.5 text-emerald-600" />)}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <div className="flex items-center gap-2 px-2 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest tabular-nums">{isRtl ? 'العدد:' : 'COUNT:'} <span className="text-emerald-600">{filteredMaterialsDetailed.length}</span></div>
               </div>

               <div className="flex-1 overflow-auto no-scrollbar">
                  <Table className="text-right border-separate border-spacing-0">
                    <TableHeader className="bg-slate-50 dark:bg-slate-800 sticky top-0 z-10 shadow-sm">
                      <TableRow>
                        <TableHead className={cn("px-6 py-3 font-black text-[10px] text-slate-500 dark:text-slate-400 uppercase", isRtl ? 'text-right' : 'text-left')}>{isRtl ? 'التاريخ' : 'DATE'}</TableHead>
                        <TableHead className={cn("px-6 py-3 font-black text-[10px] text-slate-500 dark:text-slate-400 uppercase", isRtl ? 'text-right' : 'text-left')}>{isRtl ? 'المرجع' : 'REF #'}</TableHead>
                        <TableHead className={cn("px-6 py-3 font-black text-[10px] text-slate-500 dark:text-slate-400 uppercase", isRtl ? 'text-right' : 'text-left')}>{isRtl ? 'الموظف' : 'PERSONNEL'}</TableHead>
                        <TableHead className={cn("px-6 py-3 font-black text-[10px] text-slate-500 dark:text-slate-400 uppercase", isRtl ? 'text-right' : 'text-left')}>{isRtl ? 'المادة' : 'MATERIAL'}</TableHead>
                        <TableHead className={cn("px-6 py-3 font-black text-[10px] text-slate-500 dark:text-slate-400 uppercase", isRtl ? 'text-right' : 'text-left')}>{isRtl ? 'الكمية' : 'QTY'}</TableHead>
                        <TableHead className={cn("px-6 py-3 font-black text-[10px] text-slate-500 dark:text-slate-400 uppercase", isRtl ? 'text-right' : 'text-left')}>{isRtl ? 'الإجمالي' : 'TOTAL'}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredMaterialsDetailed.map((m, idx) => (
                        <TableRow key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors border-b border-slate-100 dark:border-slate-800">
                           <TableCell className={cn("px-6 py-4 text-[10px] font-bold text-slate-500 dark:text-slate-500 tabular-nums", isRtl ? 'text-right' : 'text-left')}>{m.date}</TableCell>
                           <TableCell className={cn("px-6 py-4 text-[10px] font-black text-slate-400 dark:text-slate-600 tabular-nums", isRtl ? 'text-right' : 'text-left')}>{m.voucherNumber}</TableCell>
                           <TableCell className={cn("px-6 py-4 font-bold text-slate-700 dark:text-slate-300 text-xs", isRtl ? 'text-right' : 'text-left')}>{m.workerName}</TableCell>
                           <TableCell className={cn("px-6 py-4 font-black text-slate-900 dark:text-slate-100 text-xs", isRtl ? 'text-right' : 'text-left')}>{m.nameAr}</TableCell>
                           <TableCell className={cn("px-6 py-4 font-bold text-slate-700 dark:text-slate-300 tabular-nums", isRtl ? 'text-right' : 'text-left')}>{m.qty} <span className="text-[8px] font-black text-slate-400 uppercase">{m.unit}</span></TableCell>
                           <TableCell className={cn("px-6 py-4 font-black text-amber-700 dark:text-amber-500 tabular-nums", isRtl ? 'text-right' : 'text-left')}>{m.total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-[8px] opacity-60 uppercase">{m.currency}</span></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
               </div>
            </div>
          )}

          {activeTab === 'wages_summary' && (
            <div className="flex-1 flex flex-col animate-in fade-in duration-300 overflow-hidden" dir={dir}>
               <div className={cn("p-4 bg-purple-50 dark:bg-purple-900/20 border-b border-purple-100 dark:border-purple-900/30 flex items-center justify-between")}>
                  <h3 className={cn("text-xs font-black text-purple-900 dark:text-purple-400 uppercase tracking-widest flex items-center gap-2")}>
                    <Wallet className="w-4 h-4" /> 
                    {isRtl ? 'سجل الأجور المستحقة عن عمليات الإنتاج' : 'PRODUCTION WAGES LEDGER'}
                  </h3>
                  <Badge className="bg-purple-600 text-white font-black tabular-nums">{totalWagesCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {systemCurrency}</Badge>
               </div>

               <div className="p-2 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 shadow-sm">
                  <div className="relative flex-1">
                    <Search className={cn("absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-300 dark:text-slate-600", isRtl ? "right-3" : "left-3")} />
                    <Input value={wageSearch} onChange={(e) => setWageSearch(e.target.value)} placeholder={isRtl ? 'بحث في سجل الأجور...' : 'Search wages log...'} className={cn("h-9 bg-white dark:bg-slate-900 text-xs font-bold border-slate-200 dark:border-slate-700", isRtl ? "pr-9 pl-3" : "pl-9 pr-3")} />
                  </div>
                  <div className="flex items-center gap-1.5 px-1.5 border-x border-slate-200 dark:border-slate-700">
                    <Button variant="ghost" size="sm" onClick={() => {
                        const headers = ['Date', 'Voucher', 'Worker', 'Qty', 'Rate', 'Total', 'Currency'];
                        const rows = filteredWagesDetailed.map(v => [v.date, v.voucherNumber, v.fullName, v.qtyAccepted, v.wageRate, v.wageAmount.toFixed(2), v.currency || systemCurrency]);
                        const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
                        const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
                        const url = URL.createObjectURL(blob);
                        const link = document.createElement('a'); link.href = url; link.setAttribute('download', `WagesLog_${order.orderNumber}.csv`);
                        document.body.appendChild(link); link.click(); document.body.removeChild(link);
                        toast({ title: isRtl ? "تم تحميل ملف CSV" : "CSV Downloaded" });
                      }} className="h-9 px-3 text-[10px] font-black gap-2 text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 border border-transparent">
                      <FileDown className="w-3.5 h-3.5 text-emerald-600" />{isRtl ? 'تصدير' : 'Export'}
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-9 px-3 text-[10px] font-black gap-2 text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800">
                          <Filter className="w-3.5 h-3.5" />{isRtl ? 'تصفية وترتيب' : 'Filter & Sort'}
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align={isRtl ? 'start' : 'end'} className="w-64 rounded-xl shadow-xl border-slate-200 dark:border-slate-800 dark:bg-slate-900">
                        <DropdownMenuLabel className="text-[10px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-widest">{isRtl ? 'ترتيب' : 'SORTING'}</DropdownMenuLabel>
                        <DropdownMenuItem onClick={() => { setWageSortBy('date'); setWageSortOrder(wageSortOrder === 'asc' ? 'desc' : 'asc'); }} className="text-xs font-bold flex justify-between cursor-pointer py-2.5 dark:text-slate-300">
                           {isRtl ? 'حسب التاريخ' : 'By Date'}
                           {wageSortBy === 'date' && (wageSortOrder === 'asc' ? <SortAsc className="w-3.5 h-3.5 text-emerald-600" /> : <SortDesc className="w-3.5 h-3.5 text-emerald-600" />)}
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => { setWageSortBy('amount'); setWageSortOrder(wageSortOrder === 'asc' ? 'desc' : 'asc'); }} className="text-xs font-bold flex justify-between cursor-pointer py-2.5 dark:text-slate-300">
                           {isRtl ? 'حسب المبلغ' : 'By Amount'}
                           {wageSortBy === 'amount' && (sortOrder === 'asc' ? <SortAsc className="w-3.5 h-3.5 text-emerald-600" /> : <SortDesc className="w-3.5 h-3.5 text-emerald-600" />)}
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => { setWageSortBy('qtyAccepted'); setWageSortOrder(wageSortOrder === 'asc' ? 'desc' : 'asc'); }} className="text-xs font-bold flex justify-between cursor-pointer py-2.5 dark:text-slate-300">
                           {isRtl ? 'حسب الكمية' : 'By Qty'}
                           {wageSortBy === 'qtyAccepted' && (wageSortOrder === 'asc' ? <SortAsc className="w-3.5 h-3.5 text-emerald-600" /> : <SortDesc className="w-3.5 h-3.5 text-emerald-600" />)}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <div className="flex items-center gap-2 px-2 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest tabular-nums">{isRtl ? 'العدد:' : 'COUNT:'} <span className="text-emerald-600">{filteredWagesDetailed.length}</span></div>
               </div>

               <div className="flex-1 overflow-auto no-scrollbar">
                  <Table className="text-right border-separate border-spacing-0">
                    <TableHeader className="bg-slate-50 dark:bg-slate-800 sticky top-0 z-10 shadow-sm">
                      <TableRow>
                        <TableHead className={cn("px-6 py-3 font-black text-[10px] text-slate-500 dark:text-slate-400 uppercase", isRtl ? 'text-right' : 'text-left')}>{isRtl ? 'التاريخ' : 'DATE'}</TableHead>
                        <TableHead className={cn("px-6 py-3 font-black text-[10px] text-slate-500 dark:text-slate-400 uppercase", isRtl ? 'text-right' : 'text-left')}>{isRtl ? 'المرجع' : 'REF #'}</TableHead>
                        <TableHead className={cn("px-6 py-3 font-black text-[10px] text-slate-500 dark:text-slate-400 uppercase", isRtl ? 'text-right' : 'text-left')}>{isRtl ? 'الموظف' : 'PERSONNEL'}</TableHead>
                        <TableHead className={cn("px-6 py-3 font-black text-[10px] text-slate-500 dark:text-slate-400 uppercase text-center", isRtl ? 'text-right' : 'text-left')}>{isRtl ? 'الكمية' : 'QTY'}</TableHead>
                        <TableHead className={cn("px-6 py-3 font-black text-[10px] text-slate-500 dark:text-slate-400 uppercase text-center", isRtl ? 'text-right' : 'text-left')}>{isRtl ? 'الأجر' : 'RATE'}</TableHead>
                        <TableHead className={cn("px-6 py-3 font-black text-[10px] text-slate-500 dark:text-slate-400 uppercase", isRtl ? 'text-right' : 'text-left')}>{isRtl ? 'الإجمالي' : 'TOTAL'}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredWagesDetailed.map((v, idx) => (
                        <TableRow key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors border-b border-slate-100 dark:border-slate-800">
                           <TableCell className={cn("px-6 py-4 text-[10px] font-bold text-slate-400 dark:text-slate-500 tabular-nums", isRtl ? 'text-right' : 'text-left')}>{v.date}</TableCell>
                           <TableCell className={cn("px-6 py-4 text-[10px] font-black text-slate-900 dark:text-slate-100 tabular-nums", isRtl ? 'text-right' : 'text-left')}>{v.voucherNumber}</TableCell>
                           <TableCell className={cn("px-6 py-4 font-bold text-slate-900 dark:text-slate-300 text-xs", isRtl ? 'text-right' : 'text-left')}>{v.fullName}</TableCell>
                           <TableCell className={cn("px-6 py-4 font-black text-emerald-700 dark:text-emerald-400 tabular-nums text-center", isRtl ? 'text-right' : 'text-left')}>{v.qtyAccepted} <span className="text-[8px] opacity-60">{isRtl ? 'قطعة' : 'Pcs'}</span></TableCell>
                           <TableCell className={cn("px-6 py-4 font-bold text-slate-500 dark:text-slate-400 tabular-nums text-center", isRtl ? 'text-right' : 'text-left')}>{v.wageRate.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TableCell>
                           <TableCell className={cn("px-6 py-4 font-black text-purple-700 dark:text-purple-400 tabular-nums", isRtl ? 'text-right' : 'text-left')}>{v.wageAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-[8px] opacity-60 uppercase">{v.currency || systemCurrency}</span></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
               </div>
            </div>
          )}

          {activeTab === 'costs_summary' && (
            <div className="flex-1 flex flex-col animate-in fade-in duration-300 overflow-hidden" dir={dir}>
               <div className={cn("p-4 bg-rose-50 dark:bg-rose-900/20 border-b border-rose-100 dark:border-rose-900/30 flex items-center justify-between")}>
                  <h3 className={cn("text-xs font-black text-rose-900 dark:text-rose-400 uppercase tracking-widest flex items-center gap-2")}>
                    <Receipt className="w-4 h-4" /> 
                    {isRtl ? 'المصاريف والتكاليف التشغيلية المرتبطة بالدفعة' : 'BATCH OVERHEAD COSTS'}
                  </h3>
                  <Badge className="bg-rose-600 text-white font-black tabular-nums">{totalOtherCosts.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {systemCurrency}</Badge>
               </div>

               <div className="p-2 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 shadow-sm">
                  <div className="relative flex-1">
                    <Search className={cn("absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-300 dark:text-slate-600", isRtl ? "right-3" : "left-3")} />
                    <Input value={costSearch} onChange={(e) => setCostSearch(e.target.value)} placeholder={isRtl ? 'بحث في المصاريف، الشركة، أو البيان...' : 'Search costs, company, or description...'} className={cn("h-9 bg-white dark:bg-slate-900 text-xs font-bold border-slate-200 dark:border-slate-700", isRtl ? "pr-9 pl-3" : "pl-9 pr-3")} />
                  </div>
                  <div className="flex items-center gap-1.5 px-1.5 border-x border-slate-200 dark:border-slate-700">
                    <Button variant="ghost" size="sm" onClick={() => {
                        const headers = ['Date', 'Voucher', 'Category', 'Recipient', 'Description', 'Amount', 'Currency'];
                        const rows = filteredCostsDetailed.map(v => [v.date, v.voucherNumber, costCategories[v.category]?.label || v.category, v.recipient, v.description, v.totalAmount.toFixed(2), v.currency || systemCurrency]);
                        const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
                        const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
                        const url = URL.createObjectURL(blob);
                        const link = document.createElement('a'); link.href = url; link.setAttribute('download', `CostsLog_${order.orderNumber}.csv`);
                        document.body.appendChild(link); link.click(); document.body.removeChild(link);
                        toast({ title: isRtl ? "تم تحميل ملف CSV" : "CSV Downloaded" });
                      }} className="h-9 px-3 text-[10px] font-black gap-2 text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 border border-transparent">
                      <FileDown className="w-3.5 h-3.5 text-emerald-600" />{isRtl ? 'تصدير' : 'Export'}
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-9 px-3 text-[10px] font-black gap-2 text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800">
                          <Filter className="w-3.5 h-3.5" />{isRtl ? 'تصفية وترتيب' : 'Filter & Sort'}
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align={isRtl ? 'start' : 'end'} className="w-64 rounded-xl shadow-xl border-slate-200 dark:border-slate-800 dark:bg-slate-900">
                        <DropdownMenuLabel className="text-[10px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-widest">{isRtl ? 'ترتيب' : 'SORTING'}</DropdownMenuLabel>
                        <DropdownMenuItem onClick={() => { setSortByState('date'); setSortOrderVal(costSortOrder === 'asc' ? 'desc' : 'asc'); }} className="text-xs font-bold flex justify-between cursor-pointer py-2.5 dark:text-slate-300">
                           {isRtl ? 'حسب التاريخ' : 'By Date'}
                           {costSortBy === 'date' && (costSortOrder === 'asc' ? <SortAsc className="w-3.5 h-3.5 text-emerald-600" /> : <SortDesc className="w-3.5 h-3.5 text-emerald-600" />)}
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => { setSortByState('amount'); setSortOrderVal(costSortOrder === 'asc' ? 'desc' : 'asc'); }} className="text-xs font-bold flex justify-between cursor-pointer py-2.5 dark:text-slate-300">
                           {isRtl ? 'حسب المبلغ' : 'By Amount'}
                           {costSortBy === 'amount' && (costSortOrder === 'asc' ? <SortAsc className="w-3.5 h-3.5 text-emerald-600" /> : <SortDesc className="w-3.5 h-3.5 text-emerald-600" />)}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <div className="flex items-center gap-2 px-2 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest tabular-nums">{isRtl ? 'العدد:' : 'COUNT:'} <span className="text-emerald-600">{filteredCostsDetailed.length}</span></div>
               </div>

               <div className="flex-1 overflow-auto no-scrollbar">
                  <Table className="text-right border-separate border-spacing-0">
                    <TableHeader className="bg-slate-50 dark:bg-slate-800 sticky top-0 z-10 shadow-sm">
                      <TableRow>
                        <TableHead className={cn("px-6 py-3 font-black text-[10px] text-slate-500 dark:text-slate-400 uppercase border-b border-slate-200 dark:border-slate-700", isRtl ? 'text-right' : 'text-left')}>{isRtl ? 'التاريخ' : 'DATE'}</TableHead>
                        <TableHead className={cn("px-6 py-3 font-black text-[10px] text-slate-500 dark:text-slate-400 uppercase border-b border-slate-200 dark:border-slate-700", isRtl ? 'text-right' : 'text-left')}>{isRtl ? 'المرجع' : 'REF #'}</TableHead>
                        <TableHead className={cn("px-6 py-3 font-black text-[10px] text-slate-500 dark:text-slate-400 uppercase border-b border-slate-200 dark:border-slate-700", isRtl ? 'text-right' : 'text-left')}>{isRtl ? 'النوع' : 'TYPE'}</TableHead>
                        <TableHead className={cn("px-6 py-3 font-black text-[10px] text-slate-500 dark:text-slate-400 uppercase border-b border-slate-200 dark:border-slate-700", isRtl ? 'text-right' : 'text-left')}>{isRtl ? 'المستفيد' : 'RECIPIENT / COMPANY'}</TableHead>
                        <TableHead className={cn("px-6 py-3 font-black text-[10px] text-slate-500 dark:text-slate-400 uppercase border-b border-slate-200 dark:border-slate-700", isRtl ? 'text-right' : 'text-left')}>{isRtl ? 'البيان' : 'DESCRIPTION'}</TableHead>
                        <TableHead className={cn("px-6 py-3 font-black text-[10px] text-slate-500 dark:text-slate-400 uppercase border-b border-slate-200 dark:border-slate-700", isRtl ? 'text-right' : 'text-left')}>{isRtl ? 'التكلفة' : 'COST'}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredCostsDetailed.map((v, idx) => (
                        <TableRow key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors border-b border-slate-100 dark:border-slate-800">
                           <TableCell className={cn("px-6 py-4 text-[10px] font-bold text-slate-500 dark:text-slate-500 tabular-nums", isRtl ? 'text-right' : 'text-left')}>{v.date}</TableCell>
                           <TableCell className={cn("px-6 py-4 text-[10px] font-black text-slate-900 dark:text-slate-100 tabular-nums", isRtl ? 'text-right' : 'text-left')}>{v.voucherNumber}</TableCell>
                           <TableCell className={cn("px-6 py-4", isRtl ? "text-right" : "text-left")}>
                              <div className="inline-flex items-center gap-2 px-2 py-0.5 rounded text-[9px] font-black uppercase bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-600 dark:text-slate-400">
                                {costCategories[v.category]?.icon || <Receipt className="w-3 h-3" />}
                                {costCategories[v.category]?.label || v.category}
                              </div>
                           </TableCell>
                           <TableCell className={cn("px-6 py-4 font-bold text-slate-800 dark:text-slate-200 text-xs", isRtl ? 'text-right' : 'text-left')}>{v.recipient || '---'}</TableCell>
                           <TableCell className={cn("px-6 py-4 font-medium text-slate-600 dark:text-slate-400 text-xs", isRtl ? 'text-right' : 'text-left')}>{v.description}</TableCell>
                           <TableCell className={cn("px-6 py-4 font-black text-rose-600 dark:text-rose-400 tabular-nums", isRtl ? 'text-right' : 'text-left')}>{v.totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-[8px] opacity-60 uppercase">{v.currency || systemCurrency}</span></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
               </div>
            </div>
          )}

          {(!['info', 'summary', 'materials_summary', 'wages_summary', 'costs_summary'].includes(activeTab)) && (
            <div className="flex-1 flex-col flex animate-in fade-in duration-300 overflow-hidden" dir={dir}>
               <div className="p-2 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 shadow-sm">
                  <div className="relative flex-1">
                    <Search className={cn("absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-300 dark:text-slate-600", isRtl ? "right-3" : "left-3")} />
                    <Input value={stageSearch} onChange={(e) => setStageSearch(e.target.value)} placeholder={isRtl ? 'بحث في سجل المرحلة...' : 'Search stage log...'} className={cn("h-9 bg-white dark:bg-slate-900 text-xs font-bold border-slate-200 dark:border-slate-700", isRtl ? "pr-9 pl-3" : "pl-9 pr-3")} />
                  </div>
                  <div className="flex items-center gap-1.5 px-1.5 border-x border-slate-200 dark:border-slate-700">
                    <Button variant="ghost" size="sm" onClick={() => {
                        const headers = ['Date', 'Reference', 'Type', 'Personnel', 'Impact', 'Currency'];
                        const rows = filteredStageVouchers.map(v => {
                          const worker = workers?.find(w => w.id === v.workerId);
                          const impactValue = v.type === 'production_receipt' ? v.qtyAccepted : v.totalAmount;
                          const unitValue = v.type === 'production_receipt' ? 'Pcs' : (v.currency || systemCurrency);
                          return [v.date, v.voucherNumber, v.type, worker?.fullName || '---', impactValue, unitValue];
                        });
                        const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
                        const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
                        const url = URL.createObjectURL(blob);
                        const link = document.createElement('a'); link.href = url; link.setAttribute('download', `StageLog_${activeTab}.csv`);
                        document.body.appendChild(link); link.click(); document.body.removeChild(link);
                        toast({ title: isRtl ? "تم تحميل سجل المرحلة" : "Stage Log Exported" });
                      }} className="h-9 px-3 text-[10px] font-black gap-2 text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 border border-transparent">
                      <FileDown className="w-3.5 h-3.5 text-emerald-600" />{isRtl ? 'تصدير' : 'Export'}
                    </Button>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-9 px-3 text-[10px] font-black gap-2 text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800">
                          <Filter className="w-3.5 h-3.5" />{isRtl ? 'تصفية وترتيب' : 'Filter & Sort'}
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align={isRtl ? 'start' : 'end'} className="w-64 rounded-xl shadow-xl border-slate-200 dark:border-slate-800 dark:bg-slate-900">
                        <DropdownMenuLabel className="text-[10px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-widest">{isRtl ? 'التسلسل الزمني' : 'CHRONOLOGY'}</DropdownMenuLabel>
                        <DropdownMenuItem onClick={() => setStageSortOrder(stageSortOrder === 'asc' ? 'desc' : 'asc')} className="text-xs font-bold flex justify-between cursor-pointer py-2.5 dark:text-slate-300">
                          {isRtl ? 'ترتيب حسب التاريخ' : 'Sort by Date'}
                          {stageSortOrder === 'asc' ? <SortAsc className="w-3.5 h-3.5 text-emerald-600" /> : <SortDesc className="w-3.5 h-3.5 text-emerald-600" />}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator className="dark:bg-slate-800" />
                        <DropdownMenuLabel className="text-[10px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-widest">{isRtl ? 'نوع السند' : 'VOUCHER TYPE'}</DropdownMenuLabel>
                        <DropdownMenuItem onClick={() => setStageTypeFilter('all')} className="text-xs font-bold flex justify-between cursor-pointer py-2.5 dark:text-slate-300">{isRtl ? 'الكل' : 'All'}{stageTypeFilter === 'all' && <Check className="w-3.5 h-3.5 text-emerald-600" />}</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setStageTypeFilter('material_issue')} className="text-xs font-bold flex justify-between cursor-pointer py-2.5 dark:text-slate-300">{isRtl ? 'صرف المواد' : 'Material Issue'}{stageTypeFilter === 'material_issue' && <Check className="w-3.5 h-3.5 text-emerald-600" />}</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setStageTypeFilter('production_receipt')} className="text-xs font-bold flex justify-between cursor-pointer py-2.5 dark:text-slate-300">{isRtl ? 'استلام الانتاج' : 'Receipt'}{stageTypeFilter === 'production_receipt' && <Check className="w-3.5 h-3.5 text-emerald-600" />}</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setStageTypeFilter('material_return')} className="text-xs font-bold flex justify-between cursor-pointer py-2.5 dark:text-slate-300">{isRtl ? 'توثيق المرتجع' : 'Return'}{stageTypeFilter === 'material_return' && <Check className="w-3.5 h-3.5 text-emerald-600" />}</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setStageTypeFilter('wage_payment')} className="text-xs font-bold flex justify-between cursor-pointer py-2.5 dark:text-slate-300">{isRtl ? 'صرف الاجور' : 'Wage Payment'}{stageTypeFilter === 'wage_payment' && <Check className="w-3.5 h-3.5 text-emerald-600" />}</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <div className="flex items-center gap-2 px-2 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest tabular-nums">{isRtl ? 'العدد:' : 'LOG COUNT:'} <span className="text-emerald-600">{filteredStageVouchers.length}</span></div>
               </div>
               <div className="flex-1 overflow-auto no-scrollbar">
                  <Table className="text-right border-separate border-spacing-0">
                    <TableHeader className="bg-slate-100 dark:bg-slate-800 sticky top-0 z-10 shadow-sm">
                      <TableRow>
                        <TableHead className={cn("px-6 py-3 font-black text-[10px] text-slate-500 dark:text-slate-400 uppercase border-b border-slate-200 dark:border-slate-700", isRtl ? "text-right" : "text-left")}>{isRtl ? 'التاريخ' : 'DATE'}</TableHead>
                        <TableHead className={cn("px-6 py-3 font-black text-[10px] text-slate-500 dark:text-slate-400 uppercase border-b border-slate-200 dark:border-slate-700", isRtl ? "text-right" : "text-left")}>{isRtl ? 'المرجع' : 'REF #'}</TableHead>
                        <TableHead className={cn("px-6 py-3 font-black text-[10px] text-slate-500 dark:text-slate-400 uppercase border-b border-slate-200 dark:border-slate-700", isRtl ? "text-right" : "text-left")}>{isRtl ? 'النشاط' : 'ACTIVITY'}</TableHead>
                        <TableHead className={cn("px-6 py-3 font-black text-[10px] text-slate-500 dark:text-slate-400 uppercase border-b border-slate-200 dark:border-slate-700", isRtl ? "text-right" : "text-left")}>{isRtl ? 'الموظف' : 'PERSONNEL'}</TableHead>
                        <TableHead className="px-6 py-4 font-black text-[10px] text-slate-500 dark:text-slate-400 uppercase text-center border-b border-slate-200 dark:border-slate-700">{isRtl ? 'التأثير' : 'IMPACT'}</TableHead>
                        <TableHead className="px-6 py-4 w-16 border-b border-slate-200 dark:border-slate-700"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredStageVouchers.map((v) => (
                        <LedgerTransactionRow key={v.id} voucher={v} worker={workers?.find(w => w.id === v.workerId)} systemCurrency={systemCurrency} lang={lang} onView={(vouch) => setViewingVoucher(vouch)} />
                      ))}
                    </TableBody>
                  </Table>
               </div>
            </div>
          )}

          {activeTab === 'summary' && (
            <div className="flex-1 flex flex-col animate-in zoom-in-95 duration-300" dir={dir}>
               <div className="p-4 bg-slate-900 dark:bg-slate-950 text-white flex items-center justify-between">
                  <h3 className={cn("text-xs font-black uppercase tracking-widest flex items-center gap-2", isRtl ? "text-right" : "text-left")}>
                    <BarChart3 className="w-4 h-4 text-emerald-400" /> 
                    {isRtl ? 'التحليل الإحصائي لخطوط الإنتاج' : 'ANALYTICS'}
                  </h3>
               </div>
               
               <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border-b border-blue-100 dark:border-blue-900/30 flex items-start gap-4">
                  <div className="p-2 bg-white dark:bg-slate-900 rounded-lg shadow-sm shrink-0">
                    <Info className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-[11px] font-black text-blue-900 dark:text-blue-300 uppercase tracking-widest">
                      {isRtl ? 'ما هو الهدف من هذا التحليل؟' : 'What is the purpose of this analysis?'}
                    </p>
                    <p className="text-[10px] text-blue-700 dark:text-blue-400 font-bold leading-relaxed">
                      {isRtl 
                        ? 'يوفر هذا الجدول رؤية شاملة لمسار الدفعة عبر كافة الأقسام. يمكنك من خلاله معرفة "عنق الزجاجة" (القسم المتأخر)، وتوزيع تكاليف الأجور حسب المرحلة، ونسبة تقدم كل قسم على حدة تجاه الكمية المستهدفة لضمان سلاسة التدفق الإنتاجي.' 
                        : 'This table provides a holistic view of the batch pipeline across all work centers. It helps you identify bottlenecks (lagging stages), monitor wage distribution by stage, and track the specific progress of each department relative to the total target quantity.'}
                    </p>
                  </div>
               </div>

               <div className="flex-1 overflow-auto no-scrollbar">
                  <Table className="text-right border-separate border-spacing-0">
                    <TableHeader className="bg-slate-50 dark:bg-slate-800 sticky top-0 z-10 shadow-sm">
                      <TableRow>
                        <TableHead className={cn("px-6 py-3 font-black text-[10px] text-slate-500 dark:text-slate-400", isRtl ? 'text-right' : 'text-left')}>{isRtl ? 'قسم الإنتاج' : 'WORK CENTER'}</TableHead>
                        <TableHead className="px-6 py-3 font-black text-[10px] text-slate-500 dark:text-slate-400 text-center">{isRtl ? 'المنجز' : 'COMPLETED'}</TableHead>
                        <TableHead className="px-6 py-3 font-black text-[10px] text-slate-500 dark:text-slate-400 text-center">{isRtl ? 'تكلفة الأجور' : 'WAGE COST'}</TableHead>
                        <TableHead className="px-6 py-3 font-black text-[10px] text-slate-500 dark:text-slate-400 text-center">{isRtl ? 'التقدم' : 'PROGRESS'}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {departments?.map(d => {
                        const stageReceipts = vouchers.filter(v => (v.currentStageId === d.id || workers?.find(w => w.id === v.workerId)?.departmentId === d.id) && v.type === 'production_receipt' && v.status !== 'deleted');
                        const done = stageReceipts.reduce((sum, v) => sum + (v.qtyAccepted || 0), 0);
                        const cost = stageReceipts.reduce((sum, v) => sum + (v.wageAmount || 0), 0);
                        const pVal = Math.round((done / (order.targetQty || 1)) * 100);
                        return (
                          <TableRow key={d.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors border-b border-slate-100 dark:border-slate-800">
                             <TableCell className={cn("px-6 py-4 font-black text-slate-900 dark:text-slate-100 text-xs", isRtl ? 'text-right' : 'text-left')}>{d.nameAr}</TableCell>
                             <TableCell className="px-6 py-4 text-center font-bold text-slate-700 dark:text-slate-300 tabular-nums">{done.toLocaleString('en-US')}</TableCell>
                             <TableCell className="px-6 py-4 text-center font-black text-emerald-700 dark:text-emerald-400 tabular-nums">{cost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {systemCurrency}</TableCell>
                             <TableCell className="px-6 py-4 text-center">
                                <div className="flex items-center gap-3 justify-center"><div className="flex-1 h-1.5 w-24 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden relative"><div className={cn("h-full bg-emerald-500 absolute", isRtl ? "right-0" : "left-0")} style={{ width: `${pVal}%` }} /></div><span className="text-[10px] font-black text-slate-400 dark:text-slate-500 tabular-nums">{pVal}%</span></div>
                             </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
               </div>
            </div>
          )}
        </div>
      </div>

      <Dialog open={!!viewingVoucher} onOpenChange={(open) => !open && setViewingVoucher(null)}>
        <DialogContent className="sm:max-w-[850px] p-0 overflow-hidden border-none bg-white shadow-2xl">
          <DialogHeader className="sr-only"><DialogTitle>{isRtl ? 'معاينة السند الرسمي' : 'Voucher Preview'}</DialogTitle></DialogHeader>
          <ScrollArea className="max-h-[85vh]">
            <div className="p-12 bg-white text-slate-900 relative z-0 light" id="printable-voucher">
              {viewingVoucher && (
                <VoucherTemplate 
                  voucher={viewingVoucher}
                  order={order}
                  worker={workers?.find(w => w.id === viewingVoucher.workerId)}
                  supervisor={workers?.find(w => w.id === (viewingVoucher.supervisorId || workers?.find(work => work.id === viewingVoucher.workerId)?.supervisorId))}
                  departments={departments}
                  products={products}
                  lang={lang}
                  allReceipts={vouchers?.filter(v => v.type === 'production_receipt')}
                  allOrders={allOrders}
                />
              )}
            </div>
          </ScrollArea>
          <DialogFooter className="p-6 bg-slate-50 border-t border-slate-100 gap-3">
             <Button onClick={handleDownloadImage} disabled={isDownloading} className="premium-gradient font-black gap-2 h-12 px-10 rounded-xl shadow-xl hover:opacity-90 active:scale-95 transition-all">
                {isDownloading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />} 
                {isRtl ? 'تحميل السند كصورة' : 'Download PNG'}
             </Button>
             <Button variant="ghost" onClick={() => setViewingVoucher(null)} className="h-12 px-8 rounded-xl border border-slate-200 font-black text-slate-500">{isRtl ? 'إغلاق' : 'Close'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[500px] rounded-lg p-0 overflow-hidden border-none shadow-2xl dark:bg-slate-900">
          <div className="premium-gradient p-6 text-white"><DialogHeader className="text-start"><DialogTitle className="text-xl font-black flex items-center gap-3"><Edit2 className="w-5 h-5 text-emerald-300" />{isRtl ? 'تحديث مواصفات الدفعة' : 'Update Specs'}</DialogTitle></DialogHeader></div>
          <form onSubmit={handleUpdateOrder} className="p-6 space-y-4 bg-white dark:bg-slate-900">
            <div className="space-y-1.5 text-start"><Label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase">{isRtl ? 'عنوان الطلب المميز' : 'BATCH TITLE'}</Label><Input value={editFormData.title} onChange={(e) => setEditFormData({...editFormData, title: e.target.value})} className="h-11 font-bold text-xs bg-slate-50 dark:bg-slate-800 dark:text-white text-start border-slate-200 dark:border-slate-700" required /></div>
            <div className="space-y-1.5 text-start"><Label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase">{isRtl ? 'نوع المعوز المستهدف' : 'TARGET PRODUCT'}</Label><select value={editFormData.productId} onChange={(e) => setEditFormData({...editFormData, productId: e.target.value})} className="w-full h-11 px-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-bold text-start dark:text-white" required><option value="">-- {isRtl ? 'اختر المنتج' : 'Select Product'} --</option>{products?.map(p => <option key={p.id} value={p.id}>{p.nameAr}</option>)}</select></div>
            <div className="grid grid-cols-2 gap-4"><div className="space-y-1.5 text-start"><Label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase">{isRtl ? 'الكمية المستهدفة' : 'TARGET QTY'}</Label><Input type="number" value={editFormData.targetQty} onChange={(e) => setEditFormData({...editFormData, targetQty: Number(e.target.value)})} className="h-11 font-bold bg-slate-50 dark:bg-slate-800 dark:text-white tabular-nums text-start border-slate-200 dark:border-slate-700" required /></div><div className="space-y-1.5 text-start"><Label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase">{isRtl ? 'الأولوية' : 'PRIORITY'}</Label><select value={editFormData.priority} onChange={(e) => setEditFormData({...editFormData, priority: e.target.value})} className="w-full h-11 px-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-xs font-bold text-start dark:text-white"><option value="low">{isRtl ? 'منخفض' : 'Low'}</option><option value="normal">{isRtl ? 'عادي' : 'Normal'}</option><option value="high">{isRtl ? 'عالي' : 'High'}</option></select></div></div>
            <div className="space-y-1.5 text-start"><Label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase">{isRtl ? 'ملاحظات إضافية' : 'NOTES'}</Label><Textarea value={editFormData.notes} onChange={(e) => setEditFormData({...editFormData, notes: e.target.value})} className="min-h-[100px] text-xs font-medium bg-slate-50 dark:bg-slate-800 dark:text-slate-300 text-start border-slate-200 dark:border-slate-700" /></div>
            <div className="flex gap-3 pt-4 border-t border-slate-100 dark:border-slate-800"><Button type="submit" disabled={isSubmitting} className="flex-1 h-12 premium-gradient text-white rounded-lg font-black">{isRtl ? 'حفظ التعديلات' : 'Commit Changes'}</Button><Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)} className="px-6 h-12 font-black text-slate-400 dark:text-slate-500 dark:border-slate-700">{isRtl ? 'إلغاء' : 'Cancel'}</Button></div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function LedgerTransactionRow({ voucher, worker, systemCurrency, lang, onView }: { voucher: any, worker: any, systemCurrency: string, lang: string, onView: (v: any) => void }) {
  const isRtl = lang === 'ar';
  const typeMap: any = {
    'material_issue': { labelAr: 'صرف مواد', icon: <FileInput className="w-3.5 h-3.5" />, color: 'text-amber-600 bg-amber-50 dark:bg-amber-900/20 border-amber-100 dark:border-amber-900/30' },
    'production_receipt': { labelAr: 'استلام انتاج', icon: <FileOutput className="w-3.5 h-3.5" />, color: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20 border-blue-100 dark:border-blue-900/30' },
    'material_return': { labelAr: 'توريد مرتجع', icon: <RefreshCcw className="w-3.5 h-3.5" />, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 border-emerald-100 dark:border-emerald-900/30' },
    'wage_payment': { labelAr: 'صرف أجور', icon: <HandCoins className="w-3.5 h-3.5" />, color: 'text-purple-600 bg-purple-50 dark:bg-purple-900/20 border-purple-100 dark:border-purple-900/30' },
    'overhead_cost': { labelAr: 'تكاليف تشغيل', icon: <Receipt className="w-3.5 h-3.5" />, color: 'text-rose-600 bg-rose-50 dark:bg-rose-900/20 border-rose-100 dark:border-rose-900/30' }
  };
  
  const config = typeMap[voucher.type] || { labelAr: isRtl ? 'أخرى' : 'Other', icon: <FileText className="w-3.5 h-3.5" />, color: 'text-slate-500 bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700' };

  return (
    <TableRow className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 transition-colors group">
      <TableCell className={cn("px-6 py-3 font-bold text-slate-400 dark:text-slate-500 text-[10px] tabular-nums", isRtl ? 'text-right' : 'text-left')}>
        {voucher.date}
      </TableCell>
      <TableCell className={cn("px-6 py-3 font-black text-slate-900 dark:text-slate-100 text-[10px] tabular-nums tracking-wider", isRtl ? 'text-right' : 'text-left')}>
        <div className="flex flex-col">
          <span>{voucher.voucherNumber}</span>
          {voucher.isTransferred && (
            <span className="text-[8px] font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <Truck className="w-2.5 h-2.5" /> {isRtl ? 'مُرحل للمستودع' : 'IN WAREHOUSE'}
            </span>
          )}
        </div>
      </TableCell>
      <TableCell className={cn("px-6 py-3", isRtl ? 'text-right' : 'text-left')}>
        <div className={cn("inline-flex items-center gap-2 px-2 py-0.5 rounded text-[9px] font-black uppercase border", config.color)}>
          {config.icon}
          {isRtl ? config.labelAr : voucher.type}
        </div>
      </TableCell>
      <TableCell className={cn("px-6 py-3", isRtl ? 'text-right' : 'text-left')}>
        <div className={cn("flex items-center gap-2")}>
          <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center border border-slate-200 dark:border-slate-700 overflow-hidden shrink-0">
            {worker?.photoUrl ? <img src={worker.photoUrl} className="w-full h-full object-cover" /> : <User className="w-3.5 h-3.5 text-slate-400 dark:text-slate-600" />}
          </div>
          <span className="text-[11px] font-black text-slate-800 dark:text-slate-200 truncate max-w-[120px]">{worker?.fullName || voucher.recipient || '---'}</span>
        </div>
      </TableCell>
      <TableCell className="px-6 py-3 text-center">
        <div className="flex flex-col items-center justify-center">
           <span className={cn("text-xs font-black tabular-nums", 
              voucher.type === 'material_issue' ? "text-amber-700 dark:text-amber-500" : 
              voucher.type === 'wage_payment' ? "text-purple-700 dark:text-purple-500" : 
              voucher.type === 'material_return' ? "text-emerald-700 dark:text-emerald-400" :
              voucher.type === 'overhead_cost' ? "text-rose-700 dark:text-rose-500" :
              "text-blue-700 dark:text-blue-400"
           )}>
             {voucher.type === 'production_receipt' 
               ? (voucher.qtyAccepted || 0).toLocaleString('en-US') 
               : (voucher.totalAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
           </span>
           <span className="text-[8px] font-black text-slate-300 dark:text-slate-600 uppercase tracking-widest">
             {voucher.type === 'production_receipt' ? (isRtl ? 'قطعة' : 'Pcs') : (voucher.currency || systemCurrency)}
           </span>
        </div>
      </TableCell>
      <TableCell className="px-6 py-3 text-center">
        <Button variant="ghost" size="icon" onClick={() => onView(voucher)} className="h-8 w-8 text-slate-400 dark:text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors rounded-lg">
          <Eye className="w-4 h-4" />
        </Button>
      </TableCell>
    </TableRow>
  );
}
