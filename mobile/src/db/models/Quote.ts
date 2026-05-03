import { Model } from '@nozbe/watermelondb';
import { field, date, relation } from '@nozbe/watermelondb/decorators';

export default class Quote extends Model {
  static table = 'quotes';

  @relation('customers', 'customer_id') customer: any;
  @field('status') status!: string;
  @field('total') total!: number;
  @date('created_at') createdAt!: Date;
  @date('updated_at') updatedAt!: Date;
}
