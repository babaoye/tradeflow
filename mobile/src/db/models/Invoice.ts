import { Model } from '@nozbe/watermelondb';
import { field, date, relation } from '@nozbe/watermelondb/decorators';

export default class Invoice extends Model {
  static table = 'invoices';

  @relation('customers', 'customer_id') customer: any;
  @relation('jobs', 'job_id') job: any;
  @field('invoice_number') invoiceNumber!: string;
  @field('status') status!: string;
  @field('total') total!: number;
  @field('balance_due') balanceDue!: number;
  @date('created_at') createdAt!: Date;
  @date('updated_at') updatedAt!: Date;
}
