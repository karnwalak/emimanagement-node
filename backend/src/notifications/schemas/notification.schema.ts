import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type NotificationDocument = Notification & Document;

@Schema({ timestamps: true })
export class Notification {
  @Prop({ required: true, ref: 'User', type: MongooseSchema.Types.ObjectId })
  userId: MongooseSchema.Types.ObjectId;

  @Prop({ ref: 'Loan', type: MongooseSchema.Types.ObjectId, default: null })
  loanId: MongooseSchema.Types.ObjectId;

  @Prop({
    enum: ['upcoming_emi', 'overdue_emi', 'loan_closed', 'payment_received', 'system'],
    required: true,
  })
  type: string;

  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  message: string;

  @Prop({ default: false })
  isRead: boolean;

  @Prop({ default: null })
  daysUntilDue: number;

  @Prop({ default: null })
  emiAmount: number;

  @Prop({ default: null })
  dueDate: Date;
}

export const NotificationSchema = SchemaFactory.createForClass(Notification);

NotificationSchema.index({ userId: 1, isRead: 1 });
NotificationSchema.index({ userId: 1, createdAt: -1 });
