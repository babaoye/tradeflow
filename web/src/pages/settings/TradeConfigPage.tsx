import { useState, useEffect } from 'react';
import { Button } from '../../components/ui/Button';
import { TagInput } from '../../components/ui/TagInput';
import { useToast } from '../../hooks/useToast';
import { businessApi } from '../../api/business';
import { useAuthStore } from '../../store/authStore';
import type { TradeConfig, InvoiceLineItemTemplate } from '@shared/types';

const TRADE_DISPLAY: Record<string, { label: string; icon: string }> = {
  plumber: { label: 'Plumber', icon: '🔧' },
  electrician: { label: 'Electrician', icon: '⚡' },
  hvac: { label: 'HVAC', icon: '❄️' },
  cleaner: { label: 'Cleaner', icon: '✨' },
  landscaper: { label: 'Landscaper', icon: '🌿' },
  handyman: { label: 'Handyman', icon: '🔨' },
  custom: { label: 'Custom Trade', icon: '⚙️' },
};

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100">
        <h2 className="text-base font-semibold text-slate-800 flex items-center gap-2">
          <span className="w-1 h-5 rounded-full bg-indigo-500 inline-block" />
          {title}
        </h2>
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

interface LineItemsTableProps {
  items: InvoiceLineItemTemplate[];
  onChange: (items: InvoiceLineItemTemplate[]) => void;
}

function LineItemsTable({ items, onChange }: LineItemsTableProps) {
  const addRow = () => {
    onChange([...items, { description: '', unit: 'hour', defaultRate: undefined }]);
  };

  const removeRow = (index: number) => {
    onChange(items.filter((_, i) => i !== index));
  };

  const updateRow = (index: number, field: keyof InvoiceLineItemTemplate, value: string | number | undefined) => {
    const updated = items.map((item, i) =>
      i === index ? { ...item, [field]: value } : item
    );
    onChange(updated);
  };

  return (
    <div>
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="text-left px-4 py-3 font-semibold text-slate-600 w-1/2">Description</th>
              <th className="text-left px-4 py-3 font-semibold text-slate-600 w-1/4">Unit</th>
              <th className="text-left px-4 py-3 font-semibold text-slate-600 w-1/4">Default Rate ($)</th>
              <th className="px-4 py-3 w-10" />
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-slate-400 text-sm">
                  No line items yet. Click "Add Row" to add one.
                </td>
              </tr>
            )}
            {items.map((item, index) => (
              <tr key={index} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/50 transition-colors">
                <td className="px-4 py-2">
                  <input
                    type="text"
                    value={item.description}
                    onChange={(e) => updateRow(index, 'description', e.target.value)}
                    placeholder="e.g. Labour"
                    className="w-full outline-none text-slate-800 placeholder-slate-400 bg-transparent text-sm"
                  />
                </td>
                <td className="px-4 py-2">
                  <select
                    value={item.unit}
                    onChange={(e) => updateRow(index, 'unit', e.target.value as InvoiceLineItemTemplate['unit'])}
                    className="outline-none text-slate-800 bg-transparent text-sm cursor-pointer"
                  >
                    <option value="hour">hour</option>
                    <option value="flat">flat</option>
                    <option value="unit">unit</option>
                    <option value="day">day</option>
                  </select>
                </td>
                <td className="px-4 py-2">
                  <input
                    type="number"
                    value={item.defaultRate ?? ''}
                    onChange={(e) => updateRow(index, 'defaultRate', e.target.value ? Number(e.target.value) : undefined)}
                    placeholder="—"
                    min={0}
                    step={0.01}
                    className="w-full outline-none text-slate-800 placeholder-slate-400 bg-transparent text-sm"
                  />
                </td>
                <td className="px-4 py-2">
                  <button
                    type="button"
                    onClick={() => removeRow(index)}
                    className="text-slate-400 hover:text-red-500 transition-colors"
                    aria-label="Remove row"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button
        type="button"
        onClick={addRow}
        className="mt-3 flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700 transition-colors"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
        Add Row
      </button>
    </div>
  );
}

export default function TradeConfigPage() {
  const { business } = useAuthStore();
  const { showToast } = useToast();

  const [tradeConfig, setTradeConfig] = useState<TradeConfig | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [jobTypes, setJobTypes] = useState<string[]>([]);
  const [serviceCategories, setServiceCategories] = useState<string[]>([]);
  const [checklistTemplates, setChecklistTemplates] = useState<string[]>([]);
  const [invoiceLineItems, setInvoiceLineItems] = useState<InvoiceLineItemTemplate[]>([]);

  useEffect(() => {
    async function loadConfig() {
      try {
        const response = await businessApi.getTradeConfig();
        const config = response.data;
        setTradeConfig(config);
        setJobTypes(config.jobTypes);
        setServiceCategories(config.serviceCategories);
        setChecklistTemplates(config.checklistTemplates);
        setInvoiceLineItems(config.invoiceLineItems);
      } catch (error: any) {
        showToast(error?.message || 'Failed to load trade configuration', 'error');
      } finally {
        setIsLoading(false);
      }
    }
    loadConfig();
  }, [showToast]);

  const onSave = async () => {
    setIsSaving(true);
    try {
      const response = await businessApi.updateTradeConfig({
        jobTypes,
        serviceCategories,
        checklistTemplates,
        invoiceLineItems,
      });
      setTradeConfig(response.data);
      showToast('Trade configuration saved successfully', 'success');
    } catch (error: any) {
      showToast(error?.message || 'Failed to save trade configuration', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const tradeInfo = business?.tradeType ? TRADE_DISPLAY[business.tradeType] : null;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500 text-sm">Loading configuration...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Trade Configuration</h1>
        <p className="text-slate-500 text-sm mt-1">Customize job types, services, checklists, and invoice items for your trade</p>
      </div>

      <SectionCard title="Trade Type">
        {tradeInfo ? (
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-50 border border-indigo-200">
            <span className="text-lg">{tradeInfo.icon}</span>
            <span className="text-sm font-semibold text-indigo-700">{tradeInfo.label}</span>
            <span className="text-xs text-indigo-400 ml-1">(set at signup, not editable)</span>
          </div>
        ) : (
          <p className="text-slate-500 text-sm">Trade type not set</p>
        )}
      </SectionCard>

      <SectionCard title="Job Types">
        <TagInput
          value={jobTypes}
          onChange={setJobTypes}
          placeholder="Add job type..."
        />
      </SectionCard>

      <SectionCard title="Service Categories">
        <TagInput
          value={serviceCategories}
          onChange={setServiceCategories}
          placeholder="Add category..."
        />
      </SectionCard>

      <SectionCard title="Checklist Templates">
        <TagInput
          value={checklistTemplates}
          onChange={setChecklistTemplates}
          placeholder="Add checklist item..."
        />
      </SectionCard>

      <SectionCard title="Invoice Line Items">
        <LineItemsTable
          items={invoiceLineItems}
          onChange={setInvoiceLineItems}
        />
      </SectionCard>

      <div className="flex justify-end">
        <Button
          type="button"
          variant="primary"
          size="md"
          loading={isSaving}
          onClick={onSave}
        >
          Save Trade Configuration
        </Button>
      </div>
    </div>
  );
}