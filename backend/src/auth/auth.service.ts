import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { User, UserDocument } from '../users/schemas/user.schema';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    if (dto.password !== dto.confirmPassword) {
      throw new BadRequestException('Passwords do not match');
    }

    const existingEmail = await this.userModel.findOne({ email: dto.email.toLowerCase() });
    if (existingEmail) throw new ConflictException('Email already registered');

    const existingMobile = await this.userModel.findOne({ mobile: dto.mobile });
    if (existingMobile) throw new ConflictException('Mobile number already registered');

    const user = await this.userModel.create({
      name: dto.name,
      email: dto.email.toLowerCase(),
      mobile: dto.mobile,
      password: dto.password,
    });

    const tokens = await this.generateTokens(user._id.toString(), user.email);
    await this.saveRefreshToken(user._id.toString(), tokens.refreshToken);

    return {
      success: true,
      message: 'Registration successful',
      data: {
        user: this.sanitizeUser(user),
        ...tokens,
      },
    };
  }

  async login(dto: LoginDto) {
    const isEmail = dto.identifier.includes('@');
    const query = isEmail
      ? { email: dto.identifier.toLowerCase() }
      : { mobile: dto.identifier };

    const user = await this.userModel.findOne(query).select('+password');
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const isPasswordValid = await user.comparePassword(dto.password);
    if (!isPasswordValid) throw new UnauthorizedException('Invalid credentials');

    await this.userModel.findByIdAndUpdate(user._id, { lastLogin: new Date() });

    const tokens = await this.generateTokens(user._id.toString(), user.email);
    await this.saveRefreshToken(user._id.toString(), tokens.refreshToken);

    return {
      success: true,
      message: 'Login successful',
      data: {
        user: this.sanitizeUser(user),
        ...tokens,
      },
    };
  }

  async refreshTokens(userId: string, refreshToken: string) {
    const user = await this.userModel.findById(userId).select('+refreshToken');
    if (!user || !user.refreshToken) throw new UnauthorizedException('Access denied');

    const isMatch = await bcrypt.compare(refreshToken, user.refreshToken);
    if (!isMatch) throw new UnauthorizedException('Invalid refresh token');

    const tokens = await this.generateTokens(user._id.toString(), user.email);
    await this.saveRefreshToken(user._id.toString(), tokens.refreshToken);

    return { success: true, data: tokens };
  }

  async logout(userId: string) {
    await this.userModel.findByIdAndUpdate(userId, { refreshToken: null });
    return { success: true, message: 'Logged out successfully' };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.userModel.findOne({ email: dto.email.toLowerCase() });
    if (!user) throw new NotFoundException('No account found with this email');

    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    await this.userModel.findByIdAndUpdate(user._id, {
      passwordResetToken: hashedToken,
      passwordResetExpires: new Date(Date.now() + 10 * 60 * 1000),
    });

    const resetUrl = `${this.configService.get('frontendUrl')}/reset-password?token=${resetToken}`;

    return {
      success: true,
      message: 'Password reset link sent to your email',
      data: { resetUrl, resetToken },
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    if (dto.password !== dto.confirmPassword) {
      throw new BadRequestException('Passwords do not match');
    }

    const hashedToken = crypto.createHash('sha256').update(dto.token).digest('hex');
    const user = await this.userModel
      .findOne({
        passwordResetToken: hashedToken,
        passwordResetExpires: { $gt: new Date() },
      })
      .select('+passwordResetToken +passwordResetExpires');

    if (!user) throw new BadRequestException('Invalid or expired reset token');

    user.password = dto.password;
    user.passwordResetToken = null;
    user.passwordResetExpires = null;
    user.refreshToken = null;
    await user.save();

    return { success: true, message: 'Password reset successfully. Please login.' };
  }

  async getProfile(userId: string) {
    const user = await this.userModel.findById(userId).lean();
    if (!user) throw new NotFoundException('User not found');
    return { success: true, data: { user: this.sanitizeUser(user) } };
  }

  private async generateTokens(userId: string, email: string) {
    const payload = { sub: userId, email };
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>('jwt.secret'),
        expiresIn: this.configService.get<string>('jwt.expiresIn'),
      }),
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>('jwt.refreshSecret'),
        expiresIn: this.configService.get<string>('jwt.refreshExpiresIn'),
      }),
    ]);
    return { accessToken, refreshToken };
  }

  private async saveRefreshToken(userId: string, refreshToken: string) {
    const hashed = await bcrypt.hash(refreshToken, 10);
    await this.userModel.findByIdAndUpdate(userId, { refreshToken: hashed });
  }

  private sanitizeUser(user: any) {
    const { password, refreshToken, passwordResetToken, passwordResetExpires, ...safe } = user.toObject ? user.toObject() : user;
    return safe;
  }
}
