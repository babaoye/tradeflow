import { Model } from '@nozbe/watermelondb';
import { field, date, relation } from '@nozbe/watermelondb/decorators';

export default class Job extends Model {
  static table = 'jobs';

  @relation('customers', 'customer_id') customer: any;
  @field('title') title!: string;
  @field('description') description?: string;
  @field('status') status!: string;
  @field('job_type') jobType?: string;
  @field('address') address?: string;
  @field('city') city?: string;
  @field('state') state?: string;
  @field('postal_code') postalCode?: string;
  @field('total_cost') totalCost!: number;
  @field('estimated_margin') estimatedMargin!: number;
  @field('is_recurring') isRecurring!: boolean;
  @date('created_at') createdAt!: Date;
  @date('updated_at') updatedAt!: Date;
}
