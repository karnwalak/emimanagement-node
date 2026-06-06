import {
  Controller, Get, Post, Put, Delete, Patch, Body, Param, Query,
  UseGuards, UseInterceptors, UploadedFiles,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { v4 as uuid } from 'uuid';
import { ApiTags, ApiBearerAuth, ApiConsumes, ApiOperation } from '@nestjs/swagger';
import { LoansService } from './loans.service';
import { CreateLoanDto } from './dto/create-loan.dto';
import { UpdateLoanDto } from './dto/update-loan.dto';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

const documentsStorage = diskStorage({
  destination: (req, file, cb) => {
    const userId = (req as any).user?._id;
    const dir = join(process.cwd(), 'uploads', 'documents', userId?.toString() || 'unknown');
    require('fs').mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, `${uuid()}${extname(file.originalname)}`);
  },
});

const fileFilter = (req: any, file: any, cb: any) => {
  const allowed = /\.(pdf|jpg|jpeg|png|doc|docx)$/i;
  if (!allowed.test(extname(file.originalname))) {
    return cb(new Error('Only PDF, images, and Word documents are allowed'), false);
  }
  cb(null, true);
};

@ApiTags('Loans')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('loans')
export class LoansController {
  constructor(private readonly loansService: LoansService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Get dashboard summary and analytics' })
  getSummary(@CurrentUser('_id') userId: string) {
    return this.loansService.getSummary(userId);
  }

  @Get()
  @ApiOperation({ summary: 'Get all loans with filters and pagination' })
  findAll(@CurrentUser('_id') userId: string, @Query() query: any) {
    return this.loansService.findAll(userId, query);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new loan' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FilesInterceptor('documents', 10, { storage: documentsStorage, fileFilter, limits: { fileSize: 10 * 1024 * 1024 } }))
  create(
    @CurrentUser('_id') userId: string,
    @Body() dto: CreateLoanDto,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    return this.loansService.create(userId, dto, files);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get loan details with full EMI schedule' })
  findOne(@CurrentUser('_id') userId: string, @Param('id') id: string) {
    return this.loansService.findOne(userId, id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update loan details' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FilesInterceptor('documents', 10, { storage: documentsStorage, fileFilter, limits: { fileSize: 10 * 1024 * 1024 } }))
  update(
    @CurrentUser('_id') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateLoanDto,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    return this.loansService.update(userId, id, dto, files);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a loan and all associated data' })
  remove(@CurrentUser('_id') userId: string, @Param('id') id: string) {
    return this.loansService.remove(userId, id);
  }

  @Delete(':id/documents/:filename')
  @ApiOperation({ summary: 'Delete a document from a loan' })
  deleteDocument(
    @CurrentUser('_id') userId: string,
    @Param('id') id: string,
    @Param('filename') filename: string,
  ) {
    return this.loansService.deleteDocument(userId, id, filename);
  }
}
