import { TradeType } from '../types';
import type { InvoiceLineItemTemplate } from '../types';

export interface TradeConfigTemplate {
  jobTypes: string[];
  serviceCategories: string[];
  checklistTemplates: string[];
  invoiceLineItems: InvoiceLineItemTemplate[];
}

export const TRADE_CONFIGS: Record<TradeType, TradeConfigTemplate> = {
  [TradeType.Plumber]: {
    jobTypes: [
      'Leak Repair',
      'Pipe Installation',
      'Drain Cleaning',
      'Emergency Call-out',
      'Boiler Service',
      'Hot Water System',
      'Bathroom Renovation',
      'Gas Fitting',
    ],
    serviceCategories: ['Residential', 'Commercial', 'Emergency', 'Industrial'],
    checklistTemplates: [
      'Water pressure check',
      'Pipe inspection',
      'Valve check',
      'Leak test',
      'Drain flow test',
      'Hot water temperature check',
      'Gas pressure test',
      'Compliance certificate issued',
    ],
    invoiceLineItems: [
      { description: 'Labour', unit: 'hour', defaultRate: 95 },
      { description: 'Call-out fee', unit: 'flat', defaultRate: 80 },
      { description: 'Materials', unit: 'flat' },
      { description: 'Emergency surcharge', unit: 'flat', defaultRate: 50 },
    ],
  },

  [TradeType.Electrician]: {
    jobTypes: [
      'Wiring',
      'Panel Upgrade',
      'Fault Finding',
      'Installation',
      'Safety Inspection',
      'Switchboard Upgrade',
      'Solar Installation',
      'EV Charger Installation',
      'Lighting Installation',
    ],
    serviceCategories: ['Residential', 'Commercial', 'Industrial', 'Emergency'],
    checklistTemplates: [
      'Safety test',
      'Circuit check',
      'Earthing verification',
      'RCD test',
      'Smoke alarm test',
      'Switchboard inspection',
      'Compliance certificate issued',
      'Test and tag completed',
    ],
    invoiceLineItems: [
      { description: 'Labour', unit: 'hour', defaultRate: 110 },
      { description: 'Call-out fee', unit: 'flat', defaultRate: 90 },
      { description: 'Materials', unit: 'flat' },
      { description: 'Compliance certificate', unit: 'flat', defaultRate: 60 },
    ],
  },

  [TradeType.HVAC]: {
    jobTypes: [
      'AC Service',
      'Heating Repair',
      'Installation',
      'Seasonal Tune-up',
      'Emergency Repair',
      'Duct Cleaning',
      'Refrigerant Recharge',
      'Thermostat Installation',
      'Commercial HVAC Service',
    ],
    serviceCategories: ['Residential', 'Commercial', 'Emergency', 'Industrial'],
    checklistTemplates: [
      'Filter check and replace',
      'Refrigerant level check',
      'Thermostat test',
      'Airflow check',
      'Coil cleaning',
      'Drain pan inspection',
      'Electrical connections check',
      'System performance test',
    ],
    invoiceLineItems: [
      { description: 'Labour', unit: 'hour', defaultRate: 105 },
      { description: 'Call-out fee', unit: 'flat', defaultRate: 85 },
      { description: 'Refrigerant', unit: 'unit', defaultRate: 45 },
      { description: 'Filter replacement', unit: 'unit', defaultRate: 25 },
      { description: 'Materials', unit: 'flat' },
    ],
  },

  [TradeType.Cleaner]: {
    jobTypes: [
      'Regular Clean',
      'Deep Clean',
      'End of Tenancy',
      'Airbnb Turnover',
      'Commercial Clean',
      'Move-in Clean',
      'Post-construction Clean',
      'Carpet Clean',
      'Window Clean',
    ],
    serviceCategories: ['Residential', 'Commercial', 'Airbnb', 'Industrial'],
    checklistTemplates: [
      'Kitchen cleaned and sanitised',
      'Bathrooms cleaned and sanitised',
      'Floors vacuumed',
      'Floors mopped',
      'Windows wiped',
      'Surfaces dusted',
      'Bins emptied',
      'Laundry done',
      'Beds made',
      'Supplies restocked',
    ],
    invoiceLineItems: [
      { description: 'Cleaning service', unit: 'hour', defaultRate: 55 },
      { description: 'Supplies', unit: 'flat', defaultRate: 20 },
      { description: 'Deep clean surcharge', unit: 'flat', defaultRate: 80 },
      { description: 'End of tenancy surcharge', unit: 'flat', defaultRate: 100 },
    ],
  },

  [TradeType.Landscaper]: {
    jobTypes: [
      'Lawn Mow',
      'Hedge Trim',
      'Garden Design',
      'Seasonal Prep',
      'Waste Removal',
      'Tree Lopping',
      'Irrigation Installation',
      'Turf Laying',
      'Garden Maintenance',
    ],
    serviceCategories: ['Weekly', 'Fortnightly', 'Monthly', 'One-off', 'Commercial'],
    checklistTemplates: [
      'Lawn mowed',
      'Edges trimmed',
      'Hedges trimmed',
      'Waste removed',
      'Equipment cleaned',
      'Garden beds weeded',
      'Irrigation checked',
      'Fertiliser applied',
    ],
    invoiceLineItems: [
      { description: 'Labour', unit: 'hour', defaultRate: 75 },
      { description: 'Waste disposal', unit: 'flat', defaultRate: 40 },
      { description: 'Materials', unit: 'flat' },
      { description: 'Equipment hire', unit: 'flat' },
    ],
  },

  [TradeType.Handyman]: {
    jobTypes: [
      'General Repair',
      'Assembly',
      'Installation',
      'Maintenance',
      'Emergency Fix',
      'Painting',
      'Tiling',
      'Carpentry',
      'Pressure Washing',
    ],
    serviceCategories: ['Residential', 'Commercial', 'Emergency'],
    checklistTemplates: [
      'Tools used documented',
      'Materials used documented',
      'Safety check completed',
      'Area cleaned up',
      'Customer sign-off obtained',
      'Before photos taken',
      'After photos taken',
    ],
    invoiceLineItems: [
      { description: 'Labour', unit: 'hour', defaultRate: 80 },
      { description: 'Materials', unit: 'flat' },
      { description: 'Call-out fee', unit: 'flat', defaultRate: 60 },
    ],
  },

  [TradeType.Custom]: {
    jobTypes: [],
    serviceCategories: [],
    checklistTemplates: [],
    invoiceLineItems: [],
  },
};

/**
 * Returns the trade config template for a given trade type.
 * Falls back to the custom (empty) config if the trade type is not found.
 */
export function getTradeConfig(tradeType: TradeType): TradeConfigTemplate {
  return TRADE_CONFIGS[tradeType] ?? TRADE_CONFIGS[TradeType.Custom];
}

/**
 * Returns all available trade types as an array of { value, label } objects
 * suitable for use in select/picker components.
 */
export const TRADE_OPTIONS: Array<{ value: TradeType; label: string }> = [
  { value: TradeType.Plumber, label: 'Plumber' },
  { value: TradeType.Electrician, label: 'Electrician' },
  { value: TradeType.HVAC, label: 'HVAC Technician' },
  { value: TradeType.Cleaner, label: 'Cleaner' },
  { value: TradeType.Landscaper, label: 'Landscaper' },
  { value: TradeType.Handyman, label: 'Handyman' },
  { value: TradeType.Custom, label: 'Custom Trade' },
];
