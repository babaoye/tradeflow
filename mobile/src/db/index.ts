import { Database } from '@nozbe/watermelondb';
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';

import schema from './schema';
import Customer from './models/Customer';
import Job from './models/Job';
import Quote from './models/Quote';
import Invoice from './models/Invoice';

const adapter = new SQLiteAdapter({
  schema,
  // (Optional) Database naming. Default is 'WatermelonDemo'
  // dbName: 'TradeFlow',
  // (Recommended) Setting to true should improve performance
  jsi: true,
  onSetUpError: (error) => {
    // Database failed to load -- handle the error!
    console.error('Database failed to load', error);
  },
});

export const database = new Database({
  adapter,
  modelClasses: [
    Customer,
    Job,
    Quote,
    Invoice,
  ],
});
