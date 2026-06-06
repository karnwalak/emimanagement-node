import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { User, UserDocument } from './schemas/user.schema';
import { UpdateProfileDto, ChangePasswordDto } from './dto/update-profile.dto';

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private userModel: Model<UserDocument>) {}

  async getProfile(userId: string) {
    const user = await this.userModel.findById(userId).lean();
    if (!user) throw new NotFoundException('User not found');
    return { success: true, data: { user } };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto, avatarFile?: Express.Multer.File) {
    const updates: Partial<User> = {};

    if (dto.name) updates.name = dto.name;

    if (dto.mobile) {
      const existing = await this.userModel.findOne({ mobile: dto.mobile, _id: { $ne: userId } });
      if (existing) throw new ConflictException('Mobile number already in use');
      updates.mobile = dto.mobile;
    }

    if (avatarFile) {
      updates.avatar = `/uploads/avatars/${avatarFile.filename}`;
    }

    const user = await this.userModel.findByIdAndUpdate(userId, updates, { new: true }).lean();
    return { success: true, message: 'Profile updated', data: { user } };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException('Passwords do not match');
    }

    const user = await this.userModel.findById(userId).select('+password');
    if (!user) throw new NotFoundException('User not found');

    const isMatch = await user.comparePassword(dto.currentPassword);
    if (!isMatch) throw new BadRequestException('Current password is incorrect');

    user.password = dto.newPassword;
    await user.save();

    return { success: true, message: 'Password changed successfully' };
  }
}
