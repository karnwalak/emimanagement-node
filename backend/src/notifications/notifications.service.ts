import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Notification, NotificationDocument } from './schemas/notification.schema';
import { Loan, LoanDocument } from '../loans/schemas/loan.schema';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectModel(Notification.name) private notificationModel: Model<NotificationDocument>,
    @InjectModel(Loan.name) private loanModel: Model<LoanDocument>,
  ) {}

  async getNotifications(userId: string, query: any) {
    const filter: any = { userId: new Types.ObjectId(userId) };
    if (query.isRead !== undefined) filter.isRead = query.isRead === 'true';

    const [notifications, unreadCount] = await Promise.all([
      this.notificationModel
        .find(filter)
        .sort({ createdAt: -1 })
        .limit(50)
        .populate('loanId', 'loanName loanNumber')
        .lean(),
      this.notificationModel.countDocuments({ userId: new Types.ObjectId(userId), isRead: false }),
    ]);

    return { success: true, data: { notifications, unreadCount } };
  }

  async markAsRead(userId: string, notificationId: string) {
    await this.notificationModel.findOneAndUpdate(
      { _id: new Types.ObjectId(notificationId), userId: new Types.ObjectId(userId) },
      { isRead: true },
    );
    return { success: true, message: 'Notification marked as read' };
  }

  async markAllAsRead(userId: string) {
    await this.notificationModel.updateMany(
      { userId: new Types.ObjectId(userId), isRead: false },
      { isRead: true },
    );
    return { success: true, message: 'All notifications marked as read' };
  }

  async deleteNotification(userId: string, notificationId: string) {
    await this.notificationModel.findOneAndDelete({
      _id: new Types.ObjectId(notificationId),
      userId: new Types.ObjectId(userId),
    });
    return { success: true, message: 'Notification deleted' };
  }

  @Cron(CronExpression.EVERY_DAY_AT_8AM)
  async generateEmiNotifications() {
    const now = new Date();
    const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const in3Days = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

    const loans = await this.loanModel.find({ status: 'active' }).lean();

    for (const loan of loans) {
      for (const emi of loan.emiSchedule) {
        if (emi.status !== 'pending') continue;

        const dueDate = new Date(emi.dueDate);
        const daysUntilDue = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

        if (daysUntilDue < 0) {
          await this.createNotificationIfNotExists(loan.userId.toString(), {
            loanId: loan._id.toString(),
            type: 'overdue_emi',
            title: 'EMI Overdue',
            message: `EMI #${emi.emiNumber} of ₹${emi.amount.toLocaleString()} for ${loan.loanName} is overdue`,
            daysUntilDue,
            emiAmount: emi.amount,
            dueDate: emi.dueDate,
          });
        } else if (daysUntilDue <= 7) {
          await this.createNotificationIfNotExists(loan.userId.toString(), {
            loanId: loan._id.toString(),
            type: 'upcoming_emi',
            title: daysUntilDue <= 3 ? 'EMI Due Very Soon' : 'Upcoming EMI Reminder',
            message: `EMI #${emi.emiNumber} of ₹${emi.amount.toLocaleString()} for ${loan.loanName} is due in ${daysUntilDue} day${daysUntilDue === 1 ? '' : 's'}`,
            daysUntilDue,
            emiAmount: emi.amount,
            dueDate: emi.dueDate,
          });
        }
      }
    }
  }

  private async createNotificationIfNotExists(userId: string, data: any) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const exists = await this.notificationModel.findOne({
      userId: new Types.ObjectId(userId),
      loanId: new Types.ObjectId(data.loanId),
      type: data.type,
      dueDate: data.dueDate,
      createdAt: { $gte: today, $lt: tomorrow },
    });

    if (!exists) {
      await this.notificationModel.create({
        userId: new Types.ObjectId(userId),
        loanId: new Types.ObjectId(data.loanId),
        ...data,
      });
    }
  }
}
