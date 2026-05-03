import { Model } from '@nozbe/watermelondb';
import { field, date, children } from '@nozbe/watermelondb/decorators';

export default class Customer extends Model {
  static table = 'customers';

  @field('first_name') firstName!: string;
  @field('last_name') lastName!: string;
  @field('email') email?: string;
  @field('phone') phone?: string;
  @field('address') address?: string;
  @date('created_at') createdAt!: Date;
  @date('updated_at') updatedAt!: Date;

  @children('jobs') jobs: any;
  @children('quotes') quotes: any;
  @children('invoices') invoices: any;
}
